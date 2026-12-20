# MEMORY.md: Built To Book

Last updated: 2026-12-20

> **Auto-update instruction:** At the end of every conversation, update this file automatically with anything new: decisions made, progress, or things learned. No need to ask.

---

## November 2026 Update (read first)

This section is current as of 2026-11-02 and overrides older notes below where they conflict.

- **Offer pivot:** Built To Book now sells Meta and Google ads to home services and professional services owners in Canada and the USA. Tiers: Starter $1,200, Booked Growth $2,500, Market Dominator $4,500. A $600 downsell is used only on calls. The older four website packages below are superseded.
- **November bonus:** the first 5 clients who sign up in November (any tier) get 1 free edited video ad plus 1 hour of shooting ($500 value). Landing page: https://try.built2book.live/nov-promo/
- **Copy rules:** plain language, no em dashes, no hype, no guarantees, no made-up stats, no fake testimonials. Nothing goes to team or customers without Steve's approval.
- **Website:** built and hosted in GHL; domain built2book.live registered at Squarespace. The bare domain redirects to www.built2book.live, which is the live site. The GHL domain Default Page is now "Built To Book", so the root URL loads the main page. The old archive page is unpublished and redirected. Live pages: home, /privacy-policy, /terms-and-conditions.
- **Google setup:** Search Console verified and homepage indexed. Sitemap generated at https://www.built2book.live/sitemap.xml (Steve to submit in Search Console). Google Business Profile set up as a service-area business, category Marketing agency.
- **Tracking:** GA4 Measurement ID `G-ENPJ5VDVYP`, gtag.js installed in GHL website-level head code (applies to all GHL pages); tag detected 2026-11-02. Unbounce page still needs the tag if it stays in use.
- **Google Ads:** account 375-010-8592 (under steve@grndedagency.com), CAD, Mountain time, goal appointment leads. Ads point to the nov-promo landing page, not the Business Profile. First search campaign drafted and paused until conversion tracking on the booking thank-you page is live. Keyword list to finish after Keyword Planner results.
- **Cold email:** 50 Winnr.app mailboxes warming in Instantly. Going 100% lead magnet based; Steve is building the new lead magnet this week (replaces the free mockup as the cold email magnet). Then landing page, 4-email sequence and leads loaded in Instantly before Nov 15.
- **Local trade shows:** Millarville Christmas Market (Nov 5 to 8 and 12 to 15). Vendor sheet (303 vendors, 50-vendor priority list) and outreach kit are in the Built To Book Google Drive folder under "Local Trade Shows".
- **Ad creative:** AI-generated images allowed; Steve uses a custom Gemini avatar for truck scene ads. AI imagery stays illustrative, never presented as real client work.

---

## December 2026 Update

