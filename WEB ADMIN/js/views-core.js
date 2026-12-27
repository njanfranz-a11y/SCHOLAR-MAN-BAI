/* ==========================================================================
   Iskolar ng Calumpit — Core Views: Login, Dashboard, Applications, Scholars
   ========================================================================== */
(function (global) {
  'use strict';

  const D = global.AdminData;
  const esc = D.esc;

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function pill(label, cls) {
    return '<span class="pill ' + (cls || 'pill--neutral') + '">' + esc(label) + '</span>';
  }

  function barChartHtml(rows) {
    const max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    return '<div class="bar-chart">' + rows.map(function (r) {
      const pct = Math.round((r.value / max) * 100);
      return '<div class="bar-row">' +
        '<span class="bar-row__label" title="' + esc(r.label) + '">' + esc(r.label) + '</span>' +
        '<div class="bar-row__track"><div class="bar-row__fill ' + (r.cls || '') + '" style="width:' + pct + '%"></div></div>' +
        '<span class="bar-row__val">' + esc(r.display != null ? r.display : r.value) + '</span>' +
      '</div>';
    }).join('') + '</div>';
  }

  function emptyHtml(ico, title, desc, btnHtml) {
    return '<div class="card empty"><div class="empty__ico">' + icon(ico) + '</div>' +
      '<h3>' + esc(title) + '</h3><p>' + esc(desc) + '</p>' + (btnHtml || '') + '</div>';
  }

  /* ---------------------------------------------------------------- Login */

  function viewLogin(err) {
    return '<div class="login-shell"><div class="login-frame">' +
      '<section class="login-hero">' +
        '<div class="login-hero__brand">' +
          '<img class="login-hero__seal" src="../MOBILE/assets/img/seal.png" alt="Calumpit Scholarship Seal">' +
          '<div><div class="login-hero__wordmark">ISKOLAR</div><div class="login-hero__sub">Municipality of Calumpit, Bulacan</div></div>' +
        '</div>' +
        '<div class="login-hero__copy">' +
          '<span class="login-hero__eyebrow">Municipal Scholarship Office</span>' +
          '<h1>Scholarship Management System</h1>' +
          '<p>Administrative portal for Calumpit scholarship operations.</p>' +
          '<div class="login-hero__list">' +
            '<div class="login-hero__item">' + icon('file') + '<span>Review applications &amp; verify requirements</span></div>' +
            '<div class="login-hero__item">' + icon('cap') + '<span>Manage active scholars &amp; QR IDs</span></div>' +
            '<div class="login-hero__item">' + icon('wallet') + '<span>Track financial assistance &amp; reports</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="login-hero__foot">Iskolar Calumpit Educational Assistance Program · Authorized Personnel Only</div>' +
      '</section>' +
      '<section class="login-panel">' +
        '<div class="login-card">' +
          '<h2>Staff Sign In</h2>' +
          '<p class="login-card__lead">Sign in with your municipal staff credentials. Public registration is disabled.</p>' +
          (err ? '<div class="callout callout--red" style="margin-bottom:14px">' + icon('alert') + '<span>' + esc(err) + '</span></div>' : '') +
          '<form id="loginForm" data-form="login">' +
            '<div class="field"><label for="loginUser">Username or Email <span class="req">*</span></label>' +
              '<input class="input" id="loginUser" name="username" type="text" placeholder="e.g. admin.cruz" required autocomplete="username"></div>' +
            '<div class="field"><label for="loginPass">Password <span class="req">*</span></label>' +
              '<input class="input" id="loginPass" name="password" type="password" placeholder="Enter password" required autocomplete="current-password"></div>' +
            '<button class="btn btn--primary" type="submit" style="width:100%">Sign in to Admin Portal' + icon('chevron') + '</button>' +
          '</form>' +
          '<div class="login-quick">' +
            '<div class="login-quick__title">Role Access Accounts · Password: <code style="font-weight:700;color:var(--text)">password123</code></div>' +
            '<div class="login-quick__grid">' +
              '<button class="login-quick__btn" type="button" data-action="quick-login" data-user="superadmin"><strong>Super Admin</strong><span>superadmin</span></button>' +
              '<button class="login-quick__btn" type="button" data-action="quick-login" data-user="admin.cruz"><strong>Administrator</strong><span>admin.cruz</span></button>' +
              '<button class="login-quick__btn" type="button" data-action="quick-login" data-user="reviewer.santos"><strong>App Reviewer</strong><span>reviewer.santos</span></button>' +
              '<button class="login-quick__btn" type="button" data-action="quick-login" data-user="dist.reyes"><strong>Distribution Staff</strong><span>dist.reyes</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
    '</div></div>';
  }

  /* ------------------------------------------------------------ Dashboard */

  function viewDashboard(db, staff) {
    const apps = db.applications;
    const submitted = apps.filter(function (a) { return a.status === 'submitted'; }).length;
    const underReview = apps.filter(function (a) { return a.status === 'under_review'; }).length;
    const returned = apps.filter(function (a) { return a.status === 'returned'; }).length;
    const approved = apps.filter(function (a) { return a.status === 'approved'; }).length;
    const rejected = apps.filter(function (a) { return a.status === 'rejected'; }).length;
    const activeScholars = db.scholars.filter(function (s) { return s.status === 'Active'; }).length;
    const totalSuccessfulTx = db.transactions.filter(function (t) { return t.status === 'Successful'; }).length;
    const totalDistributed = db.transactions
      .filter(function (t) { return t.status === 'Successful'; })
      .reduce(function (sum, t) { return sum + Number(t.amount || 0); }, 0);

    const quicks = [];
    if (D.hasPerm(staff, 'applications_view')) quicks.push({ route: 'applications', ico: 'file', label: 'Review Queue (' + (submitted + underReview) + ')', cls: 'btn--primary' });
    if (D.hasPerm(staff, 'assistance_record')) quicks.push({ route: 'assistance', ico: 'wallet', label: 'Record Release', cls: 'btn--amber' });
    if (D.hasPerm(staff, 'scholars_manage')) quicks.push({ route: 'scholars', ico: 'cap', label: 'Scholars', cls: 'btn--ghost' });
    if (D.hasPerm(staff, 'notifications_manage')) quicks.push({ route: 'notifications', ico: 'bell', label: 'Announce', cls: 'btn--ghost' });

    const hero =
      '<section class="dash-hero">' +
        '<div>' +
          '<div class="dash-hero__eyebrow">' + esc(db.settings.officeName) + ' · A.Y. ' + esc(db.settings.currentAy) + '</div>' +
          '<h2 class="dash-hero__title">Welcome back, ' + esc(staff.name.split(' ')[0]) + '</h2>' +
          '<p class="dash-hero__sub">' + (submitted + underReview) + ' active applications awaiting action · ' + activeScholars + ' active scholars enrolled.</p>' +
        '</div>' +
        (quicks.length ? '<div class="dash-hero__actions">' + quicks.map(function (q) {
          return '<button class="btn ' + q.cls + '" type="button" data-nav="' + q.route + '">' + icon(q.ico, 'icon--sm') + esc(q.label) + '</button>';
        }).join('') + '</div>' : '') +
      '</section>';

    const kpis =
      '<div class="kpi-grid">' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Registered Applicants</span><span class="kpi__icon">' + icon('file') + '</span></div>' +
          '<div class="kpi__val">' + apps.length + '</div><div class="kpi__sub">' + approved + ' approved total</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Approved Scholars</span><span class="kpi__icon kpi__icon--green">' + icon('cap') + '</span></div>' +
          '<div class="kpi__val">' + activeScholars + '</div><div class="kpi__sub">Active A.Y. ' + esc(db.settings.currentAy) + '</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Pending / Submitted</span><span class="kpi__icon">' + icon('clock') + '</span></div>' +
          '<div class="kpi__val">' + submitted + '</div><div class="kpi__sub">Awaiting initial check</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Under Review</span><span class="kpi__icon kpi__icon--amber">' + icon('eye') + '</span></div>' +
          '<div class="kpi__val">' + underReview + '</div><div class="kpi__sub">' + returned + ' returned · ' + rejected + ' rejected</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Assistance Distributed</span><span class="kpi__icon kpi__icon--green">' + icon('wallet') + '</span></div>' +
          '<div class="kpi__val kpi__val--peso">' + esc(D.fmtPeso(totalDistributed)) + '</div><div class="kpi__sub">' + totalSuccessfulTx + ' successful releases</div></div>' +
      '</div>';

    const statusChart = barChartHtml([
      { label: 'Submitted', value: submitted, cls: '' },
      { label: 'Under Review', value: underReview, cls: 'bar-row__fill--amber' },
      { label: 'Returned', value: returned, cls: 'bar-row__fill--amber' },
      { label: 'Approved', value: approved, cls: 'bar-row__fill--green' },
      { label: 'Rejected', value: rejected, cls: 'bar-row__fill--red' }
    ]);

    const batchChart = barChartHtml(db.batches.map(function (b) {
      const claimed = db.transactions.filter(function (t) { return t.batchId === b.id && t.status === 'Successful'; }).length;
      const eligible = db.scholars.filter(function (s) { return s.status === 'Active' && s.programId === b.programId; }).length || 1;
      return { label: b.name, value: claimed, display: claimed + ' / ' + eligible, cls: 'bar-row__fill--green' };
    }));

    const recentApps = apps.slice().sort(function (a, b) {
      return new Date(b.submittedAt) - new Date(a.submittedAt);
    }).slice(0, 5);

    const recentRows = recentApps.map(function (a) {
      const st = D.APP_STATUSES[a.status] || { label: a.status, pill: 'pill--neutral' };
      return '<tr>' +
        '<td><span class="table__main">' + esc(a.personal.fullName) + '</span><span class="table__sub">' + esc(a.id) + '</span></td>' +
        '<td><span class="table__main">' + esc(a.programName) + '</span><span class="table__sub">' + esc(a.education.school) + '</span></td>' +
        '<td>' + pill(st.label, st.pill) + '</td>' +
        '<td class="table__actions">' + (D.hasPerm(staff, 'applications_view')
          ? '<button class="btn btn--sm btn--ghost" type="button" data-action="open-app" data-id="' + esc(a.id) + '">Review</button>'
          : '<span class="small">' + esc(D.fmtDate(a.submittedAt)) + '</span>') + '</td>' +
      '</tr>';
    }).join('');

    const openPeriods = db.periods.filter(function (p) { return p.isOpen; });
    const deadlinesHtml = openPeriods.length
      ? openPeriods.map(function (p) {
          return '<div class="feed-item"><span class="feed-item__dot" style="background:var(--amber)"></span>' +
            '<div><strong>' + esc(p.name) + '</strong><span>Closes ' + esc(D.fmtDate(p.closeDate)) + ' · ' + p.slots + ' slots</span></div></div>';
        }).join('')
      : '<div class="card--pad small">No open application periods at the moment.</div>';

    const logsHtml = db.activityLogs.slice(0, 4).map(function (l) {
      return '<div class="feed-item"><span class="feed-item__dot"></span>' +
        '<div><strong>' + esc(l.action) + '</strong><span>' + esc(l.staff) + ' · ' + esc(l.target) + ' · ' + esc(D.fmtDateTime(l.date)) + '</span></div></div>';
    }).join('');

    return hero + kpis +
      '<div class="grid-2">' +
        '<section class="card"><div class="card__head"><h3>Application Status Overview</h3><span class="small">' + apps.length + ' total</span></div><div class="card--pad">' + statusChart + '</div></section>' +
        '<section class="card"><div class="card__head"><h3>Financial Assistance Distribution</h3><span class="small">Claimed / Eligible</span></div><div class="card--pad">' + batchChart + '</div></section>' +
      '</div>' +
      '<div class="grid-main">' +
        '<section class="card"><div class="card__head"><h3>Recent Application Submissions</h3>' +
          (D.hasPerm(staff, 'applications_view') ? '<button class="btn btn--sm btn--ghost" type="button" data-nav="applications">View all</button>' : '') +
          '</div><div class="table-wrap"><table class="table"><thead><tr><th>Applicant</th><th>Program &amp; School</th><th>Status</th><th></th></tr></thead><tbody>' + recentRows + '</tbody></table></div></section>' +
        '<div style="display:flex;flex-direction:column;gap:16px">' +
          '<section class="card"><div class="card__head"><h3>Upcoming Deadlines</h3></div>' + deadlinesHtml + '</section>' +
          '<section class="card"><div class="card__head"><h3>Recent Activity</h3></div>' + logsHtml + '</section>' +
        '</div>' +
      '</div>';
  }

  /* ---------------------------------------------- Application Management */

  function viewApplications(db, staff, f) {
    const search = (f.search || '').toLowerCase();
    const list = db.applications.filter(function (a) {
      if (search && a.personal.fullName.toLowerCase().indexOf(search) === -1 && a.id.toLowerCase().indexOf(search) === -1) return false;
      if (f.ay && f.ay !== 'all' && a.ay !== f.ay) return false;
      if (f.program && f.program !== 'all' && a.programId !== f.program) return false;
      if (f.status && f.status !== 'all' && a.status !== f.status) return false;
      if (f.date && a.submittedAt.slice(0, 10) !== f.date) return false;
      return true;
    }).sort(function (a, b) {
      if (f.sort === 'oldest') return new Date(a.submittedAt) - new Date(b.submittedAt);
      if (f.sort === 'name') return a.personal.fullName.localeCompare(b.personal.fullName);
      return new Date(b.submittedAt) - new Date(a.submittedAt);
    });

    const ays = Array.from(new Set(db.applications.map(function (a) { return a.ay; })));
    const toolbar =
      '<div class="toolbar"><div class="filters">' +
        '<div class="search-box">' + icon('search') + '<input class="input" type="search" placeholder="Search name or ref. no..." data-filter-input="app.search" value="' + esc(f.search || '') + '"></div>' +
        '<select class="select" style="width:auto;min-width:140px" data-filter="app.status"><option value="all">All statuses</option>' +
          Object.keys(D.APP_STATUSES).map(function (k) {
            return '<option value="' + k + '"' + (f.status === k ? ' selected' : '') + '>' + esc(D.APP_STATUSES[k].label) + '</option>';
          }).join('') + '</select>' +
        '<select class="select" style="width:auto;min-width:155px" data-filter="app.program"><option value="all">All programs</option>' +
          db.programs.map(function (p) {
            return '<option value="' + esc(p.id) + '"' + (f.program === p.id ? ' selected' : '') + '>' + esc(p.code) + ' · ' + esc(p.name) + '</option>';
          }).join('') + '</select>' +
        '<select class="select" style="width:auto;min-width:130px" data-filter="app.ay"><option value="all">All years</option>' +
          ays.map(function (y) { return '<option value="' + esc(y) + '"' + (f.ay === y ? ' selected' : '') + '>A.Y. ' + esc(y) + '</option>'; }).join('') + '</select>' +
        '<input class="input" type="date" style="width:auto" title="Filter by submission date" data-filter="app.date" value="' + esc(f.date || '') + '">' +
        '<select class="select" style="width:auto;min-width:130px" data-filter="app.sort">' +
          '<option value="newest"' + (f.sort !== 'oldest' && f.sort !== 'name' ? ' selected' : '') + '>Newest first</option>' +
          '<option value="oldest"' + (f.sort === 'oldest' ? ' selected' : '') + '>Oldest first</option>' +
          '<option value="name"' + (f.sort === 'name' ? ' selected' : '') + '>Name A–Z</option>' +
        '</select>' +
      '</div></div>';

    if (!list.length) {
      return toolbar + emptyHtml('file', 'No matching applications', 'Adjust your search or filters to view scholarship applications.',
        '<button class="btn btn--ghost" type="button" data-action="clear-filters" data-scope="app">Clear filters</button>');
    }

    const rows = list.map(function (a) {
      const st = D.APP_STATUSES[a.status] || { label: a.status, pill: 'pill--neutral' };
      const docCount = Object.keys(a.docs || {}).length;
      return '<tr>' +
        '<td><span class="table__main">' + esc(a.personal.fullName) + '</span><span class="table__sub mono">' + esc(a.id) + ' · Brgy. ' + esc(a.personal.barangay) + '</span></td>' +
        '<td><span class="table__main">' + esc(a.programName) + '</span><span class="table__sub">A.Y. ' + esc(a.ay) + ' · ' + esc(a.education.school) + '</span></td>' +
        '<td>' + esc(D.fmtDate(a.submittedAt)) + '</td>' +
        '<td>' + docCount + ' / ' + D.DOC_TYPES.length + ' docs</td>' +
        '<td>' + pill(st.label, st.pill) + '</td>' +
        '<td class="table__actions"><button class="btn btn--sm btn--primary" type="button" data-action="open-app" data-id="' + esc(a.id) + '">Open</button></td>' +
      '</tr>';
    }).join('');

    return toolbar +
      '<div class="card"><div class="table-wrap"><table class="table">' +
        '<thead><tr><th>Applicant &amp; Ref.</th><th>Program &amp; School</th><th>Submitted</th><th>Requirements</th><th>Status</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>';
  }

  function openApplicationModal(db, staff, appId, openModal) {
    const a = db.applications.filter(function (x) { return x.id === appId; })[0];
    if (!a) return;
    const st = D.APP_STATUSES[a.status] || { label: a.status, pill: 'pill--neutral' };
    const docRows = D.DOC_TYPES.map(function (d) {
      const f = a.docs && a.docs[d.id];
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px">' +
        '<span><strong>' + esc(d.name) + '</strong><br><span class="small">' + (f ? esc(f.fileName) + ' · ' + esc(D.fmtDateTime(f.uploadedAt)) : 'Not uploaded') + '</span></span>' +
        '<div style="display:flex;align-items:center;gap:8px">' +
          (f ? '<button class="btn btn--sm btn--ghost" type="button" data-action="preview-app-doc" data-id="' + esc(a.id) + '" data-doc="' + esc(d.id) + '">Preview</button>' : '') +
          (f ? pill('Uploaded', 'pill--green') : pill('Missing', 'pill--red')) +
        '</div>' +
      '</div>';
    }).join('');

    const timelineLogs = db.activityLogs.filter(function (l) {
      return l.target && l.target.indexOf(a.id) !== -1;
    });
    const timelineHtml = timelineLogs.length
      ? timelineLogs.map(function (l) {
          return '<div class="feed-item" style="padding:8px 0"><span class="feed-item__dot"></span>' +
            '<div><strong>' + esc(l.action) + '</strong><span>' + esc(l.staff) + ' · ' + esc(D.fmtDateTime(l.date)) + '</span></div></div>';
        }).join('')
      : '<p class="small">Submitted on ' + esc(D.fmtDateTime(a.submittedAt)) + '.</p>';

    const body =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px;flex-wrap:wrap">' +
        '<div><div class="small mono">Reference: ' + esc(a.id) + ' · A.Y. ' + esc(a.ay) + '</div>' +
        '<h3 class="display" style="font-size:20px;margin-top:2px">' + esc(a.personal.fullName) + '</h3></div>' +
        pill(st.label, st.pill) +
      '</div>' +
      (a.remarks ? '<div class="callout callout--amber" style="margin-bottom:16px">' + icon('info') + '<div><strong>Staff Remarks</strong><p>' + esc(a.remarks) + '</p></div></div>' : '') +
      '<h4 class="display" style="margin:14px 0 8px">Personal Information</h4>' +
      '<dl class="info-grid">' +
        '<div class="info-item"><dt>Birthdate &amp; Sex</dt><dd>' + esc(D.fmtDate(a.personal.birthdate)) + ' · ' + esc(a.personal.sex) + '</dd></div>' +
        '<div class="info-item"><dt>Civil Status</dt><dd>' + esc(a.personal.civilStatus) + '</dd></div>' +
        '<div class="info-item"><dt>Mobile &amp; Email</dt><dd>' + esc(a.personal.mobile) + ' · ' + esc(a.personal.email) + '</dd></div>' +
        '<div class="info-item"><dt>Home Address</dt><dd>' + esc(a.personal.address) + '</dd></div>' +
        '<div class="info-item"><dt>Emergency Contact</dt><dd>' + esc(a.personal.emergency) + '</dd></div>' +
      '</dl>' +
      '<h4 class="display" style="margin:18px 0 8px">Family Background</h4>' +
      '<dl class="info-grid">' +
        '<div class="info-item"><dt>Father</dt><dd>' + esc(a.family.father || '—') + '</dd></div>' +
        '<div class="info-item"><dt>Mother</dt><dd>' + esc(a.family.mother || '—') + '</dd></div>' +
        '<div class="info-item"><dt>Monthly Income</dt><dd>' + esc(a.family.monthlyIncome) + '</dd></div>' +
        '<div class="info-item"><dt>Dependents</dt><dd>' + esc(a.family.dependents) + '</dd></div>' +
      '</dl>' +
      '<h4 class="display" style="margin:18px 0 8px">Educational &amp; Scholarship Details</h4>' +
      '<dl class="info-grid">' +
        '<div class="info-item"><dt>Program</dt><dd>' + esc(a.programName) + '</dd></div>' +
        '<div class="info-item"><dt>School</dt><dd>' + esc(a.education.school) + ' (' + esc(a.education.schoolType) + ')</dd></div>' +
        '<div class="info-item"><dt>Course / Year</dt><dd>' + esc(a.education.course) + ' · ' + esc(a.education.yearLevel) + '</dd></div>' +
        '<div class="info-item"><dt>General Average</dt><dd>' + esc(a.education.average) + (a.education.units ? ' · ' + a.education.units + ' units' : '') + '</dd></div>' +
      '</dl>' +
      '<h4 class="display" style="margin:18px 0 8px">Uploaded Requirements</h4>' + docRows +
      '<h4 class="display" style="margin:18px 0 8px">Application Timeline</h4>' + timelineHtml;

    const canReview = D.hasPerm(staff, 'applications_review');
    const canDecide = D.hasPerm(staff, 'applications_decide');
    let foot = '<button class="btn btn--ghost" type="button" data-action="close-modal">Close</button>';
    if (canReview && a.status === 'submitted') {
      foot += '<button class="btn btn--soft" type="button" data-action="app-under-review" data-id="' + esc(a.id) + '">Mark Under Review</button>';
    }
    if (canReview && a.status !== 'approved' && a.status !== 'rejected') {
      foot += '<button class="btn btn--amber" type="button" data-action="app-return-prompt" data-id="' + esc(a.id) + '">Return for Correction</button>';
    }
    if (canDecide && a.status !== 'approved' && a.status !== 'rejected') {
      foot += '<button class="btn btn--danger" type="button" data-action="app-reject-prompt" data-id="' + esc(a.id) + '">Reject</button>';
      foot += '<button class="btn btn--success" type="button" data-action="app-approve-prompt" data-id="' + esc(a.id) + '">Approve</button>';
    }

    openModal({ title: 'Application Details', body: body, foot: foot, wide: true });
  }

  /* -------------------------------------------------- Scholar Management */

  function viewScholars(db, staff, f) {
    const search = (f.search || '').toLowerCase();
    const list = db.scholars.filter(function (s) {
      if (search && s.fullName.toLowerCase().indexOf(search) === -1 && s.scholarId.toLowerCase().indexOf(search) === -1) return false;
      if (f.ay && f.ay !== 'all' && s.ay !== f.ay) return false;
      if (f.program && f.program !== 'all' && s.programId !== f.program) return false;
      if (f.status && f.status !== 'all' && s.status !== f.status) return false;
      return true;
    });

    const ays = Array.from(new Set(db.scholars.map(function (s) { return s.ay; })));
    const canManage = D.hasPerm(staff, 'scholars_manage');

    const toolbar =
      '<div class="toolbar"><div class="filters">' +
        '<div class="search-box">' + icon('search') + '<input class="input" type="search" placeholder="Search name or Scholar ID..." data-filter-input="sch.search" value="' + esc(f.search || '') + '"></div>' +
        '<select class="select" style="width:auto;min-width:140px" data-filter="sch.status"><option value="all">All statuses</option>' +
          ['Active', 'Inactive', 'Graduated'].map(function (st) {
            return '<option value="' + st + '"' + (f.status === st ? ' selected' : '') + '>' + st + '</option>';
          }).join('') + '</select>' +
        '<select class="select" style="width:auto;min-width:155px" data-filter="sch.program"><option value="all">All programs</option>' +
          db.programs.map(function (p) {
            return '<option value="' + esc(p.id) + '"' + (f.program === p.id ? ' selected' : '') + '>' + esc(p.code) + ' · ' + esc(p.name) + '</option>';
          }).join('') + '</select>' +
        '<select class="select" style="width:auto;min-width:130px" data-filter="sch.ay"><option value="all">All years</option>' +
          ays.map(function (y) { return '<option value="' + esc(y) + '"' + (f.ay === y ? ' selected' : '') + '>A.Y. ' + esc(y) + '</option>'; }).join('') + '</select>' +
      '</div>' +
      (canManage ? '<div style="display:flex;gap:8px">' +
        '<button class="btn btn--ghost" type="button" data-action="open-import-scholars">' + icon('upload', 'icon--sm') + 'Import CSV</button>' +
        '<button class="btn btn--primary" type="button" data-action="open-add-scholar">' + icon('plus', 'icon--sm') + 'Add Existing Scholar</button>' +
      '</div>' : '') +
      '</div>';

    if (!list.length) {
      return toolbar + emptyHtml('cap', 'No matching scholars', 'Adjust your filters or add an existing scholar record.',
        '<button class="btn btn--ghost" type="button" data-action="clear-filters" data-scope="sch">Clear filters</button>');
    }

    const rows = list.map(function (s) {
      const actPill = s.activationStatus === 'Activated' ? pill('Mobile Activated', 'pill--green') : pill('Pending Activation', 'pill--gold');
      return '<tr>' +
        '<td><span class="table__main">' + esc(s.fullName) + '</span><span class="table__sub mono">' + esc(s.scholarId) + ' · Brgy. ' + esc(s.barangay) + '</span></td>' +
        '<td><span class="table__main">' + esc(s.school) + '</span><span class="table__sub">' + esc(s.course) + ' · ' + esc(s.yearLevel) + '</span></td>' +
        '<td><span class="table__main">' + esc(s.programName) + '</span><span class="table__sub">A.Y. ' + esc(s.ay) + ' · Since ' + esc(s.scholarSince) + '</span></td>' +
        '<td>' + actPill + '</td>' +
        '<td>' + pill(s.status, s.status === 'Active' ? 'pill--green' : 'pill--neutral') + '</td>' +
        '<td class="table__actions"><button class="btn btn--sm btn--primary" type="button" data-action="open-scholar" data-id="' + esc(s.scholarId) + '">Profile &amp; QR</button></td>' +
      '</tr>';
    }).join('');

    return toolbar +
      '<div class="card"><div class="table-wrap"><table class="table">' +
        '<thead><tr><th>Scholar &amp; ID</th><th>School &amp; Course</th><th>Program &amp; Year</th><th>Mobile App</th><th>Status</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>';
  }

  function openScholarModal(db, staff, scholarId, openModal) {
    const s = db.scholars.filter(function (x) { return x.scholarId === scholarId; })[0];
    if (!s) return;
    const qrPayload = 'ISKOLAR-CALUMPIT|' + s.scholarId + '|' + s.fullName + '|' + s.ay + '|' + s.status;
    const qrSvg = global.QR ? global.QR.toSvg(qrPayload, { label: 'Scholar QR' }) : '';
    const txs = db.transactions.filter(function (t) { return t.scholarId === s.scholarId; });
    const histRows = (s.history || []).map(function (h) {
      return '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px">' +
        '<span><strong>A.Y. ' + esc(h.ay) + '</strong> · ' + esc(h.type) + '</span>' +
        '<span class="small">' + esc(D.fmtDate(h.date)) + ' · ' + esc(h.status) + '</span></div>';
    }).join('') || '<p class="small">No prior history recorded.</p>';

    const txRows = txs.map(function (t) {
      return '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px">' +
        '<span><strong>' + esc(D.fmtPeso(t.amount)) + '</strong> · ' + esc(t.period) + ' (A.Y. ' + esc(t.ay) + ')<br><span class="small mono">' + esc(t.ref) + ' · ' + esc(D.fmtDateTime(t.claimedAt)) + '</span></span>' +
        pill(t.status, t.status === 'Successful' ? 'pill--green' : 'pill--red') + '</div>';
    }).join('') || '<p class="small">No financial assistance transactions yet.</p>';

    const body =
      '<div style="display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap;margin-bottom:18px">' +
        (qrSvg ? '<div class="qr-box">' + qrSvg + '</div>' : '') +
        '<div style="flex:1;min-width:220px">' +
          '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">' + pill(s.status, 'pill--green') +
            pill(s.activationStatus || 'Activated', s.activationStatus === 'Activated' ? 'pill--blue' : 'pill--gold') + '</div>' +
          '<h3 class="display" style="font-size:22px">' + esc(s.fullName) + '</h3>' +
          '<p class="mono" style="font-weight:700;color:var(--brand-600);margin:2px 0 10px">' + esc(s.scholarId) + '</p>' +
          (s.activationCode ? '<div class="callout callout--amber">' + icon('lock') + '<span>Mobile Activation Code: <strong class="mono">' + esc(s.activationCode) + '</strong></span></div>' : '') +
        '</div>' +
      '</div>' +
      '<dl class="info-grid" style="margin-bottom:18px">' +
        '<div class="info-item"><dt>Program</dt><dd>' + esc(s.programName) + '</dd></div>' +
        '<div class="info-item"><dt>School &amp; Course</dt><dd>' + esc(s.school) + ' · ' + esc(s.course) + ' (' + esc(s.yearLevel) + ')</dd></div>' +
        '<div class="info-item"><dt>Contact</dt><dd>' + esc(s.mobile) + ' · ' + esc(s.email) + '</dd></div>' +
        '<div class="info-item"><dt>Address</dt><dd>' + esc(s.address) + '</dd></div>' +
      '</dl>' +
      '<h4 class="display" style="margin:14px 0 6px">Scholarship &amp; Renewal History</h4>' + histRows +
      '<h4 class="display" style="margin:16px 0 6px">Financial Assistance History</h4>' + txRows;

    let foot = '<button class="btn btn--ghost" type="button" data-action="close-modal">Close</button>';
    if (D.hasPerm(staff, 'scholars_manage')) {
      foot += '<button class="btn btn--ghost" type="button" data-action="open-edit-scholar" data-id="' + esc(s.scholarId) + '">Edit Scholar</button>';
      foot += '<button class="btn btn--soft" type="button" data-action="open-renew-scholar" data-id="' + esc(s.scholarId) + '">Record Renewal</button>';
      if (s.activationStatus !== 'Activated') {
        foot += '<button class="btn btn--primary" type="button" data-action="prepare-activation" data-id="' + esc(s.scholarId) + '">Generate Activation Code</button>';
      }
    }
    openModal({ title: 'Scholar Profile & ID', body: body, foot: foot, wide: true });
  }

  function openEditScholarModal(db, scholarId, openModal) {
    const s = db.scholars.filter(function (x) { return x.scholarId === scholarId; })[0];
    if (!s) return;
    const body =
      '<form id="editScholarForm" data-form="edit-scholar">' +
        '<input type="hidden" name="scholarId" value="' + esc(s.scholarId) + '">' +
        '<div class="form-row">' +
          '<div class="field"><label>Full Name <span class="req">*</span></label><input class="input" name="fullName" value="' + esc(s.fullName) + '" required></div>' +
          '<div class="field"><label>Status</label><select class="select" name="status">' +
            ['Active', 'Inactive', 'Graduated'].map(function (st) {
              return '<option value="' + st + '"' + (s.status === st ? ' selected' : '') + '>' + st + '</option>';
            }).join('') + '</select></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Mobile <span class="req">*</span></label><input class="input" name="mobile" value="' + esc(s.mobile) + '" required></div>' +
          '<div class="field"><label>Email <span class="req">*</span></label><input class="input" type="email" name="email" value="' + esc(s.email) + '" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>School <span class="req">*</span></label><input class="input" name="school" value="' + esc(s.school) + '" required></div>' +
          '<div class="field"><label>Course / Strand <span class="req">*</span></label><input class="input" name="course" value="' + esc(s.course) + '" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Year Level <span class="req">*</span></label><input class="input" name="yearLevel" value="' + esc(s.yearLevel) + '" required></div>' +
          '<div class="field"><label>Barangay</label><select class="select" name="barangay">' +
            D.BARANGAYS.map(function (b) { return '<option value="' + esc(b) + '"' + (s.barangay === b ? ' selected' : '') + '>' + esc(b) + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
      '</form>';
    openModal({
      title: 'Edit Scholar · ' + s.scholarId,
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="open-scholar" data-id="' + esc(s.scholarId) + '">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="editScholarForm">Save Changes</button>'
    });
  }

  function openRenewScholarModal(db, scholarId, openModal) {
    const s = db.scholars.filter(function (x) { return x.scholarId === scholarId; })[0];
    if (!s) return;
    const body =
      '<form id="renewScholarForm" data-form="renew-scholar">' +
        '<input type="hidden" name="scholarId" value="' + esc(s.scholarId) + '">' +
        '<div class="callout callout--blue" style="margin-bottom:14px">' + icon('cap') +
          '<div><strong>' + esc(s.fullName) + '</strong><p>Current: A.Y. ' + esc(s.ay) + ' · ' + esc(s.yearLevel) + '</p></div></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Renewal Academic Year <span class="req">*</span></label><input class="input" name="ay" value="2027–2028" required></div>' +
          '<div class="field"><label>New Year Level <span class="req">*</span></label><input class="input" name="yearLevel" value="' + esc(s.yearLevel) + '" required></div>' +
        '</div>' +
        '<div class="field"><label>Renewal Type</label><select class="select" name="type"><option value="Annual Renewal">Annual Renewal</option><option value="Semester Renewal">Semester Renewal</option></select></div>' +
      '</form>';
    openModal({
      title: 'Record Scholar Renewal',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="open-scholar" data-id="' + esc(s.scholarId) + '">Cancel</button>' +
        '<button class="btn btn--success" type="submit" form="renewScholarForm">Confirm Renewal</button>'
    });
  }

  function openAddScholarModal(db, openModal) {
    const nextNum = 320 + db.scholars.length + 1;
    const suggestedId = 'CMP-SCH-2026-0' + nextNum;
    const body =
      '<form id="addScholarForm" data-form="add-scholar">' +
        '<div class="form-row">' +
          '<div class="field"><label>Scholar ID <span class="req">*</span></label><input class="input mono" name="scholarId" value="' + esc(suggestedId) + '" required></div>' +
          '<div class="field"><label>Scholar Since (Year) <span class="req">*</span></label><input class="input" name="scholarSince" value="2024" required></div>' +
        '</div>' +
        '<div class="field"><label>Full Name <span class="req">*</span></label><input class="input" name="fullName" placeholder="e.g. Carlo M. Mendoza" required></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Email Address <span class="req">*</span></label><input class="input" type="email" name="email" placeholder="scholar@example.ph" required></div>' +
          '<div class="field"><label>Mobile Number <span class="req">*</span></label><input class="input" name="mobile" placeholder="0917 555 0100" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Barangay <span class="req">*</span></label><select class="select" name="barangay" required>' +
            D.BARANGAYS.map(function (b) { return '<option value="' + esc(b) + '">' + esc(b) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Scholarship Program <span class="req">*</span></label><select class="select" name="programId" required>' +
            db.programs.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>School <span class="req">*</span></label><input class="input" name="school" placeholder="Bulacan State University" required></div>' +
          '<div class="field"><label>Course / Strand <span class="req">*</span></label><input class="input" name="course" placeholder="BS Education" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Year Level <span class="req">*</span></label><input class="input" name="yearLevel" value="3rd Year" required></div>' +
          '<div class="field"><label>Prior Assistance Received (₱)</label><input class="input" type="number" name="priorAmount" placeholder="e.g. 10000" min="0"></div>' +
        '</div>' +
      '</form>';
    openModal({
      title: 'Add Existing Scholar Record',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="addScholarForm">Save &amp; Prepare Activation</button>'
    });
  }

  function openImportScholarsModal(openModal) {
    const sampleCsv = 'fullName,email,mobile,barangay,school,course,yearLevel,scholarSince\n' +
      'Patricia Ann R. Santos,patricia.santos@example.ph,09175550911,Poblacion,Bulacan State University,BS Biology,3rd Year,2024\n' +
      'Gabriel L. De Guzman,gabriel.deguzman@example.ph,09185550912,San Jose,Calumpit National High School,STEM,Grade 12,2025';
    const body =
      '<form id="importScholarsForm" data-form="import-scholars">' +
        '<div class="callout callout--blue" style="margin-bottom:14px">' + icon('info') +
          '<span>Paste CSV rows or upload a <code>.csv</code> file. Duplicate Scholar IDs or emails are automatically skipped.</span></div>' +
        '<div class="field"><label>Upload CSV File (optional)</label><input class="input" type="file" id="csvFileInput" accept=".csv,text/csv" style="padding:8px"></div>' +
        '<div class="field"><label>CSV Data <span class="req">*</span></label>' +
          '<textarea class="textarea mono" id="csvTextInput" name="csvText" style="min-height:160px">' + esc(sampleCsv) + '</textarea></div>' +
      '</form>';
    openModal({
      title: 'Import Existing Scholars (CSV)',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="importScholarsForm">' + icon('upload', 'icon--sm') + 'Import Records</button>'
    });
  }

  global.AdminViewsCore = {
    icon: icon,
    pill: pill,
    barChartHtml: barChartHtml,
    emptyHtml: emptyHtml,
    viewLogin: viewLogin,
    viewDashboard: viewDashboard,
    viewApplications: viewApplications,
    openApplicationModal: openApplicationModal,
    viewScholars: viewScholars,
    openScholarModal: openScholarModal,
    openAddScholarModal: openAddScholarModal,
    openEditScholarModal: openEditScholarModal,
    openRenewScholarModal: openRenewScholarModal,
    openImportScholarsModal: openImportScholarsModal
  };
})(window);
