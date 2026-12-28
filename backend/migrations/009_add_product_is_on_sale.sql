-- Whether the product is sold at a reduced price. While it is 0, sale_price and
-- discount_percent (010, 011) are ignored.
--
-- The three sale columns are in separate files on purpose: migrate.js skips a whole
-- file on a duplicate column, so a database that already has one of them still gets
-- the others.
ALTER TABLE `products`
  ADD COLUMN `is_on_sale` tinyint(1) NOT NULL DEFAULT '0';
