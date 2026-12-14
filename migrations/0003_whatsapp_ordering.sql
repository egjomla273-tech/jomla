-- WhatsApp ordering: the delivery area is part of the order snapshot, and
-- inventory is only deducted when an admin confirms a pending WhatsApp order.
ALTER TABLE `orders` ADD COLUMN `area` text;--> statement-breakpoint

-- Confirming an order is the single atomic point where stock is deducted.
-- The trigger runs inside the same UPDATE statement, so a failed stock check
-- aborts the whole confirmation and prevents partial deductions. Orders created
-- before this migration use the legacy `pending` status and do not fire this
-- trigger because their stock was already deducted at creation time.
CREATE TRIGGER `orders_confirm_stock`
BEFORE UPDATE OF `order_status` ON `orders`
WHEN NEW.`order_status` = 'confirmed' AND OLD.`order_status` = 'pending_whatsapp'
BEGIN
  SELECT RAISE(ABORT, 'Insufficient stock')
  WHERE EXISTS (
    SELECT 1
    FROM (
      SELECT oi.`product_id` AS product_id, NULL AS variant_id, SUM(oi.`quantity`) AS quantity
      FROM `order_items` oi
      WHERE oi.`order_id` = NEW.`id` AND oi.`variant_id` IS NULL
      GROUP BY oi.`product_id`
      UNION ALL
      SELECT oi.`product_id` AS product_id, oi.`variant_id` AS variant_id, SUM(oi.`quantity`) AS quantity
      FROM `order_items` oi
      WHERE oi.`order_id` = NEW.`id` AND oi.`variant_id` IS NOT NULL
      GROUP BY oi.`product_id`, oi.`variant_id`
    ) AS needed
    LEFT JOIN `products` p ON p.`id` = needed.`product_id` AND p.`is_active` = 1
    LEFT JOIN `categories` c ON c.`id` = p.`category_id` AND c.`is_active` = 1
    LEFT JOIN `product_variants` pv
      ON pv.`id` = needed.`variant_id`
      AND pv.`product_id` = needed.`product_id`
      AND pv.`is_active` = 1
    WHERE
      (
        needed.`variant_id` IS NULL
        AND (p.`id` IS NULL OR c.`id` IS NULL OR p.`stock_quantity` < needed.`quantity`)
      )
      OR
      (
        needed.`variant_id` IS NOT NULL
        AND (p.`id` IS NULL OR c.`id` IS NULL OR pv.`id` IS NULL OR pv.`stock_quantity` < needed.`quantity`)
      )
  );

  UPDATE `products`
  SET `stock_quantity` = `stock_quantity` - (
    SELECT SUM(oi.`quantity`)
    FROM `order_items` oi
    WHERE oi.`order_id` = NEW.`id`
      AND oi.`variant_id` IS NULL
      AND oi.`product_id` = `products`.`id`
  )
  WHERE `id` IN (
    SELECT oi.`product_id`
    FROM `order_items` oi
    WHERE oi.`order_id` = NEW.`id` AND oi.`variant_id` IS NULL
  );

  UPDATE `product_variants`
  SET `stock_quantity` = `stock_quantity` - (
    SELECT SUM(oi.`quantity`)
    FROM `order_items` oi
    WHERE oi.`order_id` = NEW.`id`
      AND oi.`variant_id` = `product_variants`.`id`
  )
  WHERE `id` IN (
    SELECT oi.`variant_id`
    FROM `order_items` oi
    WHERE oi.`order_id` = NEW.`id` AND oi.`variant_id` IS NOT NULL
  );
END;
