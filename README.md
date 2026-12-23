# Is expensive skincare and makeup really better?

I compared the prices and customer ratings of **2,784 Sephora products** to see whether paying more gets you something people like more, then searched for cheaper products with similar ingredient lists.

**[See the interactive website](https://gamurrrrr.github.io/is-expensive-beauty-worth-it/)**

## What I found

1. **Pricey products are rated only slightly higher.** The gap is 0.10 stars in skincare and 0.13 in makeup, out of 5. If you pick one pricey and one budget product of the same type at random, the pricey one has the better rating about 61% of the time. A coin toss would be 50%.
2. **The middle price range is a sweet spot for skincare.** Mid-priced skincare averages 4.35 stars, and pricey skincare averages 4.32, at about twice the price ($97 against $50).
3. **Pricey clearly rates higher in only 4 of 29 product types:** foundation, lipstick, face serums and face cleansers. For things like sunscreen, face masks, setting powder and eyeliner, there was no clear difference.
4. **Close lookalikes are rare.** Only 21 of the 871 pricey products checked had one that was at least 40% cheaper with a similar ingredient list and a similar rating. Almost all were makeup.

![Average rating by price group](charts/rating_by_price_tier.png)

![Rating gap by product type](charts/rating_gap_by_type.png)

### Some of the closest lookalikes

| Pricey one | Cheaper one | Match score |
|---|---|---|
| Charlotte Tilbury Feline Flick Volume 2 eyeliner, $32, rated 3.11 | ONE/SIZE Point Made liquid eyeliner, $19, rated 4.22 | 94 |
| Charlotte Tilbury Darling eyeshadow palette, $60, rated 4.15 | Smashbox Cover Shot eye palette, $32, rated 4.36 | 81 |
| Laura Mercier Matte Radiance baked powder, $48, rated 4.58 | Sephora Collection Microsmooth baked powder, $20, rated 4.63 | 56 |

A score of 100 means the same ingredient list in the same order. Two random products of the same type from different brands usually score about 3.

## How it works, step by step

| Step | File | Tool | What it does, and why this tool |
|---|---|---|---|
| 1 | `1_clean_data.py` | Python | Removes gift sets, minis and products with under 30 reviews, then labels each product Budget, Mid or Pricey. Python keeps a written record of every cleaning step, so anyone can repeat it. |
| 2 | `2_questions.sql` | SQL | Asks the main questions, such as "what is the average rating in each price group?". SQL is made for asking questions of tables, and it is one of the most common business analyst tools. |
| 2 | `2_run_questions.py` | Python + SQLite | Sends those questions to a small free database and saves the answers. |
| 3 | `3_find_dupes.py` | Python | Compares 180,108 pairs of ingredient lists to find cheaper lookalikes. Comparing text like this is awkward in SQL. |
| 4 | `4_check_and_chart.py` | Python | Checks which differences could just be luck, and draws the charts. |
| 5 | `5_build_website.py` and `docs/` | HTML, CSS, JavaScript | The interactive website. The Python script copies the results into the `docs` folder, and GitHub Pages turns that folder into a website for free. |
| Extra | `tableau_guide.md` | Tableau Public | Shows how to build your own dashboard by dragging and dropping. |

Two choices matter most:

- **"Pricey" is judged within each product type.** $40 is a lot for a lip balm but cheap for a serum. So each product is only compared with its own kind.
- **Ingredients near the start of a list count more, and so do rare ones.** Lists run from most to least, and nearly everything contains water, so sharing water proves nothing.

## Run it yourself

You need [Python](https://www.python.org/downloads/). Then, in this folder, run these one at a time:

```
pip install -r requirements.txt
python 1_clean_data.py
python 2_run_questions.py
python 3_find_dupes.py
python 4_check_and_chart.py
python 5_build_website.py
```

The answers are saved in the `output` folder and open in Excel or Google Sheets.

## What this can't tell you

- **Ratings are opinions.** They show how happy buyers were, not whether a product works better. Someone who paid $100 may be harder to please, or keener to feel it was worth it.
- **The data is from around March 2023.** Prices and formulas may have changed since.
- **Similar lists are not identical products.** Brands don't publish exact amounts, and shades differ. Some lookalikes have no size listed.
- **The lookalike search is strict.** The same ingredient spelled two ways can hide a match, so there may be more than 21.

## Where the data comes from

[Sephora Products and Skincare Reviews](https://github.com/nadyinky/sephora-analysis) by nadyinky, MIT licence (see `data/DATA_LICENSE`).

The website also uses [D3](https://d3js.org) for the charts and the [Fraunces](https://github.com/undercasetype/Fraunces) font. Their licences are in `docs/vendor`.
