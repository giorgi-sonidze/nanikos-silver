-- Every product has a quantity from here on. Safe to run repeatedly.
ALTER TABLE `products`
  MODIFY `stock_quantity` int unsigned NOT NULL DEFAULT '0';
