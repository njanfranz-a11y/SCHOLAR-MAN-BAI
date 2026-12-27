/* ==========================================================================
   Iskolar ng Calumpit — Admin Views: Reports, Staff & RBAC, Logs, Settings
   ========================================================================== */
(function (global) {
  'use strict';

  const D = global.AdminData;
  const C = global.AdminViewsCore;
  const esc = D.esc;
  const icon = C.icon;
  const pill = C.pill;

  /* ------------------------------------------------ Reports & Analytics */

  function inferEduLevel(yearLevel, programId) {
    const yl = String(yearLevel || '').toLowerCase();
    if (yl.indexOf('grade') !== -1 || programId === 'prog_shs') return 'Senior High School';
    if (yl.indexOf('tech') !== -1 || programId === 'prog_techvoc') return 'Tech-Voc';
    return 'College';
  }

  function pct(part, total) {
    if (!total) return '0%';
    return ((part / total) * 100).toFixed(1).replace(/\.0$/, '') + '%';
  }

  function filterReportsData(db, f) {
    const scholars = db.scholars.filter(function (s) {
      if (f.ay && f.ay !== 'all' && s.ay !== f.ay) return false;
      if (f.program && f.program !== 'all' && s.programId !== f.program) return false;
      if (f.barangay && f.barangay !== 'all' && s.barangay !== f.barangay) return false;
      if (f.level && f.level !== 'all' && inferEduLevel(s.yearLevel, s.programId) !== f.level) return false;
      if (f.school && f.school !== 'all' && s.school !== f.school) return false;
      return true;
    });

    const apps = db.applications.filter(function (a) {
      if (f.ay && f.ay !== 'all' && a.ay !== f.ay) return false;
      if (f.program && f.program !== 'all' && a.programId !== f.program) return false;
      if (f.barangay && f.barangay !== 'all' && a.personal.barangay !== f.barangay) return false;
      if (f.level && f.level !== 'all' && (a.education.level || inferEduLevel(a.education.yearLevel, a.programId)) !== f.level) return false;
      if (f.school && f.school !== 'all' && a.education.school !== f.school) return false;
      if (f.status && f.status !== 'all' && a.status !== f.status) return false;
      return true;
    });

    const scholarIds = scholars.map(function (s) { return s.scholarId; });
    const txs = db.transactions.filter(function (t) {
      if (f.ay && f.ay !== 'all' && t.ay !== f.ay) return false;
      if (scholarIds.indexOf(t.scholarId) === -1) return false;
      return true;
    });

    return { scholars: scholars, apps: apps, txs: txs };
  }

  function viewReports(db, staff, f) {
    const filtered = filterReportsData(db, f);
    const scholars = filtered.scholars;
    const apps = filtered.apps;
    const txs = filtered.txs;

    const totalScholars = scholars.length;
    const activeScholars = scholars.filter(function (s) { return s.status === 'Active'; }).length;
    const approvedApps = apps.filter(function (a) { return a.status === 'approved'; }).length;
    const rejectedApps = apps.filter(function (a) { return a.status === 'rejected'; }).length;
    const pendingApps = apps.filter(function (a) {
      return a.status === 'submitted' || a.status === 'under_review' || a.status === 'returned';
    }).length;

    const successTxs = txs.filter(function (t) { return t.status === 'Successful'; });
    const totalDistributed = successTxs.reduce(function (sum, t) { return sum + Number(t.amount || 0); }, 0);

    // Allocated = for each matching batch, amount * eligible filtered scholars in that program
    const batches = db.batches.filter(function (b) {
      if (f.ay && f.ay !== 'all' && b.ay !== f.ay) return false;
      if (f.program && f.program !== 'all' && b.programId !== f.program) return false;
      return true;
    });
    const totalAllocated = batches.reduce(function (sum, b) {
      const eligCount = scholars.filter(function (s) { return s.status === 'Active' && s.programId === b.programId; }).length;
      return sum + (Number(b.amount || 0) * eligCount);
    }, 0);
    const totalRemaining = Math.max(0, totalAllocated - totalDistributed);

    const claimedIdSet = {};
    successTxs.forEach(function (t) { claimedIdSet[t.scholarId] = true; });
    const claimedScholarsCount = scholars.filter(function (s) { return claimedIdSet[s.scholarId]; }).length;
    const unclaimedScholarsCount = Math.max(0, activeScholars - scholars.filter(function (s) { return s.status === 'Active' && claimedIdSet[s.scholarId]; }).length);

    // Filter options
    const aySet = {};
    db.scholars.forEach(function (s) { aySet[s.ay] = true; });
    db.applications.forEach(function (a) { aySet[a.ay] = true; });
    const ays = Object.keys(aySet).sort().reverse();

    const schoolSet = {};
    db.scholars.forEach(function (s) { schoolSet[s.school] = true; });
    db.applications.forEach(function (a) { schoolSet[a.education.school] = true; });
    const schools = Object.keys(schoolSet).sort();

    const levels = ['College', 'Senior High School', 'Tech-Voc'];

    const toolbar =
      '<div class="toolbar">' +
        '<div class="filters">' +
          '<select class="select" style="width:auto;min-width:130px" data-filter="rep.ay"><option value="all">All academic years</option>' +
            ays.map(function (y) { return '<option value="' + esc(y) + '"' + (f.ay === y ? ' selected' : '') + '>A.Y. ' + esc(y) + '</option>'; }).join('') + '</select>' +
          '<select class="select" style="width:auto;min-width:155px" data-filter="rep.program"><option value="all">All programs</option>' +
            db.programs.map(function (p) { return '<option value="' + esc(p.id) + '"' + (f.program === p.id ? ' selected' : '') + '>' + esc(p.code) + ' · ' + esc(p.name) + '</option>'; }).join('') + '</select>' +
          '<select class="select" style="width:auto;min-width:135px" data-filter="rep.barangay"><option value="all">All barangays</option>' +
            D.BARANGAYS.map(function (b) { return '<option value="' + esc(b) + '"' + (f.barangay === b ? ' selected' : '') + '>Brgy. ' + esc(b) + '</option>'; }).join('') + '</select>' +
          '<select class="select" style="width:auto;min-width:140px" data-filter="rep.level"><option value="all">All edu. levels</option>' +
            levels.map(function (lv) { return '<option value="' + esc(lv) + '"' + (f.level === lv ? ' selected' : '') + '>' + esc(lv) + '</option>'; }).join('') + '</select>' +
          '<select class="select" style="width:auto;min-width:165px" data-filter="rep.school"><option value="all">All schools</option>' +
            schools.map(function (sc) { return '<option value="' + esc(sc) + '"' + (f.school === sc ? ' selected' : '') + '>' + esc(sc) + '</option>'; }).join('') + '</select>' +
          '<select class="select" style="width:auto;min-width:135px" data-filter="rep.status"><option value="all">All app. statuses</option>' +
            Object.keys(D.APP_STATUSES).map(function (k) { return '<option value="' + k + '"' + (f.status === k ? ' selected' : '') + '>' + esc(D.APP_STATUSES[k].label) + '</option>'; }).join('') + '</select>' +
          '<button class="btn btn--sm btn--ghost" type="button" data-action="rep-reset-filters">' + icon('refresh', 'icon--sm') + 'Reset</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn--sm btn--ghost" type="button" data-action="export-scholars-csv">' + icon('download', 'icon--sm') + 'Scholars CSV</button>' +
          '<button class="btn btn--sm btn--ghost" type="button" data-action="export-apps-csv">' + icon('download', 'icon--sm') + 'Applications CSV</button>' +
          '<button class="btn btn--sm btn--ghost" type="button" data-action="export-tx-csv">' + icon('download', 'icon--sm') + 'Transactions CSV</button>' +
          '<button class="btn btn--sm btn--primary" type="button" data-action="print-report">' + icon('printer', 'icon--sm') + 'Print Report</button>' +
        '</div>' +
      '</div>';

    const kpis =
      '<div class="kpi-grid">' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Total Scholars</span><span class="kpi__icon">' + icon('cap') + '</span></div>' +
          '<div class="kpi__val">' + totalScholars + '</div><div class="kpi__sub">' + activeScholars + ' active · ' + (totalScholars - activeScholars) + ' other</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Total Applicants</span><span class="kpi__icon">' + icon('file') + '</span></div>' +
          '<div class="kpi__val">' + apps.length + '</div><div class="kpi__sub">' + pendingApps + ' pending review</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Approved / Rejected</span><span class="kpi__icon kpi__icon--green">' + icon('check') + '</span></div>' +
          '<div class="kpi__val">' + approvedApps + ' / ' + rejectedApps + '</div><div class="kpi__sub">' + pct(approvedApps, apps.length) + ' approval rate</div></div>' +
        '<div class="kpi"><div class="kpi__top"><span class="kpi__label">Assistance Distributed</span><span class="kpi__icon kpi__icon--green">' + icon('wallet') + '</span></div>' +
          '<div class="kpi__val kpi__val--peso">' + esc(D.fmtPeso(totalDistributed)) + '</div><div class="kpi__sub">' + successTxs.length + ' successful releases</div></div>' +
      '</div>';

    /* ---- Scholars by Barangay ---- */
    const brgyCounts = D.BARANGAYS.map(function (b) {
      const count = scholars.filter(function (s) { return s.barangay === b; }).length;
      return { name: b, count: count };
    }).sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });

    const brgySearch = (f.brgySearch || '').toLowerCase();
    const brgyFiltered = brgyCounts.filter(function (b) {
      if (brgySearch && b.name.toLowerCase().indexOf(brgySearch) === -1) return false;
      return true;
    });

    const topBrgys = brgyCounts.filter(function (b) { return b.count > 0; }).slice(0, 8);
    const maxBrgy = Math.max.apply(null, topBrgys.map(function (b) { return b.count; }).concat([1]));
    const brgyChart = topBrgys.length
      ? '<div class="bar-chart">' + topBrgys.map(function (b, idx) {
          const w = Math.round((b.count / maxBrgy) * 100);
          return '<button class="bar-row bar-row--click" type="button" data-action="rep-drill" data-kind="barangay" data-val="' + esc(b.name) + '" title="Click to view scholars in Brgy. ' + esc(b.name) + '">' +
            '<span class="bar-row__label"><span class="rank-pill">#' + (idx + 1) + '</span> Brgy. ' + esc(b.name) + '</span>' +
            '<div class="bar-row__track"><div class="bar-row__fill" style="width:' + w + '%"></div></div>' +
            '<span class="bar-row__val">' + b.count + ' <span class="small">(' + pct(b.count, totalScholars) + ')</span></span>' +
          '</button>';
        }).join('') + '</div>'
      : '<p class="small">No scholars match the current filters.</p>';

    const brgyRows = brgyFiltered.map(function (b) {
      const rank = brgyCounts.findIndex(function (x) { return x.name === b.name; }) + 1;
      return '<tr>' +
        '<td><span class="rank-pill">#' + rank + '</span></td>' +
        '<td><strong>Brgy. ' + esc(b.name) + '</strong></td>' +
        '<td class="mono"><strong>' + b.count + '</strong></td>' +
        '<td class="small mono">' + pct(b.count, totalScholars) + '</td>' +
        '<td class="table__actions">' + (b.count > 0
          ? '<button class="btn btn--sm btn--ghost" type="button" data-action="rep-drill" data-kind="barangay" data-val="' + esc(b.name) + '">View Scholars</button>'
          : '<span class="small muted">—</span>') + '</td>' +
      '</tr>';
    }).join('');

    /* ---- Scholars by Educational Level ---- */
    const levelStats = levels.map(function (lv, idx) {
      const count = scholars.filter(function (s) { return inferEduLevel(s.yearLevel, s.programId) === lv; }).length;
      const cls = idx === 1 ? 'bar-row__fill--amber' : (idx === 2 ? 'bar-row__fill--green' : '');
      return { label: lv, count: count, cls: cls };
    });
    const maxLevel = Math.max.apply(null, levelStats.map(function (l) { return l.count; }).concat([1]));
    const levelChart = '<div class="bar-chart">' + levelStats.map(function (l) {
      const w = Math.round((l.count / maxLevel) * 100);
      return '<button class="bar-row bar-row--click" type="button" data-action="rep-drill" data-kind="level" data-val="' + esc(l.label) + '" title="Click to view ' + esc(l.label) + ' scholars">' +
        '<span class="bar-row__label">' + esc(l.label) + '</span>' +
        '<div class="bar-row__track"><div class="bar-row__fill ' + l.cls + '" style="width:' + w + '%"></div></div>' +
        '<span class="bar-row__val">' + l.count + ' <span class="small">(' + pct(l.count, totalScholars) + ')</span></span>' +
      '</button>';
    }).join('') + '</div>';

    /* ---- Financial Assistance Analytics ---- */
    const faByAyMap = {};
    successTxs.forEach(function (t) { faByAyMap[t.ay] = (faByAyMap[t.ay] || 0) + Number(t.amount || 0); });
    const faByAyKeys = Object.keys(faByAyMap).sort().reverse();
    const maxFaAy = Math.max.apply(null, faByAyKeys.map(function (k) { return faByAyMap[k]; }).concat([1]));
    const faAyChart = faByAyKeys.length
      ? '<div class="bar-chart">' + faByAyKeys.map(function (k) {
          const val = faByAyMap[k];
          const w = Math.round((val / maxFaAy) * 100);
          return '<div class="bar-row">' +
            '<span class="bar-row__label">A.Y. ' + esc(k) + '</span>' +
            '<div class="bar-row__track"><div class="bar-row__fill bar-row__fill--green" style="width:' + w + '%"></div></div>' +
            '<span class="bar-row__val" style="min-width:96px">' + esc(D.fmtPeso(val)) + '</span>' +
          '</div>';
        }).join('') + '</div>'
      : '<p class="small">No distributed transactions match the selected filters.</p>';

    const faProgCompare = db.programs.map(function (p) {
      const pBatches = batches.filter(function (b) { return b.programId === p.id; });
      const pElig = scholars.filter(function (s) { return s.status === 'Active' && s.programId === p.id; }).length;
      const alloc = pBatches.reduce(function (sum, b) { return sum + (Number(b.amount || 0) * pElig); }, 0);
      const dist = successTxs.filter(function (t) {
        const sch = db.scholars.filter(function (s) { return s.scholarId === t.scholarId; })[0];
        return sch && sch.programId === p.id;
      }).reduce(function (sum, t) { return sum + Number(t.amount || 0); }, 0);
      return { code: p.code, name: p.name, alloc: alloc, dist: dist, rem: Math.max(0, alloc - dist) };
    });
    const maxAllocDist = Math.max.apply(null, faProgCompare.map(function (x) { return Math.max(x.alloc, x.dist); }).concat([1]));
    const faProgChart = '<div class="bar-chart">' + faProgCompare.map(function (x) {
      const aw = Math.round((x.alloc / maxAllocDist) * 100);
      const dw = Math.round((x.dist / maxAllocDist) * 100);
      return '<div class="dual-bar">' +
        '<div class="dual-bar__head"><strong>' + esc(x.code) + ' · ' + esc(x.name) + '</strong>' +
          '<span class="small mono">' + esc(D.fmtPeso(x.dist)) + ' / ' + esc(D.fmtPeso(x.alloc)) + '</span></div>' +
        '<div class="dual-bar__tracks">' +
          '<div class="bar-row__track" title="Allocated"><div class="bar-row__fill" style="width:' + aw + '%;opacity:.35"></div></div>' +
          '<div class="bar-row__track" title="Distributed"><div class="bar-row__fill bar-row__fill--green" style="width:' + dw + '%"></div></div>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';

    const scholarSummaryRows = scholars.map(function (s) {
      const sTxs = successTxs.filter(function (t) { return t.scholarId === s.scholarId; });
      const tot = sTxs.reduce(function (sum, t) { return sum + Number(t.amount || 0); }, 0);
      return '<tr>' +
        '<td><span class="table__main">' + esc(s.fullName) + '</span><span class="table__sub mono">' + esc(s.scholarId) + ' · Brgy. ' + esc(s.barangay) + '</span></td>' +
        '<td>' + esc(s.school) + '<br><span class="small">' + esc(inferEduLevel(s.yearLevel, s.programId)) + ' · ' + esc(s.course) + '</span></td>' +
        '<td>' + sTxs.length + '</td>' +
        '<td class="mono"><strong>' + esc(D.fmtPeso(tot)) + '</strong></td>' +
        '<td>' + (sTxs.length ? pill('Claimed', 'pill--green') : pill('Not Claimed', 'pill--gold')) + '</td>' +
      '</tr>';
    }).join('');

    return toolbar + kpis +
      '<div class="grid-main">' +
        '<section class="card">' +
          '<div class="card__head"><h3>Scholars by Barangay (Top Ranked)</h3><span class="small">Click a bar to view scholars</span></div>' +
          '<div class="card--pad">' + brgyChart + '</div>' +
        '</section>' +
        '<section class="card">' +
          '<div class="card__head"><h3>Scholars by Educational Level</h3><span class="small">' + totalScholars + ' scholars</span></div>' +
          '<div class="card--pad">' + levelChart +
            '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
              '<button class="quick-btn" type="button" data-action="rep-drill" data-kind="claimed" data-val="yes"><strong>' + claimedScholarsCount + ' Claimed</strong><span>Scholars with released funds</span></button>' +
              '<button class="quick-btn" type="button" data-action="rep-drill" data-kind="claimed" data-val="no"><strong>' + unclaimedScholarsCount + ' Not Claimed</strong><span>Active scholars pending claim</span></button>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<section class="card" style="margin-bottom:16px">' +
        '<div class="card__head"><h3>Financial Assistance Analytics</h3><span class="small">Allocated vs. Distributed</span></div>' +
        '<div class="card--pad">' +
          '<div class="kpi-grid" style="margin-bottom:16px">' +
            '<div class="kpi"><div class="kpi__label">Total Allocated</div><div class="kpi__val kpi__val--peso">' + esc(D.fmtPeso(totalAllocated)) + '</div><div class="kpi__sub">' + batches.length + ' batch(es)</div></div>' +
            '<div class="kpi"><div class="kpi__label">Total Distributed</div><div class="kpi__val kpi__val--peso" style="color:var(--green-700)">' + esc(D.fmtPeso(totalDistributed)) + '</div><div class="kpi__sub">' + pct(totalDistributed, totalAllocated) + ' disbursed</div></div>' +
            '<div class="kpi"><div class="kpi__label">Remaining Undistributed</div><div class="kpi__val kpi__val--peso" style="color:var(--amber-700)">' + esc(D.fmtPeso(totalRemaining)) + '</div><div class="kpi__sub">Pending claims</div></div>' +
            '<div class="kpi"><div class="kpi__label">Claimed / Unclaimed</div><div class="kpi__val">' + claimedScholarsCount + ' / ' + unclaimedScholarsCount + '</div><div class="kpi__sub">Active scholars</div></div>' +
          '</div>' +
          '<div class="grid-2" style="margin-bottom:0">' +
            '<div><h4 class="display" style="margin-bottom:10px;font-size:14px">Allocated vs. Distributed by Program</h4>' + faProgChart +
              '<div class="small" style="margin-top:8px">Top bar = Allocated · Bottom bar = Distributed</div></div>' +
            '<div><h4 class="display" style="margin-bottom:10px;font-size:14px">Distributed per Academic Year</h4>' + faAyChart + '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="grid-2">' +
        '<section class="card">' +
          '<div class="card__head"><h3>All Calumpit Barangays Ranking</h3>' +
            '<input class="input" type="search" placeholder="Search barangay..." style="max-width:190px;min-height:32px;font-size:12.5px" data-filter-input="rep.brgySearch" value="' + esc(f.brgySearch || '') + '"></div>' +
          '<div class="table-wrap" style="max-height:360px;overflow-y:auto"><table class="table"><thead><tr><th>Rank</th><th>Barangay</th><th>Scholars</th><th>Share</th><th></th></tr></thead><tbody>' + brgyRows + '</tbody></table></div>' +
        '</section>' +
        '<section class="card">' +
          '<div class="card__head"><h3>Scholar Assistance Summary</h3><span class="small">' + scholars.length + ' scholars</span></div>' +
          '<div class="table-wrap" style="max-height:360px;overflow-y:auto"><table class="table"><thead><tr><th>Scholar</th><th>School &amp; Level</th><th>Claims</th><th>Distributed</th><th>Status</th></tr></thead><tbody>' +
            (scholarSummaryRows || '<tr><td colspan="5" class="small" style="text-align:center;padding:24px">No scholars match the current filters.</td></tr>') +
          '</tbody></table></div>' +
        '</section>' +
      '</div>';
  }

  function openReportDrillModal(db, f, kind, val, openModal) {
    const filtered = filterReportsData(db, f);
    const successTxs = filtered.txs.filter(function (t) { return t.status === 'Successful'; });
    const claimedSet = {};
    successTxs.forEach(function (t) { claimedSet[t.scholarId] = true; });

    let title = 'Scholar List';
    let list = filtered.scholars;
    if (kind === 'barangay') {
      title = 'Scholars in Brgy. ' + val;
      list = list.filter(function (s) { return s.barangay === val; });
    } else if (kind === 'level') {
      title = val + ' Scholars';
      list = list.filter(function (s) { return inferEduLevel(s.yearLevel, s.programId) === val; });
    } else if (kind === 'claimed') {
      title = val === 'yes' ? 'Scholars Who Have Claimed Assistance' : 'Active Scholars Pending Claim';
      list = list.filter(function (s) {
        return val === 'yes' ? !!claimedSet[s.scholarId] : (s.status === 'Active' && !claimedSet[s.scholarId]);
      });
    }

    const rows = list.map(function (s) {
      return '<tr><td><span class="table__main">' + esc(s.fullName) + '</span><span class="table__sub mono">' + esc(s.scholarId) + '</span></td>' +
        '<td>Brgy. ' + esc(s.barangay) + '</td>' +
        '<td>' + esc(s.school) + '<br><span class="small">' + esc(s.course) + ' · ' + esc(s.yearLevel) + '</span></td>' +
        '<td>' + pill(s.status, s.status === 'Active' ? 'pill--green' : 'pill--neutral') + '</td></tr>';
    }).join('');

    openModal({
      title: title + ' (' + list.length + ')',
      body: list.length
        ? '<div class="table-wrap"><table class="table"><thead><tr><th>Scholar</th><th>Barangay</th><th>School &amp; Course</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="small">No scholars found in this category.</p>',
      foot: '<button class="btn btn--primary" type="button" data-action="close-modal">Close</button>',
      wide: true
    });
  }

  /* -------------------------------------- Staff Accounts & RBAC */

  function viewStaff(db, staff, f) {
    const search = (f.search || '').toLowerCase();
    const list = db.staff.filter(function (s) {
      if (search && s.name.toLowerCase().indexOf(search) === -1 && s.username.toLowerCase().indexOf(search) === -1 && s.email.toLowerCase().indexOf(search) === -1) return false;
      if (f.role && f.role !== 'all' && s.role !== f.role) return false;
      if (f.status && f.status !== 'all' && s.status !== f.status) return false;
      return true;
    });

    const canManage = D.hasPerm(staff, 'staff_manage');
    const isSuper = staff.role === 'super_admin';

    const toolbar =
      '<div class="toolbar"><div class="filters">' +
        '<div class="search-box">' + icon('search') + '<input class="input" type="search" placeholder="Search staff name or username..." data-filter-input="stf.search" value="' + esc(f.search || '') + '"></div>' +
        '<select class="select" style="width:auto" data-filter="stf.role"><option value="all">All roles</option>' +
          Object.keys(D.ROLES).map(function (r) { return '<option value="' + r + '"' + (f.role === r ? ' selected' : '') + '>' + esc(D.ROLES[r].label) + '</option>'; }).join('') + '</select>' +
        '<select class="select" style="width:auto" data-filter="stf.status"><option value="all">All statuses</option><option value="Active"' + (f.status === 'Active' ? ' selected' : '') + '>Active</option><option value="Inactive"' + (f.status === 'Inactive' ? ' selected' : '') + '>Inactive</option></select>' +
      '</div>' +
      '<div style="display:flex;gap:8px">' +
        '<button class="btn btn--ghost" type="button" data-action="open-roles-modal">' + icon('shield', 'icon--sm') + 'Roles &amp; Permissions</button>' +
        (canManage ? '<button class="btn btn--primary" type="button" data-action="open-staff-modal">' + icon('plus', 'icon--sm') + 'Add Staff Account</button>' : '') +
      '</div></div>';

    const rows = list.map(function (s) {
      const roleObj = D.ROLES[s.role] || { label: s.role };
      const canEditRow = canManage && (isSuper || s.role !== 'super_admin');
      return '<tr>' +
        '<td><span class="table__main">' + esc(s.name) + '</span><span class="table__sub mono">@' + esc(s.username) + ' · ' + esc(s.email) + '</span></td>' +
        '<td>' + pill(roleObj.label, s.role === 'super_admin' ? 'pill--blue' : 'pill--neutral') + '</td>' +
        '<td>' + pill(s.status, s.status === 'Active' ? 'pill--green' : 'pill--red') + '</td>' +
        '<td class="small">' + esc(D.fmtDateTime(s.lastLogin)) + '</td>' +
        '<td class="table__actions">' +
          '<button class="btn btn--sm btn--ghost" type="button" data-action="view-staff-activity" data-name="' + esc(s.name) + '">Activity</button>' +
          (canEditRow
            ? '<button class="btn btn--sm btn--ghost" type="button" data-action="open-staff-modal" data-id="' + esc(s.id) + '">Edit</button>' +
              (isSuper && s.role !== 'super_admin' ? '<button class="btn btn--sm btn--ghost" type="button" data-action="open-staff-perms" data-id="' + esc(s.id) + '">Permissions</button>' : '') +
              '<button class="btn btn--sm btn--soft" type="button" data-action="toggle-staff-status" data-id="' + esc(s.id) + '">' + (s.status === 'Active' ? 'Deactivate' : 'Activate') + '</button>'
            : '<span class="small muted">Protected</span>') +
        '</td>' +
      '</tr>';
    }).join('');

    return toolbar +
      '<div class="callout callout--blue" style="margin-bottom:16px">' + icon('shield') +
        '<span>Only authorized administrators can create staff accounts. Administrators cannot create, modify, or promote accounts to Super Administrator.</span></div>' +
      '<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Staff Member</th><th>Role</th><th>Status</th><th>Last Login</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function openStaffModal(db, currentStaff, targetId, openModal) {
    const s = targetId ? db.staff.filter(function (x) { return x.id === targetId; })[0] : null;
    const isSuper = currentStaff.role === 'super_admin';
    const roleOptions = Object.keys(D.ROLES).filter(function (r) {
      return isSuper || r !== 'super_admin';
    }).map(function (r) {
      return '<option value="' + r + '"' + (s && s.role === r ? ' selected' : '') + '>' + esc(D.ROLES[r].label) + '</option>';
    }).join('');

    const body =
      '<form id="staffForm" data-form="save-staff">' +
        '<input type="hidden" name="id" value="' + esc(s ? s.id : '') + '">' +
        '<div class="field"><label>Full Name <span class="req">*</span></label><input class="input" name="name" value="' + esc(s ? s.name : '') + '" required></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Username <span class="req">*</span></label><input class="input mono" name="username" value="' + esc(s ? s.username : '') + '" required></div>' +
          '<div class="field"><label>Email Address <span class="req">*</span></label><input class="input" type="email" name="email" value="' + esc(s ? s.email : '') + '" required></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Contact Number (optional)</label><input class="input" name="contact" value="' + esc(s ? (s.contact || '') : '') + '"></div>' +
          '<div class="field"><label>Assigned Role <span class="req">*</span></label><select class="select" name="role">' + roleOptions + '</select></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label>Account Status</label><select class="select" name="status"><option value="Active"' + (!s || s.status === 'Active' ? ' selected' : '') + '>Active</option><option value="Inactive"' + (s && s.status === 'Inactive' ? ' selected' : '') + '>Inactive</option></select></div>' +
          '<div class="field"><label>' + (s ? 'Reset Password (leave blank to keep)' : 'Initial Password *') + '</label><input class="input" type="password" name="password" placeholder="' + (s ? 'Optional new password' : 'Min. 8 characters') + '"' + (s ? '' : ' required') + '></div>' +
        '</div>' +
      '</form>';

    openModal({
      title: s ? 'Edit Staff Account' : 'Add Staff Account',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="staffForm">Save Account</button>'
    });
  }

  function openStaffPermsModal(db, targetId, openModal) {
    const s = db.staff.filter(function (x) { return x.id === targetId; })[0];
    if (!s) return;
    const allPerms = D.ROLES.super_admin.permissions.filter(function (p) { return p !== 'staff_manage_super'; });
    const activePerms = Array.isArray(s.customPerms) ? s.customPerms : (D.ROLES[s.role] ? D.ROLES[s.role].permissions : []);
    const checks = allPerms.map(function (p) {
      return '<label style="display:flex;align-items:center;gap:8px;padding:5px 0;font-size:13px;cursor:pointer">' +
        '<input type="checkbox" name="perms" value="' + esc(p) + '"' + (activePerms.indexOf(p) !== -1 ? ' checked' : '') + '> ' +
        '<span class="mono">' + esc(p) + '</span></label>';
    }).join('');
    const body =
      '<form id="staffPermsForm" data-form="save-staff-perms">' +
        '<input type="hidden" name="id" value="' + esc(s.id) + '">' +
        '<p class="small" style="margin-bottom:12px">Customize permissions for <strong>' + esc(s.name) + '</strong> (' + esc(D.ROLES[s.role].label) + ').</p>' +
        '<div class="card card--pad" style="max-height:300px;overflow-y:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px">' + checks + '</div>' +
      '</form>';
    openModal({
      title: 'Manage Account Permissions',
      body: body,
      foot: '<button class="btn btn--ghost" type="button" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="staffPermsForm">Save Permissions</button>',
      wide: true
    });
  }

  function openRolesModal(openModal) {
    const cards = Object.keys(D.ROLES).map(function (k) {
      const r = D.ROLES[k];
      return '<div class="card card--pad" style="margin-bottom:10px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
          '<strong class="display" style="font-size:15px">' + esc(r.label) + '</strong>' +
          pill(r.permissions.length + ' permissions', 'pill--blue') +
        '</div>' +
        '<p class="small" style="margin-bottom:8px">' + esc(r.desc) + '</p>' +
        '<div class="small mono">' + esc(r.permissions.join(', ')) + '</div>' +
      '</div>';
    }).join('');
    openModal({
      title: 'Roles & Permissions Overview',
      body: cards,
      foot: '<button class="btn btn--primary" type="button" data-action="close-modal">Close</button>',
      wide: true
    });
  }

  /* --------------------------------------------------- Activity Logs */

  function viewLogs(db, f) {
    const search = (f.search || '').toLowerCase();
    const list = db.activityLogs.filter(function (l) {
      if (search && l.staff.toLowerCase().indexOf(search) === -1 && l.action.toLowerCase().indexOf(search) === -1 && l.target.toLowerCase().indexOf(search) === -1) return false;
      return true;
    });

    const toolbar =
      '<div class="toolbar"><div class="filters">' +
        '<div class="search-box">' + icon('search') + '<input class="input" type="search" placeholder="Search staff, activity, or record..." data-filter-input="log.search" value="' + esc(f.search || '') + '"></div>' +
      '</div><span class="small">' + list.length + ' log entries</span></div>';

    const rows = list.map(function (l) {
      return '<tr>' +
        '<td class="small mono">' + esc(D.fmtDateTime(l.date)) + '</td>' +
        '<td><strong>' + esc(l.staff) + '</strong></td>' +
        '<td>' + esc(l.action) + '</td>' +
        '<td class="small">' + esc(l.target) + '</td>' +
      '</tr>';
    }).join('');

    return toolbar +
      '<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Date &amp; Time</th><th>Staff Account</th><th>Activity Performed</th><th>Related Record</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  global.AdminViewsAdmin = {
    viewReports: viewReports,
    openReportDrillModal: openReportDrillModal,
    filterReportsData: filterReportsData,
    viewStaff: viewStaff,
    openStaffModal: openStaffModal,
    openStaffPermsModal: openStaffPermsModal,
    openRolesModal: openRolesModal,
    viewLogs: viewLogs
  };
})(window);

