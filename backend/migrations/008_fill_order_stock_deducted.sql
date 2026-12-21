-- Orders that sold their product before stock was tracked are already reflected in the
-- starting stock (see 005), so they are marked as deducted. This covers orders that
-- are sent now and orders that were sent and then moved back to pending.
--
-- Safe to run repeatedly: marked orders are skipped. updated_at is written back
-- because the column updates itself on every change.
UPDATE `orders` o
LEFT JOIN `products` p ON p.`sold_order_id` = o.`id`
SET
  o.`stock_deducted_at` = COALESCE(p.`sold_at`, o.`updated_at`),
  o.`updated_at` = o.`updated_at`
WHERE o.`stock_deducted_at` IS NULL
  AND (p.`id` IS NOT NULL OR (o.`status` = 'sent' AND o.`product_id` IS NOT NULL));
