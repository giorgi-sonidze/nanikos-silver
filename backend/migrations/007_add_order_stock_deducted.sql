-- When this order took its piece out of stock; NULL when it has not. An order that has
-- a date here never reduces stock again, whatever happens to its status.
ALTER TABLE `orders`
  ADD COLUMN `stock_deducted_at` datetime DEFAULT NULL;
