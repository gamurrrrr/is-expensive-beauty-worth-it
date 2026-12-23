-- STEP 2: ASK THE QUESTIONS WITH SQL
-- ------------------------------------------------------------------
-- SQL is the language for asking a database questions. Read each one
-- almost like English:  SELECT (show me) ... FROM (this table) ...
-- WHERE (only these rows) ... GROUP BY (one line per ...).
-- Each question starts with "-- name:", which becomes the name of its
-- results file in the output folder.

-- name: q1_rating_by_price_tier
-- Do pricier products get better ratings overall?
SELECT category,
       price_tier,
       COUNT(*)                 AS products,
       ROUND(AVG(price_usd), 2) AS average_price,
       ROUND(AVG(rating), 3)    AS average_rating
FROM products
GROUP BY category, price_tier
ORDER BY category, average_price;

-- name: q2_blind_pick
-- If you grabbed one Pricey and one Budget product of the same type with
-- your eyes closed, how often would the Pricey one have the better rating?
-- The JOIN pairs every Pricey product with every Budget one of its type.
SELECT pricey.category,
       COUNT(*) AS pairs_compared,
       ROUND(100.0 * SUM(pricey.rating > budget.rating) / COUNT(*), 1) AS pricey_wins_percent
FROM products AS pricey
JOIN products AS budget
  ON  budget.product_type = pricey.product_type
  AND budget.category     = pricey.category
WHERE pricey.price_tier = 'Pricey'
  AND budget.price_tier = 'Budget'
GROUP BY pricey.category;

-- name: q3_gap_by_product_type
-- For which product types does paying more go with a better rating?
-- CASE WHEN works like IF in Excel: average only the rows in that tier.
SELECT category,
       product_type,
       COUNT(*) AS products,
       ROUND(AVG(CASE WHEN price_tier = 'Budget' THEN price_usd END), 2) AS budget_price,
       ROUND(AVG(CASE WHEN price_tier = 'Pricey' THEN price_usd END), 2) AS pricey_price,
       ROUND(AVG(CASE WHEN price_tier = 'Budget' THEN rating END), 3)    AS budget_rating,
       ROUND(AVG(CASE WHEN price_tier = 'Pricey' THEN rating END), 3)    AS pricey_rating,
       ROUND(AVG(CASE WHEN price_tier = 'Pricey' THEN rating END)
           - AVG(CASE WHEN price_tier = 'Budget' THEN rating END), 3)    AS rating_gap
FROM products
GROUP BY category, product_type
ORDER BY rating_gap DESC;

-- name: q4_brand_value
-- Which brands are rated above average while charging below average?
-- WITH makes a temporary helper table. AVG(...) OVER (PARTITION BY ...)
-- puts the product type's average beside every product, so each brand is
-- judged against the same kind of product.
WITH compared AS (
    SELECT brand_name,
           rating - AVG(rating) OVER (PARTITION BY product_type)              AS rating_vs_type,
           price_usd / AVG(price_usd) OVER (PARTITION BY product_type) - 1    AS price_vs_type
    FROM products
)
SELECT brand_name,
       COUNT(*)                            AS products,
       ROUND(AVG(rating_vs_type), 3)       AS rating_vs_type_average,
       ROUND(100 * AVG(price_vs_type), 1)  AS price_vs_type_average_percent
FROM compared
GROUP BY brand_name
HAVING COUNT(*) >= 10
ORDER BY rating_vs_type_average DESC;

-- name: q5_budget_gems
-- Budget products that beat the average PRICEY product of the same type,
-- backed by at least 500 reviews.
WITH pricey_average AS (
    SELECT product_type, AVG(rating) AS pricey_rating, AVG(price_usd) AS pricey_price
    FROM products
    WHERE price_tier = 'Pricey'
    GROUP BY product_type
)
SELECT p.category, p.product_type, p.brand_name, p.product_name,
       p.price_usd, ROUND(p.rating, 2) AS rating, p.reviews,
       ROUND(a.pricey_price, 2)  AS average_pricey_price,
       ROUND(a.pricey_rating, 2) AS average_pricey_rating
FROM products AS p
JOIN pricey_average AS a ON a.product_type = p.product_type
WHERE p.price_tier = 'Budget'
  AND p.reviews >= 500
  AND p.rating > a.pricey_rating
ORDER BY p.rating DESC;
