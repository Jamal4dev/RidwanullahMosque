# Ridwanullah Central Mosque

The Ridwanullah Central Mosque website provides public prayer information and mosque resources for the community in Ikorodu, Lagos. The site is a static HTML, CSS, and vanilla JavaScript frontend, with Supabase providing authentication and the Iqamah settings database.

## Features

- Daily calculated Adhan timetable for Ikorodu, Nigeria, retrieved from the Aladhan Prayer Times API
- Separate Fajr, Dhuhr, Asr, Maghrib, and Isha Iqamah times retrieved from Supabase
- Administrator dashboard for authenticated Iqamah updates
- Next-prayer display and countdown
- Qur’an reading links to Quran.com
- Searchable Islamic Digital Library with language and category filters
- Dhikr counter with locally saved count and target
- Monthly calendar with Jumu’ah listed on Fridays at 2:30 PM
- Expandable visitor FAQs and a contact form that prepares an email draft
- Responsive layouts and navigation, light/dark theme, skip link, and reduced-motion support

## Technologies and services

- HTML5, CSS3, and vanilla JavaScript
- Supabase Auth and the Supabase JavaScript client for administrator authentication and Iqamah data
- Aladhan Prayer Times API for calculated Adhan times
- Browser `localStorage` for theme and dhikr preferences
- Quran.com for Qur’an reading links and Google Fonts for typography
- Netlify hosting: [ridwanullahikorodu.netlify.app](https://ridwanullahikorodu.netlify.app/)

The frontend is static and has no custom application server, package manager, or build step. Supabase is the hosted authentication and database service. There is no automated test runner configured.

## Project structure

- `index.html` — public website structure, mosque information, prayer timetable, resources, and contact form
- `styles.css` — public website layout, themes, responsive behavior, and focus styling
- `script.js` — Aladhan requests, Supabase Iqamah retrieval, prayer timetable and countdown, calendar, resources, dhikr, FAQs, and contact behavior
- `site-ui.js` — public theme toggle and mobile navigation
- `library.html`, `library.css`, `library.js` — Islamic Digital Library page, responsive styles, search, and filtering
- `library-data.js` — catalogue entries and source-page metadata for the library
- `admin.html`, `admin.css`, `admin.js` — administrator login, protected dashboard, and Iqamah editing
- `supabase-client.js` — shared Supabase project URL and browser publishable key; initializes `window.mosqueSupabase`
- `images/profile.jpeg` — local mosque image used by the site
- `README.md` — project documentation

## Public prayer times

Calculated Adhan times are requested from Aladhan’s `timings` endpoint at `https://api.aladhan.com/v1/timings?latitude=6.6191233&longitude=3.5041271&method=3`, using the Muslim World League calculation method. Prayer clock values and daily refresh boundaries use the `Africa/Lagos` timezone. The site validates the API response, shows an unavailable message on failure, refreshes when the Lagos date changes, and retries every 30 minutes while open. The next-prayer countdown updates every second. Sunrise appears in the timetable but is excluded from next-prayer selection; after Isha, the next prayer is tomorrow’s Fajr.

Iqamah times are separate from calculated Adhan times. On public page load, `script.js` reads the five prayer columns from `public.iqamah_settings` for `id = 1`. The site does not calculate Iqamah from Aladhan. While the browser tab is visible, the page polls Supabase every five minutes; returning to the visible tab also triggers a refresh. Supabase Realtime subscriptions are not implemented. During normal operation, visitors do not need to reload the page to receive updated Iqamah times. If a background refresh fails, the last successfully loaded values remain displayed and the error is logged; if the initial fetch fails, an unavailable message is displayed.

The calendar opens on the current local month and lists the next four Jumu’ah prayers at 2:30 PM, separate from the five daily prayers.

## Administrator dashboard

Open `admin.html` and sign in with the authorised Supabase Auth account. The dashboard checks the authenticated user against the configured administrator user ID before displaying the management view. It reads the existing Iqamah settings row, lets the administrator edit the five prayer times, and saves the changes to that row. The dashboard displays the `updated_at` value returned by Supabase and provides save, loading, and error feedback. Logout signs out through Supabase Auth. Public registration is not provided.

### Changing Iqamah times

1. Open `admin.html` on the deployed site.
2. Sign in with the authorised administrator account.
3. Edit the required prayer times using the time inputs.
4. Select **Save changes** and wait for the success message.
5. Check the displayed last-updated timestamp, then log out when finished.

Administrators do not need to edit JavaScript to change Iqamah times.

### Database record

The dashboard and public site use the existing `public.iqamah_settings` table. The dashboard expects its settings row to have `id = 1`.

| Column | Purpose |
| --- | --- |
| `id` | Identifies the settings row; the dashboard targets `1` |
| `fajr` | Fajr Iqamah time |
| `dhuhr` | Dhuhr Iqamah time |
| `asr` | Asr Iqamah time |
| `maghrib` | Maghrib Iqamah time |
| `isha` | Isha Iqamah time |
| `updated_at` | Last-updated timestamp displayed by the dashboard |

The dashboard updates the five prayer columns on the existing row. It reads and displays the `updated_at` value returned by Supabase. Automatic timestamp updates are a database responsibility and require the appropriate trigger to be configured and verified in Supabase; the frontend does not update this column.

### Security

Supabase Row Level Security (RLS) is the database access-control layer. Keep policies configured so the public site can read the intended Iqamah values while only the authorised administrator can update them. The administrator UID check in browser code controls the interface but is not a substitute for RLS.

The repository includes [`supabase-rls.sql`](./supabase-rls.sql) with policies for the public settings read and administrator-only update. Review and run it in the Supabase SQL Editor for the project; adding the file does not apply policies to the hosted database. Verify the resulting table policies in Supabase before relying on the dashboard.

The Supabase project URL and publishable key are used by the browser client and are intended to be public. Never put passwords, secret keys, or a `service_role` key in frontend files. Do not add public administrator registration.

## Run locally

Python 3 is sufficient to serve the static files. From the project directory, run:

```powershell
python -m http.server 8000
```

Open `http://localhost:8000` in a browser. A local web server is recommended over opening `index.html` directly because browser security policies may block the prayer-time API request from a `file:` URL.

## Islamic Digital Library

The library is a static catalogue; it does not scrape, mirror, or host books. Its entries link to publication pages and, only where a PDF link was visible on the source page, to the source-hosted PDF. Search and category/language filters run locally in the browser, including Arabic diacritic and common alif/ya normalization. English and Arabic are represented in the catalogue; other languages can be added by extending the records in `library-data.js` and adding a filter option in `library.html`.

To add a book, verify its title, author, language, category, and source page first. Add one object to `library-data.js`, using the existing field names. Include `translator`, `publisher`, `edition`, or `translationNote` only when the source provides those details. Set `downloadUrl` only to an explicit, source-provided PDF download; otherwise omit it. The library validates HTTPS URLs against its known source hosts before displaying them. It does not show a “recently added” list because source dates are not consistently identified as publication or catalogue dates.

IslamHouse provides a searchable public catalogue with English and Arabic book pages and source-provided PDF links; no public book API or feed was verified in the pages reviewed. Muslim Library provides catalogue and reader pages and a public English RSS feed with book entries. The feed's CORS header permits requests from Muslim Library itself, not this site's origin, so the directory links to the feed rather than trying to fetch it or use a proxy. Its public WordPress REST API exposes standard post types rather than a book-specific type, and reuse terms for automatic catalogue ingestion were not verified. The Nigerian Supreme Council for Islamic Affairs service page did not expose a usable public book catalogue during this review, so it is not included as a book source. Visitors leave the mosque site to read or download; source terms and publication details apply.

## Contact form

The form checks that name, email, and message are provided, then opens a `mailto:` draft addressed to `addysam@yahoo.com`. It does not send or store messages itself; sending depends on the visitor having an email application configured.

## Content and external services

Qur’an links open Quran.com, including separate destinations for Al-Falaq and An-Nas. Prayer timings require an internet connection and the Aladhan service to be reachable. Iqamah retrieval and administrator functions require Supabase to be available. Google Fonts also loads from Google when available; the site remains usable if external services are unavailable, except for live prayer data and linked resources.

Religious reminders and visitor guidance on this site are informational and do not replace mosque guidance or qualified scholarship. Confirm mosque-specific information with the administration before relying on or publishing it.

## Verification

There is no automated test runner configured. The JavaScript syntax check is:

```powershell
node --check .\script.js
node --check .\site-ui.js
node --check .\library-data.js
node --check .\library.js
node --check .\admin.js
```

After serving the site locally, browser verification should cover:

- The page loads, the local mosque image appears, and no “undefined” text is rendered.
- Adhan values load from Aladhan; the five Iqamah values load from Supabase separately; relevant unavailable states appear when a service or record cannot be reached.
- The admin dashboard loads the saved values, allows an authorised user to save changes, displays confirmation and `updated_at`, and signs out successfully.
- Next-prayer boundaries select Fajr before Fajr, exclude Sunrise, and roll to tomorrow’s Fajr after Isha.
- Friday events remain at 2:30 PM; date-only event keys stay on the intended local day.
- All Qur’an links use HTTPS and the paired Al-Falaq/An-Nas resource links to both surahs.
- Library search, category/language filters, Arabic search normalization, source links, and empty states work on `library.html`.
- Theme, navigation, FAQ, calendar, dhikr persistence/target validation, and contact validation work.
- No horizontal overflow appears at 320, 360, 375, 390, 414, 768, 1024, or desktop widths.

## Deployment

The live site is hosted on Netlify at [ridwanullahikorodu.netlify.app](https://ridwanullahikorodu.netlify.app/). This project consists of static files in the repository root and needs no build command; Netlify must be configured to publish that directory. Netlify branch and publish-directory settings are managed in its dashboard and are not defined in this repository. When the root files are included in the published directory, the administrator page is available at `/admin.html`. Historical inspection note (deployment status not rechecked for this release): the public root returned HTTP 200, while `/admin.html`, `/admin.js`, and `/supabase-client.js` returned HTTP 404 at the time of that inspection. This does not establish their current status; verify the deployment if these routes are needed. Local changes do not appear on the live site until a deploy completes. Live prayer and Iqamah data require an internet connection and their respective services to be available.

## License

No project license is currently declared. Confirm reuse of the mosque’s content, image, and branding with the mosque administration.
