# Meta Ads Setup: Arcadia Micro Structures

What has to be in place before running Meta (Facebook/Instagram) ads, so leads are tracked accurately and Meta can optimize for them.

**Current state (Nov 2026)**
- The contact form posts to Netlify Forms, and Netlify sends the visitor to `/thank-you/` once it accepts the submission.
- Umami counts leads as **unique visitors to `/thank-you/`**. Use visitors, not views, so refreshes don't inflate the count. Netlify's Forms dashboard is the exact count to check against.
- Built (Nov 18, 2026): Meta Pixel in `base.html` (production only), `Lead` event on `/thank-you/`, Conversions API function `netlify/functions/submission-created.js`, `/privacy-policy/` page and form consent line.
- Still to do: domain verification, Netlify env vars, test events, Quebec consent decision.

---

## 1. Accounts and access (client)

- [ ] **Meta Business Manager** owned by the client (business.facebook.com), not a personal account.
- [ ] **Ad account** inside that Business Manager, with a payment method.
- [ ] **Facebook Page and Instagram account** connected to the Business Manager.
- [ ] **Dataset (Pixel)**: Events Manager → Connect data → Web. Name it `Arcadia Website`.
- [ ] **Partner access for us**: Business Settings → Partners. Give us access to the ad account and the dataset.

**Send to the developer:**
- [ ] **Pixel / Dataset ID**: a number of about 15 digits.
- [ ] **Conversions API access token**: Events Manager → dataset → Settings → Conversions API → Generate access token. Treat it like a password and never put it in the repo.

## 2. Domain verification

- [ ] Business Settings → Brand safety → Domains → add `arcadiamicrostructures.com`.
- [ ] Add the DNS **TXT record** Meta provides at the DNS host (registrar or Netlify DNS), then click Verify.

This proves the client owns the domain and lets them control which events and links run on it.

## 3. Privacy policy and consent (must be done before the Pixel goes live)

The site has no privacy policy right now. Meta's Business Tools Terms require one when using the Pixel or the Conversions API. Canadian privacy law (PIPEDA) also requires telling people what the form collects and how it is used.

- [x] Add a `/privacy-policy/` page and link it in the footer. It should cover:
  - what the contact form collects (name, email, phone, city, property type, interests)
  - that Umami (cookieless) analytics is used
  - that Meta Pixel and Conversions API are used for advertising and measurement, including that contact details are hashed and shared with Meta to measure ad performance
  - how to contact the business and how to request deletion
- [x] Add a line under the form's submit button: *"By submitting, you agree to our [Privacy Policy](/privacy-policy/)."*
- [ ] **If ads will target Quebec**, Law 25 requires opt-in consent before tracking that profiles people. That would mean a cookie consent banner that blocks the Pixel until the visitor accepts. Confirm the target geography with the client.

## 4. Meta Pixel (browser side, developer)

- [x] Add the Pixel base code to `src/_includes/layouts/base.html`. Load it **only in production** (`{% if client.isProduction %}`) so local dev doesn't send test traffic to Meta. It fires `PageView` on every page.
- [x] On `/thank-you/`, fire `fbq('track', 'Lead', {}, { eventID })`. The `eventID` must be the same ID sent by the Conversions API (step 5) so Meta can match the two and count the lead once.
- [ ] Leave "first-party cookies" enabled in the dataset settings. Meta then stores the ad-click ID (`fbclid`) in a `_fbc` cookie, which the Conversions API passes back to Meta.

Don't add extra standard events such as `Contact` or `ViewContent` for now. Meta can build retargeting audiences from URL visits alone (for example, people who visited `/contact/` but not `/thank-you/`).

## 5. Conversions API (server side, developer)

This is what makes tracking reliable. Ad blockers and iPhone privacy settings stop the browser Pixel from recording a meaningful share of leads. The server-side event still reaches Meta, and its hashed contact details improve Meta's **Event Match Quality**, which directly affects how well ads are optimized.

**How it works on this site:**
- Netlify automatically runs a function named `submission-created` for every **verified** form submission. Spam is already filtered out, so this is also the most accurate source of lead counts.
- That function sends a `Lead` event to the Meta Conversions API.

**Work items:**
- [x] Add hidden fields to the contact form: `event_id`, `fbp`, and `fbc`.
- [x] On submit, a small script does three things:
  - generates `event_id` (for example, `crypto.randomUUID()`)
  - copies the `_fbp` and `_fbc` cookie values into the hidden fields
  - passes `event_id` to the thank-you page, either by setting the form `action` to `/thank-you/?eid=…` or by saving it in `sessionStorage`
