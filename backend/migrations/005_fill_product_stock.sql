-- Starting stock for products that existed before stock was tracked: sold ones get 0,
-- the rest get 1. Administrators correct the real quantities in the panel.
--
-- Safe to run repeatedly: only rows without a quantity are changed. created_at is
-- written back because the column updates itself on every change.
UPDATE `products`
SET
  `stock_quantity` = IF(`is_sold` = 1, 0, 1),
  `created_at` = `created_at`
WHERE `stock_quantity` IS NULL;
