# How to update Courtside Kicks' stock (no coding)

## One-time setup (you do this once)
1. Open Google Sheets → File → Import → upload `stock-template.csv`.
2. Keep the first row exactly: `name, brand, price, sizes, photo, status, tag`
3. File → Share → **Publish to web** → choose the sheet → **Comma-separated values (.csv)** → Publish.
4. Copy the link it gives you and paste it into `sheetCsvUrl` at the top of `script.js`.
5. Set `isDraft: false` and confirm `payment` and `shipping` with tito.
6. Upload the folder to Vercel or Netlify (free).

## Every day (tito or you, from a phone)
- **New shoe:** add a row. `price` as a number, no ₱.
- **Sizes and pairs left:** write `size:pairs`, like `8:2, 8.5:1, 9:3`. The site shows "2 left", "Last pair!" and crosses out sizes at `:0`.
  (Plain `8, 9, 10` also works. Then it only shows the sizes, without counts.)
- **Sold a pair:** lower the number, e.g. `8:2` → `8:1`. **Update it after every sale**, or the site shows stock you don't have.
- **Size sold out:** change it to `:0`, e.g. `9:0`.
- **Whole shoe sold out:** set `status` to `sold out` (it moves to the end of the grid).
- **Photo:** upload it somewhere public (for example the shoe's Facebook post photo → "Copy image address"), and paste the link in `photo`.
- **Tag:** `New`, `Hot`, `Restock`, or leave empty.

Changes show on the website within a few minutes, without touching the code.
