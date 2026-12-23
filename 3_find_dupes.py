"""
STEP 3: FIND CHEAPER LOOKALIKES ("DUPES")
-----------------------------------------
What this does: for every Pricey product, it looks for a cheaper product of the
same type, from a different brand, with a similar ingredient list.

How the match score works (0 = nothing in common, 100 = same list):
  * Ingredients near the START of a list count more. In the US, ingredients are
    listed from most to least, down to those that make up 1% or less.
  * RARE ingredients count more. Nearly everything contains water, so sharing
    water proves nothing. Sharing an unusual peptide is a much stronger clue.

Why Python and not SQL: this compares hundreds of thousands of product pairs,
word by word. That is awkward in SQL but short in Python.
"""
import ast
import math
import re
from collections import Counter
from itertools import combinations
import pandas as pd

products = pd.read_csv("data/products_clean.csv")

# Different spellings of the same ingredient, changed to one spelling.
SAME_THING = {"aqua": "water", "eau": "water", "water/aqua/eau": "water", "aqua/water/eau": "water",
              "water/aqua": "water", "aqua/water": "water", "purified water": "water",
              "water/eau": "water", "parfum": "fragrance", "fragrance/parfum": "fragrance",
              "parfum/fragrance": "fragrance", "vitamin e": "tocopherol"}


def read_ingredients(cell):
    """Turn the messy ingredients text into a tidy list, in its original order."""
    try:
        blocks = ast.literal_eval(cell)
    except (ValueError, SyntaxError):
        return []
    # Marketing blurbs have few commas; the real list is the first with many.
    text = next((b for b in blocks if b.count(",") >= 7), "")
    # Everything after "may contain" or "+/-" is optional colour pigment.
    text = re.split(r"may contain|\+/-|\(\+/-", text, flags=re.IGNORECASE)[0].lower()
    text = re.sub(r"^[^,]{0,60}?ingredients?\s*:", "", text)
    text = re.sub(r"\([^)]*\)|\[[^\]]*\]|[\d.]+\s*%|\*", " ", text)
    tidy = []
    for item in re.split(r",(?!\d)", text):            # the (?!\d) keeps "1,2-hexanediol" whole
        item = re.sub(r"\s+", " ", item).strip(" .;:-")
        item = re.sub(r"\s*/\s*", "/", item)
        item = SAME_THING.get(item, item)
        if re.search(r"\b(aqua|eau)\b", item):
            item = "water"                             # catches every other way of writing water
        if 2 < len(item) < 80 and item not in tidy:
            tidy.append(item)
    return tidy


products["ingredient_list"] = products["ingredients"].apply(read_ingredients)
usable = products[products["ingredient_list"].str.len() >= 8].copy()
print(f"Products with a readable ingredient list: {len(usable):,} of {len(products):,}")

# How rare is each ingredient? Rarer = higher score.
appears_in = Counter(i for items in usable["ingredient_list"] for i in items)
rarity = {i: math.log(len(usable) / n) for i, n in appears_in.items()}
usable["weights"] = usable["ingredient_list"].apply(
    lambda items: {i: rarity[i] / (1 + place / 10) for place, i in enumerate(items)})


def match_score(a, b):
    """Weight the two lists share, divided by all the weight in both lists."""
    everything = set(a) | set(b)
    shared = sum(min(a.get(i, 0), b.get(i, 0)) for i in everything)
    total = sum(max(a.get(i, 0), b.get(i, 0)) for i in everything)
    return 100 * shared / total if total else 0


pairs = []
for product_type, group in usable.groupby("product_type"):
    for a, b in combinations(group.to_dict("records"), 2):
        pricey, cheap = (a, b) if a["price_usd"] >= b["price_usd"] else (b, a)
        pairs.append({
            "product_type": product_type, "category": a["category"],
            "same_brand": a["brand_name"] == b["brand_name"],
            "pricey_id": pricey["product_id"], "cheap_id": cheap["product_id"],
            "pricey_brand": pricey["brand_name"], "pricey_product": pricey["product_name"],
            "pricey_price": pricey["price_usd"], "pricey_rating": pricey["rating"],
            "pricey_per_oz": pricey["price_per_oz"], "pricey_tier": pricey["price_tier"],
            "cheap_brand": cheap["brand_name"], "cheap_product": cheap["product_name"],
            "cheap_price": cheap["price_usd"], "cheap_rating": cheap["rating"],
            "cheap_per_oz": cheap["price_per_oz"], "cheap_reviews": cheap["reviews"],
            "match_score": match_score(a["weights"], b["weights"]),
        })
pairs = pd.DataFrame(pairs)
print(f"Pairs compared: {len(pairs):,}")

# What does an ordinary score look like? This tells us what counts as "high".
other_brand = pairs[~pairs["same_brand"]].copy()
print("Typical score, different brands:", round(other_brand["match_score"].median(), 1))
for cutoff in (25, 45):
    share = (other_brand["match_score"] >= cutoff).mean()
    print(f"Pairs scoring {cutoff}+: {share:.2%}")

NEAR_MATCH, PARTIAL_MATCH = 45, 25
cheaper_per_oz = other_brand["cheap_per_oz"] < other_brand["pricey_per_oz"]
size_missing = other_brand["cheap_per_oz"].isna() | other_brand["pricey_per_oz"].isna()

dupes = other_brand[
    (other_brand["pricey_tier"] == "Pricey")
    & (other_brand["match_score"] >= PARTIAL_MATCH)
    & (other_brand["cheap_price"] <= 0.6 * other_brand["pricey_price"])      # at least 40% cheaper
    & (cheaper_per_oz | size_missing)                                        # and not just a smaller tube
    & (other_brand["cheap_rating"] >= other_brand["pricey_rating"] - 0.1)    # and rated about as well
].copy()
dupes["match_level"] = dupes["match_score"].apply(lambda s: "Near match" if s >= NEAR_MATCH else "Partial match")
dupes["size_checked"] = (~size_missing[dupes.index]).map({True: "Yes", False: "No, size not listed"})
dupes["saving_usd"] = dupes["pricey_price"] - dupes["cheap_price"]
dupes["match_score"] = dupes["match_score"].round(1)
dupes = dupes.sort_values("match_score", ascending=False).drop(columns=["same_brand", "pricey_tier"])
dupes.to_csv("output/dupes.csv", index=False)

pricey_total = (usable["price_tier"] == "Pricey").sum()
print(f"Pricey products checked: {pricey_total}")
print(dupes.groupby(["category", "match_level"])["pricey_id"].nunique())
print(f"Pricey products with any match: {dupes['pricey_id'].nunique()}")

pd.DataFrame([{"pricey_products_checked": pricey_total, "with_a_match": dupes["pricey_id"].nunique(),
               "pairs_compared": len(pairs)}]).to_csv("output/dupe_summary.csv", index=False)
