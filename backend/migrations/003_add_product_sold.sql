-- Product availability. Sold products are hidden from the public site, never deleted.
--
-- sold_order_id is the order that sold the product; NULL when an administrator marked
-- it by hand. On a repeated run MySQL reports a duplicate column, changes nothing, and
-- migrate.js treats the file as already applied.
ALTER TABLE `products`
  ADD COLUMN `is_sold` tinyint(1) NOT NULL DEFAULT '0',
  ADD COLUMN `sold_at` datetime DEFAULT NULL,
  ADD COLUMN `sold_order_id` int DEFAULT NULL,
  ADD KEY `products_sold_order_id` (`sold_order_id`),
  ADD CONSTRAINT `products_sold_order_id` FOREIGN KEY (`sold_order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL ON UPDATE RESTRICT;
