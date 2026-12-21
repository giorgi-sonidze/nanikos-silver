-- Number of identical pieces available. Replaces is_sold: a product is on the public
-- site while its stock is above zero.
--
-- NULL means "not filled in yet" and only exists until 005 and 006 have run. UNSIGNED
-- makes MySQL itself reject a negative quantity.
--
-- is_sold, sold_at and sold_order_id (migration 003) are kept as history. The
-- application no longer reads or writes them.
ALTER TABLE `products`
  ADD COLUMN `stock_quantity` int unsigned DEFAULT NULL;
