# Antique Lane: proposed site map and catalogue structure (draft v1)

Draft 2026-12-23. Builds on `reports/antique-lane-dataforseo-analysis.md`. Search volumes are Google Ads monthly averages from DataForSEO, pulled 2026-12-23 (Canada / Alberta).

***

## 1. The recommendation in one paragraph

Tag every item with the same set of attributes (category, country of origin, era, style, material, and maker when known). Shoppers can sort and filter by any of them on any page. But only give a **page of its own that Google indexes** to the attribute pages that have both search demand and enough stock to fill them. That way thousands of products produce a few hundred strong, well-stocked pages rather than tens of thousands of thin filter combinations. **Category is the backbone of the site.** Era/style and maker are the next most valuable. Country of origin works best as a filter everywhere and as an indexable page only where it is how people actually search (Persian rugs, Danish teak, Canadian pine, Chinese porcelain, French country).

***

## 2. What the search data says about each way of sorting

| Dimension | Examples (Canada / Alberta monthly searches) | Verdict |
|-|-|-|
| **Category** | antique mirrors 1,300 / 170; antique dresser 590 / 70; antique lamps 590 / 70; antique desk 480 / 50; antique chairs 480 / 50; antique clocks 480 / 70; antique bookcase 390 / 50 | **Main navigation and main indexable pages.** Demand is spread across dozens of categories, each a few hundred a month. Together they're the biggest pool. |
| **Era and style** | mid century modern furniture 6,600 / 880; art deco furniture 1,300 / 170; victorian furniture 720 / 50; art nouveau furniture 390 / 40; arts and crafts furniture 140; edwardian furniture 50 | **Second indexable dimension.** Mid century modern alone is the biggest single term in the whole catalogue. |
| **Maker / brand** | Royal Doulton 3,600 / 390; Blue Mountain Pottery 2,900 / 390; Royal Albert 1,300 / 140; Lladró 880 / 90; Pyrex (vintage) 880 / 110; Moorcroft 260; CorningWare (vintage) 480 | **High value where it exists.** Optional attribute; indexable page only once a maker has 6 to 8 pieces in stock. |
| **Material** | teak furniture 1,000 / 140; depression glass 1,300 / 170; antique brass 590 / 70; antique silver 170; mahogany antique furniture 70; pine antique furniture 40 | **Filter everywhere; index a handful** (teak, brass, depression glass, sterling silver). Some "materials" behave like categories. |
| **Country of origin** | persian rugs 8,100 / 880; canadian antiques 140; canadian antique furniture 140; chinese antiques 90; french antiques 70; danish teak furniture 70; french antique furniture 50; japanese antiques 50; english antique furniture 10; german antiques 10; american antique furniture 10 | **Filter everywhere; index selectively.** People rarely search "English antique furniture". Country matters inside certain categories (rugs, porcelain, teak, pine). |

**What this means for your two requested sorts:** both are built in as filters on every listing page, so shoppers can sort by either at any time. Category also drives the main menu and the bulk of the indexable pages. Country gets its own hub pages (good for browsing and for the story behind the stock) but only a short list of country pages are pushed for search.

***

## 3. The catalogue data model

Every item gets these fields. Use fixed pick lists (controlled vocabulary), not free text, so filters stay clean across thousands of listings.