- [x] Create `netlify/functions/submission-created.js`. It sends:

  | Meta field | Source | Notes |
  |---|---|---|
  | `event_name` | `"Lead"` | |
  | `event_time` | submission time | Unix seconds |
  | `event_id` | hidden field | Same ID as the browser Pixel, for deduplication |
  | `action_source` | `"website"` | |
  | `event_source_url` | form page URL | |
  | `em` | email | Lowercase and trim, then SHA-256 hash |
  | `ph` | phone | Digits only, with country code (`1` + 10 digits), then SHA-256 |
  | `fn` / `ln` | name split | Lowercase, then SHA-256 (optional) |
  | `ct` | city | Lowercase with no spaces, then SHA-256 |
  | `country` | `"ca"` | SHA-256 |
  | `client_ip_address` | Netlify submission `ip` | Not hashed |
  | `client_user_agent` | Netlify submission `user_agent` | Not hashed |
  | `fbp`, `fbc` | hidden fields | Not hashed |

- [ ] Netlify environment variables:
  - `META_PIXEL_ID`
  - `META_CAPI_TOKEN`
  - `META_TEST_EVENT_CODE`: used only during testing; remove after
- [ ] The function must never block the form or show the visitor an error. Log failures and move on.

## 6. Testing before launch

- [ ] Install the **Meta Pixel Helper** Chrome extension. Confirm `PageView` fires on every page and `Lead` fires on `/thank-you/`.
- [ ] Events Manager → **Test events**: submit a real test inquiry. Both the Browser and Server events should appear, then be marked **Deduplicated**.
- [ ] Check **Event Match Quality** for `Lead`. Aim for "Good" or better.
- [ ] Confirm the lead appears in Netlify Forms and in Umami (a visitor on `/thank-you/`).
- [ ] Remove `META_TEST_EVENT_CODE` once testing is done.

## 7. Campaign setup (when ads go live)

- **Objective:** Leads → Conversion location: **Website** → Performance goal: **Maximize number of conversions** → Event: **Lead**.
- **Special Ad Category:** Meta may classify these ads as **Housing**, or as **Financial products** if ads promote financing. 
  - If so, targeting is restricted: no age, gender, or postal-code targeting, and a minimum location radius.
  - Check when creating the campaign. Getting this wrong can lead to ads being rejected or the account being restricted.
- **UTM parameters** (Ad → Destination → URL parameters). Umami picks these up automatically, so the UTM report shows which campaign and ad brought each visitor:
  ```
  utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_content={{ad.name}}
  ```
- **Learning phase:** Meta needs roughly **50 conversions per ad set per week** to stabilize.
  - Lead volume will start low, so keep the structure simple: one campaign, one or two ad sets, broad or Advantage+ audience, and several creatives.
  - Splitting a small budget across many ad sets keeps everything stuck in learning.
- **Geography:** match the client's service and delivery area. Confirm this with the client.

## 8. Later: optimize for lead quality, not just form fills

When lead volume justifies it, send a second event back to Meta when a lead turns out to be a real prospect. Example: a `QualifiedLead` event, triggered when the client marks the lead as good after a discovery call.
- Use the same Conversions API, with the same hashed email and phone, so Meta can match it to the original click.
- Meta can then be told to optimize for qualified leads, which usually improves lead quality more than any targeting change.
- Requires a simple way for the client to flag leads: a CRM, a spreadsheet, or a small admin form.

## 9. Reporting: which number to trust

| Question | Source |
|---|---|
| Exact number of leads | Netlify Forms dashboard (spam excluded) |
| Leads by campaign or ad | Umami UTM report, with Meta Ads Manager as a second view |
| Leads Meta optimizes on | Meta Events Manager → `Lead` |
| Contact page to lead drop-off | Umami: `/contact/` visitors vs `/thank-you/` visitors |
| Landing page funnel | Umami Funnel report: `/guest-rental-suites/` → `/contact/` → `/thank-you/` |
| Which ad and button produced a specific lead | Netlify Forms: `utm_content`, `landing_page` and `cta` on each submission |

Meta's own count will usually differ from Netlify and Umami because of attribution windows and modeled conversions. Netlify is the source of truth for the actual number of leads.

### Landing page tracking (`/guest-rental-suites/`)

- Every button goes to `/contact/`, so the funnel is three page views and needs no custom Umami events.
- `attribution.js` (sitewide) keeps the visit's UTMs, `fbclid`, landing page and last button clicked in `sessionStorage`. `meta-form.js` writes them to hidden fields on the contact form, so they show on each Netlify submission. It also ticks "Guest House" or "Airbnb / Income Suite" when the visitor came from that section's button.
- `cta` values: `header`, `hero`, `guest suite`, `rental suite`, `gallery`, `more than a bunkie`, `process`, `faq`, `closing`.
- The page is `noindex` and left out of the sitemap, so its traffic is ad traffic.
