# Admin page guide (admin.html)

The admin page lets the store owner add shoes, change stock and upload photos
from a phone. Everything saves to Supabase (project **courtside-kicks**,
Singapore region). The shop page (index.html) reads from it automatically.

## One-time setup (you, the developer)

1. **Put the site online** (Vercel). The admin page needs a real website address.
2. In Supabase → **Authentication → URL Configuration**, set **Site URL** to the
   Vercel address (e.g. `https://courtside-kicks.vercel.app`). This is where the
   "confirm your email" link sends people.
3. Tito opens `https://<your-site>/admin.html` → **First time? Create your account**
   → types **his own** email and password → confirms the email.
4. He logs in and sees "Almost there" with a code (his user ID). He sends you the code.
5. You approve him in Supabase → **SQL Editor**:
   ```sql
   insert into public.admins (user_id, note) values ('PASTE-THE-CODE-HERE', 'Tito');
   ```
6. He refreshes the page. Done. He's in.

Anyone else can create an account, but without step 5 they can't change anything.
The security rules are on the server, so hiding the page is not what protects it.

## Daily use (tito)

- **Add a shoe:** + Add shoe → drag or take a photo → name, brand, price → add sizes → Save.
- **Sold a pair:** tap the shoe → press **−** on that size → Save.
- **Restock:** tap the shoe → press **+** → Save.
- **Legit check / Customers tabs:** drag photos into the dashed box (several at once).
  Tap a photo to replace it. Titles and captions save when you tap outside the box.

- **Sale:** type a Sale price lower than the Price. Empty = no sale.
- **Pre-order:** Availability → Pre-order. Add a note like "Arrives in about 2 weeks".
- **Sizes:** type anything: 8.5, EU 44, 6Y.
- **Store info tab:** headline, top photo (change or remove), stickers ("74K followers"),
  phone, location, payment, shipping, social links, FAQ, and page sections
  (show/hide, rename, ↑ ↓ to reorder). Tap **Save store info** at the bottom.

Photos are shrunk automatically (big 1400px + small 480px for the shoe cards) so the shop stays fast.

## How it's built (for your portfolio)

| Part | What it does |
|---|---|
| `products` table | shoes: name, brand, price, sizes `[{"s":"8","q":2}]`, photo, status, tag |
| `gallery` table | legit-check (`kind = proof`) and customer (`kind = customer`) photos |
| `admins` table | who may edit |
| `photos` storage bucket | public to view; 5 MB max; JPG/PNG/WebP only |
| Row Level Security | everyone can read; only users in `admins` can insert/update/delete |
| `private.is_admin()` | helper used by the security rules; not reachable from the API |

## Free plan notes
- Free Supabase projects can be paused after a period of inactivity. Check the
  current rules on supabase.com/pricing. If it pauses, restore it from the dashboard;
  the shop shows the backup lists from `js/config.js` meanwhile.
