-- Enforce coupon usage limits atomically. Checkout validates the limit before
-- building the order batch, but concurrent checkouts could both pass that read
-- and then increment past the limit. The trigger is evaluated on the serialized
-- UPDATE inside the same D1 batch, so an over-limit increment aborts the whole
-- order transaction instead of silently exceeding the coupon limit.
CREATE TRIGGER `coupons_usage_limit`
BEFORE UPDATE OF `used_count` ON `coupons`
WHEN NEW.`used_count` > OLD.`used_count`
  AND NEW.`usage_limit` IS NOT NULL
  AND NEW.`used_count` > NEW.`usage_limit`
BEGIN
  SELECT RAISE(ABORT, 'Coupon usage limit reached');
END;
