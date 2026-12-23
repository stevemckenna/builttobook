# Antique Lane: build plan (draft v1)

Draft 2026-12-23. Starting point: no website, no inventory count, inventory barely recorded, no sales history. Goal: one page per product, real photos, AI room scenes, AI video, and automatic publishing to the site, Google Shopping, YouTube and other channels.

Related: `site-map.md` (catalogue structure), `antiques-in-edmonton-page.md` (first local page), `../../reports/antique-lane-dataforseo-analysis.md` (search data).

***

## 1. Platform recommendation: Shopify, with Cloudflare for DNS and media

**Recommendation: build the store on Shopify, not WooCommerce.** For a one-person, from-scratch build where the big goal is publishing every item to many channels automatically, Shopify takes the most work off your plate:

- **The channels you want are built in.** Shopify's Google & YouTube app syncs products to Google Merchant Center (free listings and Shopping ads) and can connect a YouTube store. Facebook and Instagram, Pinterest and TikTok have official Shopify apps too. In WooCommerce, each of these is a plugin you install, update and troubleshoot.
- **No server to look after.** No hosting, PHP updates, plugin conflicts, security patches or backups. WooCommerce needs all of these, and a catalogue of thousands of items with lots of images puts real load on a WordPress database.
- **One-of-a-kind stock is simple.** Quantity 1 per item; it sells, it's marked sold everywhere at once.
- **Catalogue filters work out of the box.** Origin, era, style, material and maker become product metafields. Shopify's Search & Discovery app turns them into filters, and smart collections build the maker, style and country pages automatically from those fields.
- **A Google Sheet can drive it.** A scheduled import (Matrixify) or a small script using the Shopify Admin API turns sheet rows into products.

**The trade-off:** Shopify forces flat URLs (`/collections/mid-century-modern-furniture`, `/products/victorian-oak-dresser-al1043`) instead of the folders in `site-map.md`. That costs nothing in rankings. You also pay a monthly plan and, unless you use Shopify Payments, extra transaction fees. Check current plan pricing before committing; the Basic plan is enough to launch.

**Where Cloudflare fits:**
- **Domain and DNS:** register or move antiquelane.ca DNS to Cloudflare. Point the store at Shopify with the records Shopify gives you, and leave those records **DNS-only (grey cloud)**. Shopify already runs its own CDN, and proxying it through Cloudflare causes problems.
- **Media storage:** Cloudflare R2 for raw photos, AI scenes and video files (cheap storage, no download fees).
- **Automation:** Cloudflare Workers to run the jobs that connect the sheet, the image and video tools, and the store APIs, if you'd rather not run them on another automation service.

**If you'd still rather use WooCommerce:** run WordPress on a managed WooCommerce host (not Cloudflare Pages, which can't run WordPress), put Cloudflare in front as CDN, and use WP All Import to pull from the Google Sheet. A headless setup (WooCommerce backend, custom frontend on Cloudflare) gives the most control. It's also the most build and maintenance work, and it isn't worth it at launch with no inventory or sales history.

***

## 2. How it fits together

```
 Google Sheet (inventory: one row per item)
   │   photos dropped in a Drive or R2 folder named by SKU
   ▼
 Sync job (Matrixify schedule, or script / Worker on a timer)
   │   creates or updates products when Status = "Ready to list"
   ▼
 SHOPIFY (single source of truth once listed)
   │   products + metafields → smart collections, filters, product pages
   │
   ├──► Google Merchant Center ──► free listings, Shopping ads
   ├──► YouTube store (product tagging in videos)
   ├──► Facebook and Instagram Shop
   ├──► Pinterest (catalogue pins)
   └──► sold item → marked sold on every channel automatically

 Media pipeline (runs per item, with a human check before publishing)
   real photos ──► background clean-up ──► AI room scene ──► review ──► added to product
   real photos + scenes ──► templated video ──► review ──► YouTube upload (API, scheduled)
```

***

## 3. The inventory Google Sheet

Start here, because everything else depends on it. A template is in `inventory-sheet-template.csv` (columns) and `inventory-picklists.csv` (allowed values for the dropdowns).

**Rules for the sheet:**
- One row per item. SKU format: `AL` + a running number (`AL0001`). It never changes, even after the item sells.
- Use data-validation dropdowns from the picklists tab for category, country, era, style, material, condition and status. Free-text values break filters later.
- Record measurements in centimetres; the site can show inches as well.
- Unknown is a valid answer. A blank maker or "Unknown" country is better than a guess.
- Keep internal columns (cost, source, storage location) in the sheet only. The sync never sends them to the store.
- **Status drives everything:** `Intake` → `Photographed` → `Ready to list` → `Listed` → `Sold`. The sync only picks up rows marked `Ready to list`.

