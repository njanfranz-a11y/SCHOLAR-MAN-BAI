# Iskolar ng Calumpit — Scholarship Management System

Scholarship management system for the **Iskolar Calumpit Educational Assistance Program** of the Municipality of Calumpit, Bulacan.

This repository contains two frontend web applications built with plain **HTML, CSS, and Vanilla JavaScript** (no frameworks or build step, persisted locally via `localStorage`):

- **`MOBILE/`** — Student-facing **Scholar Mobile Application**
- **`WEB ADMIN/`** — Municipal staff **Admin Web Application**

---

## Project Structure

```text
SCHOLAR/
├── MOBILE/                 # Scholar Mobile Application
│   ├── index.html          # App shell, splash screen, icon sprite, desktop frame
│   ├── README.md           # Mobile app documentation
│   └── assets/
│       ├── css/styles.css  # Mobile design tokens, layout, components
│       ├── fonts/          # Local Bricolage Grotesque & Figtree woff2 files
│       ├── img/            # Official Calumpit Scholars seal & favicons
│       └── js/
│           ├── app.js      # Hash-routed SPA
│           ├── data.js     # Seed data, helpers, localStorage state
│           └── qr.js       # Local SVG QR code encoder
└── WEB ADMIN/              # Admin Web Application
    ├── index.html          # Admin shell, icon sprite, Inter font link
    ├── css/styles.css      # Desktop & responsive admin styles + print CSS
    └── js/
        ├── app.js          # Role-aware controller, navigation, modals, sync
        ├── data.js         # AdminData store, RBAC roles, sample data, CSV export
        ├── views-core.js   # Login, Dashboard, Applications, Scholars
        ├── views-ops.js    # Programs & Periods, Financial Assistance, Notifications
        └── views-admin.js  # Reports & Analytics, Staff & Roles, Activity Logs
```

---

## How to Run Locally

Serve the repository root with any static HTTP server:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open in your browser:

- **Scholar Mobile App:** `http://127.0.0.1:8765/MOBILE/`
- **Admin Web App:** `http://127.0.0.1:8765/WEB%20ADMIN/`

Both applications share the same browser origin when served this way, allowing the Admin Web to sync application status updates and in-app notifications with the Mobile App's `localStorage` (`iskolar_calumpit_db_v1`).

---

## Scholar Mobile Application (`MOBILE/`)

### Features
- **Account & Onboarding:** Sign in, create an applicant account, forgot-password guidance, privacy notice, and sign out.
- **5-Step Application Wizard:** Personal details, family background, academic details, document requirements (6 types with replacement and validation), and full review with per-section edit/return, final confirmation, and generated reference number (`CMP-APP-...`).
- **Application Status Tracking:** Submitted, Under Review, Incomplete, Approved, and Rejected states with remarks, missing requirements upload, and progress timeline.
- **Scholar Dashboard & Profile:** Status-aware dashboard, contact & address summary, editable contact details, locked identity fields, and notification preferences.
- **Digital Scholar QR ID:** Locally generated SVG QR code (`ISKOLAR-CALUMPIT|...`), enlarged view for office verification, and copy ID.
- **Financial Assistance History:** Records grouped by school year displaying amount, academic year/semester, claiming/scheduled date, status, and reference number.
- **Notifications & Announcements:** Read/unread filters, mark all as read, and detail view.

### Mobile Sample Accounts
Password for all mobile sample accounts: **`demo1234`**

| Name | Email | Role / Status |
| --- | --- | --- |
| Maria Sofia L. Dela Cruz | `sofia.delacruz@example.ph` | Approved scholar (active) |
| Andrea Mae C. Dizon | `andrea.dizon@example.ph` | Applicant (under review) |
| Miguel Angelo T. Ramos | `miguel.ramos@example.ph` | Applicant (incomplete) |

---

## Admin Web Application (`WEB ADMIN/`)

### Features
- **Dashboard:** Compact hero banner with quick actions, live KPI cards, application status and distribution charts, recent submissions, upcoming deadlines, and recent activity.
- **Application Management:** Search, multi-field filters (status, program, academic year, submission date), sorting, document preview, timeline, and **Mark Under Review**, **Approve** (creates scholar record), **Return for Correction** (requires remarks, synced to Mobile App), and **Reject** (requires reason).
- **Scholar Management:** Active scholar directory, Scholar QR ID viewer, profile editing, annual renewal recording, **Add Existing Scholar** (with prior assistance history), **CSV Import** with duplicate prevention, and mobile activation code generation.
- **Programs & Application Periods:** Add/edit scholarship programs, configure eligibility and required documents, enable/disable application periods, and view applicants grouped by program and academic year.
- **Financial Assistance Management:** Distribution batch creation, eligible/claimed/pending/unclaimed visibility, duplicate-claim blocking, **independent verification workflow** (no self-verification, no direct claim buttons), transaction history with batch/status filters, and audit logging.
- **Notifications & Announcements:** Multi-recipient bulk composer with message preview, confirmation step, In-app delivery, and simulated SMS/Email results.
- **Reports & Analytics:** Statistics for scholars, applicants, and assistance; **Scholars by Barangay** ranking and searchable list (all 29 Calumpit barangays); **Scholars by Educational Level**; **Allocated vs. Distributed** assistance analytics; clickable drill-down scholar lists; multi-field filters with reset; CSV exports (Scholars, Applications, Transactions); and printable reports.
- **Staff Accounts & RBAC:** Role-filtered navigation, add/edit/activate/deactivate staff accounts, per-account permission customization (Super Admin), role overview, and direct **Activity** links.
- **Activity Logs:** Searchable record of administrative actions, staff members, timestamps, and related records.

### Admin Staff Sample Accounts
Password for all staff accounts: **`password123`**

| Role | Username | Email |
| --- | --- | --- |
| Super Administrator | `superadmin` | `elena.villanueva@calumpit.gov.ph` |
| Administrator | `admin.cruz` | `roberto.cruz@calumpit.gov.ph` |
| Application Reviewer | `reviewer.santos` | `clarissa.santos@calumpit.gov.ph` |
| Distribution Staff | `dist.reyes` | `mark.reyes@calumpit.gov.ph` |

---

## Branding & Technology

- **Emblem:** Official Calumpit Scholars Scholarship Program seal (`MOBILE/assets/img/seal.png`) reused across both applications.
- **Palette:** Deep indigo (`#0A1129` / `#101B3F`), civic cobalt (`#2B49D6`), cool paper (`#F3F5FA`), white surfaces, warm amber (`#FFB648`), and semantic green/red status colors.
- **Typography:**
  - `MOBILE/`: Local **Bricolage Grotesque** + **Figtree**
  - `WEB ADMIN/`: **Inter** (with system UI fallback)
- **Persistence Keys (`localStorage`):**
  - Mobile App: `iskolar_calumpit_db_v1`
  - Admin Web: `iskolar_calumpit_admin_v1`

---

## Notes

- All accounts, records, amounts, schedules, and SMS/Email deliveries in this repository use sample data and run entirely in the browser with no backend server connected.
- Authentication stored in `localStorage` is for demonstration only; production deployments must enforce authentication, password hashing, and role-based access control on the backend.
