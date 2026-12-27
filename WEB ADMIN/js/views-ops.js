/* ==========================================================================
   Iskolar ng Calumpit — Operations Views: Programs, Assistance, Notifications
   ========================================================================== */
(function (global) {
  'use strict';

  const D = global.AdminData;
  const C = global.AdminViewsCore;
  const esc = D.esc;
  const icon = C.icon;
  const pill = C.pill;

  /* ------------------------------------ Programs & Application Periods */

  function viewPrograms(db, staff, f) {
    const tab = f.tab || 'programs';
    const canProg = D.hasPerm(staff, 'programs_manage');
    const canPer = D.hasPerm(staff, 'periods_manage');

    const tabs =
      '<div class="tabs" role="tablist">' +
        '<button class="tab-btn' + (tab === 'programs' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'programs') + '" data-filter-btn="prog.tab" data-val="programs">' + icon('cap') + 'Scholarship Programs<span class="tab-count">' + db.programs.length + '</span></button>' +
        '<button class="tab-btn' + (tab === 'periods' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'periods') + '" data-filter-btn="prog.tab" data-val="periods">' + icon('calendar') + 'Application Periods<span class="tab-count">' + db.periods.length + '</span></button>' +
        '<button class="tab-btn' + (tab === 'grouped' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'grouped') + '" data-filter-btn="prog.tab" data-val="grouped">' + icon('chart') + 'Applicants by Program &amp; Year</button>' +
      '</div>';

    if (tab === 'programs') {
      const cards = db.programs.map(function (p) {
        const appCount = db.applications.filter(function (a) { return a.programId === p.id; }).length;
        const schCount = db.scholars.filter(function (s) { return s.programId === p.id && s.status === 'Active'; }).length;
        const docNames = (p.requiredDocs || []).map(function (id) {
          const dt = D.DOC_TYPES.filter(function (x) { return x.id === id; })[0];
          return dt ? dt.name : id;
        }).join(', ');
        return '<section class="card card--pad" style="margin-bottom:14px">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">' +
            '<div><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
              pill(p.code, 'pill--blue') + pill(p.status, p.status === 'Active' ? 'pill--green' : 'pill--neutral') +
              '<span class="small">' + esc(p.level) + ' · ' + esc(D.fmtPeso(p.amountPerSem)) + ' / sem</span></div>' +
              '<h3 class="display" style="font-size:18px">' + esc(p.name) + '</h3>' +
              '<p class="small" style="margin-top:4px;max-width:740px">' + esc(p.description) + '</p></div>' +
            (canProg ? '<button class="btn btn--sm btn--ghost" type="button" data-action="open-program-modal" data-id="' + esc(p.id) + '">' + icon('edit', 'icon--sm') + 'Edit Program</button>' : '') +
          '</div>' +
          '<dl class="info-grid" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)">' +
            '<div class="info-item"><dt>Eligibility</dt><dd style="font-weight:500;font-size:13px">' + esc(p.eligibility) + '</dd></div>' +
            '<div class="info-item"><dt>Required Documents (' + (p.requiredDocs || []).length + ')</dt><dd style="font-weight:500;font-size:13px">' + esc(docNames) + '</dd></div>' +
          '</dl>' +
          '<div class="small" style="margin-top:10px"><strong>' + appCount + '</strong> applications · <strong>' + schCount + '</strong> active scholars</div>' +
        '</section>';
      }).join('');

      return tabs +
        '<div class="toolbar"><div></div>' +
          (canProg ? '<button class="btn btn--primary" type="button" data-action="open-program-modal">' + icon('plus', 'icon--sm') + 'Add Scholarship Program</button>' : '') +
        '</div>' + cards;
    }

    if (tab === 'periods') {
      const anyOpen = db.periods.some(function (p) { return p.isOpen; });
      const banner = '<div class="callout ' + (anyOpen ? 'callout--green' : 'callout--amber') + '" style="margin-bottom:16px">' + icon('info') +
        '<div><strong>Scholar Mobile Application Status: ' + (anyOpen ? 'Accepting Applications' : 'Applications Closed') + '</strong>' +
        '<p>' + (anyOpen
          ? 'Applicants using the Scholar Mobile Application can currently start and submit applications for open periods.'
          : 'All application periods are closed. New applications are paused on the Scholar Mobile Application.') + '</p></div></div>';

      const rows = db.periods.map(function (per) {
        const prog = db.programs.filter(function (p) { return p.id === per.programId; })[0];
        return '<tr>' +
          '<td><span class="table__main">' + esc(per.name) + '</span><span class="table__sub">' + esc(prog ? prog.name : per.programId) + '</span></td>' +
          '<td>A.Y. ' + esc(per.ay) + '<br><span class="small">' + esc(per.semester) + '</span></td>' +
          '<td>' + esc(D.fmtDate(per.openDate)) + ' – ' + esc(D.fmtDate(per.closeDate)) + '</td>' +
          '<td>' + per.slots + ' slots</td>' +
          '<td>' + pill(per.isOpen ? 'Open' : 'Closed', per.isOpen ? 'pill--green' : 'pill--neutral') + '</td>' +
          '<td class="table__actions">' + (canPer
            ? '<button class="btn btn--sm btn--ghost" type="button" data-action="toggle-period" data-id="' + esc(per.id) + '">' + (per.isOpen ? 'Disable' : 'Enable') + '</button>' +
              '<button class="btn btn--sm btn--soft" type="button" data-action="open-period-modal" data-id="' + esc(per.id) + '">Edit</button>'
            : '') + '</td>' +
        '</tr>';
      }).join('');

      return tabs + banner +
        '<div class="toolbar"><div></div>' +
          (canPer ? '<button class="btn btn--primary" type="button" data-action="open-period-modal">' + icon('plus', 'icon--sm') + 'Add Application Period</button>' : '') +
        '</div>' +
        '<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Period</th><th>Academic Year</th><th>Schedule</th><th>Slots</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    }

    /* Grouped view */
    const byProgram = db.programs.map(function (p) {
      const apps = db.applications.filter(function (a) { return a.programId === p.id; });
      const appApproved = apps.filter(function (a) { return a.status === 'approved'; }).length;
      return '<tr><td><span class="table__main">' + esc(p.name) + '</span><span class="table__sub">' + esc(p.code) + '</span></td>' +
        '<td>' + apps.length + '</td><td>' + appApproved + '</td></tr>';
    }).join('');

    const years = Array.from(new Set(db.applications.map(function (a) { return a.ay; })));
    const byYear = years.map(function (y) {
      const apps = db.applications.filter(function (a) { return a.ay === y; });
      const appApproved = apps.filter(function (a) { return a.status === 'approved'; }).length;
      return '<tr><td><span class="table__main">A.Y. ' + esc(y) + '</span></td><td>' + apps.length + '</td><td>' + appApproved + '</td></tr>';
    }).join('');

    return tabs +
      '<div class="grid-2">' +
        '<section class="card"><div class="card__head"><h3>Applicants by Scholarship Program</h3></div><div class="table-wrap"><table class="table"><thead><tr><th>Program</th><th>Total</th><th>Approved</th></tr></thead><tbody>' + byProgram + '</tbody></table></div></section>' +
        '<section class="card"><div class="card__head"><h3>Applicants by Academic Year</h3></div><div class="table-wrap"><table class="table"><thead><tr><th>Academic Year</th><th>Total</th><th>Approved</th></tr></thead><tbody>' + byYear + '</tbody></table></div></section>' +
      '</div>';
  }

  function openProgramModal(db, progId, openModal) {
    const p = progId ? db.programs.filter(function (x) { return x.id === progId; })[0] : null;
    const reqDocs = p ? (p.requiredDocs || []) : D.DOC_TYPES.map(function (d) { return d.id; });
    const docChecks = D.DOC_TYPES.map(function (d) {
      const checked = reqDocs.indexOf(d.id) !== -1;
      return '<label style="display:flex;align-items:center;gap:8px;font-size:13px;padding:4px 0;cursor:pointer">' +
        '<input type="checkbox" name="reqDocs" value="' + esc(d.id) + '"' + (checked ? ' checked' : '') + '> ' + esc(d.name) + '</label>';
    }).join('');

    const body =
      '<form id="programForm" data-form="save-program">' +
        '<input type="hidden" name="id" value="' + esc(p ? p.id : '') + '">' +
        '<div class="form-row">' +
          '<div class="field"><label>Program Name <span class="req">*</span></label><input class="input" name="name" value="' + esc(p ? p.name : '') + '" required></div>' +
          '<div class="field"><label>Program Code <span class="req">*</span></label><input class="input mono" name="code" value="' + esc(p ? p.code : '') + '" placeholder="e.g. ICEAP" required></div>' +
        '</div>' +
        '<div class="field"><label>Description <span class="req">*</span></label><textarea class="textarea" name="description" required>' + esc(p ? p.description : '') + '</textarea></div>' +
        '<div class="form-row-3">' +
          '<div class="field"><label>Education Level</label><input class="input" name="level" value="' + esc(p ? p.level : 'College & Senior High School') + '" required></div>' +
          '<div class="field"><label>Amount / Sem (₱)</label><input class="input" type="number" name="amountPerSem" value="' + esc(p ? p.amountPerSem : 5000) + '" required></div>' +
          '<div class="field"><label>Status</label><select class="select" name="status"><option value="Active"' + (!p || p.status === 'Active' ? ' selected' : '') + '>Active</option><option value="Inactive"' + (p && p.status === 'Inactive' ? ' selected' : '') + '>Inactive</option></select></div>' +
        '</div>' +
        '<div class="field"><label>Eligibility Requirements <span class="req">*</span></label><textarea class="textarea" name="eligibility" required>' + esc(p ? p.eligibility : '') + '</textarea></div>' +
        '<div class="field"><label>Required Documents</label><div class="card card--pad" style="padding:10px 14px">' + docChecks + '</div></div>' +
      '</form>';

    openModal({
      title: p ? 'Edit Scholarship Program' : 'Add Scholarship Program',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="programForm">Save Program</button>'
    });
  }

  function openPeriodModal(db, periodId, openModal) {
    const per = periodId ? db.periods.filter(function (x) { return x.id === periodId; })[0] : null;
    const body =
      '<form id="periodForm" data-form="save-period">' +
        '<input type="hidden" name="id" value="' + esc(per ? per.id : '') + '">' +
        '<div class="field"><label>Period Name <span class="req">*</span></label><input class="input" name="name" value="' + esc(per ? per.name : '') + '" placeholder="A.Y. 2026–2027 · 2nd Semester Applications" required></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Academic Year <span class="req">*</span></label><input class="input" name="ay" value="' + esc(per ? per.ay : db.settings.currentAy) + '" required></div>' +
          '<div class="field"><label>Semester <span class="req">*</span></label><input class="input" name="semester" value="' + esc(per ? per.semester : '2nd Semester') + '" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Scholarship Program</label><select class="select" name="programId">' +
            db.programs.map(function (p) { return '<option value="' + esc(p.id) + '"' + (per && per.programId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Available Slots</label><input class="input" type="number" name="slots" value="' + esc(per ? per.slots : 200) + '" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Opening Date <span class="req">*</span></label><input class="input" type="date" name="openDate" value="' + esc(per ? per.openDate : '') + '" required></div>' +
          '<div class="field"><label>Closing Date <span class="req">*</span></label><input class="input" type="date" name="closeDate" value="' + esc(per ? per.closeDate : '') + '" required></div>' +
        '</div>' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;cursor:pointer">' +
          '<input type="checkbox" name="isOpen"' + (!per || per.isOpen ? ' checked' : '') + '> Enable applications for this period</label>' +
      '</form>';

    openModal({
      title: per ? 'Edit Application Period' : 'Add Application Period',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="periodForm">Save Period</button>'
    });
  }

  /* ------------------------------------ Financial Assistance Management */

  function viewAssistance(db, staff, f) {
    const tab = f.tab || 'batches';
    const canManage = D.hasPerm(staff, 'assistance_manage');
    const canRecord = D.hasPerm(staff, 'assistance_record');
    const batchId = f.batchId || (db.batches[db.batches.length - 1] && db.batches[db.batches.length - 1].id) || '';
    const activeBatch = db.batches.filter(function (b) { return b.id === batchId; })[0] || db.batches[0];

    const tabs =
      '<div class="tabs" role="tablist">' +
        '<button class="tab-btn' + (tab === 'batches' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'batches') + '" data-filter-btn="fa.tab" data-val="batches">' + icon('wallet') + 'Distribution Batches &amp; Claiming<span class="tab-count">' + db.batches.length + '</span></button>' +
        '<button class="tab-btn' + (tab === 'transactions' ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (tab === 'transactions') + '" data-filter-btn="fa.tab" data-val="transactions">' + icon('list') + 'Transaction History<span class="tab-count">' + db.transactions.length + '</span></button>' +
      '</div>';

    if (tab === 'batches') {
      const eligible = activeBatch
        ? db.scholars.filter(function (s) { return s.status === 'Active' && s.programId === activeBatch.programId; })
        : [];
      const batchTxs = activeBatch
        ? db.transactions.filter(function (t) { return t.batchId === activeBatch.id; })
        : [];
      const successTxs = batchTxs.filter(function (t) { return t.status === 'Successful'; });
      const pendingTxs = batchTxs.filter(function (t) { return t.status === 'Pending Verification'; });
      const failTxs = batchTxs.filter(function (t) { return t.status === 'Unsuccessful'; });
      const claimedIds = successTxs.map(function (t) { return t.scholarId; });
      const totalDistributed = successTxs.reduce(function (sum, t) { return sum + Number(t.amount || 0); }, 0);
      const unclaimedCount = Math.max(0, eligible.length - claimedIds.length);

      const summary =
        '<div class="kpi-grid">' +
          '<div class="kpi"><div class="kpi__label">Eligible Scholars</div><div class="kpi__val">' + eligible.length + '</div></div>' +
          '<div class="kpi"><div class="kpi__label">Claimed</div><div class="kpi__val" style="color:var(--green-700)">' + claimedIds.length + '</div></div>' +
          '<div class="kpi"><div class="kpi__label">Unclaimed</div><div class="kpi__val" style="color:var(--amber-700)">' + unclaimedCount + '</div></div>' +
          '<div class="kpi"><div class="kpi__label">Amount Distributed</div><div class="kpi__val kpi__val--peso">' + esc(D.fmtPeso(totalDistributed)) + '</div></div>' +
          '<div class="kpi"><div class="kpi__label">Pending / Failed</div><div class="kpi__val">' + pendingTxs.length + ' / ' + failTxs.length + '</div></div>' +
        '</div>';

      const policyBanner =
        '<div class="callout callout--blue" style="margin-bottom:14px">' + icon('shield') +
          '<div><strong>Independent Verification Required</strong>' +
          '<p>Claiming records cannot be marked as claimed directly. A transaction is only marked <b>Successful</b> after actual distribution and verification by a different authorized staff member.</p></div></div>';

      const search = (f.search || '').toLowerCase();
      const filteredEligible = eligible.filter(function (s) {
        if (search && s.fullName.toLowerCase().indexOf(search) === -1 && s.scholarId.toLowerCase().indexOf(search) === -1) return false;
        const isClaimed = claimedIds.indexOf(s.scholarId) !== -1;
        if (f.claim === 'claimed' && !isClaimed) return false;
        if (f.claim === 'unclaimed' && isClaimed) return false;
        return true;
      });

      const scholarRows = filteredEligible.map(function (s) {
        const tx = successTxs.filter(function (t) { return t.scholarId === s.scholarId; })[0];
        const ptx = !tx ? pendingTxs.filter(function (t) { return t.scholarId === s.scholarId; })[0] : null;
        let statusHtml = pill('Unclaimed', 'pill--gold');
        let detailHtml = '<span class="small muted">Awaiting distribution</span>';
        if (tx) {
          statusHtml = pill('Claimed · ' + D.fmtDate(tx.claimedAt), 'pill--green');
          detailHtml = '<span class="small mono">' + esc(tx.ref) + '</span>' +
            (tx.verifiedBy ? '<br><span class="small">Verified by ' + esc(tx.verifiedBy) + '</span>' : '');
        } else if (ptx) {
          statusHtml = pill('Pending Verification', 'pill--blue');
          detailHtml = '<span class="small mono">' + esc(ptx.ref) + '</span>';
        }
        return '<tr>' +
          '<td><span class="table__main">' + esc(s.fullName) + '</span><span class="table__sub mono">' + esc(s.scholarId) + '</span></td>' +
          '<td>' + esc(s.school) + '<br><span class="small">' + esc(s.course) + '</span></td>' +
          '<td class="mono">' + esc(D.fmtPeso(activeBatch ? activeBatch.amount : 0)) + '</td>' +
          '<td>' + pill('Eligible', 'pill--neutral') + ' ' + statusHtml + '</td>' +
          '<td>' + detailHtml + '</td>' +
        '</tr>';
      }).join('');

      return tabs +
        '<div class="toolbar"><div class="filters">' +
          '<select class="select" style="width:auto;min-width:260px" data-filter="fa.batchId">' +
            db.batches.map(function (b) {
              return '<option value="' + esc(b.id) + '"' + (activeBatch && activeBatch.id === b.id ? ' selected' : '') + '>' + esc(b.name) + ' (A.Y. ' + esc(b.ay) + ')</option>';
            }).join('') + '</select>' +
          '<div class="search-box">' + icon('search') + '<input class="input" type="search" placeholder="Search eligible scholar or ID..." data-filter-input="fa.search" value="' + esc(f.search || '') + '"></div>' +
          '<select class="select" style="width:auto" data-filter="fa.claim">' +
            '<option value="all">All (Claimed &amp; Unclaimed)</option>' +
            '<option value="unclaimed"' + (f.claim === 'unclaimed' ? ' selected' : '') + '>Unclaimed only</option>' +
            '<option value="claimed"' + (f.claim === 'claimed' ? ' selected' : '') + '>Claimed only</option>' +
          '</select>' +
        '</div>' +
        '<div style="display:flex;gap:8px">' +
          (canManage ? '<button class="btn btn--primary" type="button" data-action="open-batch-modal">' + icon('plus', 'icon--sm') + 'New Batch</button>' : '') +
        '</div></div>' +
        summary + policyBanner +
        '<div class="card"><div class="card__head"><h3>Eligible Scholars · ' + esc(activeBatch ? activeBatch.name : '') + '</h3><span class="small">' + esc(activeBatch ? activeBatch.status : '') + '</span></div>' +
          (filteredEligible.length
            ? '<div class="table-wrap"><table class="table"><thead><tr><th>Scholar</th><th>School &amp; Course</th><th>Amount</th><th>Eligibility &amp; Status</th><th>Verification Reference</th></tr></thead><tbody>' + scholarRows + '</tbody></table></div>'
            : C.emptyHtml('wallet', 'No matching scholars', 'Adjust the search or claim filter.')) +
        '</div>';
    }

    /* Transaction History Tab */
    const txSearch = (f.txSearch || '').toLowerCase();
    const txs = db.transactions.filter(function (t) {
      if (txSearch && t.scholarName.toLowerCase().indexOf(txSearch) === -1 && t.scholarId.toLowerCase().indexOf(txSearch) === -1 && t.ref.toLowerCase().indexOf(txSearch) === -1) return false;
      if (f.txBatch && f.txBatch !== 'all' && t.batchId !== f.txBatch) return false;
      if (f.txStatus && f.txStatus !== 'all' && t.status !== f.txStatus) return false;
      return true;
    }).slice().sort(function (a, b) { return new Date(b.claimedAt) - new Date(a.claimedAt); });

    const canVerify = D.hasPerm(staff, 'assistance_manage');
    const txRows = txs.map(function (t) {
      const isPending = t.status === 'Pending Verification';
      const isSelf = (t.staffId && t.staffId === staff.id) || t.staffName === staff.name;
      const statusCls = t.status === 'Successful' ? 'pill--green' : (isPending ? 'pill--blue' : 'pill--red');
      let verifierCol = t.verifiedBy ? esc(t.verifiedBy) + '<br><span class="small">' + esc(D.fmtDate(t.verifiedAt)) + '</span>' : '<span class="small muted">Pending</span>';
      if (isPending && canVerify) {
        verifierCol = isSelf
          ? '<span class="small" style="color:var(--red-700)">Self-verification blocked</span>'
          : '<button class="btn btn--sm btn--success" type="button" data-action="verify-tx-prompt" data-id="' + esc(t.id) + '">Verify</button>';
      }
      return '<tr>' +
        '<td><span class="table__main mono">' + esc(t.ref) + '</span><span class="table__sub">' + esc(D.fmtDateTime(t.claimedAt)) + '</span></td>' +
        '<td><span class="table__main">' + esc(t.scholarName) + '</span><span class="table__sub mono">' + esc(t.scholarId) + '</span></td>' +
        '<td>A.Y. ' + esc(t.ay) + '<br><span class="small">' + esc(t.period) + '</span></td>' +
        '<td class="mono"><strong>' + esc(D.fmtPeso(t.amount)) + '</strong></td>' +
        '<td>' + esc(t.staffName) + '</td>' +
        '<td>' + verifierCol + '</td>' +
        '<td>' + pill(t.status, statusCls) + '</td>' +
      '</tr>';
    }).join('');

    return tabs +
      '<div class="toolbar"><div class="filters">' +
        '<div class="search-box">' + icon('search') + '<input class="input" type="search" placeholder="Search ref, scholar name, or ID..." data-filter-input="fa.txSearch" value="' + esc(f.txSearch || '') + '"></div>' +
        '<select class="select" style="width:auto;min-width:200px" data-filter="fa.txBatch"><option value="all">All distribution batches</option>' +
          db.batches.map(function (b) { return '<option value="' + esc(b.id) + '"' + (f.txBatch === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select>' +
        '<select class="select" style="width:auto" data-filter="fa.txStatus">' +
          '<option value="all">All statuses</option>' +
          '<option value="Pending Verification"' + (f.txStatus === 'Pending Verification' ? ' selected' : '') + '>Pending Verification</option>' +
          '<option value="Successful"' + (f.txStatus === 'Successful' ? ' selected' : '') + '>Successful</option>' +
          '<option value="Unsuccessful"' + (f.txStatus === 'Unsuccessful' ? ' selected' : '') + '>Unsuccessful</option>' +
        '</select>' +
      '</div></div>' +
      '<div class="card">' +
        (txs.length
          ? '<div class="table-wrap"><table class="table"><thead><tr><th>Reference &amp; Date</th><th>Scholar</th><th>Period</th><th>Amount</th><th>Responsible Staff</th><th>Verified By</th><th>Status</th></tr></thead><tbody>' + txRows + '</tbody></table></div>'
          : C.emptyHtml('wallet', 'No matching transactions', 'Adjust your search, batch, or status filter.')) +
      '</div>';
  }

  function openBatchModal(db, openModal) {
    const body =
      '<form id="batchForm" data-form="save-batch">' +
        '<div class="field"><label>Distribution Batch Name <span class="req">*</span></label><input class="input" name="name" placeholder="e.g. 2nd Semester Book Allowance" required></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Academic Year <span class="req">*</span></label><input class="input" name="ay" value="' + esc(db.settings.currentAy) + '" required></div>' +
          '<div class="field"><label>Distribution Period <span class="req">*</span></label><input class="input" name="period" value="' + esc(db.settings.currentSemester) + '" required></div>' +
        '</div>' +
        '<div class="form-row-3">' +
          '<div class="field"><label>Program</label><select class="select" name="programId">' +
            db.programs.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.code) + ' · ' + esc(p.name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>Amount (₱) <span class="req">*</span></label><input class="input" type="number" name="amount" value="5000" min="1" required></div>' +
          '<div class="field"><label>Release Date <span class="req">*</span></label><input class="input" type="date" name="releaseDate" value="2027-01-18" required></div>' +
        '</div>' +
      '</form>';
    openModal({
      title: 'Create Distribution Batch',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="batchForm">Create Batch</button>'
    });
  }

  function openRecordTxModal(db, staff, batchId, preScholarId, openModal) {
    const batch = db.batches.filter(function (b) { return b.id === batchId; })[0] || db.batches[0];
    if (!batch) return;
    const eligible = db.scholars.filter(function (s) { return s.status === 'Active'; });
    const selectedId = preScholarId || (eligible[0] && eligible[0].scholarId) || '';
    const alreadyClaimed = db.transactions.some(function (t) {
      return t.batchId === batch.id && t.scholarId === selectedId && t.status === 'Successful';
    });

    const body =
      '<form id="recordTxForm" data-form="record-tx">' +
        '<input type="hidden" name="batchId" value="' + esc(batch.id) + '">' +
        '<div class="callout callout--blue" style="margin-bottom:14px">' + icon('wallet') +
          '<div><strong>' + esc(batch.name) + '</strong><p>A.Y. ' + esc(batch.ay) + ' · ' + esc(batch.period) + ' · ' + esc(D.fmtPeso(batch.amount)) + '</p></div></div>' +
        (alreadyClaimed ? '<div class="callout callout--red" style="margin-bottom:14px">' + icon('alert') +
          '<div><strong>Duplicate Claim Warning</strong><p>This scholar has already claimed assistance for this distribution batch. Recording another successful claim is blocked.</p></div></div>' : '') +
        '<div class="field"><label>Select Scholar <span class="req">*</span></label>' +
          '<select class="select" name="scholarId" id="txScholarSelect">' +
            eligible.map(function (s) {
              return '<option value="' + esc(s.scholarId) + '"' + (s.scholarId === selectedId ? ' selected' : '') + '>' + esc(s.scholarId) + ' — ' + esc(s.fullName) + '</option>';
            }).join('') +
          '</select></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Transaction Status</label>' +
            '<select class="select" name="status"><option value="Successful">Successful (Claimed)</option><option value="Unsuccessful">Unsuccessful</option></select></div>' +
          '<div class="field"><label>Staff Responsible</label><input class="input" value="' + esc(staff.name) + '" readonly></div>' +
        '</div>' +
        '<div class="field"><label>Remarks / Notes (optional)</label><input class="input" name="note" placeholder="e.g. Verified via Scholar QR ID"></div>' +
      '</form>';

    openModal({
      title: 'Record Claiming Transaction',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="recordTxForm">' + icon('check', 'icon--sm') + 'Confirm &amp; Record Transaction</button>'
    });
  }

  /* --------------------------------------- Notifications & Announcements */

  function viewNotifications(db, staff) {
    const canManage = D.hasPerm(staff, 'notifications_manage');
    const rows = db.notifications.map(function (n) {
      return '<tr>' +
        '<td><span class="table__main">' + esc(n.title) + '</span><span class="table__sub">' + esc(n.message.slice(0, 90)) + (n.message.length > 90 ? '…' : '') + '</span></td>' +
        '<td>' + (n.methods || []).map(function (m) { return pill(m, 'pill--blue'); }).join(' ') + '</td>' +
        '<td><strong>' + n.recipientCount + '</strong> recipients<br><span class="small">' + esc(n.recipientsSummary) + '</span></td>' +
        '<td>' + esc(n.sentBy) + '<br><span class="small">' + esc(D.fmtDateTime(n.sentAt)) + '</span></td>' +
        '<td>' + pill(n.status, 'pill--green') + '</td>' +
        '<td class="table__actions"><button class="btn btn--sm btn--ghost" type="button" data-action="open-notif-detail" data-id="' + esc(n.id) + '">View</button></td>' +
      '</tr>';
    }).join('');

    return '<div class="toolbar"><div class="small">Prepare and send bulk announcements to qualified scholars and applicants via In-app, SMS, or Email.</div>' +
      (canManage ? '<button class="btn btn--primary" type="button" data-action="open-notif-wizard">' + icon('send', 'icon--sm') + 'Create Bulk Notification</button>' : '') +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Announcement</th><th>Delivery</th><th>Recipients</th><th>Sent By</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function openNotificationWizardModal(db, openModal, draft) {
    const d = draft || {};
    const selectedRecips = d.recipients || db.scholars.filter(function (s) { return s.status === 'Active'; }).map(function (s) { return s.scholarId; });
    const selectedMethods = d.methods || ['In-app'];
    const scholarChecks = db.scholars.filter(function (s) { return s.status === 'Active'; }).map(function (s) {
      const checked = selectedRecips.indexOf(s.scholarId) !== -1;
      return '<label style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:13px;cursor:pointer" data-recip-prog="' + esc(s.programId) + '">' +
        '<input type="checkbox" name="recipients" value="' + esc(s.scholarId) + '"' + (checked ? ' checked' : '') + '> ' +
        '<span><strong>' + esc(s.fullName) + '</strong> <span class="small mono">' + esc(s.scholarId) + ' · ' + esc(s.programName) + '</span></span></label>';
    }).join('');

    const body =
      '<form id="notifWizardForm" data-form="preview-notif">' +
        '<div class="field"><label>1. Select Qualified Scholars</label>' +
          '<div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
            '<button class="btn btn--sm btn--ghost" type="button" data-action="notif-select-all" data-val="1">Select All</button>' +
            '<button class="btn btn--sm btn--ghost" type="button" data-action="notif-select-all" data-val="0">Clear All</button>' +
          '</div>' +
          '<div class="card card--pad" style="max-height:160px;overflow-y:auto;padding:8px 14px">' + scholarChecks + '</div></div>' +
        '<div class="field"><label>2. Delivery Methods <span class="req">*</span></label>' +
          '<div style="display:flex;gap:16px;flex-wrap:wrap;padding:6px 0">' +
            '<label style="display:flex;align-items:center;gap:6px;font-size:13.5px;cursor:pointer"><input type="checkbox" name="methods" value="In-app"' + (selectedMethods.indexOf('In-app') !== -1 ? ' checked' : '') + '> In-app Notification</label>' +
            '<label style="display:flex;align-items:center;gap:6px;font-size:13.5px;cursor:pointer"><input type="checkbox" name="methods" value="SMS"' + (selectedMethods.indexOf('SMS') !== -1 ? ' checked' : '') + '> SMS (Simulated)</label>' +
            '<label style="display:flex;align-items:center;gap:6px;font-size:13.5px;cursor:pointer"><input type="checkbox" name="methods" value="Email"' + (selectedMethods.indexOf('Email') !== -1 ? ' checked' : '') + '> Email (Simulated)</label>' +
          '</div></div>' +
        '<div class="field"><label>3. Message Title <span class="req">*</span></label><input class="input" name="title" value="' + esc(d.title || '') + '" placeholder="e.g. 2nd Semester Assistance Claiming Reminder" required></div>' +
        '<div class="field"><label>4. Message Content <span class="req">*</span></label><textarea class="textarea" name="message" placeholder="Write the announcement for qualified scholars..." required>' + esc(d.message || '') + '</textarea></div>' +
        '<div class="callout callout--amber">' + icon('info') + '<span>SMS and Email deliveries are simulated in this frontend environment; In-app notifications are recorded locally.</span></div>' +
      '</form>';

    openModal({
      title: 'Compose Bulk Notification',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="notifWizardForm">Review Message &amp; Recipients' + icon('chevron', 'icon--sm') + '</button>',
      wide: true
    });
  }

  function openNotificationPreviewModal(db, draft, openModal) {
    const names = db.scholars.filter(function (s) { return draft.recipients.indexOf(s.scholarId) !== -1; })
      .map(function (s) { return s.fullName + ' (' + s.scholarId + ')'; });
    const body =
      '<div class="callout callout--blue" style="margin-bottom:14px">' + icon('send') +
        '<div><strong>Ready to send to ' + draft.recipients.length + ' qualified scholar(s)</strong>' +
        '<p>Delivery via: ' + esc(draft.methods.join(', ')) + '</p></div></div>' +
      '<div class="card card--pad" style="margin-bottom:14px;background:var(--surface-2)">' +
        '<div class="small" style="margin-bottom:4px">Message Preview</div>' +
        '<h3 class="display" style="font-size:17px;margin-bottom:8px">' + esc(draft.title) + '</h3>' +
        '<p style="white-space:pre-wrap;font-size:13.5px">' + esc(draft.message) + '</p>' +
      '</div>' +
      '<div class="field"><label>Selected Recipients (' + names.length + ')</label>' +
        '<div class="card card--pad small" style="max-height:110px;overflow-y:auto">' + esc(names.join(', ')) + '</div></div>';

    openModal({
      title: 'Review & Confirm Notification',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="notif-back-edit">Back to Edit</button>' +
        '<button class="btn btn--primary" type="button" data-action="notif-confirm-send">' + icon('send', 'icon--sm') + 'Confirm &amp; Send</button>',
      wide: true
    });
  }

  global.AdminViewsOps = {
    viewPrograms: viewPrograms,
    openProgramModal: openProgramModal,
    openPeriodModal: openPeriodModal,
    viewAssistance: viewAssistance,
    openBatchModal: openBatchModal,
    openRecordTxModal: openRecordTxModal,
    viewNotifications: viewNotifications,
    openNotificationWizardModal: openNotificationWizardModal,
    openNotificationPreviewModal: openNotificationPreviewModal
  };
})(window);

