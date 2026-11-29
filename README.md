# Hala Oasis — تمراية مع حلا

React storefront (RTL) with an original four-chapter scroll-driven oasis experience, campaign photography, SVG icons, reduced-motion support, category filters, 6-item pagination, local cart, dynamic receipt and WhatsApp order link. No customer accounts. Admin HTML and Node serverless APIs are carried forward from V2.

## Local development

Node 22+ required. `npm install` then `npm run dev`. In a second terminal run `npm run api` to enable the local API; frontend uses the seed catalog when API is unavailable. Admin: `/admin.html` locally. Set `.env` using `.env.example`. On Vercel admin: `/admin` or `/admin.html` (login required to access catalog management).

## Production deployment

1. Create a new private GitHub repository, add this directory's contents, commit and push. Do not commit `.env` or `.local`.
2. Import the repository in Vercel; framework Vite, build command `npm run build`, output `dist`. Root `api/` contains Vercel Node functions. The public storefront initially reads `lib/catalog.json`; production admin writes require Upstash REST storage.
3. Configure `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ADMIN_PASSWORD_HASH`, and `ADMIN_SESSION_SECRET` in Vercel's environment settings. Generate a long unique password privately. Generate the hash with Node's scrypt (64 bytes) and a random salt, format `salt:hexHash`; generate a random session secret of 32+ characters. Never expose the actual password or tokens in the repository or frontend. Redeploy after configuration. Production admin login fails closed until configured.
4. Test public catalog, authenticated edits, unauthorized requests, mobile layout, and WhatsApp number before launch. Confirm price and weight for large Medjool (no price on supplied menu), and product photos/availability. The WhatsApp link uses 01143640025 provisionally; change PHONE in `src/app.js` if required.

## Testing and limitations
The standalone HTML preview was exercised in Chromium at desktop and 390px mobile sizes, using a locally available React 16 compatibility runtime. The production package targets React 19 and Vite; dependencies could not be installed or production build run in the offline authoring environment. The preview is front-end-only and does not expose an admin login. V4 uses the generated Facebook campaign images, cropped from full-resolution originals where available. Individual catalog photos are illustrative; verify exact variety, package and quantity before launch. The menu intentionally remains light. The footer receipt is scroll-driven and reverses as the viewer scrolls up. Verify exact SKU photos and commercial hosting plan before publishing. The site has not been deployed.

## V6
Restores V4 burgundy palette, keeps dark menu burgundy, and implements a white paper leading strip with progressive scroll reveal.

## V7
Transparent brand artwork, curated editorial gallery, staggered pagination, scroll-driven paper ribbon, and Web Animations API cart feedback.

## V8
Suspended receipt with no printer header, real product companion and scroll-scrubbed paper unfold.

V11: eased pagination scroll to the first product, then staggered reveal.

V13: replaced footer hospitality cutout with a separate existing Facebook campaign photo; preserved receipt reveal and pagination.

V14: compact contact section; brand-specific arched product photo and gold accent, unchanged receipt scroll animation.

## V16
Right-to-left navbar scroll progress, leading gold glow, light theme on first visit. New theme preference key resets legacy choices once.

V17: interactive Habib gift box, dynamic compartments, product flight to visible box, lid closure on order review. Concept artwork is decorative, not a claim about real packaging.


## V18
Intro once per tab session, quick view, catalog-based builder (no custom filling fees), recommendation quiz, offers with admin-controlled optional expiration, active navigation, search suggestions, back-to-top and basic PWA manifest. Preview is a static storefront; admin and real install require HTTPS deployment. No offline ordering.

## Release candidate
Mobile receipt stacks the photograph above the paper, with additional space for the rotated paper. Production requires Redis and admin credentials as described above.
