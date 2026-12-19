# Courtside Kicks — catalog website

**Live:** https://courtside-kicks.vercel.app · **Admin:** https://courtside-kicks.vercel.app/admin

A free shoe catalog for Courtside Kicks (Cabiao, Nueva Ecija). Customers pick a shoe and size,
then tap "Order on Messenger" with the message already written.

## Folders
```
index.html          the shop page (sections, in order)
admin.html          ★ the owner's admin page: add shoes, stock, drag-and-drop photos
css/styles.css      the design (colors and fonts at the top)
js/config.js        settings: store name, Messenger page, database keys, starting content
js/app.js           the shop logic (reads shoes, photos and store info from Supabase)
js/admin.js         the admin logic (login, editing, photo uploads)
css/admin.css       the admin design
assets/logo.jpg     the store logo (from the Facebook page)
assets/hero.jpg     the starting top photo (the owner can change or remove it)
docs/               ADMIN-GUIDE.md (start here), old Google Sheet guide, photo credits
```

## Everything is edited on the admin page
Shoes, prices, sales, pre-orders, sizes, photos, legit-check and customer photos,
headline, top photo, stickers, phone, payment, shipping, social links, FAQ,
and which sections show (with their titles and order). See `docs/ADMIN-GUIDE.md`.

The site starts empty: no sample shoes. Sections with nothing in them hide by themselves.

## Privacy
Blur the TIN and any home address on DTI/BIR photos. Ask customers before posting their photos.

## Go live
Upload the folder to Vercel (free), then follow the setup in `docs/ADMIN-GUIDE.md`.

## Built with
HTML, CSS and plain JavaScript · Supabase (database, login, photo storage, row-level security) · Vercel (hosting).
