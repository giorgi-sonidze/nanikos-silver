// SQL expressions for what a product costs right now. Every query that shows or records
// a price uses these, so the site and the orders cannot disagree. They expect the
// products table to be aliased as "p".

const FINAL_PRICE = `
    CASE
      WHEN p.is_on_sale = 1 AND p.sale_price IS NOT NULL THEN p.sale_price
      WHEN p.is_on_sale = 1 AND p.discount_percent IS NOT NULL
        THEN ROUND(p.price * (1 - p.discount_percent / 100), 2)
      ELSE p.price
    END`;

// The flag alone is not enough: without a lower price there is nothing to advertise.
const HAS_ACTIVE_SALE = `(p.is_on_sale = 1 AND ${FINAL_PRICE} < p.price)`;

// NULL when there is no active sale. A fixed sale_price wins over discount_percent, so
// its percentage is worked out from the two prices.
const FINAL_DISCOUNT_PERCENT = `
    CASE
      WHEN NOT ${HAS_ACTIVE_SALE} THEN NULL
      WHEN p.sale_price IS NOT NULL THEN ROUND((p.price - p.sale_price) / p.price * 100)
      ELSE p.discount_percent
    END`;

module.exports = { FINAL_PRICE, HAS_ACTIVE_SALE, FINAL_DISCOUNT_PERCENT };
