/* ==========================================================================
   Iskolar Calumpit — sample data, constants and shared helpers
   Frontend-only prototype. Everything here is sample content for the demo.
   ========================================================================== */
(function (global) {
  'use strict';

  // Storage key kept from prototype v1 so existing local data keeps working.
  const DB_KEY = 'iskolar_calumpit_db_v1';
  const DB_VERSION = 1;
  const CURRENT_AY = '2026–2027';

  const BARANGAYS = [
    'Balite', 'Balungao', 'Buguion', 'Bulusan', 'Calizon', 'Calumpang', 'Caniogan',
    'Corazon', 'Frances', 'Gatbuca', 'Gugo', 'Iba Este', 'Iba Oeste', 'Longos',
    'Meysulao', 'Meyto', 'Palimbang', 'Panducot', 'Pio Cruzcosa', 'Poblacion', 'Pungo',
    'San Jose', 'San Marcos', 'San Miguel', 'Santa Lucia', 'Santo Niño', 'Sapang Bayan',
    'Sergio Bayan', 'Sucol'
  ];

  const DOC_TYPES = [
    { id: 'psa_birth', name: 'PSA Birth Certificate', hint: 'Clear copy of your birth certificate.' },
    { id: 'enrollment', name: 'Certificate of Enrollment', hint: 'Issued by your school for the current semester.' },
    { id: 'grades', name: 'Report Card or Transcript', hint: 'Latest report card or transcript of records.' },
    { id: 'income', name: 'Proof of Income', hint: 'Certificate of Indigency, ITR, or latest payslip.' },
    { id: 'id_photo', name: '2×2 ID photo', hint: 'Taken within the last six months.' },
    { id: 'good_moral', name: 'Certificate of Good Moral Character', hint: 'Issued by your school or barangay.' }
  ];

  const INCOME_RANGES = [
    'Below ₱10,000',
    '₱10,001 – ₱20,000',
    '₱20,001 – ₱30,000',
    '₱30,001 – ₱50,000',
    'Above ₱50,000'
  ];

  const LEVELS = ['Senior High School', 'College'];
  const YEAR_LEVELS = ['Grade 11', 'Grade 12', '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

  const WIZARD_STEPS = [
    { n: 1, key: 'personal', label: 'Personal' },
    { n: 2, key: 'family', label: 'Family' },
    { n: 3, key: 'academic', label: 'Academic' },
    { n: 4, key: 'requirements', label: 'Requirements' },
    { n: 5, key: 'review', label: 'Review' }
  ];

  const STATUS = {
    draft: {
      label: 'Draft', pill: 'pill--neutral', homeTitle: 'Continue your application',
      timelineTitle: 'Draft saved'
    },
    submitted: {
      label: 'Submitted', pill: 'pill--green', homeTitle: 'Application submitted',
      short: 'Waiting for document review'
    },
    under_review: {
      label: 'Under review', pill: 'pill--gold', homeTitle: 'Your application is under review',
      short: 'Being evaluated by the scholarship committee'
    },
    incomplete: {
      label: 'Incomplete', pill: 'pill--red', homeTitle: 'One requirement is missing',
      short: 'Needs your attention'
    },
    approved: {
      label: 'Approved', pill: 'pill--green', homeTitle: 'Application approved',
      short: 'Approved for A.Y. 2026–2027'
    },
    rejected: {
      label: 'Rejected', pill: 'pill--red', homeTitle: 'Application not approved',
      short: 'Not approved for this cycle'
    }
  };

  const DEMO_ORDER = ['acc_sofia', 'acc_andrea', 'acc_miguel'];

  /* ------------------------------------------------------------------ dates */

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function parseDate(value) {
    if (!value) return null;
    if (value instanceof Date) return value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const p = value.split('-').map(Number);
      return new Date(p[0], p[1] - 1, p[2]);
    }
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function isoNow() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function isoDate(d) {
    d = d instanceof Date ? d : new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function fmtDate(value, opts) {
    const d = parseDate(value);
    if (!d) return '';
    opts = opts || {};
    const month = opts.long ? MONTHS_LONG[d.getMonth()] : MONTHS_SHORT[d.getMonth()];
    return d.getDate() + ' ' + month + ' ' + d.getFullYear();
  }

  function fmtTime(value) {
    const d = parseDate(value);
    if (!d) return '';
    let h = d.getHours();
    const m = pad2(d.getMinutes());
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + m + ' ' + suffix;
  }

  function fmtDateTime(value) {
    const d = parseDate(value);
    if (!d) return '';
    return fmtDate(d) + ' · ' + fmtTime(d);
  }

  function fmtLongDate(value) {
    const d = parseDate(value);
    if (!d) return '';
    return d.getDate() + ' ' + MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear();
  }

  function ageFrom(birthdate) {
    const d = parseDate(birthdate);
    if (!d) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    const before = now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate());
    if (before) age -= 1;
    return age;
  }

  function greeting(date) {
    const h = (date || new Date()).getHours();
    if (h < 12) return 'Magandang umaga';
    if (h < 18) return 'Magandang hapon';
    return 'Magandang gabi';
  }

  /* ---------------------------------------------------------------- formats */

  function fmtPeso(n) {
    const num = Number(n) || 0;
    return '₱' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normalizeMobile(value) {
    let s = String(value || '').replace(/[^\d+]/g, '');
    if (s.startsWith('+63')) s = '0' + s.slice(3);
    else if (s.startsWith('63') && s.length === 12) s = '0' + s.slice(2);
    return s;
  }

  function validMobile(value) {
    return /^09\d{9}$/.test(normalizeMobile(value));
  }

  function prettyMobile(value) {
    const s = normalizeMobile(value);
    if (/^09\d{9}$/.test(s)) return s.slice(0, 4) + ' ' + s.slice(4, 7) + ' ' + s.slice(7);
    return value || '';
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
  }

  /* ---------------------------------------------------------------- profile */

  function formattedName(profile) {
    if (!profile) return '';
    const first = [profile.firstName, profile.middleName ? String(profile.middleName).trim().charAt(0).toUpperCase() + '.' : ''].filter(Boolean).join(' ');
    return [first, profile.lastName].filter(Boolean).join(' ');
  }

  function displayName(profile) {
    return formattedName(profile);
  }

  function shortName(profile) {
    if (!profile) return '';
    return profile.preferredName || profile.firstName || 'there';
  }

  function initials(profile) {
    if (!profile) return '?';
    const a = (profile.firstName || '').trim().charAt(0);
    const b = (profile.lastName || '').trim().charAt(0);
    return (a + b).toUpperCase() || '?';
  }

  function addressLine(profile) {
    if (!profile) return '';
    return [profile.house, profile.street, profile.barangay ? 'Brgy. ' + profile.barangay : '', 'Calumpit, Bulacan'].filter(Boolean).join(', ');
  }

  /* ------------------------------------------------------------- derivations */

  function unreadCount(account) {
    return (account.notifications || []).filter(function (n) { return !n.read; }).length;
  }

  function sortedNotifications(account) {
    return (account.notifications || []).slice().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });
  }

  function disbursementsSorted(account) {
    const list = (account.scholar && account.scholar.disbursements) || [];
    return list.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  }

  function nextRelease(account) {
    return disbursementsSorted(account).filter(function (d) { return d.status === 'Scheduled'; })
      .sort(function (a, b) { return new Date(a.date) - new Date(b.date); })[0] || null;
  }

  function totalsFor(account, schoolYear) {
    const list = (account.scholar && account.scholar.disbursements) || [];
    const rows = schoolYear ? list.filter(function (d) { return d.schoolYear === schoolYear; }) : list;
    let released = 0, scheduled = 0, releasedCount = 0, scheduledCount = 0;
    rows.forEach(function (d) {
      if (d.status === 'Released') { released += d.amount; releasedCount += 1; }
      else { scheduled += d.amount; scheduledCount += 1; }
    });
    return {
      rows: rows, released: released, scheduled: scheduled,
      releasedCount: releasedCount, scheduledCount: scheduledCount,
      count: rows.length
    };
  }

  function schoolYears(account) {
    const list = (account.scholar && account.scholar.disbursements) || [];
    const seen = [];
    list.forEach(function (d) { if (seen.indexOf(d.schoolYear) === -1) seen.push(d.schoolYear); });
    return seen;
  }

  function docsUploaded(app) {
    return DOC_TYPES.filter(function (d) { return app && app.docs && app.docs[d.id]; });
  }

  function missingDocsList(app) {
    if (!app) return DOC_TYPES.slice();
    const explicit = app.missingDocs && app.missingDocs.length
      ? app.missingDocs
      : DOC_TYPES.filter(function (d) { return !(app.docs && app.docs[d.id]); }).map(function (d) { return d.id; });
    return DOC_TYPES.filter(function (d) { return explicit.indexOf(d.id) !== -1; });
  }

  function canEditApplication(app) {
    return !!app && ['draft', 'incomplete', 'rejected'].indexOf(app.status) !== -1;
  }

  function isIdentityLocked(account) {
    if (!account) return true;
    if (account.role === 'scholar') return true;
    const app = account.application;
    return !!app && ['submitted', 'under_review', 'approved', 'rejected'].indexOf(app.status) !== -1;
  }

  function timelineFor(app) {
    const s = app.status;
    const steps = [];
    function stateFor(key) {
      if (s === 'draft') return 'pending';
      if (s === 'submitted') return { submitted: 'done', review: 'current', evaluation: 'pending', decision: 'pending' }[key];
      if (s === 'under_review') return { submitted: 'done', review: 'done', evaluation: 'current', decision: 'pending' }[key];
      if (s === 'incomplete') return { submitted: 'done', review: 'attention', evaluation: 'pending', decision: 'pending' }[key];
      if (s === 'approved') return { submitted: 'done', review: 'done', evaluation: 'done', decision: 'approved' }[key];
      if (s === 'rejected') return { submitted: 'done', review: 'done', evaluation: 'done', decision: 'rejected' }[key];
      return 'pending';
    }
    const submittedMeta = app.submittedAt ? fmtDateTime(app.submittedAt) : 'Not yet submitted';
    let reviewMeta = 'After you submit';
    if (s === 'incomplete') reviewMeta = 'Action needed — see the message from the office';
    else if (s === 'submitted') reviewMeta = 'In progress';
    else if (app.reviewedAt) reviewMeta = fmtDateTime(app.reviewedAt);
    else if (['under_review', 'approved', 'rejected'].indexOf(s) !== -1) reviewMeta = 'Completed';

    let evalMeta = 'After document review';
    if (s === 'under_review') evalMeta = 'In progress';
    else if (app.decidedAt) evalMeta = 'Completed';
    else if (s === 'incomplete') evalMeta = 'Waiting for your requirement';

    let decisionMeta = 'After evaluation';
    if (app.decidedAt) decisionMeta = fmtDateTime(app.decidedAt);
    else if (s === 'incomplete') decisionMeta = 'On hold';
    else if (s === 'rejected') decisionMeta = 'Completed';

    let decisionTitle = 'Decision';
    if (s === 'approved') decisionTitle = 'Application approved';
    if (s === 'rejected') decisionTitle = 'Application not approved';

    steps.push({ key: 'submitted', title: 'Application submitted', desc: submittedMeta, state: stateFor('submitted') });
    steps.push({ key: 'review', title: 'Document review', desc: reviewMeta, state: stateFor('review') });
    steps.push({ key: 'evaluation', title: 'Evaluation', desc: evalMeta, state: stateFor('evaluation') });
    steps.push({ key: 'decision', title: decisionTitle, desc: decisionMeta, state: stateFor('decision') });
    return steps;
  }

  function miniSteps(app) {
    const tl = timelineFor(app);
    const labels = ['Submitted', 'Review', 'Evaluation', 'Decision'];
    return tl.map(function (step, i) { return { label: labels[i], state: step.state }; });
  }

  function qrPayload(account) {
    const s = account.scholar;
    if (!s) return '';
    const name = formattedName(account.profile).toUpperCase();
    // Input data only (not the full QR payload): the verifier identifies the scholar by ID and name.
    // This keeps the code within QR version 5–6 (max 106 bytes) so a basic phone camera reads it quickly.
    return 'ISKOLAR-CALUMPIT|' + s.scholarId + '|' + name + '|' + s.ay.replace('–', '-') + ' ' + s.sem.split(' ')[0] + ' Sem|' + s.status.toUpperCase();
  }

  /* ----------------------------------------------------------------- seeds */

  function announcementSet(readMap) {
    const all = [
      {
        id: 'ann-release', kind: 'announcement', category: 'Announcement', audience: 'all',
        title: '2nd Semester release schedule for A.Y. 2026–2027', date: '2026-12-21T09:00:00',
        body: 'Approved scholars for A.Y. 2026–2027 may claim their 2nd Semester educational assistance at the Municipal Scholarship Office, Municipal Hall, Poblacion, Calumpit, starting 18 January 2027.\n\nClaiming hours are 8:00 AM to 5:00 PM, Monday to Friday. Present your scholar ID or open your QR ID in the app. Unclaimed assistance may be claimed until 6 February 2027.'
      },
      {
        id: 'ann-holiday', kind: 'announcement', category: 'Announcement', audience: 'all',
        title: 'Holiday schedule: Scholarship Office closed on 25 December and 1 January', date: '2026-12-15T08:00:00',
        body: 'The Municipal Scholarship Office will be closed on 25 December 2026 and 1 January 2027 in observance of the holidays.\n\nThe scholar app remains available for viewing your records and updates. Regular office hours, 8:00 AM to 5:00 PM, resume on 4 January 2027.'
      },
      {
        id: 'ann-renewal', kind: 'announcement', category: 'Announcement', audience: 'scholar',
        title: 'Renewal for A.Y. 2027–2028 opens on 1 February 2027', date: '2026-12-18T09:00:00',
        body: 'Continuing scholars may submit their renewal requirements for A.Y. 2027–2028 from 1 to 26 February 2027.\n\nPrepare your Certificate of Enrollment, latest grades, and Certificate of Good Moral Character. The renewal form will open in the app on 1 February 2027. Late submissions will be processed on a case-to-case basis.'
      },
      {
        id: 'ann-deadline', kind: 'announcement', category: 'Announcement', audience: 'applicant',
        title: 'Applications for A.Y. 2026–2027 close on 15 January 2027', date: '2026-12-20T09:00:00',
        body: 'Senior high school and college students residing in Calumpit may still submit their applications for A.Y. 2026–2027 until 15 January 2027.\n\nComplete your requirements and submit through the scholar app, or visit the Municipal Scholarship Office from Monday to Friday, 8:00 AM to 5:00 PM.'
      }
    ];
    const role = readMap.role || 'applicant';
    return all.filter(function (a) { return a.audience === 'all' || a.audience === role; }).map(function (a) {
      return Object.assign({}, a, { read: !!(readMap[a.id]) });
    });
  }

  function seedSofia() {
    const profile = {
      firstName: 'Maria Sofia', middleName: 'Ledesma', lastName: 'Dela Cruz', preferredName: 'Sofia',
      birthdate: '2006-03-14', sex: 'Female', civilStatus: 'Single',
      mobile: '0917 555 0142', email: 'sofia.delacruz@example.ph',
      house: '24', street: 'Purok 3, San Jose Road', barangay: 'San Jose',
      emergencyName: 'Ramon L. Dela Cruz', emergencyRelation: 'Father', emergencyMobile: '0917 555 0108'
    };
    const notifications = [
      {
        id: 'ntf-sofia-release', kind: 'notification', category: 'Distribution',
        title: 'Your 2nd Semester assistance is scheduled for 18 January',
        date: '2026-12-22T09:05:00', read: false,
        body: 'Your ₱5,000.00 educational assistance for the 2nd Semester of A.Y. 2026–2027 is scheduled for release on 18 January 2027.\n\nClaim it at the Municipal Scholarship Office from 8:00 AM to 5:00 PM and present your QR ID for verification.',
        action: { label: 'View assistance records', to: '/assistance' }
      },
      {
        id: 'ntf-sofia-book', kind: 'notification', category: 'Release',
        title: 'Book allowance released', date: '2026-10-06T10:30:00', read: true,
        body: 'Your ₱1,500.00 book allowance for the 1st Semester of A.Y. 2026–2027 was released on 6 October 2026.\n\nReference number: CMP-FA-2026-1006-0187.',
        action: { label: 'View assistance records', to: '/assistance' }
      }
    ].concat(announcementSet({ role: 'scholar', 'ann-release': true, 'ann-holiday': true, 'ann-renewal': false }));

    const disbursements = [
      { id: 'fa-2026-1', schoolYear: '2026–2027', semester: '1st Semester', type: 'Educational assistance', amount: 5000, status: 'Released', date: '2026-09-12T09:30:00', ref: 'CMP-FA-2026-0912-0187', method: 'Claimed at the Municipal Scholarship Office', receivedBy: 'Maria Sofia L. Dela Cruz', note: 'First release for A.Y. 2026–2027.' },
      { id: 'fa-2026-2', schoolYear: '2026–2027', semester: '1st Semester', type: 'Book allowance', amount: 1500, status: 'Released', date: '2026-10-06T10:15:00', ref: 'CMP-FA-2026-1006-0187', method: 'Claimed at the Municipal Scholarship Office', receivedBy: 'Maria Sofia L. Dela Cruz', note: 'For books and learning materials for the 1st Semester.' },
      { id: 'fa-2026-3', schoolYear: '2026–2027', semester: '2nd Semester', type: 'Educational assistance', amount: 5000, status: 'Scheduled', date: '2027-01-18T08:00:00', ref: null, method: 'Claim at the Municipal Scholarship Office', receivedBy: null, note: 'Bring your scholar ID or open your QR ID for verification. Unclaimed assistance may be claimed until 6 February 2027.' },
      { id: 'fa-2025-1', schoolYear: '2025–2026', semester: '1st Semester', type: 'Educational assistance', amount: 5000, status: 'Released', date: '2025-09-15T09:00:00', ref: 'CMP-FA-2025-0915-0187', method: 'Claimed at the Municipal Scholarship Office', receivedBy: 'Maria Sofia L. Dela Cruz', note: 'First release as a new scholar.' },
      { id: 'fa-2025-2', schoolYear: '2025–2026', semester: '1st Semester', type: 'Book allowance', amount: 1500, status: 'Released', date: '2025-10-08T10:00:00', ref: 'CMP-FA-2025-1008-0187', method: 'Claimed at the Municipal Scholarship Office', receivedBy: 'Maria Sofia L. Dela Cruz', note: 'For books and learning materials for the 1st Semester.' },
      { id: 'fa-2025-3', schoolYear: '2025–2026', semester: '2nd Semester', type: 'Educational assistance', amount: 5000, status: 'Released', date: '2026-01-19T09:15:00', ref: 'CMP-FA-2026-0119-0187', method: 'Claimed at the Municipal Scholarship Office', receivedBy: 'Maria Sofia L. Dela Cruz', note: 'Second semester release for A.Y. 2025–2026.' },
      { id: 'fa-2025-4', schoolYear: '2025–2026', semester: '2nd Semester', type: 'Book allowance', amount: 1500, status: 'Released', date: '2026-02-03T10:20:00', ref: 'CMP-FA-2026-0203-0187', method: 'Claimed at the Municipal Scholarship Office', receivedBy: 'Maria Sofia L. Dela Cruz', note: 'For books and learning materials for the 2nd Semester.' }
    ];

    return {
      id: 'acc_sofia', email: 'sofia.delacruz@example.ph', password: 'demo1234', role: 'scholar',
      demo: true, createdAt: '2025-07-02T10:00:00', applicantId: 'CMP-APP-2025-0187',
      profile: profile,
      prefs: { updates: true, releases: true, renewals: true, announcements: true },
      scholar: {
        scholarId: 'CMP-SCH-2025-0187', status: 'Active',
        program: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Bulacan State University', campus: 'Main Campus, City of Malolos',
        course: 'BS Civil Engineering', yearLevel: '2nd Year',
        generalAverage: 92.25, units: 20, ay: '2026–2027', sem: '1st Semester',
        scholarSince: '2025', approvedOn: '2025-07-18',
        renewal: {
          ay: '2027–2028', opens: '2027-02-01', closes: '2027-02-26',
          requirements: ['Certificate of Enrollment', 'Latest grades', 'Certificate of Good Moral Character']
        },
        verifications: [
          { date: '2026-10-06T10:12:00', purpose: 'Book allowance release', office: 'Municipal Scholarship Office' },
          { date: '2026-09-12T09:28:00', purpose: 'Educational assistance release', office: 'Municipal Scholarship Office' }
        ],
        disbursements: disbursements
      },
      notifications: notifications
    };
  }

  function seedAndrea() {
    const profile = {
      firstName: 'Andrea Mae', middleName: 'Cruz', lastName: 'Dizon', preferredName: 'Andrea',
      birthdate: '2007-07-22', sex: 'Female', civilStatus: 'Single',
      mobile: '0918 555 0173', email: 'andrea.dizon@example.ph',
      house: '12', street: 'Rizal Street', barangay: 'Poblacion',
      emergencyName: 'Lourdes C. Dizon', emergencyRelation: 'Mother', emergencyMobile: '0918 555 0174'
    };
    const docs = {
      psa_birth: { fileName: 'dizon_psa_birth.pdf', uploadedAt: '2026-12-07T15:10:00' },
      enrollment: { fileName: 'dizon_certificate_of_enrollment.pdf', uploadedAt: '2026-12-07T15:12:00' },
      grades: { fileName: 'dizon_report_card.pdf', uploadedAt: '2026-12-07T15:14:00' },
      income: { fileName: 'dizon_certificate_of_indigency.pdf', uploadedAt: '2026-12-07T15:16:00' },
      id_photo: { fileName: 'dizon_2x2_photo.jpg', uploadedAt: '2026-12-07T15:18:00' },
      good_moral: { fileName: 'dizon_good_moral.pdf', uploadedAt: '2026-12-07T15:20:00' }
    };
    const notifications = [
      {
        id: 'ntf-andrea-review', kind: 'notification', category: 'Application',
        title: 'Your application is now under review', date: '2026-12-19T10:30:00', read: false,
        body: 'The Scholarship Office has verified your documents. The scholarship committee is now evaluating your application for A.Y. 2026–2027.\n\nYou do not need to submit anything at this time. We will notify you once a decision is available.',
        action: { label: 'View application', to: '/application' }
      },
      {
        id: 'ntf-andrea-received', kind: 'notification', category: 'Application',
        title: 'Application received', date: '2026-12-08T09:20:00', read: true,
        body: 'We received your application for the Iskolar Calumpit Educational Assistance Program. Your reference number is CMP-APP-2026-0412.\n\nKeep this number for your records. We will notify you when your application moves to the next stage.',
        action: { label: 'View application', to: '/application' }
      }
    ].concat(announcementSet({ role: 'applicant', 'ann-release': false, 'ann-deadline': true, 'ann-holiday': true }));

    return {
      id: 'acc_andrea', email: 'andrea.dizon@example.ph', password: 'demo1234', role: 'applicant',
      demo: true, createdAt: '2026-12-07T14:40:00', applicantId: 'CMP-APP-2026-0412',
      profile: profile,
      prefs: { updates: true, releases: true, renewals: true, announcements: true },
      application: {
        id: 'CMP-APP-2026-0412', status: 'under_review',
        submittedAt: '2026-12-08T09:14:00', reviewedAt: '2026-12-19T10:30:00', decidedAt: null,
        updatedAt: '2026-12-19T10:30:00',
        remarks: 'Your documents have been verified. The scholarship committee is now evaluating your application for A.Y. 2026–2027. You do not need to submit anything at this time.',
        missingDocs: [],
        docs: docs,
        declaration: true,
        declarationAt: '2026-12-08T09:10:00',
        data: Object.assign({}, profile, {
          father: 'Rogelio M. Dizon', mother: 'Lourdes C. Dizon', guardian: '',
          monthlyIncome: '₱10,001 – ₱20,000', dependents: 3,
          school: 'Bulacan Polytechnic College', schoolType: 'Public', level: 'College',
          course: 'BS Information Technology', yearLevel: '1st Year', average: 90.5, units: 18,
          schoolAddress: 'City of Malolos, Bulacan'
        })
      },
      notifications: notifications
    };
  }

  function seedMiguel() {
    const profile = {
      firstName: 'Miguel Angelo', middleName: 'Torres', lastName: 'Ramos', preferredName: 'Miguel',
      birthdate: '2006-11-03', sex: 'Male', civilStatus: 'Single',
      mobile: '0995 555 0128', email: 'miguel.ramos@example.ph',
      house: '8', street: 'Mabini Street', barangay: 'San Marcos',
      emergencyName: 'Teresita T. Ramos', emergencyRelation: 'Mother', emergencyMobile: '0995 555 0129'
    };
    const docs = {
      psa_birth: { fileName: 'ramos_psa_birth.pdf', uploadedAt: '2026-12-09T16:05:00' },
      enrollment: { fileName: 'ramos_certificate_of_enrollment.pdf', uploadedAt: '2026-12-09T16:07:00' },
      grades: { fileName: 'ramos_report_card.pdf', uploadedAt: '2026-12-09T16:09:00' },
      id_photo: { fileName: 'ramos_2x2_photo.jpg', uploadedAt: '2026-12-09T16:12:00' },
      good_moral: { fileName: 'ramos_good_moral.pdf', uploadedAt: '2026-12-09T16:15:00' }
    };
    const notifications = [
      {
        id: 'ntf-miguel-missing', kind: 'notification', category: 'Application',
        title: 'Action needed: 1 requirement is missing', date: '2026-12-17T14:05:00', read: false,
        body: 'Your application is missing Proof of Income (Certificate of Indigency, ITR, or latest payslip).\n\nUpload it on or before 8 January 2027 so the Scholarship Office can continue reviewing your application. Your other five requirements have been received.',
        action: { label: 'Upload requirement', to: '/application', step: 4 }
      },
      {
        id: 'ntf-miguel-received', kind: 'notification', category: 'Application',
        title: 'Application received', date: '2026-12-10T11:40:00', read: true,
        body: 'We received your application for the Iskolar Calumpit Educational Assistance Program. Your reference number is CMP-APP-2026-0437.\n\nKeep this number for your records. We will notify you when your application moves to the next stage.',
        action: { label: 'View application', to: '/application' }
      }
    ].concat(announcementSet({ role: 'applicant', 'ann-release': false, 'ann-deadline': false, 'ann-holiday': true }));

    return {
      id: 'acc_miguel', email: 'miguel.ramos@example.ph', password: 'demo1234', role: 'applicant',
      demo: true, createdAt: '2026-12-09T15:50:00', applicantId: 'CMP-APP-2026-0437',
      profile: profile,
      prefs: { updates: true, releases: false, renewals: true, announcements: true },
      application: {
        id: 'CMP-APP-2026-0437', status: 'incomplete',
        submittedAt: '2026-12-10T11:32:00', reviewedAt: '2026-12-17T14:05:00', decidedAt: null,
        updatedAt: '2026-12-17T14:05:00',
        remarks: 'Your application is incomplete. Upload your Proof of Income (Certificate of Indigency, ITR, or latest payslip) on or before 8 January 2027. Your other five requirements have been received.',
        missingDocs: ['income'],
        docs: docs,
        declaration: true,
        declarationAt: '2026-12-10T11:28:00',
        data: Object.assign({}, profile, {
          father: 'Reynaldo P. Ramos', mother: 'Teresita T. Ramos', guardian: '',
          monthlyIncome: 'Below ₱10,000', dependents: 4,
          school: 'Calumpit National High School', schoolType: 'Public', level: 'Senior High School',
          course: 'Science, Technology, Engineering and Mathematics (STEM)', yearLevel: 'Grade 12',
          average: 89.25, units: null, schoolAddress: 'Brgy. San Marcos, Calumpit, Bulacan'
        })
      },
      notifications: notifications
    };
  }

  function seedDB() {
    return {
      version: DB_VERSION,
      sessionId: null,
      accounts: {
        acc_sofia: seedSofia(),
        acc_andrea: seedAndrea(),
        acc_miguel: seedMiguel()
      }
    };
  }

  function newApplicantNotifications() {
    return [
      {
        id: 'ntf-welcome-' + Date.now(), kind: 'notification', category: 'Account',
        title: 'Welcome to Iskolar', date: isoNow(), read: false,
        body: 'Your account is ready. Complete your personal information and submit your scholarship application before 15 January 2027.\n\nYou can save your progress at any time and return to it later.',
        action: { label: 'Go to home', to: '/home' }
      }
    ].concat(announcementSet({ role: 'applicant', 'ann-deadline': false, 'ann-release': true, 'ann-holiday': false }));
  }

  /* Verify seeded totals once, at boot. */
  (function verifySeed() {
    const sofia = seedSofia();
    const all = totalsFor(sofia, null);
    const current = totalsFor(sofia, sofia.scholar.ay);
    const previous = totalsFor(sofia, '2025–2026');
    console.assert(all.released === 19500, 'All-time released should total ₱19,500.00');
    console.assert(current.released === 6500, 'Current A.Y. released should total ₱6,500.00');
    console.assert(current.scheduled === 5000, 'Current A.Y. scheduled should total ₱5,000.00');
    console.assert(previous.released === 13000, 'A.Y. 2025–2026 released should total ₱13,000.00');
    console.assert(current.released + current.scheduled === current.rows.reduce(function (s, d) { return s + d.amount; }, 0), 'Current A.Y. totals must reconcile');
  })();

  global.IskolarData = {
    DB_KEY: DB_KEY, DB_VERSION: DB_VERSION, CURRENT_AY: CURRENT_AY,
    BARANGAYS: BARANGAYS, DOC_TYPES: DOC_TYPES, INCOME_RANGES: INCOME_RANGES,
    LEVELS: LEVELS, YEAR_LEVELS: YEAR_LEVELS, WIZARD_STEPS: WIZARD_STEPS,
    STATUS: STATUS, DEMO_ORDER: DEMO_ORDER,
    parseDate: parseDate, isoNow: isoNow, isoDate: isoDate, pad2: pad2,
    fmtDate: fmtDate, fmtTime: fmtTime, fmtDateTime: fmtDateTime, fmtLongDate: fmtLongDate,
    ageFrom: ageFrom, greeting: greeting, fmtPeso: fmtPeso, escapeHtml: escapeHtml,
    normalizeMobile: normalizeMobile, validMobile: validMobile, prettyMobile: prettyMobile, validEmail: validEmail,
    formattedName: formattedName, displayName: displayName, shortName: shortName, initials: initials,
    addressLine: addressLine, unreadCount: unreadCount, sortedNotifications: sortedNotifications,
    disbursementsSorted: disbursementsSorted, nextRelease: nextRelease, totalsFor: totalsFor, schoolYears: schoolYears,
    docsUploaded: docsUploaded, missingDocsList: missingDocsList, canEditApplication: canEditApplication,
    isIdentityLocked: isIdentityLocked, timelineFor: timelineFor, miniSteps: miniSteps, qrPayload: qrPayload,
    seedDB: seedDB, newApplicantNotifications: newApplicantNotifications,
    DEMO_LABELS: {
      acc_sofia: 'Approved scholar · Active',
      acc_andrea: 'Applicant · Under review',
      acc_miguel: 'Applicant · Incomplete'
    }
  };
})(window);
