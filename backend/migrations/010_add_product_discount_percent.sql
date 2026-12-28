-- Discount as a percentage of price, e.g. 15.00. Used while is_on_sale = 1 and
-- sale_price is empty. MySQL itself rejects values outside 0-100, which would
-- otherwise produce a negative or increased price.
--
-- The check is unnamed on purpose: on a repeated run MySQL reports a duplicate
-- constraint name before the duplicate column that migrate.js looks for.
ALTER TABLE `products`
  ADD COLUMN `discount_percent` decimal(5,2) DEFAULT NULL CHECK (`discount_percent` BETWEEN 0 AND 100);