| Field | Required? | Values (starter list) | Used for |
|-|-|-|-|
| **Category** (2 levels) | Yes | See section 4 tree | Main nav, URLs, breadcrumbs |
| **Country of origin** | Yes, or "Unknown" | Canada, England, Scotland, France, Germany, Netherlands, Belgium, Denmark, Sweden, Norway, Italy, Austria, United States, China, Japan, Persia/Iran, India, Other | Filter, country hubs |
| **Era / period** | Yes (best estimate) | Pre-1800, 1800 to 1849, 1850 to 1899, 1900 to 1919, 1920s, 1930s, 1940s, 1950s, 1960s, 1970s, 1980s and later | Filter, era pages |
| **Style** | Optional | Georgian, Victorian, Edwardian, Art Nouveau, Arts and Crafts / Mission, Art Deco, Mid Century Modern, French Country / Provincial, Louis XV / XVI, Primitive / Folk, Farmhouse, Industrial, Asian | Filter, style pages |
| **Material** | Yes (primary) | Oak, Walnut, Mahogany, Pine, Teak, Rosewood, Maple, Cast iron, Brass, Copper, Sterling silver, Silver plate, Porcelain, Pottery / stoneware, Glass, Crystal, Leather, Textile | Filter, a few indexable pages |
| **Maker / brand** | Only when known | Royal Doulton, Royal Albert, Lladró, Moorcroft, Blue Mountain Pottery, Pyrex, CorningWare, Singer, Gibbard, Krug... | Filter, maker pages at 6+ items |
| **Room** | Optional | Living, Dining, Bedroom, Office, Kitchen, Entry, Outdoor | Filter, shop-by-room hubs |
| **Price band** | Auto | Under $100, $100 to $250, $250 to $500, $500 to $1,000, $1,000 to $2,500, $2,500+ | Filter only (never indexed) |
| **Size** | Auto from dimensions | Small (ships easily), Medium, Large (freight / local delivery) | Filter only |
| **Condition** | Yes | Excellent, Very good, Good, As found / needs work | Filter only |
| **Fulfilment** | Yes | Ships Canada-wide, Local delivery Calgary, Local delivery Edmonton, Pickup at [LOCATION] | Filter, city pages pull from this |
| **Status** | Auto | Available, On hold, Sold | Controls sold-page handling (section 7) |
| **Colour** | Optional | Neutral set of about 12 | Filter only |

**Unknowns are fine.** "Unknown" or blank values simply don't show up under that filter. Unattributed pieces still sort by category, country, era and material, so no item is orphaned.

***

## 4. The site map