**A practical intake routine:** photograph and measure a batch (20 to 50 pieces), fill in rows the same day while the details are fresh, then move them to `Ready to list` in one go.

***

## 4. Photos, AI room scenes and AI video

### Real photos (required)
- 6 to 10 per item: front, both sides, back, top, underside or joinery, maker's marks, every flaw.
- Plain, light background, same spot and lighting every time. Include something that shows scale for small items.
- **The first image on every product and in every feed is a real photo of the actual piece.**

### AI room scenes (extra images)
- Use them as images 2 or 3 on the product page and on social, showing the piece in a styled room.
- **Human check before anything publishes.** Image models change details: wrong hardware, different wood colour, altered proportions, a dresser that suddenly has four drawers instead of three. For one-of-a-kind antiques, a scene that doesn't match the real piece means returns and complaints. Reject any scene that changes the piece itself.
- Label them on the page ("Styled room scene, digitally created. See photos 1 to 6 for the actual piece."). It's honest and protects against "not as pictured" disputes.
- **Google Shopping:** Merchant Center requires images that accurately show the product and has specific rules for AI-generated and edited images. Check the current policy before sending AI scenes in the feed. The safe default is to send only real photos to Google and use AI scenes on the site and social.

### AI video
- **Don't auto-upload one video per item to YouTube.** Thousands of near-identical, mass-produced videos are exactly what YouTube's spam and repetitive-content policies target. It can get the channel limited, which would also hurt the YouTube store connection.
- What works better, and can still be automated:
  - **Weekly "New this week" video** built from that week's listings (1 to 3 minutes), uploaded on a schedule via the YouTube Data API.
  - **Shorts for standout pieces** (a few a week, not every item).
  - **Category and maker roundups** ("10 mid century pieces under $500", "Royal Doulton figurines in stock").
  - **Per-item clips** (10 to 20 seconds) for the product page, Instagram and Facebook, where they help sales without spam risk.
- Same human check as the room scenes before anything goes out.

***

## 5. Channels

| Channel | How it connects | Notes for one-of-a-kind antiques |
|-|-|-|
| Google Shopping (free listings + ads) | Shopify Google & YouTube app → Merchant Center | Condition = used. No GTIN, so set "identifier exists" to no. Real photo first. Quantity 1. |
| YouTube | Same app (store connection) + Data API uploads | Store connection has channel eligibility rules; check them when the channel is set up. Start the channel early so it's ready. |
| Facebook and Instagram | Shopify Facebook & Instagram app | Catalogue syncs automatically; good fit for AI scenes and short clips. |
| Facebook Marketplace | Mostly manual for individual sellers | Big for antiques in Alberta (it ranked on all three Google searches in the report). Worth a manual weekly listing routine for larger furniture. |
| Pinterest | Shopify Pinterest app | Strong for home decor and room scenes. |
| Kijiji | Manual | Optional; local reach for furniture. |

***

## 6. Build order

**Phase 0: now (before any site work)**
1. Lock the picklists (`inventory-picklists.csv`) and build the Google Sheet from the template.
2. Set up a photo station; photograph and enter the first 50 to 100 items.
3. Secure accounts in the business's own name: domain on Cloudflare, Google Business Profile (only with a real address or pickup point), Google Merchant Center, YouTube channel, Meta Business, Pinterest business.

**Phase 1: launch the store (target: first 100 to 300 items live)**
1. Shopify store, theme, metafields for origin, era, style, material, maker, room.
2. Collections from `site-map.md`: categories first, then the top style and maker pages that have stock.
3. Sheet-to-Shopify sync.
4. Core pages: home, about, delivery and pickup, returns, sell your antiques, FAQ, the Calgary and Edmonton pages.
5. Google & YouTube app, Merchant Center feed live, Search Console and GA4.

**Phase 2: media automation (once listing is routine)**
1. Room scene pipeline with the review step.
2. Weekly new-arrivals video and Shorts, scheduled uploads.
3. Facebook, Instagram and Pinterest catalogues.

**Phase 3: grow (after 2 to 3 months of real data)**
1. Turn on Shopping ads using what actually sells.
2. Promote filters to indexable pages as stock builds (rules in `site-map.md`, section 5).
3. Guides: Alberta antique stores, maker identification.

***

## 7. Decisions needed

1. Shopify or WooCommerce (recommendation: Shopify).
2. Is there a physical location, booth or pickup point? This decides whether Google Business Profile and "near me" searches are possible.
3. Delivery and pickup policy for Calgary and Edmonton, and whether large pieces ship further.
4. Who does the human check on AI scenes and videos before they publish.
5. Whether Antique Lane wants to buy or consign stock from the public (affects the sell page and the sheet).
