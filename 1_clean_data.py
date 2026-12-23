"""
STEP 1: CLEAN THE DATA
----------------------
What this does: takes the raw list of 8,494 Sephora products and keeps only the
ones we can compare fairly. Then it labels each product Budget, Mid or Pricey.

Why Python: the raw file is messy (sizes typed as text, gift sets mixed in with
single products). Python's "pandas" library is like Excel that you control by
writing instructions, so every cleaning step is written down and repeatable.
"""
import re
import sqlite3
import pandas as pd

raw = pd.read_csv("data/product_info_raw.csv")
print(f"Raw products: {len(raw):,}")

# --- 1. Keep single skincare and makeup products ---------------------------
# Gift sets, minis, brushes, gadgets and supplements are left out, because a
# $20 mini is not "cheaper" than the $60 full size, it is just smaller.
keep_groups = {
    "Skincare": ["Cleansers", "Eye Care", "Lip Balms & Treatments", "Masks",
                 "Moisturizers", "Sunscreen", "Treatments"],
    "Makeup": ["Cheek", "Eye", "Face", "Lip"],
}
df = raw[
    raw.apply(lambda r: r["secondary_category"] in keep_groups.get(r["primary_category"], []), axis=1)
].copy()

# The product type is the most detailed category (such as "Mascara"). A few
# categories have no detailed level, so we use the level above for those.
df["product_type"] = df["tertiary_category"].fillna(df["secondary_category"])
df = df[~df["product_type"].str.contains("Sets")]
# Some sets hide inside normal categories, so we also check the product name.
df = df[~df["product_name"].str.contains(r"\b(?:set|duo|trio|kit|bundle|mini)\b", case=False, regex=True)]
print(f"Single skincare and makeup products: {len(df):,}")

# --- 2. Keep products with enough reviews ----------------------------------
# A 5.0 rating from 2 people means very little. 30 reviews is a common
# rule of thumb for an average that is not just luck.
df = df[df["reviews"] >= 30]
print(f"With at least 30 reviews: {len(df):,}")

# --- 3. Keep product types with enough products to compare -----------------
counts = df["product_type"].value_counts()
df = df[df["product_type"].isin(counts[counts >= 30].index)].copy()
print(f"In product types with 30+ products: {len(df):,} products, {df['product_type'].nunique()} types")


# --- 4. Turn size text such as "1.7 oz/ 50 mL" into a number ---------------
def size_in_oz(text):
    match = re.search(r"([\d.]+)\s*(?:fl\.?\s*)?[o0]z", str(text), flags=re.IGNORECASE)
    try:
        ounces = float(match.group(1))
    except (AttributeError, ValueError):
        return None
    return ounces if ounces > 0 else None


df["size_oz"] = df["size"].apply(size_in_oz)
df["price_per_oz"] = (df["price_usd"] / df["size_oz"]).round(2)

# --- 5. Label each product Budget, Mid or Pricey ---------------------------
# Important: this is done INSIDE each product type. $40 is a lot for a lip
# balm but cheap for a face serum, so each type gets its own cut-offs.
def label_tiers(prices):
    position = prices.rank(pct=True)      # 0 = cheapest, 1 = dearest
    return pd.cut(position, [0, 1/3, 2/3, 1], labels=["Budget", "Mid", "Pricey"]).astype(str)

df["price_tier"] = df.groupby("product_type")["price_usd"].transform(label_tiers)
df["price_tier_by_oz"] = df.groupby("product_type")["price_per_oz"].transform(
    lambda p: label_tiers(p).where(p.notna()))

# --- 6. Save --------------------------------------------------------------
columns = ["product_id", "product_name", "brand_name", "primary_category", "product_type",
           "price_usd", "size_oz", "price_per_oz", "price_tier", "price_tier_by_oz",
           "rating", "reviews", "loves_count", "ingredients"]
df = df[columns].rename(columns={"primary_category": "category"})
df.to_csv("data/products_clean.csv", index=False)

# Also save into a SQLite database, so that step 2 can use SQL on it.
with sqlite3.connect("data/beauty.db") as db:
    df.to_sql("products", db, if_exists="replace", index=False)
print("Saved data/products_clean.csv and data/beauty.db")