`[I]` = indexable page with its own copy and URL. `[F]` = filter state (shoppers can use it; Google doesn't index it). URLs are shown platform-neutral; Shopify equivalents are in section 9.

```
antiquelane.ca/
│
├── /shop/                                   [I] All antiques (new arrivals first)
├── /new-arrivals/                           [I] Last 30 days
│
├── CATEGORIES (main menu, the backbone)
│   ├── /furniture/                          [I]
│   │   ├── /furniture/dressers-chests/      [I]  antique dresser 590
│   │   ├── /furniture/sideboards-buffets/   [I]  antique sideboard 320
│   │   ├── /furniture/china-cabinets-hutches/ [I] antique hutch 260, china cabinet 210
│   │   ├── /furniture/armoires-wardrobes/   [I]  antique wardrobe 320, armoire 170
│   │   ├── /furniture/desks/                [I]  antique desk 480
│   │   ├── /furniture/bookcases/            [I]  antique bookcase 390
│   │   ├── /furniture/dining-tables/        [I]  antique dining table 260
│   │   ├── /furniture/coffee-end-tables/    [I]  coffee table 320, end table 170
│   │   ├── /furniture/chairs/               [I]  antique chairs 480, rocking chair 320
│   │   ├── /furniture/sofas-settees/        [I]  vintage sofa 390
│   │   ├── /furniture/benches-stools/       [I]
│   │   ├── /furniture/beds/                 [I]
│   │   ├── /furniture/vanities/             [I]  antique vanity 320
│   │   ├── /furniture/cabinets/             [I]  antique cabinet 260
│   │   └── /furniture/trunks-chests/        [I]  antique trunk 260
│   │
│   ├── /lighting/                           [I]  antique lamps 590
│   │   ├── /lighting/lamps/                 [I]
│   │   └── /lighting/chandeliers/           [I]  vintage chandelier 480
│   │
│   ├── /mirrors/                            [I]  antique mirrors 1,300
│   ├── /clocks/                             [I]  antique clocks 480
│   ├── /rugs/                               [I]  persian rugs 8,100
│   │   └── /rugs/persian/                   [I]  (country page that earns its place)
│   │
│   ├── /china-porcelain/                    [I]
│   │   ├── /china-porcelain/figurines/      [I]
│   │   ├── /china-porcelain/tea-sets/       [I]
│   │   └── /china-porcelain/dinnerware/     [I]
│   ├── /pottery/                            [I]
│   ├── /glassware/                          [I]  vintage glassware 390
│   │   └── /glassware/depression-glass/     [I]  depression glass 1,300
│   ├── /silver-metalware/                   [I]  antique brass 590, antique silver 170
│   ├── /kitchenware/                        [I]  vintage kitchen 320
│   ├── /jewellery/                          [I]  vintage jewelry 1,900, antique jewelry 880
│   ├── /art-prints-posters/                 [I]  vintage posters 880
│   ├── /books-maps/                         [I]  antique books 320
│   ├── /toys-dolls/                         [I]  antique dolls 320
│   ├── /radios-cameras-electronics/         [I]  antique radio 260
│   ├── /sewing-machines/                    [I]  antique sewing machine 390
│   ├── /tools-farm-primitives/              [I]  antique farm equipment 140
│   ├── /signs-advertising/                  [I]
│   └── /records/                            [I]  vintage records 320
│
├── ERA AND STYLE (/style/)
│   ├── /style/mid-century-modern/           [I]  6,600
│   │   └── /style/mid-century-modern/furniture/ [I] (only 2-level combo allowed, see rules)
│   ├── /style/art-deco/                     [I]  1,300
│   ├── /style/victorian/                    [I]  720
│   ├── /style/art-nouveau/                  [I]  390
│   ├── /style/arts-and-crafts-mission/      [I]  140 + 110
│   ├── /style/edwardian/                    [I]
│   ├── /style/french-country/               [I]
│   ├── /style/farmhouse-primitive/          [I]  farmhouse antiques 170 (70 in Alberta)
│   └── /era/1800s/ ... /era/1970s/          [F]  filter only (low search demand)
│
├── COUNTRY OF ORIGIN (/origin/)
│   ├── /origin/                             [I]  "Shop by country" hub (browse page)
│   ├── /origin/canada/                      [I]  canadian antiques 140; strong local story
│   ├── /origin/england/                     [I]  browse page, light copy
│   ├── /origin/france/                      [I]  french antiques 70
│   ├── /origin/denmark-scandinavia/         [I]  ties to teak and mid century
│   ├── /origin/china/ , /origin/japan/      [I]  chinese antiques 90, japanese 50
│   └── every other country                  [F]  filter only until stock justifies a page
│
├── MAKERS (/makers/)
│   ├── /makers/                             [I]  A to Z index of makers with stock
│   ├── /makers/royal-doulton/               [I]  3,600
│   ├── /makers/blue-mountain-pottery/       [I]  2,900 (Canadian maker)
│   ├── /makers/royal-albert/                [I]  1,300
│   ├── /makers/lladro/                      [I]  880
│   ├── /makers/pyrex/                       [I]  880
│   ├── /makers/corningware/                 [I]  480
│   ├── /makers/moorcroft/                   [I]  260
│   └── any maker with under 6 items         [F]  filter only, noindex
│
├── MATERIAL (/material/)
│   ├── /material/teak/                      [I]  teak furniture 1,000
│   ├── /material/brass/                     [I]
│   ├── /material/sterling-silver/           [I]
│   └── all other materials                  [F]
│
├── SHOP BY ROOM (/room/)                    [I]  6 hubs; mostly for browsing and linking
│
├── LOCAL PAGES
│   ├── /antiques-calgary/                   [I]
│   ├── /antiques-edmonton/                  [I]  (drafted)
│   ├── /antique-furniture-alberta/          [I]
│   ├── /vintage-furniture-calgary/          [I]
│   └── /antique-furniture-edmonton/         [I]
│
├── SELLING
│   ├── /sell-antiques/                      [I]  sell / consign
│   └── /estate-sales-calgary/               [I]  estate sales calgary 1,900
│
├── GUIDES (/guides/)
│   ├── /guides/alberta-antique-stores/      [I]  captures store-name searches
│   ├── /guides/antique-vs-vintage/          [I]
│   ├── /guides/identify-royal-doulton/      [I]  (one guide per top maker)
│   └── /guides/mid-century-furniture-makers/ [I]
│
├── PRODUCTS
│   └── /item/[short-descriptive-slug]-[sku]/ [I] while available (see section 7)
│
└── UTILITY: about, contact, delivery-and-pickup, returns, faq, privacy, terms [I]
```

***

## 5. Rules that stop the site turning into thousands of thin pages

1. **A facet page is indexable only if it has a reason and the stock to back it.** Reason = real search demand (as above) or a strong browsing role (country hubs, room hubs). Stock = at least 6 to 8 available items. If stock drops under that for 60 days, set it to noindex (don't delete it).
2. **At most one facet on top of a category.** `/style/mid-century-modern/furniture/` is fine. "Mid century, Danish, teak, sideboards under $500" is a filter state, never a page.
3. **Filters use URL parameters** (`?origin=france&era=1920s&price=250-500`). Every filtered URL gets a canonical tag pointing to the clean page it sits on, plus `noindex,follow`. Block crawling of sort orders and price ranges in robots.txt.
4. **Each indexable listing page gets 80 to 200 words of unique copy** at the top (what's in this collection, what to look for, delivery note) and a short FAQ at the bottom. No copy = no index.
5. **One home per product.** A Royal Doulton figurine shows up on the figurines page, the Royal Doulton maker page and the England country hub, but its URL is always `/item/...`. No category folders in product URLs, so products never get duplicated under several paths.
6. **Pagination:** plain `?page=2` links that crawlers can follow, each page self-canonical. No infinite scroll without paginated fallback links.

***

## 6. Navigation

- **Main menu:** Shop (mega menu by category), Style, Makers, Shop by Country, Sell, Local (Calgary / Edmonton).
- **On every listing page, filters in this order:** Category, Style, Era, Country of origin, Maker, Material, Price, Size, Condition, Fulfilment (ships / local delivery / pickup). Sort: Newest, Price low to high, Price high to low.
- **Breadcrumbs** follow the category tree: Home > Furniture > Dressers and Chests > [item].
- **Product pages link out by every attribute:** "More Victorian", "More from England", "More Royal Doulton", "More dressers". This is the internal linking that makes the facet pages rank.

***

## 7. Product pages at scale

- **URL:** `/item/victorian-oak-dresser-mirror-al1043/`. Short, descriptive, SKU at the end so slugs never collide.
- **Title template:** `[Era/Style] [Material] [Item] [Maker if known] | Antique Lane`, for example "Victorian Oak Dresser with Mirror | Antique Lane" or "Royal Doulton Figurine 'The Balloon Seller' HN583 | Antique Lane".
- **Description template:** written per piece, but the structure stays the same: what it is, age and origin and how we know, dimensions, condition notes, delivery options.
- **Schema:** Product with Offer (price CAD, availability, itemCondition UsedCondition), brand only when a maker is known, BreadcrumbList.
- **Sold items (the big one for a one-of-a-kind catalogue):**
  - Keep the page live for 90 days marked **Sold**, with "Similar pieces available" pulled from the same category and style. Remove it from the XML sitemap and mark the schema availability SoldOut.
  - After 90 days: if the page earned links or traffic, keep it as a permanent "sold archive" page (these build authority and rank for maker plus model searches). Otherwise 301 it to its closest category page.
  - Never let sold pages pile up as 404s.

***

## 8. XML sitemaps

Split so Google Search Console shows which part of the site is indexed:

- `sitemap-categories.xml` (category, style, maker, material, country, room pages that pass the index rules)
- `sitemap-products.xml` (available items only; split into files of 5,000 or fewer)
- `sitemap-local-guides.xml` (local, selling, guides, utility pages)

***

## 9. Platform notes

**Update 2026-12-23:** Antique Lane is a from-scratch build. `build-plan.md` recommends Shopify, with Cloudflare for DNS and media storage. How each platform affects the URLs above:

- **Shopify:** URLs are fixed to `/collections/[handle]` and `/products/[handle]`, with no nested folders. Every `[I]` page above becomes a collection (for example `/collections/mid-century-modern-furniture`). Filters come from Shopify Search & Discovery using product metafields for origin, era, style, material and maker. Shopify handles canonicals on filter URLs reasonably well. Maker and country pages are automated collections built on metafield conditions.
- **WooCommerce / WordPress:** the folder structure above works as shown. Use product categories for the tree, attributes for the facets, and a faceted filter plugin that sets noindex and canonicals on filter URLs.
- **Custom build:** the folder structure as shown, built with server-side rendered listing pages.

***

## 10. Rollout order

1. **Data first:** agree the pick lists in section 3 and back-tag the inventory (category, origin, era, material at minimum). This is the slowest step and everything depends on it.
2. **Launch:** categories, top 8 style pages, top 7 maker pages, country hub plus 6 country pages, local pages, sell page, product pages.
3. **Month 2 to 3:** Alberta antique stores guide, maker identification guides, room hubs.
4. **Ongoing:** check facet counts monthly; promote a filter to an indexable page when it passes the stock and demand rule; demote pages whose stock dries up.

***

## 11. Facts needed from Antique Lane

1. Platform (Shopify, WooCommerce, other)
2. Rough item count, and counts by category and by country if they're available
3. How items are currently recorded (spreadsheet, POS, inventory system) and which fields already exist
4. Roughly how many items sell per month (sets the sold-page workload)
5. Top makers in stock, and any maker or category you specialise in
6. Whether pieces are in one place or spread across booths or locations
