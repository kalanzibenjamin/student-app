# Student App

Independent static frontend for the university student portal.

## Pages

| Page | Route |
| --- | --- |
| Login and registration gateway | `/` |
| Dashboard and notifications bell | `/pages/dashboard/` |
| Class schedule | `/pages/schedule/` |
| Upcoming campus events | `/pages/events/` |
| Attendance and QR | `/pages/attendance/` |
| Course materials | `/pages/course-materials/` |
| Settings (GPS, language, password) | `/pages/settings/` |
| Notifications | `/pages/notifications/` |
| Profile | `/pages/profile/` |
| Reports | `/pages/reports/` |
| Help and support | `/pages/help-support/` |

Page titles use the `Page Name | Student Portal` format. Authentication, attendance, account settings, and academic data are page scaffolds until the corresponding services are connected.

## Requirements

- Node.js 20 or newer
- npm

## Development

```bash
npm ci
npm run dev
```

The development server runs at `http://127.0.0.1:5175` and proxies `/api` to the standalone Student BFF at `http://127.0.0.1:3101`. Start the BFF from [`../../student-bff/`](../../student-bff/) in a separate terminal. The BFF currently exposes health only; feature routes remain unavailable until their API contracts and authorization are implemented. Production builds can set the GitHub repository variable `STUDENT_BFF_BASE_URL` to the public BFF origin plus `/api`.

## Production build

```bash
npm run build
npm run preview
```

Deploy the contents of `dist/` to this site's hosting provider. `dist/` is generated and should not be committed.

Add site-specific domain, canonical URL, `CNAME`, and sitemap settings only when the production domain is finalized.

## Install as an app

The production build includes a web app manifest, app icons, and a service worker. Deploy it over HTTPS, then install it through your browser's native install option or menu (on iOS, use Share > Add to Home Screen). The site does not show its own install button.

The service worker caches the built pages and static files and shows an offline message when an uncached page cannot be reached. Student data and API responses are not stored for offline use.

The app icon images are reused and resized from KYU Radio in the local NexStudy project (source: https://nexstudy.me/), under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/); see `src/assets/favicon/ATTRIBUTION.txt`. The app name is KYU Student. The Inter variable font files are distributed under the SIL Open Font License; the license is included in `src/assets/fonts/OFL.txt`.
