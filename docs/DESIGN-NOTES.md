# Design notes — Courtside Kicks

> **2026-12-21: layout changed to a simple online-store layout, black and white, at the owner's request:** black top bar, centered logo with a menu button and Messenger icon, brand buttons under the header (they filter the shoes), full-width black banner, Montserrat font with bold italic titles, plain product cards (name, brand, price; sizes show in the order popup), black footer.
>
> **Earlier the same day: switched to a simple black-and-white style at the owner's request** (white page, black text/buttons, no tilts or stickers, logo shown in grayscale, shoe photos stay in color). The notes below describe the earlier cream/brown/orange design; the old CSS is in git history.


Built from the store's own Facebook brand, not a template.

## Where the look comes from
- **Logo:** cream circle, chunky brown retro script, orange sneaker with flames.
- **Cover/photos:** loud colorways shot on holographic silver boxes, dark carpet, white tile.

## Tokens
| Name | Hex | Use |
|---|---|---|
| Cream | `#E8E1CB` | page background (the logo's background) |
| Paper | `#F4EFE0` | product label area, popups |
| Brown | `#3B230F` | text and dark sections (the logo's ink) |
| Brown soft | `#6B4526` | secondary text |
| Flame | `#E0601E` | buttons, prices on sale, the logo's shoe |
| Sun | `#F4A935` | small highlights (the logo's flames) |
| Holo | conic gradient | used ONCE: the hero photo frame, like his holographic boxes |

## Type
- **Lilita One** for headings: chunky and rounded, like a painted shop sign. Sentence case.
- **Archivo** for everything else; its condensed width is used for prices and sizes,
  like the label on the end of a shoebox.
- The script is the real logo image, never a font imitation.

## Layout ideas
- Hero: his own photo of a fan of colorways in a holographic frame, tilted like a photo
  taped to the shop wall. Logo + "Walang peke. Safe ka dito." on the left.
- Product cards end in a **shoebox label**: brand, name, price, and a size run where
  sold-out sizes are crossed out.
- Customer photos are pinned at slight angles, like a wall of claimed orders.
- Legit check sits on brown (the logo inverted) so it reads as the "serious" part.

## Avoided on purpose
All-caps labels above headings, "A · B · C" strings, arrows on buttons,
identical floating cards with grey shadows, one radius on everything.
