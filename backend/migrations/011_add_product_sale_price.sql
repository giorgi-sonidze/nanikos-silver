-- Fixed reduced price. Takes precedence over discount_percent while is_on_sale = 1.
-- The check is unnamed for the reason given in 010.
ALTER TABLE `products`
  ADD COLUMN `sale_price` decimal(10,2) DEFAULT NULL CHECK (`sale_price` >= 0);
