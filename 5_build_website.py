"""
STEP 5: PREPARE THE WEBSITE'S DATA
----------------------------------
What this does: copies the results the website needs into docs/data. GitHub
Pages turns the "docs" folder into a website, so anything in it is public.

Why a separate step: if you change the analysis, run steps 1 to 5 again and
the website picks up the new numbers. Nothing is typed in by hand.
"""
import shutil
import pandas as pd

for name in ["dupes", "tableau_products"]:
    shutil.copy(f"output/{name}.csv", f"docs/data/{name}.csv")
tiers = pd.read_csv("output/q1_rating_by_price_tier.csv")
tiers.to_csv("docs/data/tiers.csv", index=False)

# One row per product type: the luck check from step 4 next to the averages
# from the SQL in step 2.
averages = pd.read_csv("output/q3_gap_by_product_type.csv")
types = pd.read_csv("output/gap_check.csv").merge(
    averages[["product_type", "budget_price", "pricey_price", "budget_rating", "pricey_rating"]],
    on="product_type")
types.to_csv("docs/data/types.csv", index=False)

# One row holding the headline numbers at the top of the page.
gaps = pd.read_csv("output/gap_check.csv")
picks = pd.read_csv("output/q2_blind_pick.csv")
matches = pd.read_csv("output/dupe_summary.csv").iloc[0]
rating = tiers.pivot(index="category", columns="price_tier", values="average_rating")
gap = rating["Pricey"] - rating["Budget"]
pd.DataFrame([{
    "products": tiers["products"].sum(),
    "skincare_gap": round(gap["Skincare"], 3),
    "makeup_gap": round(gap["Makeup"], 3),
    "pricey_wins_percent": round((picks["pairs_compared"] * picks["pricey_wins_percent"]).sum()
                                 / picks["pairs_compared"].sum(), 1),
    "clear_types": (gaps["verdict"] == "Pricey rates higher").sum(),
    "types": len(gaps),
    "with_a_match": matches["with_a_match"],
    "pricey_products_checked": matches["pricey_products_checked"],
}]).to_csv("docs/data/summary.csv", index=False)
print("Website data saved in docs/data")
