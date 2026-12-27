/* ==========================================================================
   Iskolar ng Calumpit — Admin Web Application Controller
   ========================================================================== */
(function () {
  'use strict';

  const D = window.AdminData;
  const VC = window.AdminViewsCore;
  const VO = window.AdminViewsOps;
  const VA = window.AdminViewsAdmin;
  const esc = D.esc;

  const appRoot = document.getElementById('appRoot');
  const modalRoot = document.getElementById('modalRoot');
  const toastRoot = document.getElementById('toastRoot');

  let db = D.loadDB();
  let currentRoute = 'dashboard';
  let loginError = '';
  let sidebarOpen = false;
  let toastTimer = null;
  let notifDraft = null;

  const filters = {
    app: { search: '', status: 'all', program: 'all', ay: 'all', date: '', sort: 'newest' },
    sch: { search: '', status: 'all', program: 'all', ay: 'all' },
    prog: { tab: 'programs' },
    fa: { tab: 'batches', batchId: '', search: '', claim: 'all', txSearch: '', txBatch: 'all', txStatus: 'all' },
    rep: { ay: 'all', program: 'all', barangay: 'all', level: 'all', school: 'all', status: 'all', brgySearch: '' },
    stf: { search: '', role: 'all', status: 'all' },
    log: { search: '' }
  };

  const NAV_ITEMS = [
    { group: 'Overview' },
    { id: 'dashboard', label: 'Dashboard', icon: 'home', perm: 'dashboard_view' },
    { group: 'Scholarship Operations' },
    { id: 'applications', label: 'Applications', icon: 'file', perm: 'applications_view', badge: function () {
      return db.applications.filter(function (a) { return a.status === 'submitted' || a.status === 'under_review'; }).length;
    } },
    { id: 'scholars', label: 'Scholars', icon: 'cap', perm: 'scholars_view' },
    { id: 'programs', label: 'Programs & Periods', icon: 'calendar', perm: 'programs_manage' },
    { id: 'assistance', label: 'Financial Assistance', icon: 'wallet', perm: 'assistance_view' },
    { id: 'notifications', label: 'Notifications', icon: 'bell', perm: 'notifications_manage' },
    { group: 'Administration' },
    { id: 'reports', label: 'Reports & Analytics', icon: 'chart', perm: 'reports_view' },
    { id: 'staff', label: 'Staff & Roles', icon: 'users', perm: 'staff_view' },
    { id: 'logs', label: 'Activity Logs', icon: 'list', perm: 'logs_view' }
  ];

  function currentStaff() {
    if (!db.sessionStaffId) return null;
    const s = db.staff.filter(function (x) { return x.id === db.sessionStaffId && x.status === 'Active'; })[0];
    if (!s) db.sessionStaffId = null;
    return s || null;
  }

  function showToast(msg, isAlert) {
    clearTimeout(toastTimer);
    toastRoot.innerHTML = '<div class="toast' + (isAlert ? ' toast--alert' : '') + '">' +
      VC.icon(isAlert ? 'alert' : 'check', 'icon--sm') + '<span>' + esc(msg) + '</span></div>';
    toastTimer = setTimeout(function () { toastRoot.innerHTML = ''; }, 3600);
  }

  function openModal(opts) {
    modalRoot.innerHTML =
      '<div class="modal-backdrop" data-modal-backdrop="1">' +
        '<div class="modal' + (opts.wide ? ' modal--wide' : '') + '" role="dialog" aria-modal="true">' +
          '<div class="modal__head"><h2>' + esc(opts.title) + '</h2>' +
            '<button class="modal__close" type="button" data-action="close-modal" aria-label="Close">' + VC.icon('x') + '</button></div>' +
          '<div class="modal__body">' + opts.body + '</div>' +
          (opts.foot ? '<div class="modal__foot">' + opts.foot + '</div>' : '') +
        '</div>' +
      '</div>';
  }

  function closeModal() {
    modalRoot.innerHTML = '';
  }

  function permittedRoute(staff, route) {
    const item = NAV_ITEMS.filter(function (n) { return n.id === route; })[0];
    if (item && D.hasPerm(staff, item.perm)) return route;
    const first = NAV_ITEMS.filter(function (n) { return n.id && D.hasPerm(staff, n.perm); })[0];
    return first ? first.id : 'dashboard';
  }

  function render() {
    const staff = currentStaff();
    if (!staff) {
      appRoot.innerHTML = VC.viewLogin(loginError);
      return;
    }

    currentRoute = permittedRoute(staff, currentRoute);
    const activeItem = NAV_ITEMS.filter(function (n) { return n.id === currentRoute; })[0] || { label: 'Dashboard' };
    const roleLabel = (D.ROLES[staff.role] && D.ROLES[staff.role].label) || staff.role;

    const navHtml = NAV_ITEMS.map(function (item) {
      if (item.group) return '<div class="nav-group">' + esc(item.group) + '</div>';
      if (!D.hasPerm(staff, item.perm)) return '';
      const badge = item.badge ? item.badge() : 0;
      return '<button class="nav-item' + (currentRoute === item.id ? ' is-active' : '') + '" type="button" data-nav="' + item.id + '">' +
        VC.icon(item.icon) + '<span>' + esc(item.label) + '</span>' +
        (badge ? '<span class="nav-item__badge">' + badge + '</span>' : '') +
      '</button>';
    }).join('');

    let pageHtml = '';
    if (currentRoute === 'dashboard') pageHtml = VC.viewDashboard(db, staff);
    else if (currentRoute === 'applications') pageHtml = VC.viewApplications(db, staff, filters.app);
    else if (currentRoute === 'scholars') pageHtml = VC.viewScholars(db, staff, filters.sch);
    else if (currentRoute === 'programs') pageHtml = VO.viewPrograms(db, staff, filters.prog);
    else if (currentRoute === 'assistance') pageHtml = VO.viewAssistance(db, staff, filters.fa);
    else if (currentRoute === 'notifications') pageHtml = VO.viewNotifications(db, staff);
    else if (currentRoute === 'reports') pageHtml = VA.viewReports(db, staff, filters.rep);
    else if (currentRoute === 'staff') pageHtml = VA.viewStaff(db, staff, filters.stf);
    else if (currentRoute === 'logs') pageHtml = VA.viewLogs(db, filters.log);

    appRoot.innerHTML =
      '<div class="app-shell">' +
        '<aside class="sidebar' + (sidebarOpen ? ' is-open' : '') + '">' +
          '<div class="sidebar__head">' +
            '<img class="sidebar__seal" src="../MOBILE/assets/img/seal.png" alt="Calumpit Seal">' +
            '<div class="sidebar__brand"><strong>ISKOLAR</strong><span>Calumpit Admin Portal</span></div>' +
          '</div>' +
          '<nav class="sidebar__nav" aria-label="Main navigation">' + navHtml + '</nav>' +
          '<div class="sidebar__foot">' +
            '<div class="sidebar__avatar">' + esc(D.initials(staff.name)) + '</div>' +
            '<div class="sidebar__user"><strong>' + esc(staff.name) + '</strong><span>' + esc(roleLabel) + '</span></div>' +
            '<button class="sidebar__logout" type="button" data-action="logout" title="Sign out">' + VC.icon('logout') + '</button>' +
          '</div>' +
        '</aside>' +
        '<div class="main-col">' +
          '<header class="topbar">' +
            '<div class="topbar__left">' +
              '<button class="topbar__menu" type="button" data-action="toggle-sidebar" aria-label="Menu">' + VC.icon('menu') + '</button>' +
              '<div><h1 class="topbar__title">' + esc(activeItem.label) + '</h1>' +
                '<div class="topbar__sub">' + esc(db.settings.municipalityName) + ' · ' + esc(db.settings.officeName) + '</div></div>' +
            '</div>' +
            '<div class="topbar__right">' +
              '<span class="ay-badge">' + VC.icon('calendar', 'icon--sm') + 'A.Y. ' + esc(db.settings.currentAy) + '</span>' +
              '<span class="role-chip">' + VC.icon('shield', 'icon--sm') + esc(roleLabel) + '</span>' +
            '</div>' +
          '</header>' +
          '<main class="content">' + pageHtml + '</main>' +
        '</div>' +
      '</div>';
  }

  /* ---------------------------------------------- Application Actions */

  function syncAppDecisionToMobile(app, newMobileStatus, notifTitle, notifBody) {
    D.syncToMobile(function (mdb) {
      Object.keys(mdb.accounts).forEach(function (k) {
        const acc = mdb.accounts[k];
        if (acc.applicantId === app.id || (acc.application && acc.application.id === app.id)) {
          if (acc.application) {
            acc.application.status = newMobileStatus;
            acc.application.remarks = app.remarks || '';
            acc.application.updatedAt = D.isoNow();
          }
          acc.notifications = [{
            id: 'ntf-admin-' + Date.now(), kind: 'notification', category: 'Application',
            title: notifTitle, date: D.isoNow(), read: false, body: notifBody,
            action: { label: 'View application', to: '/application' }
          }].concat(acc.notifications || []);
        }
      });
    });
  }

  function approveApplication(id) {
    const staff = currentStaff();
    const a = db.applications.filter(function (x) { return x.id === id; })[0];
    if (!a || !D.hasPerm(staff, 'applications_decide')) return;
    const now = D.isoNow();
    a.status = 'approved';
    a.decidedAt = now;
    a.updatedAt = now;
    a.remarks = 'Approved by ' + staff.name + ' on ' + D.fmtDate(now) + '.';

    const existingScholar = db.scholars.filter(function (s) { return s.email.toLowerCase() === a.personal.email.toLowerCase(); })[0];
    if (!existingScholar) {
      const num = 330 + db.scholars.length + 1;
      db.scholars.unshift({
        scholarId: 'CMP-SCH-2026-0' + num,
        fullName: a.personal.fullName,
        email: a.personal.email,
        mobile: a.personal.mobile,
        barangay: a.personal.barangay,
        address: a.personal.address,
        programId: a.programId,
        programName: a.programName,
        school: a.education.school,
        course: a.education.course,
        yearLevel: a.education.yearLevel,
        ay: a.ay,
        status: 'Active',
        scholarSince: '2026',
        approvedOn: now.slice(0, 10),
        activationStatus: 'Activated',
        activationCode: null,
        history: [{ ay: a.ay, type: 'Initial Approval', date: now.slice(0, 10), status: 'Completed' }]
      });
    }

    D.addLog(db, staff, 'Application approved', a.id + ' (' + a.personal.fullName + ')');
    syncAppDecisionToMobile(a, 'approved', 'Application approved', 'Congratulations! Your scholarship application (' + a.id + ') has been approved.');
    D.saveDB(db);
    closeModal();
    render();
    showToast('Application ' + a.id + ' approved and scholar record updated.');
  }

  /* --------------------------------------------------- Event Delegation */

  document.addEventListener('click', function (ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.modalBackdrop) { closeModal(); return; }

    const nav = t.closest('[data-nav]');
    if (nav) {
      currentRoute = nav.dataset.nav;
      sidebarOpen = false;
      render();
      return;
    }

    const fbtn = t.closest('[data-filter-btn]');
    if (fbtn) {
      const parts = fbtn.dataset.filterBtn.split('.');
      filters[parts[0]][parts[1]] = fbtn.dataset.val;
      render();
      return;
    }

    const btn = t.closest('[data-action]');
    if (!btn) return;
    const act = btn.dataset.action;
    const staff = currentStaff();

    switch (act) {
      case 'quick-login': {
        const u = document.getElementById('loginUser');
        const p = document.getElementById('loginPass');
        if (u && p) { u.value = btn.dataset.user; p.value = 'password123'; }
        break;
      }
      case 'toggle-sidebar':
        sidebarOpen = !sidebarOpen;
        render();
        break;
      case 'logout':
        db.sessionStaffId = null;
        D.saveDB(db);
        loginError = '';
        render();
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'open-app':
        VC.openApplicationModal(db, staff, btn.dataset.id, openModal);
        break;
      case 'app-under-review': {
        const a = db.applications.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (a && D.hasPerm(staff, 'applications_review')) {
          a.status = 'under_review';
          a.updatedAt = D.isoNow();
          D.addLog(db, staff, 'Application marked Under Review', a.id + ' (' + a.personal.fullName + ')');
          syncAppDecisionToMobile(a, 'under_review', 'Your application is now under review', 'The Municipal Scholarship Office has verified your documents and endorsed your application for evaluation.');
          D.saveDB(db);
          VC.openApplicationModal(db, staff, a.id, openModal);
          render();
          showToast('Application marked Under Review.');
        }
        break;
      }
      case 'app-approve-prompt': {
        const id = btn.dataset.id;
        openModal({
          title: 'Confirm Application Approval',
          body: '<p>Are you sure you want to approve application <strong class="mono">' + esc(id) + '</strong>? This will record the approval date and activate the scholar record.</p>',
          foot: '<button class="btn btn--ghost" type="button" data-action="open-app" data-id="' + esc(id) + '">Cancel</button>' +
            '<button class="btn btn--success" type="button" data-action="app-approve-confirm" data-id="' + esc(id) + '">Confirm Approval</button>'
        });
        break;
      }
      case 'app-approve-confirm':
        approveApplication(btn.dataset.id);
        break;
      case 'app-return-prompt': {
        const id = btn.dataset.id;
        openModal({
          title: 'Return Application for Correction',
          body: '<form id="returnAppForm" data-form="app-return">' +
            '<input type="hidden" name="id" value="' + esc(id) + '">' +
            '<div class="field"><label>Staff Remarks (Required) <span class="req">*</span></label>' +
            '<textarea class="textarea" name="remarks" placeholder="Explain clearly what document or detail the applicant must correct..." required></textarea></div>' +
            '<div class="callout callout--blue">' + VC.icon('info') + '<span>These remarks will be sent to the applicant in the Scholar Mobile Application.</span></div>' +
          '</form>',
          foot: '<button class="btn btn--ghost" type="button" data-action="open-app" data-id="' + esc(id) + '">Cancel</button>' +
            '<button class="btn btn--amber" type="submit" form="returnAppForm">Return with Remarks</button>'
        });
        break;
      }
      case 'app-reject-prompt': {
        const id = btn.dataset.id;
        openModal({
          title: 'Reject Application',
          body: '<form id="rejectAppForm" data-form="app-reject">' +
            '<input type="hidden" name="id" value="' + esc(id) + '">' +
            '<div class="field"><label>Rejection Reason (Required) <span class="req">*</span></label>' +
            '<textarea class="textarea" name="remarks" placeholder="State the official reason for rejection..." required></textarea></div>' +
          '</form>',
          foot: '<button class="btn btn--ghost" type="button" data-action="open-app" data-id="' + esc(id) + '">Cancel</button>' +
            '<button class="btn btn--danger" type="submit" form="rejectAppForm">Confirm Rejection</button>'
        });
        break;
      }
      case 'open-scholar':
        VC.openScholarModal(db, staff, btn.dataset.id, openModal);
        break;
      case 'open-edit-scholar':
        VC.openEditScholarModal(db, btn.dataset.id, openModal);
        break;
      case 'open-renew-scholar':
        VC.openRenewScholarModal(db, btn.dataset.id, openModal);
        break;
      case 'preview-app-doc': {
        const a = db.applications.filter(function (x) { return x.id === btn.dataset.id; })[0];
        const dt = D.DOC_TYPES.filter(function (d) { return d.id === btn.dataset.doc; })[0];
        const file = a && a.docs && a.docs[btn.dataset.doc];
        if (a && dt && file) {
          openModal({
            title: 'Document Verification Preview',
            body: '<div class="callout callout--green" style="margin-bottom:14px">' + VC.icon('check') +
              '<div><strong>' + esc(dt.name) + '</strong><p>File: <span class="mono">' + esc(file.fileName) + '</span> · Uploaded ' + esc(D.fmtDateTime(file.uploadedAt)) + '</p></div></div>' +
              '<div class="card card--pad" style="background:var(--surface-2);text-align:center;padding:28px 20px">' +
                '<div class="empty__ico" style="margin-bottom:10px">' + VC.icon('file') + '</div>' +
                '<strong>' + esc(a.personal.fullName) + '</strong>' +
                '<p class="small" style="margin-top:4px">Submitted for ' + esc(a.programName) + ' (' + esc(a.id) + ')</p>' +
              '</div>',
            foot: '<button class="btn btn--primary" type="button" data-action="open-app" data-id="' + esc(a.id) + '">Back to Application</button>'
          });
        }
        break;
      }
      case 'clear-filters': {
        if (btn.dataset.scope === 'app') filters.app = { search: '', status: 'all', program: 'all', ay: 'all', date: '', sort: 'newest' };
        if (btn.dataset.scope === 'sch') filters.sch = { search: '', status: 'all', program: 'all', ay: 'all' };
        render();
        break;
      }
      case 'open-add-scholar':
        VC.openAddScholarModal(db, openModal);
        break;
      case 'open-import-scholars':
        VC.openImportScholarsModal(openModal);
        break;
      case 'prepare-activation': {
        const s = db.scholars.filter(function (x) { return x.scholarId === btn.dataset.id; })[0];
        if (s) {
          s.activationCode = 'ACT-2026-' + Math.floor(1000 + Math.random() * 9000);
          s.activationStatus = 'Pending Activation';
          D.addLog(db, staff, 'QR / Mobile activation code prepared', s.scholarId + ' (' + s.activationCode + ')');
          D.saveDB(db);
          VC.openScholarModal(db, staff, s.scholarId, openModal);
          render();
          showToast('Activation code generated: ' + s.activationCode);
        }
        break;
      }
      case 'open-program-modal':
        VO.openProgramModal(db, btn.dataset.id || null, openModal);
        break;
      case 'open-period-modal':
        VO.openPeriodModal(db, btn.dataset.id || null, openModal);
        break;
      case 'toggle-period': {
        const per = db.periods.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (per) {
          per.isOpen = !per.isOpen;
          D.addLog(db, staff, 'Scholarship period updated', per.name + ' (' + (per.isOpen ? 'Enabled' : 'Disabled') + ')');
          D.saveDB(db);
          render();
          showToast(per.name + (per.isOpen ? ' enabled.' : ' disabled.'));
        }
        break;
      }
      case 'open-batch-modal':
        VO.openBatchModal(db, openModal);
        break;
      case 'verify-tx-prompt': {
        const tx = db.transactions.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (!tx || !D.hasPerm(staff, 'assistance_manage')) break;
        if ((tx.staffId && tx.staffId === staff.id) || tx.staffName === staff.name) {
          showToast('You cannot verify your own financial assistance claim.', true);
          break;
        }
        openModal({
          title: 'Confirm Independent Verification',
          body: '<p style="margin-bottom:12px">Confirm that actual distribution has been completed and independently verified for:</p>' +
            '<div class="card card--pad" style="background:var(--surface-2);font-size:13px">' +
              '<strong>' + esc(tx.scholarName) + '</strong> (' + esc(tx.scholarId) + ')<br>' +
              'Reference: <span class="mono">' + esc(tx.ref) + '</span> · Amount: <strong>' + esc(D.fmtPeso(tx.amount)) + '</strong><br>' +
              'Responsible staff: ' + esc(tx.staffName) + '<br>' +
              'Verifier: <strong>' + esc(staff.name) + '</strong>' +
            '</div>',
          foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
            '<button class="btn btn--success" type="button" data-action="verify-tx-confirm" data-id="' + esc(tx.id) + '">Verify &amp; Mark Successful</button>'
        });
        break;
      }
      case 'verify-tx-confirm': {
        const tx = db.transactions.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (!tx || !D.hasPerm(staff, 'assistance_manage')) break;
        if ((tx.staffId && tx.staffId === staff.id) || tx.staffName === staff.name) {
          showToast('Self-verification is not permitted.', true);
          break;
        }
        const now = D.isoNow();
        tx.status = 'Successful';
        tx.verifiedBy = staff.name;
        tx.verifiedById = staff.id;
        tx.verifiedAt = now;
        D.addLog(db, staff, 'Financial assistance verified', tx.ref + ' · ' + tx.scholarId + ' · Responsible: ' + tx.staffName + ' · Verifier: ' + staff.name);
        D.saveDB(db);
        closeModal();
        render();
        showToast('Transaction ' + tx.ref + ' verified and marked Successful.');
        break;
      }
      case 'open-notif-wizard':
        notifDraft = null;
        VO.openNotificationWizardModal(db, openModal);
        break;
      case 'open-notif-detail': {
        const n = db.notifications.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (n) {
          openModal({
            title: n.title,
            body: '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
              (n.methods || []).map(function (m) { return VC.pill(m, 'pill--blue'); }).join('') +
              VC.pill(n.status, 'pill--green') + '</div>' +
              '<p style="white-space:pre-wrap;margin-bottom:14px">' + esc(n.message) + '</p>' +
              '<div class="small">Sent by <strong>' + esc(n.sentBy) + '</strong> on ' + esc(D.fmtDateTime(n.sentAt)) + ' · ' + n.recipientCount + ' recipients (' + esc(n.recipientsSummary) + ')</div>',
            foot: '<button class="btn btn--primary" type="button" data-action="close-modal">Close</button>'
          });
        }
        break;
      }
      case 'notif-back-edit':
        VO.openNotificationWizardModal(db, openModal, notifDraft);
        break;
      case 'notif-confirm-send': {
        if (!notifDraft) break;
        const d = notifDraft;
        const simParts = d.methods.filter(function (m) { return m !== 'In-app'; });
        const statusTxt = (d.methods.indexOf('In-app') !== -1 ? 'In-app delivered' : '') +
          (simParts.length ? (d.methods.indexOf('In-app') !== -1 ? '; ' : '') + simParts.join(' & ') + ' simulated' : '');
        db.notifications.unshift({
          id: 'not_' + Date.now(), title: d.title, message: d.message, methods: d.methods,
          recipientCount: d.recipients.length, recipientsSummary: d.recipients.length + ' selected scholars',
          sentBy: staff.name, sentAt: D.isoNow(), status: 'Sent (' + statusTxt + ')'
        });
        if (d.methods.indexOf('In-app') !== -1) {
          D.syncToMobile(function (mdb) {
            Object.keys(mdb.accounts).forEach(function (k) {
              const acc = mdb.accounts[k];
              if (acc.scholar && d.recipients.indexOf(acc.scholar.scholarId) !== -1) {
                acc.notifications = [{
                  id: 'ntf-bulk-' + Date.now(), kind: 'announcement', category: 'Announcement',
                  title: d.title, date: D.isoNow(), read: false, body: d.message
                }].concat(acc.notifications || []);
              }
            });
          });
        }
        D.addLog(db, staff, 'Notification sent', d.title + ' (' + d.recipients.length + ' recipients)');
        D.saveDB(db);
        notifDraft = null;
        closeModal();
        render();
        showToast('Notification sent to ' + d.recipients.length + ' recipients.');
        break;
      }
      case 'notif-select-all': {
        const check = btn.dataset.val === '1';
        modalRoot.querySelectorAll('input[name="recipients"]').forEach(function (el) { el.checked = check; });
        break;
      }
      case 'rep-reset-filters':
        filters.rep = { ay: 'all', program: 'all', barangay: 'all', level: 'all', school: 'all', status: 'all', brgySearch: '' };
        render();
        showToast('Report filters reset.');
        break;
      case 'rep-drill':
        VA.openReportDrillModal(db, filters.rep, btn.dataset.kind, btn.dataset.val, openModal);
        break;
      case 'export-scholars-csv': {
        const filtered = VA.filterReportsData(db, filters.rep);
        D.downloadCsv('calumpit-scholars-report.csv',
          ['Scholar ID', 'Full Name', 'Barangay', 'Program', 'School', 'Course', 'Year Level', 'Academic Year', 'Status'],
          filtered.scholars.map(function (s) {
            return [s.scholarId, s.fullName, s.barangay, s.programName, s.school, s.course, s.yearLevel, s.ay, s.status];
          }));
        showToast('Exported ' + filtered.scholars.length + ' scholar records.');
        break;
      }
      case 'export-apps-csv': {
        const filtered = VA.filterReportsData(db, filters.rep);
        D.downloadCsv('calumpit-applications-report.csv',
          ['Reference', 'Full Name', 'Barangay', 'Program', 'School', 'Course', 'Academic Year', 'Status', 'Submitted At'],
          filtered.apps.map(function (a) {
            return [a.id, a.personal.fullName, a.personal.barangay, a.programName, a.education.school, a.education.course, a.ay, a.status, a.submittedAt];
          }));
        showToast('Exported ' + filtered.apps.length + ' application records.');
        break;
      }
      case 'export-tx-csv': {
        const filtered = VA.filterReportsData(db, filters.rep);
        D.downloadCsv('calumpit-assistance-transactions.csv',
          ['Reference', 'Scholar ID', 'Scholar Name', 'Period', 'Academic Year', 'Amount', 'Status', 'Staff', 'Claimed At'],
          filtered.txs.map(function (t) {
            return [t.ref, t.scholarId, t.scholarName, t.period, t.ay, t.amount, t.status, t.staffName, t.claimedAt];
          }));
        showToast('Exported ' + filtered.txs.length + ' transaction records.');
        break;
      }
      case 'print-report':
        window.print();
        break;
      case 'open-staff-modal':
        VA.openStaffModal(db, staff, btn.dataset.id || null, openModal);
        break;
      case 'open-staff-perms':
        VA.openStaffPermsModal(db, btn.dataset.id, openModal);
        break;
      case 'view-staff-activity':
        filters.log.search = btn.dataset.name || '';
        currentRoute = 'logs';
        render();
        break;
      case 'open-roles-modal':
        VA.openRolesModal(openModal);
        break;
      case 'toggle-staff-status': {
        const target = db.staff.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (target && (staff.role === 'super_admin' || target.role !== 'super_admin')) {
          target.status = target.status === 'Active' ? 'Inactive' : 'Active';
          D.addLog(db, staff, 'Staff account ' + target.status.toLowerCase(), target.name + ' (@' + target.username + ')');
          D.saveDB(db);
          render();
          showToast(target.name + ' is now ' + target.status + '.');
        }
        break;
      }
    }
  });

  document.addEventListener('change', function (ev) {
    const t = ev.target;
    if (t.id === 'csvFileInput' && t.files && t.files[0]) {
      const reader = new FileReader();
      reader.onload = function () {
        const area = document.getElementById('csvTextInput');
        if (area) area.value = String(reader.result || '');
      };
      reader.readAsText(t.files[0]);
      return;
    }
    if (t.id === 'txScholarSelect') {
      const form = t.closest('form');
      if (form) {
        const batchId = form.elements.batchId.value;
        VO.openRecordTxModal(db, currentStaff(), batchId, t.value, openModal);
      }
      return;
    }
    if (t.dataset && t.dataset.filter) {
      const parts = t.dataset.filter.split('.');
      filters[parts[0]][parts[1]] = t.value;
      render();
    }
  });

  document.addEventListener('input', function (ev) {
    const t = ev.target;
    if (t.dataset && t.dataset.filterInput) {
      const parts = t.dataset.filterInput.split('.');
      filters[parts[0]][parts[1]] = t.value;
      render();
      const restored = document.querySelector('[data-filter-input="' + t.dataset.filterInput + '"]');
      if (restored) {
        restored.focus();
        const len = restored.value.length;
        restored.setSelectionRange(len, len);
      }
    }
  });

  document.addEventListener('submit', function (ev) {
    const form = ev.target;
    if (!form || !form.dataset || !form.dataset.form) return;
    ev.preventDefault();
    const kind = form.dataset.form;
    const staff = currentStaff();

    if (kind === 'login') {
      const user = String(form.elements.username.value || '').trim().toLowerCase();
      const pass = String(form.elements.password.value || '');
      const found = db.staff.filter(function (s) {
        return (s.username.toLowerCase() === user || s.email.toLowerCase() === user) && s.password === pass;
      })[0];
      if (!found) {
        loginError = 'Invalid username/email or password.';
        render();
        return;
      }
      if (found.status !== 'Active') {
        loginError = 'This staff account is inactive. Contact a Super Administrator.';
        render();
        return;
      }
      loginError = '';
      found.lastLogin = D.isoNow();
      db.sessionStaffId = found.id;
      D.saveDB(db);
      currentRoute = 'dashboard';
      render();
      showToast('Signed in as ' + found.name);
      return;
    }

    if (kind === 'app-return') {
      const id = form.elements.id.value;
      const remarks = String(form.elements.remarks.value || '').trim();
      if (!remarks) return;
      const a = db.applications.filter(function (x) { return x.id === id; })[0];
      if (a) {
        a.status = 'returned';
        a.remarks = remarks;
        a.updatedAt = D.isoNow();
        D.addLog(db, staff, 'Application returned for correction', a.id + ' (' + a.personal.fullName + ')');
        syncAppDecisionToMobile(a, 'incomplete', 'Action needed on your application', remarks);
        D.saveDB(db);
        closeModal();
        render();
        showToast('Application returned with remarks.');
      }
      return;
    }

    if (kind === 'app-reject') {
      const id = form.elements.id.value;
      const remarks = String(form.elements.remarks.value || '').trim();
      if (!remarks) return;
      const a = db.applications.filter(function (x) { return x.id === id; })[0];
      if (a) {
        a.status = 'rejected';
        a.remarks = remarks;
        a.decidedAt = D.isoNow();
        a.updatedAt = D.isoNow();
        D.addLog(db, staff, 'Application rejected', a.id + ' (' + a.personal.fullName + ')');
        syncAppDecisionToMobile(a, 'rejected', 'Application status update', remarks);
        D.saveDB(db);
        closeModal();
        render();
        showToast('Application rejected and record preserved.');
      }
      return;
    }

    if (kind === 'add-scholar') {
      const f = form.elements;
      const scholarId = String(f.scholarId.value || '').trim();
      const email = String(f.email.value || '').trim();
      if (db.scholars.some(function (s) { return s.scholarId.toLowerCase() === scholarId.toLowerCase() || s.email.toLowerCase() === email.toLowerCase(); })) {
        showToast('Duplicate Scholar ID or email already exists.', true);
        return;
      }
      const prog = db.programs.filter(function (p) { return p.id === f.programId.value; })[0] || db.programs[0];
      const actCode = 'ACT-2026-' + Math.floor(1000 + Math.random() * 9000);
      const priorAmount = Number(f.priorAmount.value || 0);
      const history = [{ ay: db.settings.currentAy, type: 'Existing Scholar Registered', date: D.isoNow().slice(0, 10), status: 'Completed' }];
      if (priorAmount > 0) {
        history.push({ ay: String(f.scholarSince.value).trim(), type: 'Prior Assistance (' + D.fmtPeso(priorAmount) + ')', date: D.isoNow().slice(0, 10), status: 'Recorded' });
        db.transactions.unshift({
          id: 'tx_' + Date.now(), batchId: 'prior', scholarId: scholarId, scholarName: String(f.fullName.value).trim(),
          amount: priorAmount, period: 'Prior Record', ay: String(f.scholarSince.value).trim(),
          claimedAt: D.isoNow(), staffName: staff.name, ref: 'CMP-FA-HIST-' + Math.floor(1000 + Math.random() * 9000),
          status: 'Successful', note: 'Historical assistance recorded during existing scholar registration.'
        });
      }
      db.scholars.unshift({
        scholarId: scholarId,
        fullName: String(f.fullName.value).trim(),
        email: email,
        mobile: String(f.mobile.value).trim(),
        barangay: f.barangay.value,
        address: 'Brgy. ' + f.barangay.value + ', Calumpit, Bulacan',
        programId: prog.id,
        programName: prog.name,
        school: String(f.school.value).trim(),
        course: String(f.course.value).trim(),
        yearLevel: String(f.yearLevel.value).trim(),
        ay: db.settings.currentAy,
        status: 'Active',
        scholarSince: String(f.scholarSince.value).trim(),
        approvedOn: D.isoNow().slice(0, 10),
        activationStatus: 'Pending Activation',
        activationCode: actCode,
        history: history
      });
      D.addLog(db, staff, 'Scholar record created', scholarId + ' (' + f.fullName.value.trim() + ')');
      D.saveDB(db);
      closeModal();
      render();
      showToast('Scholar added. Activation code: ' + actCode);
      return;
    }

    if (kind === 'edit-scholar') {
      const f = form.elements;
      const s = db.scholars.filter(function (x) { return x.scholarId === f.scholarId.value; })[0];
      if (s) {
        s.fullName = f.fullName.value.trim();
        s.status = f.status.value;
        s.mobile = f.mobile.value.trim();
        s.email = f.email.value.trim();
        s.school = f.school.value.trim();
        s.course = f.course.value.trim();
        s.yearLevel = f.yearLevel.value.trim();
        s.barangay = f.barangay.value;
        s.address = 'Brgy. ' + f.barangay.value + ', Calumpit, Bulacan';
        D.addLog(db, staff, 'Scholar record updated', s.scholarId + ' (' + s.fullName + ')');
        D.saveDB(db);
        VC.openScholarModal(db, staff, s.scholarId, openModal);
        render();
        showToast('Scholar profile updated.');
      }
      return;
    }

    if (kind === 'renew-scholar') {
      const f = form.elements;
      const s = db.scholars.filter(function (x) { return x.scholarId === f.scholarId.value; })[0];
      if (s) {
        s.ay = f.ay.value.trim();
        s.yearLevel = f.yearLevel.value.trim();
        s.status = 'Active';
        s.history = s.history || [];
        s.history.push({ ay: s.ay, type: f.type.value, date: D.isoNow().slice(0, 10), status: 'Completed' });
        D.addLog(db, staff, 'Scholar record updated', s.scholarId + ' renewed for A.Y. ' + s.ay);
        D.saveDB(db);
        VC.openScholarModal(db, staff, s.scholarId, openModal);
        render();
        showToast('Scholar renewed for A.Y. ' + s.ay + '.');
      }
      return;
    }

    if (kind === 'import-scholars') {
      const lines = String(form.elements.csvText.value || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      let added = 0;
      let skipped = 0;
      lines.forEach(function (line, idx) {
        if (idx === 0 && line.toLowerCase().indexOf('fullname') !== -1) return;
        const cols = line.split(',').map(function (c) { return c.trim(); });
        if (cols.length < 7) return;
        const email = cols[1];
        if (db.scholars.some(function (s) { return s.email.toLowerCase() === email.toLowerCase(); })) { skipped++; return; }
        const num = 350 + db.scholars.length + 1;
        const sid = 'CMP-SCH-2026-0' + num;
        db.scholars.unshift({
          scholarId: sid, fullName: cols[0], email: email, mobile: cols[2], barangay: cols[3],
          address: 'Brgy. ' + cols[3] + ', Calumpit, Bulacan',
          programId: db.programs[0].id, programName: db.programs[0].name,
          school: cols[4], course: cols[5], yearLevel: cols[6], ay: db.settings.currentAy,
          status: 'Active', scholarSince: cols[7] || '2025', approvedOn: D.isoNow().slice(0, 10),
          activationStatus: 'Pending Activation', activationCode: 'ACT-2026-' + Math.floor(1000 + Math.random() * 9000),
          history: [{ ay: db.settings.currentAy, type: 'CSV Import', date: D.isoNow().slice(0, 10), status: 'Completed' }]
        });
        added++;
      });
      D.addLog(db, staff, 'Scholar CSV import', added + ' imported, ' + skipped + ' duplicates skipped');
      D.saveDB(db);
      closeModal();
      render();
      showToast('Imported ' + added + ' scholars' + (skipped ? ' (' + skipped + ' duplicates skipped).' : '.'));
      return;
    }

    if (kind === 'save-program') {
      const f = form.elements;
      const docs = Array.prototype.slice.call(form.querySelectorAll('input[name="reqDocs"]:checked')).map(function (el) { return el.value; });
      const id = f.id.value;
      if (id) {
        const p = db.programs.filter(function (x) { return x.id === id; })[0];
        if (p) {
          p.name = f.name.value.trim(); p.code = f.code.value.trim(); p.description = f.description.value.trim();
          p.level = f.level.value.trim(); p.amountPerSem = Number(f.amountPerSem.value); p.status = f.status.value;
          p.eligibility = f.eligibility.value.trim(); p.requiredDocs = docs;
          D.addLog(db, staff, 'Scholarship program updated', p.name);
        }
      } else {
        const np = {
          id: 'prog_' + Date.now(), name: f.name.value.trim(), code: f.code.value.trim(),
          description: f.description.value.trim(), level: f.level.value.trim(),
          amountPerSem: Number(f.amountPerSem.value), status: f.status.value,
          eligibility: f.eligibility.value.trim(), requiredDocs: docs
        };
        db.programs.push(np);
        D.addLog(db, staff, 'Scholarship program created', np.name);
      }
      D.saveDB(db);
      closeModal();
      render();
      showToast('Scholarship program saved.');
      return;
    }

    if (kind === 'save-period') {
      const f = form.elements;
      const id = f.id.value;
      const obj = {
        id: id || ('per_' + Date.now()),
        name: f.name.value.trim(), ay: f.ay.value.trim(), semester: f.semester.value.trim(),
        programId: f.programId.value, slots: Number(f.slots.value),
        openDate: f.openDate.value, closeDate: f.closeDate.value, isOpen: !!f.isOpen.checked
      };
      if (id) {
        const idx = db.periods.findIndex(function (x) { return x.id === id; });
        if (idx !== -1) db.periods[idx] = obj;
      } else {
        db.periods.unshift(obj);
      }
      D.addLog(db, staff, 'Scholarship period updated', obj.name);
      D.saveDB(db);
      closeModal();
      render();
      showToast('Application period saved.');
      return;
    }

    if (kind === 'save-batch') {
      const f = form.elements;
      const nb = {
        id: 'batch_' + Date.now(), name: f.name.value.trim(), ay: f.ay.value.trim(),
        period: f.period.value.trim(), programId: f.programId.value,
        amount: Number(f.amount.value), releaseDate: f.releaseDate.value, status: 'Open for Claiming'
      };
      db.batches.push(nb);
      filters.fa.batchId = nb.id;
      D.addLog(db, staff, 'Distribution batch created', nb.name + ' (' + D.fmtPeso(nb.amount) + ')');
      D.saveDB(db);
      closeModal();
      render();
      showToast('Distribution batch created.');
      return;
    }

    if (kind === 'record-tx') {
      const f = form.elements;
      const batch = db.batches.filter(function (b) { return b.id === f.batchId.value; })[0];
      const sch = db.scholars.filter(function (s) { return s.scholarId === f.scholarId.value; })[0];
      if (!batch || !sch) return;
      if (db.transactions.some(function (t) {
        return t.batchId === batch.id && t.scholarId === sch.scholarId && (t.status === 'Successful' || t.status === 'Pending Verification');
      })) {
        showToast('Duplicate claim blocked: scholar already has a claimed or pending record for this batch.', true);
        return;
      }
      const ref = 'CMP-FA-' + D.isoNow().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
      db.transactions.unshift({
        id: 'tx_' + Date.now(), batchId: batch.id, scholarId: sch.scholarId, scholarName: sch.fullName,
        amount: batch.amount, period: batch.period, ay: batch.ay, claimedAt: D.isoNow(),
        staffId: staff.id, staffName: staff.name, ref: ref, status: 'Pending Verification', note: f.note.value.trim()
      });
      D.addLog(db, staff, 'Claim submitted for verification', ref + ' · ' + sch.scholarId + ' · Responsible: ' + staff.name);
      D.saveDB(db);
      closeModal();
      render();
      showToast('Transaction ' + ref + ' queued for independent verification.');
      return;
    }

    if (kind === 'preview-notif') {
      const recips = Array.prototype.slice.call(form.querySelectorAll('input[name="recipients"]:checked')).map(function (el) { return el.value; });
      const methods = Array.prototype.slice.call(form.querySelectorAll('input[name="methods"]:checked')).map(function (el) { return el.value; });
      const title = form.elements.title.value.trim();
      const message = form.elements.message.value.trim();
      if (!recips.length || !methods.length) {
        showToast('Select at least one recipient and delivery method.', true);
        return;
      }
      notifDraft = { recipients: recips, methods: methods, title: title, message: message };
      VO.openNotificationPreviewModal(db, notifDraft, openModal);
      return;
    }

    if (kind === 'save-staff-perms') {
      const id = form.elements.id.value;
      const perms = Array.prototype.slice.call(form.querySelectorAll('input[name="perms"]:checked')).map(function (el) { return el.value; });
      const s = db.staff.filter(function (x) { return x.id === id; })[0];
      if (s && staff.role === 'super_admin') {
        s.customPerms = perms;
        D.addLog(db, staff, 'Staff permissions updated', s.name + ' (' + perms.length + ' permissions)');
        D.saveDB(db);
        closeModal();
        render();
        showToast('Permissions updated for ' + s.name + '.');
      }
      return;
    }

    if (kind === 'save-staff') {
      const f = form.elements;
      const id = f.id.value;
      const role = f.role.value;
      if (staff.role !== 'super_admin' && role === 'super_admin') {
        showToast('Only Super Administrators can assign the Super Administrator role.', true);
        return;
      }
      if (id) {
        const s = db.staff.filter(function (x) { return x.id === id; })[0];
        if (s) {
          const oldRole = s.role;
          s.name = f.name.value.trim(); s.username = f.username.value.trim();
          s.email = f.email.value.trim(); s.contact = f.contact.value.trim();
          s.role = role; s.status = f.status.value;
          if (f.password.value) s.password = f.password.value;
          D.addLog(db, staff, oldRole !== role ? 'Staff role changed' : 'Staff account updated', s.name + ' (' + D.ROLES[role].label + ')');
        }
      } else {
        const ns = {
          id: 'stf_' + Date.now(), name: f.name.value.trim(), username: f.username.value.trim(),
          email: f.email.value.trim(), contact: f.contact.value.trim(), role: role,
          status: f.status.value, password: f.password.value, createdAt: D.isoNow(), lastLogin: null
        };
        db.staff.push(ns);
        D.addLog(db, staff, 'Staff account created', ns.name + ' (' + D.ROLES[role].label + ')');
      }
      D.saveDB(db);
      closeModal();
      render();
      showToast('Staff account saved.');
      return;
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && modalRoot.innerHTML) closeModal();
  });

  render();
})();

