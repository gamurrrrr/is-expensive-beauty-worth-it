# Build the Tableau dashboard

Tableau Public is the free version of Tableau. **Treat anything you publish with it as visible to everyone**, which is fine here because this is public product data.

You need the file `output/tableau_products.csv`. Each row is one product. Menu names can shift a little between versions.

## Get started

1. Make a free account at [public.tableau.com](https://public.tableau.com) and install Tableau Public, the desktop app.
2. Open it. Under **Connect**, click **Text file** and pick `tableau_products.csv`.
3. Click **Sheet 1** at the bottom. Your columns are now listed on the left. You make charts by dragging them.

## Chart 1: do pricier products rate higher?

1. Drag **Category**, then **Price Tier**, onto **Columns**.
2. Drag **Rating** onto **Rows**. It says SUM. Click it, then choose **Measure > Average**. A sum would just reward groups with more products.
3. Drag **Rating** onto **Label** as well, and set that to Average too.
4. If the tiers are out of order, drag their names so they read Budget, Mid, Pricey.

You should see skincare at about 4.22, 4.35 and 4.32, and makeup at about 4.11, 4.20 and 4.24. If your numbers match, you did it right.

## Chart 2: find the good cheap ones

1. Click the **New Worksheet** icon at the bottom.
2. Drag **Price Usd** onto **Columns** and **Rating** onto **Rows**.
3. Drag **Product Name** and **Brand Name** onto **Detail**. The one dot splits into one dot per product. If Tableau warns you about too many members, choose **Add all members**.
4. Drag **Product Type** onto **Filters**, tick **All**, and click OK. Then right-click it and choose **Show Filter**.

Good value is top left: high rating, low price.

## Put them together

1. Click **New Dashboard** at the bottom and drag both sheets in.
2. Choose **File > Save to Tableau Public**. You get a link you can put on a CV or LinkedIn.
