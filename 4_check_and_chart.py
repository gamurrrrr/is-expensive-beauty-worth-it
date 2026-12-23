"""
STEP 4: CHECK FOR LUCK, THEN DRAW THE CHARTS
--------------------------------------------
What this does: tests which rating gaps are too big to be just luck, saves the
file for Tableau, and draws two pictures for the README.

Why test for luck: flip a coin 10 times and you may get 7 heads. That does not
make the coin special. The same can happen with ratings, so for each product
type we work out a "likely range" for the gap. If the range includes zero,
we cannot say that paying more goes with better ratings for that type.
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from scipy import stats

products = pd.read_csv("data/products_clean.csv")

# --- 1. The luck test, one product type at a time --------------------------
rows = []
for (category, product_type), group in products.groupby(["category", "product_type"]):
    budget = group.loc[group["price_tier"] == "Budget", "rating"]
    pricey = group.loc[group["price_tier"] == "Pricey", "rating"]
    test = stats.ttest_ind(pricey, budget, equal_var=False)
    likely = test.confidence_interval()
    rows.append({"category": category, "product_type": product_type, "products": len(group),
                 "rating_gap": pricey.mean() - budget.mean(),
                 "likely_low": likely.low, "likely_high": likely.high, "p_value": test.pvalue})
gaps = pd.DataFrame(rows)
# We run 29 tests, and with that many a few would look special by luck alone.
# This correction (Benjamini-Hochberg) raises the bar to allow for that.
gaps["passes_strict_test"] = stats.false_discovery_control(gaps["p_value"]) < 0.05

def verdict(row):
    if row["passes_strict_test"] and row["rating_gap"] > 0:
        return "Pricey rates higher"
    if row["p_value"] < 0.05:
        return "Maybe, could be luck"
    return "No clear difference"

gaps["verdict"] = gaps.apply(verdict, axis=1)
gaps = gaps.drop(columns="passes_strict_test")
gaps = gaps.sort_values("rating_gap", ascending=False)
gaps.round(4).to_csv("output/gap_check.csv", index=False)
print(gaps[["product_type", "rating_gap", "likely_low", "likely_high", "verdict"]].round(2).to_string(index=False))

# How much does price tell you about the rating? 0% = nothing, 100% = everything.
for category, group in products.groupby("category"):
    link = stats.spearmanr(group["price_usd"], group["rating"]).statistic
    print(f"{category}: price explains about {link ** 2:.1%} of the differences in rating")

# --- 2. The file for Tableau -----------------------------------------------
tableau = products.drop(columns=["ingredients"]).merge(
    gaps[["product_type", "verdict"]], on="product_type").rename(columns={"verdict": "type_verdict"})
tableau.to_csv("output/tableau_products.csv", index=False)

# --- 3. Charts -------------------------------------------------------------
INK, GREY, BLUE = "#191919", "#a6a6a6", "#257de0"
plt.rcParams.update({"font.size": 11, "text.color": INK, "axes.labelcolor": "#666666",
                     "xtick.color": "#666666", "ytick.color": INK, "axes.spines.top": False,
                     "axes.spines.right": False, "axes.spines.left": False})

shown = gaps.iloc[::-1]
fig, ax = plt.subplots(figsize=(9, 10))
for y, (_, g) in enumerate(shown.iterrows()):
    color = BLUE if g["verdict"] == "Pricey rates higher" else GREY
    ax.plot([g["likely_low"], g["likely_high"]], [y, y], color=color, linewidth=2)
    ax.plot(g["rating_gap"], y, "o", color=color, markersize=8)
ax.axvline(0, color="#666666", linewidth=1)
ax.set_yticks(range(len(shown)), shown["product_type"])
ax.tick_params(axis="y", length=0)
ax.set_xlabel("Pricey rating minus Budget rating, in stars (line = likely range)")
ax.set_title(f"Paying more clearly goes with better ratings\nfor only {(gaps['verdict'] == 'Pricey rates higher').sum()} of {len(gaps)} product types (blue)",
             loc="left", fontweight="bold")
fig.savefig("charts/rating_gap_by_type.png", dpi=150, bbox_inches="tight")

tiers = products.groupby(["category", "price_tier"])["rating"].mean().unstack()
fig, axes = plt.subplots(1, 2, figsize=(9, 3.2), sharex=True)
for ax, category in zip(axes, ["Skincare", "Makeup"]):
    order = ["Pricey", "Mid", "Budget"]
    bars = ax.barh(order, tiers.loc[category, order], color=BLUE, height=0.55)
    ax.bar_label(bars, fmt="%.2f", padding=4)
    ax.set_xlim(0, 5)
    ax.set_title(category, loc="left", fontweight="bold")
    ax.tick_params(axis="y", length=0)
    ax.set_xlabel("Average rating out of 5")
fig.suptitle("Average ratings barely move as the price goes up", x=0.01, ha="left", fontweight="bold")
fig.tight_layout()
fig.savefig("charts/rating_by_price_tier.png", dpi=150, bbox_inches="tight")
