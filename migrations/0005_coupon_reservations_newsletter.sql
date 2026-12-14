-- Coupon reservation policy
--
-- Creating a pending WhatsApp order used to increment `used_count` even when
-- the customer never sent the WhatsApp message. Usage is now reserved at order
-- creation and only consumed when an admin confirms the order. Rejecting a
-- pending order releases the reservation. Existing used_count values are kept:
-- `coupon_reserved` defaults to 0, so legacy orders never release or consume
-- usage a second time.
ALTER TABLE `coupons` ADD COLUMN `reserved_count` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `orders` ADD COLUMN `coupon_reserved` integer DEFAULT 0 NOT NULL;--> statement-breakpoint

-- A reservation can never push the total (consumed + reserved) past the limit.
-- The trigger runs inside the serialized D1 batch, so concurrent checkouts
-- cannot both reserve the last available use.
CREATE TRIGGER `coupons_reservation_limit`
BEFORE UPDATE OF `reserved_count` ON `coupons`
WHEN NEW.`reserved_count` > OLD.`reserved_count`
  AND NEW.`usage_limit` IS NOT NULL
  AND NEW.`used_count` + NEW.`reserved_count` > NEW.`usage_limit`
BEGIN
  SELECT RAISE(ABORT, 'Coupon usage limit reached');
END;--> statement-breakpoint

CREATE TRIGGER `coupons_reserved_positive`
BEFORE UPDATE OF `reserved_count` ON `coupons`
WHEN NEW.`reserved_count` < 0
BEGIN
  SELECT RAISE(ABORT, 'Coupon reserved count negative');
END;--> statement-breakpoint

-- Shipping zones: only one active zone may cover a given governorate. This is
-- enforced in the database so two concurrent admin requests cannot create an
-- ambiguous checkout configuration. Inactive zones may temporarily share
-- coverage, but activating them is validated by the same trigger.
CREATE TRIGGER `shipping_zones_no_overlap_insert`
BEFORE INSERT ON `shipping_zones`
WHEN NEW.`is_active` = 1
BEGIN
  SELECT RAISE(ABORT, 'Shipping zone governorate conflict')
  WHERE EXISTS (
    SELECT 1
    FROM `shipping_zones` z,
      json_each(z.`governorates`) AS existing,
      json_each(NEW.`governorates`) AS incoming
    WHERE z.`is_active` = 1 AND existing.value = incoming.value
  );
END;--> statement-breakpoint

CREATE TRIGGER `shipping_zones_no_overlap_update`
BEFORE UPDATE OF `governorates`, `is_active` ON `shipping_zones`
WHEN NEW.`is_active` = 1
BEGIN
  SELECT RAISE(ABORT, 'Shipping zone governorate conflict')
  WHERE EXISTS (
    SELECT 1
    FROM `shipping_zones` z,
      json_each(z.`governorates`) AS existing,
      json_each(NEW.`governorates`) AS incoming
    WHERE z.`id` <> OLD.`id`
      AND z.`is_active` = 1
      AND existing.value = incoming.value
  );
END;--> statement-breakpoint

-- Newsletter interest list. There is no outbound email service connected yet,
-- so this table only stores validated consent and never implies delivery.
CREATE TABLE `newsletter_subscribers` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`source` text DEFAULT 'footer' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX `newsletter_email_unique` ON `newsletter_subscribers` (lower("email"));--> statement-breakpoint
CREATE INDEX `newsletter_created_idx` ON `newsletter_subscribers` (`created_at`);