- **Grnded Search Intelligence (internal SEO/GEO platform):** Steve shared a clean-room build spec (Adaptify teardown, Grnded's own design). Claude built Phase 0 in `grnded-search/` on branch `claude/keen-archimedes-mez85u` (2026-12-20): Next.js app, Postgres migrations with RLS, two synthetic tenants, mock providers, job and budget primitives, CI workflow. 119 tests pass locally. Nothing deployed, no paid APIs, no real sites crawled. This is a Grnded internal tool, separate from the Built To Book brand.
- **Open decisions for Steve (from `grnded-search/docs/backlog.md`):** move to its own private repo or keep in this repo; approve a DataForSEO account ($50 top-up, $5 spike cap) or stay on mocks; first real audit target (spec default: Grnded's own site); Grnded brand colors and fonts for the workspace; Trigger.dev vs a simple Postgres queue.

---

## Active Projects

| Project | Status | Notes |
|---|---|---|
| Rebrand: Grnded Agency to Built To Book | In progress | Visual identity v1.0 done (September 2026) and added to the project. Package document still carries the old Grnded name and needs a rebrand pass. Trademark and domain clearance still to do before paid promotion or printing. |
| Homepage website | GHL page live with mockup hero and chat widget; Unbounce variants staged, not republished | Built from the Miro wireframes as Variant B on the Unbounce "Home Page" (client "Steve McKenna"). MCP-managed, so it cannot be edited in the Unbounce builder; changes go through Claude. 2026-09-29 staged edits: CompanyCam line in the hero and widget in the Lead System launch includes; launch guarantee block; October bonus banner above the packages; founder band with Steve's headshot and "Built in Calgary by Steve McKenna" (no phone number). 2026-10-01: ChatGPT uploaded `bw-plumbing-home-desktop.png` and `bw-plumbing-home-mobile.png` to GHL Media Storage, published them in the GHL homepage hero at https://www.built2book.live/built-to-book, and staged the same hero mockup treatment in Unbounce variants B, C and E. 2026-10-01: ChatGPT created and turned on GHL chat widget `Built To Book Website Chat` (id `6abe848ed2e8beb1e4c344d9`) at the GHL site level; verified on `https://www.built2book.live/homepage` and `https://www.built2book.live/built-to-book`; proof screenshot saved at `docs/btb-chat-widget-proof.png`. 2026-10-01: ChatGPT removed the green "Desktop and mobile concept preview" overlay from the GHL hero mockup custom code, published the GHL page, and verified the live page has no `mock-label`; proof screenshot saved at `docs/btb-ghl-hero-no-label-proof.png`. 2026-10-01: ChatGPT checked Unbounce variants A, B, C, D and E. Variants B, C and E had the green mockup label in staged custom HTML, so a staged CSS hide rule was added and saved in each. A had no custom HTML mockup placeholder; D had no `mock-label`. Staged previews for all five variants verified with no `mock-label` rendering. Unbounce still needs Republish before public visitors see the staged hero and label changes. Details in `docs/btb-homepage-build.md`. Still needs credentials, reviews, service area, Privacy and Terms pages. This page is the destination for all traffic (the free mockup). |
| BW Plumbing mockup | Published in Framer | Framer project `cPcDdpkmdJDwYeEL9JeU`. Live URL: https://bw-plumbing-concept.framer.website. Desktop and mobile use the same responsive URL; open it on desktop or phone for the matching breakpoint. PNG exports also exist at `bw-plumbing-home-desktop.png` and `bw-plumbing-home-mobile.png` in the repo root. |
| 7 Star Tiles & Renovations mockup | Published in Framer 2026-10-01 | ChatGPT remixed the BW Plumbing Framer project into new Framer project `AW1dXAxGE1RBRFa6Vhzx` and built a one-page mockup for 7 Star Tiles & Renovations. Published URL: https://jovial-illustrations-624112.framer.app. Temporary identity: warm-stone square tile mark with `7` and a star, graphite and stone palette, Mattone display type. Public proof used: phone `(403) 797-0341`, Calgary location, tile/kitchen/bath/flooring/basement services, 27 years from HomeStars profile copy, BBB A+ profile, two HomeStars review excerpts. Steve said Google shows 61 reviews, used as a mockup proof point but still needs screenshot or approved Google excerpts before sending. Notes saved in `docs/7-star-tiles-mockup-notes.md`. Steve confirmed future Framer mockups should be shared as published Framer website URLs, not screenshot-only links, and should always include both desktop and mobile versions. Attempted API deployment to `7-star-mockup.framer.website`; Framer rejected it because that hostname is not configured on the project. Steve sent the mockup email from `info@built2book.live` to `7star.tiles.renovation@gmail.com` at 11:56 AM on 2026-10-01; first Gmail check found no bounce or delivery failure notice. |
| Package sheet (4 tiers) | Live, needs rebrand | Source in `docs/grnded-website-ghl-packages.md` (synced from Notion, last edited 2026-09-26). 2026-09-29 local edit: CompanyCam widget included in every package with a website; Now Hiring page listed as an unpriced add-on. Notion source not yet updated with these; Steve also wants Lead System, not Online Starter, labeled "Most Popular". October Fast-Action Bonus is running. |
| CRM campaigns (GHL) | Pipeline created; calendar still draft | To build for the Lead System and Local Authority workflows in the Built To Book sub-account (location id ZGV8zr7m63uEb6IPhTSZ). 2026-09-29: sub-account had no pipelines, calendars or workflows. Claude created the "15-Minute Call" calendar (draft). 2026-10-01: ChatGPT created the GHL pipeline `Built To Book Sales` with nine stages from `docs/btb-mvf-map.md`: New lead, Contacted, Mockup requested, Mockup sent, Call booked, Offer sent, Won, Lost, Nurture. 2026-10-01: Claude web's existing custom `GHL` connector is connected to HighLevel's Claude-specific OAuth endpoint and passed a read-only `list_locations` smoke test; Built To Book appeared with location id `ZGV8zr7m63uEb6IPhTSZ`. 2026-10-01: ChatGPT checked HighLevel SMS Compliance docs after Steve asked to remove the opt-out line from first texts. HighLevel says first outbound SMS in any conversation still includes sender identification and opt-out language, even when periodic opt-out insertion is disabled. |
| GHL mockup request form | Embedded on the live page | Claude cannot create GHL forms (no API endpoint). The live page embeds GHL form UeaJ18kaNNqe9LyQkGOW ("Built 2 Book Homepage Form"). Not yet verified: that a test submission creates a contact and fires the notification. |
| Social media content plan | Launching now | Foundations: `docs/btb-niche-profile.md`, `docs/btb-offer-worksheet.md`, `docs/btb-brand-of-you.md`, `docs/btb-positioning.md`, `docs/btb-branding-checklist.md`; plan and first draft posts in `docs/btb-launch-and-content-plan.md` (all 2026-09-29). Steve is starting promotion now. Instagram bio options and a Facebook intro, About checklist and pinned first post were given 2026-09-29. Steve owes his core stories; Claude then drafts the reintroduction post and the first weeks of posts. |
| Offer work | Worksheet done, in review | `docs/btb-offer-worksheet.md`: ten pains, ten solutions, fears, 10x ideas, four core and four logistical pillars, milestone map. Four-package ladder kept. Hiring add-on still to spec and price. |
| Brand of you | Worksheet done, in review | `docs/btb-brand-of-you.md`: philosophy, world, storylines, enemies, mechanism. Steve is the face; family stays out of content; origin story set in the scaling years at the epoxy and countertop companies. |
| Positioning | Worksheet done, in review | `docs/btb-positioning.md`: alternatives, three capabilities, value themes and evidence, best-fit client, market category. |
| Branding checklist | Done, with gaps | `docs/btb-branding-checklist.md`: checklist status, handles, Canva kit, social templates, on-camera look. |
| Offer document | Draft written, needs Steve's inputs | `docs/btb-offer-doc-draft.md`: two versions (A without investment, B with). Steve pastes into Breezedoc (Claude has no Breezedoc connection). Placeholders remain for proof, weekly time needed, support wording, hiring add-on and legal ownership wording. Add the CompanyCam widget to the inclusions. |
| Launch and content plan | Draft written, in review | `docs/btb-launch-and-content-plan.md`: launch sequence, lead-efficiency math, core premise, seven content types, October weekly themes, daily cadence, first draft posts. |
| Minimum viable funnel (MVF) | Mapped; pipeline created; calendar still draft | `docs/btb-mvf-map.md`: napkin flow, asset choices, nine pipeline stages, automations, lead-efficiency table, starter DM scripts, build order. Calendar "15-Minute Call" created as a draft (id fjaJhONk04j50Re5YIoT; inactive, no host or availability set). Steve must add himself as host, set availability and activate it. GHL pipeline `Built To Book Sales` now exists. Workflows and welcome sequence not built. |
| Conversion ecosystem | Plan written, nothing built | `docs/btb-conversion-ecosystem.md` (updated 2026-09-29): profile as landing page, request page (today the live homepage with the GHL form; single-purpose page optional after two weeks of data), confirmation page with call offer, five-email welcome sequence in GHL, regular offer emails, DMs, tracking, cold-email compliance check, build order. |
| Daily actions | Draft written, targets to confirm | `docs/btb-daily-actions.md` (2026-09-29): about one hour a day, ten actions, reach-out channel rules, KPI table, weekly rhythm. Numbers are proposed starting targets until Steve confirms. |
| Outreach acceleration | Working plan added 2026-10-01 | `docs/btb-outreach-acceleration-plan.md`: Steve has early call traction and may close first sale by October 2, 2026. New short sprint target is 10 clients as quickly as possible, ideally by the end of next week. Recommendation: keep the free mockup for no-website prospects, and test a "Job Leak Check" for businesses with weak websites. Tool options reviewed: Atlas Prospect, BuildAtlas.ai, Semrush Local, Scrap.io or Outscraper, Clay, Local Falcon and GHL. |
| Lead magnets | Decided: the mockup is the magnet | `docs/btb-lead-magnets.md` (updated 2026-09-29): the free website mockup is the first and only magnet for now; all traffic goes to it. Optional video audit as a bonus. Self-serve guides parked; grid kept for later. |
| Golden interview questions | Added 2026-09-30 | `docs/btb-golden-interview-questions.md`: nine customer interview questions from Steve's business coach, with an interview log. Used to write Variant E of the homepage in owners' own words. |
| Shared repo (Claude and ChatGPT) | Synced to GitHub 2026-10-02 | Docs moved from the Claude Project into this GitHub repo so both assistants work from one copy. Shared rules in `AGENTS.md`. The Visual Identity Guide PDF is present locally in `assets/`. 2026-10-02: ChatGPT added remote `origin` (`https://github.com/stevemckenna/builttobook.git`), committed the local project sync as `5661dfc` ("Sync Built To Book project files"), and Steve completed the GitHub push. GitHub `main` verified at `a9903ff`, with repo files visible through the GitHub connector. Local `git fetch` hit invalid Google Drive `desktop.ini` files under `.git/refs`; remove those metadata files if fetch reports `bad object refs/.../desktop.ini`. |

### Archived

*(Move completed projects here rather than deleting them.)*

- Visual identity system v1.0 created (2026-09-29).

---

## Core Memory

- **Business:** Built To Book is a sub-brand of Grnded Agency. Owner: Steve McKenna, Calgary. Sells websites, Google Business Profile setup and GHL CRM/follow-up systems to established local contractors and home-service businesses.
- **Rebrand decision:** This project moved from running under Grnded Agency to the Built To Book sub-brand (2026-09-29). Client-facing material uses Built To Book; Grnded remains the parent.
- **Promise:** Websites built to win the next job.
- **Pillars:** Capable, Direct, Dependable.
- **Voice:** Specific, useful, candid, confident, local. Avoid disruptive, cutting-edge, leverage, funnel hacking, AI-powered. Never use the word "funnel" in client-facing copy.
- **Visual identity:** Jobsite Ink #151A18, Blueprint Blue #2E6171, Signal Green #C7F36B (CTA and booked state only), Safety Orange #F26B38 (rare), Concrete White #F4F3ED. Arial Black display, Arial body. Logo is a block-built B plus a booking checkmark. Full rules in the Visual Identity Guide.
- **Packages:**
  - Google Ready: $297 setup + $147/mo
  - Online Starter: $597 + $197/mo
  - Lead System (the most popular package, per Steve 2026-09-29): $997 + $297/mo
  - Local Authority: $1,997 + $497/mo
  - Initial payment = setup + first month. Month to month, 30 days' cancellation notice.
- **CompanyCam widget (Steve, 2026-09-29):** Included in every package that has a website (Online Starter, Lead System, Local Authority). The client uses their own CompanyCam account; the widget displays their photos. Idea came from Steve's calls with operators, who liked the detailed how-it-works ideas. Google Ready has no website, so it is excluded.
- **Now Hiring page (Steve, 2026-09-29):** Stays an add-on, not included. Still not scoped or priced; do not quote a price. Not shown on the homepage.
- **Promotion:** October Fast-Action Bonus for the first five sign-ups in October: $100 in text and call credits plus a Google review QR plaque or vehicle decal. On the homepage as a banner above the packages, with "Ends October 31". No remaining-spots count unless Steve tracks it accurately.
- **Launch guarantee:** On-time launch only: if the agreed launch date is missed, the first month of management is free; the date counts from receipt of all required materials (seven business days for Online Starter). Design revised until approved, within the package's pages and features. No results guarantee.
- **Website plan:** One continuous homepage. Order now: Hero, trades strip, founder band, Lead System + Local Authority (bonus banner, guarantee), Outcomes, CRM + Automations, Process, FAQ, form. Primary goal is Request a free mockup. Mobile first, persistent CTA.
- **Founder band (Steve, 2026-09-29):** Steve's headshot (real photo) with "Built in Calgary by Steve McKenna" on the homepage. No phone number for now; the mockup form stays the one action.
- **Website launch platform:** Unbounce. Live URL: https://try.built2book.live/home (domain built2book.live, subdomain "try"). Page: Unbounce client "Steve McKenna" (client id 5678976), page "Home Page", uuid 4d5a0fe5-9c01-4978-be67-eef8056e3503. Variant A is the original blank builder page; Variant B (id 326592200) is the Built To Book build, noindex. Unbounce edits are staged until publish_page is run, which needs Steve's OK.
- **GHL sub-account for the brand:** "Built To Book", location id ZGV8zr7m63uEb6IPhTSZ, timezone America/Edmonton, dashboard at https://app.grndedagency.com/v2/location/ZGV8zr7m63uEb6IPhTSZ/dashboard. 2026-10-01 connection audit: Claude's old global `highlevel` private-token MCP was scoped to another location (`jryl6eycjlzYpcMBOkCb`) and returned `403 Forbidden` when pointed at Built To Book. The repo and Claude global config now include `leadconnector` at `https://services.leadconnectorhq.com/mcp/anthropic/v2`. Claude web has an existing custom connector named `GHL` at the same endpoint; it is connected and passed a read-only `list_locations` smoke test, including Built To Book.
- **Tracking plan:** Form start and completion, CRM contact created, first response, booked call.
- **Tools connected (Claude):** GHL should use the `leadconnector` MCP for Built To Book in Claude Code and the existing custom `GHL` connector in Claude web. The custom `GHL` connector is connected and can see Built To Book; always pass location id `ZGV8zr7m63uEb6IPhTSZ` explicitly. The old global `highlevel` token MCP should not be used for Built To Book unless reauthorized to this location. Google Sheets should use the repo `sheets` MCP in `.mcp.json`; on 2026-10-01 the local server at `C:\Users\SteveMcKenna\.gsheets-mcp\start-mcp-sheets.mjs` started successfully, exposed nine tools and returned authorized from `auth-status`. Claude web still shows Google Sheets as a separate team connector from Google Drive, and it was not connected as of 2026-10-01. Other connected tools noted earlier: Unbounce (MCP-built pages cannot be edited in the Unbounce builder), Miro, Canva, Kit, Gmail, Google Drive and Calendar, Notion, Meta Ads, Apollo, Clay, Scrap.io, Expandi, Tella, Score App. Steve uses Breezedoc for signable documents; Claude has no Breezedoc connection. ChatGPT's tool access may differ; check before assuming it can act in any of these systems.
- **GHL limits:** The GHL API cannot create or edit forms, and has no pipeline-creation operation. Forms and pipelines are built by hand in GHL; the assistant supplies the spec and Custom CSS (follow the ghl-form-styling rules: no html/body prefixes, no variables, color paired with opacity 1). Calendars can be created through the API. Ask Steve before any write in GHL.
- **GHL SMS compliance:** HighLevel's SMS Compliance settings can control periodic opt-out insertion, but the first outbound SMS in any conversation still includes sender identification and opt-out language. Do not promise to remove this from first texts. If a workflow/template has its own duplicate opt-out line, that line can be removed from the template while leaving HighLevel's required first-message compliance intact.
- **Email deliverability (2026-10-01):** A test sent from the Built To Book Gmail account landed in spam. DNS check showed Google MX records, SPF (`v=spf1 include:_spf.google.com ~all`) and Google DKIM present. ChatGPT changed the Gmail signature for `info@built2book.live` to a simple formatted text block with no image or tracking pixel, added DMARC at `_dmarc.built2book.live` (`v=DMARC1; p=none; pct=100`), added the Postmaster Tools verification TXT record, and verified `built2book.live` in Google Postmaster Tools. Postmaster status is "Not enough data," expected until the domain sends enough mail. A 2026-10-01 11:56 AM prospect send to `7star.tiles.renovation@gmail.com` showed in Sent Mail with no bounce or delivery failure notice after the first check. Keep early outreach simple while reputation builds.
- **Working preference:** No em-dashes or double dashes in any output.
- **Environment note:** Claude's cloud workspace cannot reach Unbounce's file-upload host (blocked by org egress policy), so HTML goes to Unbounce via the inline upload tool instead of curl. The inline tool takes text only, so small images go in as base64 data URIs inside the HTML.
- **Unbounce access note (2026-10-01):** Claude has an Unbounce plugin cache entry for `https://mcp.unbounce.com/mcp`. ChatGPT added the same Unbounce MCP server to Codex with `codex mcp add unbounce --url https://mcp.unbounce.com/mcp`; OAuth completed successfully, and `codex mcp list` now shows `unbounce` enabled with OAuth. ChatGPT also added `unbounce` to the repo `.mcp.json`. The running Codex chat did not hot-load the new tools, so open a new Codex session or restart the app before expecting Unbounce MCP tools to appear in the active tool list.
- **Niche (2026-09-29):** Any established local home-service business is viable; no trade is excluded (roofing, HVAC, plumbing, electrical, remodel, concrete, landscaping, permanent lighting, epoxy garage coatings, countertop fabricators, flooring retailers and more). Narrow to specific trades at the campaign level later. Both owner-operators (1 to 10 crew) and firms with 10+ staff. Full profile in `docs/btb-niche-profile.md`.
- **Three content lenses (Steve, 2026-09-29):** (1) win better jobs; (2) attract better talent, since marketing is a real hiring advantage; (3) CRM and follow-up that improve customer service while taking manual work off the owner. Owners often work 24/7, so content must reassure them that better systems do their customers a favor as well as themselves.
- **Steve's proof story:** He built a garage epoxy flooring brand and a countertop fabricator into large multi-figure businesses. Content angle: "this is how I did it and it worked," plus what he has learned as a full-time marketer. He does not want specific numbers stated; get his approval on exact wording before using any figure.
- **Social plan decisions:** Platforms first are Facebook, Instagram, YouTube Shorts and TikTok. On camera is a mix of Steve talking head and screen-based content. The training videos that inspired the niche, offer, brand, positioning, branding, offer-document, launch, content, MVF, conversion-ecosystem, daily-actions and lead-magnet exercises are private reference only: no quotes, no name-dropping.
- **Offer principle (2026-09-29):** Lead with the pain, not the solution. No single lead pain is chosen; missed calls and slow follow-up, website worse than the work, not showing on Google, and owner tied to the phone 24/7 are all to be tested and rotated. Full worksheet in `docs/btb-offer-worksheet.md`.
- **Ten-times ideas (2026-09-29):** On-site photo and video shoot, done-for-you recruiting ads, monthly owner strategy session, and an automated voice receptionist that answers every call (Steve specified AI, not human; client copy should say what it does and avoid the phrase "AI-powered").
- **Package ladder (2026-09-29):** Keep the four packages as the milestone map. No new entry tier or premium tier for now.
- **Prepay option (2026-09-29):** Not offered. A three-month prepay would conflict with the month-to-month, no-minimum, no-prepay-discount decision. Steve can revisit if cash flow becomes a priority.
- **Brand of you (2026-09-29):** Steve is the face of the brand. Family stays out of content entirely (no names, nicknames or characters). Origin story is set in the scaling years at the epoxy and countertop companies. Named enemies are practices, never people or companies: agencies that overpromise and lock you in; template sites that hide great work; chasing every lead by hand; agencies that do not understand the details of running a trades company. Full sheet in `docs/btb-brand-of-you.md`. Mechanism name, side quest, identity label and the vehicle, internal and external stories are still open.
- **Positioning (2026-09-29):** Alternatives prospects choose instead: DIY builders, a local freelancer or relative, big home-service marketing agencies. Owners just starting their own company, and owners with a poor website, are good moments to engage. Three distinct capabilities: free mockup before paying; site plus follow-up as one system; operator who has run trade businesses. Best-fit client: owners who lose leads while on the job. Market category: "marketing partner for trades." No client case studies yet; never invent proof. Full sheet in `docs/btb-positioning.md`. Do not watch or name competitors after setting positioning.
- **Social handles (2026-09-29):** Facebook page (https://www.facebook.com/profile.php?id=61594674162361) and Instagram (https://www.instagram.com/built.tobook/) are secured. YouTube and TikTok are still to be claimed. Instagram bio (recommended): "Websites and follow-up built for trades. By someone who's run trade companies. Free website mockup below." Trademark and domain clearance must finish before any paid promotion or printing.
- **Brand assets (2026-09-29):** Final logo files are ready. No Built To Book brand kit exists in Canva yet; Claude cannot create kits, so Steve builds it (logo, five colors, Arial Black and Arial). Profile images: the mark on brand pages, Steve's headshot on personal profiles and the homepage founder band.
- **On camera (2026-09-29):** Steve films mainly in the office and will try AI-generated jobsite imagery. Guardrail: AI imagery is atmosphere only, never presented as a real client project or proof; label it illustrative where it could be mistaken for real; swap in real photos of real work as soon as available.
- **Offer document (2026-09-29):** Two versions: A (no investment, for colder contacts) and B (with investment, for warm contacts). Terms stay month to month; no minimum commitment or prepay discount. Scarcity is the October Fast-Action Bonus only (first five sign-ups); only show remaining spots if the count is accurate. Guarantee is on-time launch only, never a results guarantee. Steve uses Breezedoc for signable documents. Draft in `docs/btb-offer-doc-draft.md`.
- **Launch and content (2026-09-29):** Steve is starting promotion now and says there are no major blockers he cannot overcome immediately. Core premise to repeat: "built by an operator" (the website and follow-up system built by someone who has run trades companies). Client goal: five new clients a month. Cadence: daily short video (filmed mainly in the office, repurposed to Facebook Reels, Instagram Reels, YouTube Shorts and TikTok) plus a few text posts a week. Launch opens with a value-trade call (15-minute call with a trades owner) and a power-offer post. Full plan in `docs/btb-launch-and-content-plan.md`.
- **Minimum viable funnel (2026-09-29):** Napkin flow: new lead, lead tracked, contacted, offer made, then pitch, punt or persevere. The free mockup is the lead magnet; a 15-minute call is the sales mechanism; no video sales letter for now. DMs and follow-up run from Facebook and Instagram first while video is repurposed to all four platforms. Nine pipeline stages drafted; automations and starter DM scripts in `docs/btb-mvf-map.md`. Steve approved creating the calendar in GHL (2026-09-29); the "15-Minute Call" calendar exists as an inactive draft.
- **Conversion ecosystem (2026-09-29):** The free mockup is the offer, with an optional personal video audit (reply "got it") as a bonus. Email runs in GoHighLevel (not Kit). Entry offer after the sequence is the Google Ready package. Outreach is warm contacts plus targeted cold email, with a compliance check (CASL consent, identification, unsubscribe, targeted B2B only) before any cold email. Five-email welcome sequence, then two to three offer emails a week. The confirmation page is a line-in-the-sand offer and is expected to book few calls. Optimize for sales, not requests. Story emails use Steve's own true experience; never invent case studies or drama. The trainer's week-one numbers are not benchmarks for Built To Book. Full plan in `docs/btb-conversion-ecosystem.md`.
- **Daily actions (2026-09-29):** Fixed daily hour of sales and content actions, done before other work. Proposed targets: 10 to 15 reach-outs, 5 to 10 follow-ups, 10 to 20 comments (start lower, build up over two weeks). Reach-outs are warm DMs, value-trade invitations and local owner conversations; no bulk cold DMs on new Facebook and Instagram accounts; targeted cold email only after the compliance check. Offer emails stay at two to three a week rather than daily until the list warms up. Full plan in `docs/btb-daily-actions.md`.
- **Outreach acceleration (2026-10-01):** Steve reported initial success making calls and expects a possible first sale by October 2, 2026. Current target is 10 clients as quickly as possible, ideally by the end of next week. Weak-website prospects need a different opener than no-website prospects. Recommendation: use "Job Leak Check" as the weak-website offer, focused on Google visibility, proof, fast contact, follow-up and best-job fit. Keep Lead System as the main close and Local Authority as the upsell when Google visibility, service pages and reviews are the main gap. Full plan in `docs/btb-outreach-acceleration-plan.md`.
- **Lead magnets (Steve, 2026-09-29):** The first lead magnet is the free website mockup, and all traffic is driven to it. Use a tracked link per source. Protect Steve's time with a fit check (established business, real work to show, decision maker) and a daily cap on mockups. Self-serve guides are parked. Full plan in `docs/btb-lead-magnets.md`.
- **Business coaching (2026-09-30):** Steve started coaching with Michelle Nedelec on 2026-09-30. Her golden interview questions are in `docs/btb-golden-interview-questions.md` (private reference; do not name the source in public content). Plan: interview about 8 trades owners, reuse their exact words for headlines. Homepage Variant E ("Interview Voice") was drafted from Steve's own answers.
- **Homepage variants (2026-09-30):** Variant B is the champion (staged edits unpublished). Variant C (Contractor Growth Audit, Steve-supplied copy) and Variant E (Interview Voice) are staged challengers at 0% traffic, not published. Variant C differs from earlier decisions (Tier 3 Market Dominance, Local Authority labeled most popular, a 60-day results guarantee, unsourced stats); Steve must confirm before it goes live. See `docs/btb-homepage-build.md`.

---

## Open Items

- Publish the staged homepage edits (needs Steve's OK), then check desktop and mobile, especially the headshot and the guarantee and bonus wording. Confirm "Ends October 31" is right.
- Rewrite the package document under the Built To Book name (title, "hosted and managed by," ownership wording). Ask Steve whether legal and billing wording should keep "Grnded Agency." Update the Notion source with the CompanyCam decision and move the "Most Popular" label from Online Starter to Lead System.
- Complete trademark and domain clearance for Built To Book before paid promotion or printing.
- Confirm Stripe checkout naming and GHL sub-account branding for the new name. The live landing page uses the domain built2book.live.
- Verify authentication in Gmail message headers after the next test send, monitor Google Postmaster Tools as data appears, and keep early outreach simple while the domain builds reputation.
- Test one approved harmless GHL write through Claude web's `GHL` connector before building workflows or uploading assets. Read access passed on 2026-10-01.
- Connect the Claude web Google Sheets connector for the team, then test a harmless read before write work. Repo-local Claude Code Sheets MCP access already tests as authorized.
- Test the live mockup form end to end: submit a test entry and confirm a contact is created in the Built To Book sub-account and the notification fires. This matters more now that all traffic goes to it.
- Test the live GHL chat widget end to end: send a test visitor chat, confirm it creates or attaches to the right contact, confirm notifications arrive where Steve wants them, and refine chat routing if needed.
- Republish the Unbounce homepage when Steve wants the staged B, C and E hero mockup changes live at https://try.built2book.live/home. GHL is already published with the BW Plumbing desktop and mobile mockup screenshots in the hero and no green overlay badge. Unbounce staged previews A, B, C, D and E now show no green mockup label.
- Add credentials, reviews, service area, Privacy and Terms pages.
- Steve to correct the Draft items in the niche, offer, brand-of-you, positioning, branding, launch and MVF sheets, set the minimum client fit, and approve wording for the epoxy and countertop results.
- Spec and price the hiring add-on (Now Hiring page); decide whether any 10x ideas become real add-ons; decide whether a free audit or scorecard is worth building; set the headline-pain rotation schedule.
- CompanyCam widget: confirm how it will be built and connected (embed or integration), what the client must set up, and add it to the offer document.
- Brand of you: choose a side quest, mechanism name and identity label; write the vehicle, internal and external stories in Steve's words; then draft the reintroduction post and email.
- Positioning: collect the first real client proof (with permission); decide the content angle for owners just starting their own company; revisit positioning in a couple of months.
- Branding: Steve builds the Canva brand kit and tells the assistant; claims YouTube and TikTok handles; decides on a mood board; the assistant then builds social templates from the kit. Steve applies the Instagram bio and Facebook intro, About details and pinned post.
- Offer document: Steve fills the placeholders (real proof, weekly time needed from the owner, support wording, final recap items, legal ownership wording), decides on the hiring add-on mention, and pastes the finished versions into Breezedoc. Update the October section each month.
- Launch and content: Steve supplies his core stories (origin, vehicle, internal, external, one or two "that's me" stories); picks the number of owners for the value-trade call and where first conversations come from; names a first real case study with permission. The assistant then drafts the reintroduction post and the first two weeks of posts and scripts.
- MVF: Steve adds himself as host of the "15-Minute Call" calendar, sets availability and activates it; decides where lead alerts go; chooses the welcome email sequence length and voice; after two weeks, replace the illustrative conversion rates with real data.
- Conversion ecosystem: Steve approves whether the assistant drafts the five emails for GHL; decides the fit check and daily cap for mockups and video audits; supplies the email sender name, postal address for footers and lead-alert destination; completes the cold-email compliance check (consider a lawyer) before any cold email; after about two weeks, decide whether to build a single-purpose request page.
- Daily actions: Steve confirms the proposed daily targets; picks where the KPI tracker lives; sets a protected time for the hour; decides whether Juan or another team member can take inbox or comment engagement.
- Outreach acceleration: ask Tyler from Compass for the exact Atlas URL and which part is working for them (finding businesses, scoring, audits, enrichment, outreach or booked calls). Build the 5-minute prospect scorecard template and test the Job Leak Check opener on 20 to 30 weak-website prospects.
- Lead magnets: Steve confirms the fit check, daily cap and whether the video audit stays as a bonus; tracked links per traffic source are set up and placed in bios and posts; after about two weeks, review whether a second magnet is needed.
- Golden interviews: run about 8 owner interviews, log them in `docs/btb-golden-interview-questions.md`, and rewrite homepage headlines in their exact words. Steve to confirm the plumber quote in Variant E.
- Repo: confirm Meta Muse can see the GitHub files now that `main` is pushed. Clean invalid Google Drive `desktop.ini` files from `.git/refs` if local fetch errors recur. Decide how often to re-sync each assistant's copy.

---

## Contacts

| Name | Role | Notes |
|---|---|---|
| Steve McKenna | Owner | Final sign-off on all client-facing content. |
| Michelle Nedelec | Business coach | Started 2026-09-30. Source of the golden interview questions. Private reference only. |
| Tyler from Compass | Peer / recent call | Mentioned an Atlas tool that is working well for prospecting. Need exact URL and what part of the workflow it improves. |
| Amtoj Punia | Lead, Punia Custom Homes | Old OMC Panels lead who texted Steve. Added to Built To Book GHL on 2026-10-01 as contact `QmhYvNk7Tl0zbzhYcTF7`; source set to "Old OMC Panels lead, texted Steve." Opportunity `Punia Custom Homes` created in `Built To Book Sales > New lead` with id `DFVedVp2wlEkBtNKwUR3`; proof screenshot saved at `docs/btb-ghl-punia-opportunity-proof.png`. Contact details added to GHL on 2026-10-01: mobile `403-492-9292`, email `amtojpunia@gmail.com`. |
| *(Add contacts here as they come up)* | | |

---

## Key Decisions

| Decision | Rationale | Date |
|---|---|---|
| Launch Built To Book as a sub-brand for contractor sales | Contractor-first identity: capable, direct, dependable, no agency fog | 2026-09-29 |
| Lead with Lead System and Local Authority on the homepage | Higher-value offers with CRM and automation; wireframe implementation notes | 2026-09-29 |
| Lead System is the most popular / featured package (not Online Starter) | Steve's call; matches homepage focus | 2026-09-29 |
| Primary CTA = request a free mockup | Matches the sales motion: prospect sees a researched concept before buying | 2026-09-29 |
| Signal Green reserved for primary CTAs and booked outcomes | Keeps one unmistakable conversion signal | 2026-09-29 |
| Homepage uses Arial Black / Arial per the Visual Identity Guide, not the Archivo Black / Inter used in the wireframes | Guide is the brand source of truth; also no external font dependency on Unbounce | 2026-09-29 |
| Homepage built as new Variant B rather than editing Variant A | Variant A was hand-built in the Unbounce builder and cannot be edited through the connector | 2026-09-29 |
| Mockup request form moves from the Unbounce form to a GHL form embed | Leads land directly in the BTB GHL sub-account for speed-to-lead automation | 2026-09-29 |
| Run the niche exercise on Built To Book's own contractor audience; source video is private reference only | Content should be in Built To Book's voice, not borrowed | 2026-09-29 |
| Keep the niche open to all home services; narrow only at campaign level | Any home-service niche is viable; do not limit the brand or general content | 2026-09-29 |
| Content covers sales, hiring and customer service, not sales alone | Marketing helps attract talent; CRM improves service and lightens owner workload | 2026-09-29 |
| Feature visual trades and Steve's epoxy and countertop experience as content formats | Before/after suits short video; Steve has real firsthand credibility | 2026-09-29 |
| Rotate and test all lead pains rather than picking one | Steve: all are viable; performance data should decide | 2026-09-29 |
| Hiring support (Now Hiring page) is an add-on, not bundled | Steve's call (confirmed again 2026-09-29); keeps packages simple and gives an upsell | 2026-09-29 |
| CompanyCam widget included in every package with a website; client uses own account | Steve's call; idea came from operators on his calls; fits the "real work" rule | 2026-09-29 |
| Keep the four-package ladder | It already works as the milestone map | 2026-09-29 |
| Steve is the face of the brand | His story and voice front content; Built To Book is what he sells | 2026-09-29 |
| Family stays out of all content | Steve's privacy call | 2026-09-29 |
| Origin story set in the scaling years at the epoxy and countertop companies | Attracts established owners at the same stage | 2026-09-29 |
| Enemies are named as practices, not people or companies | Keeps the tone Direct and Dependable, avoids attacks | 2026-09-29 |
| Three capabilities: free mockup, site plus follow-up as one system, operator experience | Steve's pick; hard to copy as a combination | 2026-09-29 |
| Best-fit client is owners who lose leads while on the job | Matches the lead pain and the Lead System offer | 2026-09-29 |
| Market category: "marketing partner for trades" | Steve's call; must still spell out what the partner delivers | 2026-09-29 |
| Mark on brand pages, Steve's headshot on personal profiles | Follows the guide and supports Steve as the face | 2026-09-29 |
| AI-generated jobsite imagery is atmosphere only, never proof | Brand rule is real work; Steve's rule is no invented proof | 2026-09-29 |
| Keep month-to-month terms; no minimum commitment or prepay discount | Steve's call; stays a differentiator and matches the package document | 2026-09-29 |
| No prepay option on the homepage | Conflicts with month-to-month; Claude advised against, Steve did not ask for it | 2026-09-29 |
| Two offer-doc versions (with and without investment) | Cold contacts should not see price first; warm contacts get it | 2026-09-29 |
| Offer-doc scarcity is the October Fast-Action Bonus only | It is real and time-limited; avoids fake scarcity | 2026-09-29 |
| October bonus moved next to the pricing, with "Ends October 31" and no remaining-spots count | Makes the real deadline visible without invented scarcity | 2026-09-29 |
| Launch guarantee added to the homepage with its conditions (materials received, revisions within package scope) | Takes risk out of the payment due today; matches the package document | 2026-09-29 |
| Founder band with Steve's headshot and "Built in Calgary by Steve McKenna"; no phone number for now | Real person and local trust; Steve chose to leave the number off | 2026-09-29 |
| Start promoting now; do not wait on launch blockers | Steve's call; says blockers are quickly solvable | 2026-09-29 |
| Core premise is "built by an operator" | Combines two capabilities; hard to copy | 2026-09-29 |
| Goal of five new clients a month | Steve's target; matches the October bonus | 2026-09-29 |
| Daily short video plus a few text posts a week | Steve's chosen cadence | 2026-09-29 |
| MVF: free mockup is the lead magnet, 15-minute call is the sales mechanism, no video sales letter | Keeps it minimal and matches the existing offer and CTA | 2026-09-29 |
| Landing page live at try.built2book.live/home | Steve created it in Unbounce; promotion links here | 2026-09-29 |
| "15-Minute Call" calendar created in GHL as an inactive draft | Steve approved; host and availability must be set by Steve | 2026-09-29 |
| Personal video audit is an optional bonus to the mockup, not a second offer | Steve's earlier pick, kept as a layer so messaging stays about one thing | 2026-09-29 |
| Email sequences run in GoHighLevel, not Kit | Steve's pick; keeps leads, email and pipeline in one place | 2026-09-29 |
| Entry offer after the sequence is the Google Ready package | Steve's pick; lowest-friction package in the ladder | 2026-09-29 |
| Outreach is warm contacts plus targeted cold email, after a compliance check | Steve's pick; CASL and platform rules make cold outreach a careful add-on | 2026-09-29 |
| Daily actions adopted as a fixed hour of sales and content work, with reduced starting targets | Steve said go ahead; consistency beats volume, and new accounts risk platform limits if reach-outs are bulk | 2026-09-29 |
| Offer emails stay at two to three a week, not daily, until the list warms up | New list; keeps opens and replies healthy | 2026-09-29 |
| The free website mockup is the first and only lead magnet; all traffic goes to it | Steve's call; replaces the suggested Google guide, which is parked | 2026-09-29 |
| Keep the live homepage as the destination for now; consider a single-purpose request page after two weeks of data | Homepage already has one main action; avoid building more before there is traffic data | 2026-09-29 |
| Move project docs into a private GitHub repo shared by Claude and ChatGPT | One source of truth for both assistants; version history; plain markdown | 2026-09-30 |
| Use HighLevel's Claude-specific `leadconnector` MCP for Built To Book | The old global `highlevel` private-token MCP was scoped to another location and had only the limited universal endpoint surface; `leadconnector` uses OAuth and broader operation discovery for Claude | 2026-10-01 |
| Use Claude web's existing custom `GHL` connector instead of adding a duplicate | The connector URL already exists and is connected; a read-only `list_locations` smoke test found Built To Book with the expected location id | 2026-10-01 |
| Use the repo `sheets` MCP for Claude Code Google Sheets work | The local Sheets server is installed, authorized and project-scoped through `.mcp.json`; Claude web's Google Sheets connector still needs separate team authorization | 2026-10-01 |
| Use a Job Leak Check for weak-website prospects | No-website prospects respond to the free mockup, but weak-website prospects need urgency around Google, proof and follow-up rather than a blunt website critique | 2026-10-01 |

---

## Glossary

- **BTB / Built To Book:** the contractor-facing sub-brand.
- **GHL:** GoHighLevel / LeadConnector, the CRM and automation platform.
- **Mockup / concept:** the free, researched homepage concept sent to a prospect before they choose a package. It is the lead magnet.
- **Booked state:** a completed booking, shown with Signal Green and the check.
- **Value trade:** a 15-minute call where the owner gives feedback on their leads and follow-up, then sees the offer.
- **MVF:** minimum viable funnel, the simple internal lead flow. Never say "funnel" in client-facing copy.
- **Pitch, punt or persevere:** the three outcomes after an offer is made: send the offer, close the lead, or keep nurturing.
- **Got it:** the reply word a mockup requester sends to trigger Steve's personal video audit of their website and Google profile.
- **Line in the sand:** the confirmation page and end-of-sequence offer that make it clear Built To Book sells something.
- **Daily actions:** the fixed hour of sales and content tasks done every day before other work.
- **Lead magnet:** internal term for the free thing an owner opts in to get. For Built To Book, the free website mockup. Say "free mockup" in public copy.
- **CompanyCam widget:** an embed on the client's site that shows job photos from the client's own CompanyCam account.
- **Now Hiring page:** careers page, application form and hiring pipeline; an unpriced add-on.
- **Golden interview:** the short customer interview used to get owners to describe their problem in their own words.

---

At the end of every conversation, update this file automatically with anything new: decisions made, progress, or things learned.
