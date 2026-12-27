# Iskolar — Calumpit Scholarship App Prototype

**Iskolar** (Filipino for *sail*) is the student-facing mobile app prototype for the **Iskolar Calumpit Educational Assistance Program** of the Municipality of Calumpit, Bulacan.

Built with plain HTML, CSS, and vanilla JavaScript. There is no backend, build step, or external network request — sample data and your changes are saved in this browser through `localStorage`.

## Run it

Open `index.html` in a modern browser, or serve the folder locally:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8765/`.

On a desktop screen the app is shown inside a phone frame beside a short introduction. On screens 600px wide or narrower it becomes a full-screen mobile app.

## The identity

- **Name** — *Iskolar* is a short, memorable Filipino word that speaks to guidance, direction, and moving forward. The program name appears in full in the app as the **Iskolar Calumpit Educational Assistance Program**.
- **Logo** — the official **Calumpit Scholars Scholarship Program** seal is the app's emblem, paired with the lowercase *iskolar* wordmark. The seal was adapted for digital use: the white surround was cut out to a transparent circular badge, trimmed and scaled into an optimised PNG (`assets/img/seal.png`), with dedicated 32px/64px favicons and an apple-touch icon derived from the same artwork. It appears on the splash screen, the sign-in and sign-up lockup, the desktop intro, and the scholar ID card. The Iskolar paper-boat drawing stays as a faint in-app motif on hero panels.
- **Palette** — deep indigo ink for hero panels and the scholar card, a single cobalt brand colour for actions, cool paper white surfaces, and amber used sparingly for the sail mark, scheduled releases, and the QR screen's confirmation button. Green and red appear only on status.
- **Type** — *Bricolage Grotesque* for display headings and the wordmark, *Figtree* for interface text. Both are hosted locally in `assets/fonts/` (no network fonts).
- **Motion** — the splash screen plays once per page load (about two seconds, shorter when the system asks for reduced motion), then hands off to the sign-in screen. A toast never follows you to another screen.
- **Sign-in layout** — brand lockup, welcome heading, form, register link, and fine print sit as one stack centred in the available height, with consistent 22 / 18 / 18 / 14px spacing and safe-area padding on phones. No helper text or demo accounts are shown on screen.

## Demo accounts

All demo accounts use the password **`demo1234`**. They are listed here for testing only — the sign-in screen has no account picker or shortcuts. Type the email and password to sign in.

| Account | Email | Role / status | What it shows |
| --- | --- | --- | --- |
| Maria Sofia L. Dela Cruz | `sofia.delacruz@example.ph` | Approved scholar | Home with next release, scholarship details and renewal, scholar QR ID, financial assistance records, announcements |
| Andrea Mae C. Dizon | `andrea.dizon@example.ph` | Applicant · under review | Submitted application timeline, remarks, full document list, notifications |
| Miguel Angelo T. Ramos | `miguel.ramos@example.ph` | Applicant · incomplete | Missing Proof of Income, upload flow, review and resubmission, release reminders turned off in settings |

You can also create a new applicant account from **Create an account** and walk through the full five-step application.

## What is covered

- **Account** — sign in with email and password, create account, forgot-password help, privacy notice, sign out.
- **Application** — five-step wizard (personal details, family background, academic details, requirements, review and declaration), save-and-exit drafts, validation, editing and resubmission for incomplete or rejected applications.
- **Requirements** — six document types; real file picker (PDF/JPG/PNG up to 5 MB) or "Use a sample file". Only the file name and upload date are stored; files never leave the browser.
- **Status monitoring** — submitted, under review, incomplete, approved, rejected, with remarks, missing requirements, and a progress timeline.
- **Scholarship** — program, school, course, academic record, renewal window and requirements, ID verification history.
- **Scholar QR ID** — generated locally as SVG from the scholar's ID, name, academic year and status; enlarge overlay for office scanning, plus copy ID. The payload starts with `ISKOLAR-CALUMPIT|`.
- **Financial assistance** — released and scheduled records grouped by school year, filters, totals, and a detail sheet per record.
- **Notifications & announcements** — unread state, filters, mark all as read, detail view, preference-aware visibility. Scholars reach updates from the bell on Home; applicants have an Updates tab.
- **Profile & settings** — update contact details and address, locked identity fields, notification preferences, reset prototype data, help and FAQ.

## Project layout

```
index.html               Shell, splash screen, icon sprite, desktop presentation stage
assets/css/styles.css    Tokens, layout, components, responsive rules
assets/js/data.js        Sample data, helpers, localStorage seeds
assets/js/qr.js          Local QR code encoder (SVG output)
assets/js/app.js         Hash-routed single-page app
assets/img/              Official Calumpit Scholars seal, favicons and touch icon
assets/fonts/            Bricolage Grotesque and Figtree (local woff2 files)
```

## Notes

- **Reset the prototype** from Profile → Settings → Reset prototype data. This restores the three demo accounts and removes any accounts or changes you made.
- The splash screen respects `prefers-reduced-motion`; with reduced motion it skips its entrance animation and is shown only briefly.
- All names, IDs, amounts, schedules, and contact details are sample data for demonstration. This is not a live government service.
- Persistence key: `iskolar_calumpit_db_v1` in `localStorage` (kept from the first prototype so existing local data keeps working).
