/* ==========================================================================
   Iskolar Calumpit — Scholarship Mobile Application Prototype
   Vanilla JavaScript single-page app. Sample data is persisted in this
   browser through localStorage. No network requests are made.
   ========================================================================== */
(function () {
  'use strict';

  const D = window.IskolarData;
  const esc = D.escapeHtml;

  const appRoot = document.getElementById('appRoot');
  const sheetRoot = document.getElementById('sheetRoot');
  const overlayRoot = document.getElementById('overlayRoot');
  const toastRoot = document.getElementById('toastRoot');

  /* ------------------------------------------------------------------ state */

  let db = null;
  let wizardErrors = {};
  let wizardValues = null;
  let wizardReturnToReview = false;
  let assistanceFilter = 'all';
  let notifFilter = 'all';
  let toastTimer = null;
  let toastPath = null;
  let sheetTimer = null;

  const ui = {
    signin: { error: '', field: '', email: '' },
    signup: { errors: {}, values: {}, alert: '' },
    profile: { values: null, errors: {} },
    pendingSuccess: null
  };

  function freshSignupState() {
    return { errors: {}, values: {}, alert: '' };
  }

  /* ---------------------------------------------------------- local storage */

  function loadDB() {
    try {
      const raw = localStorage.getItem(D.DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === D.DB_VERSION && parsed.accounts) {
          if (!parsed.accounts[parsed.sessionId]) parsed.sessionId = null;
          return parsed;
        }
      }
    } catch (err) {
      /* An unreadable store falls through to the seeded demo data. */
    }
    const fresh = D.seedDB();
    try { localStorage.setItem(D.DB_KEY, JSON.stringify(fresh)); } catch (err) { /* ignore */ }
    return fresh;
  }

  function saveDB() {
    try { localStorage.setItem(D.DB_KEY, JSON.stringify(db)); }
    catch (err) { showToast('Changes could not be saved in this browser.', 'alert'); }
  }

  function currentAccount() {
    return db && db.accounts[db.sessionId] ? db.accounts[db.sessionId] : null;
  }

  /* --------------------------------------------------------------- routing */

  function currentPath() {
    const h = location.hash || '';
    if (h.indexOf('#/') === 0) return h.slice(1).split('?')[0];
    return '/';
  }

  function hashFor(path) {
    return '#' + path;
  }

  function go(path) {
    if (currentPath() === path) {
      clearToast();
      render({ scroll: 'top' });
    } else {
      location.hash = path;
    }
  }

  function replacePath(path) {
    location.replace(location.pathname + location.search + hashFor(path));
  }

  function onRoute() {
    closeSheet(true);
    closeQr(true);
    const path = currentPath();
    if (toastPath && toastPath !== path) clearToast();
    const acc = currentAccount();
    const isPublic = path === '/signin' || path === '/signup';
    if (!acc && !isPublic) { replacePath('/signin'); return; }
    if (acc && (isPublic || path === '/')) { replacePath('/home'); return; }
    wizardErrors = {};
    wizardValues = null;
    if (path.indexOf('/application/apply/') !== 0) wizardReturnToReview = false;
    ui.profile = { values: null, errors: {} };
    ui.signin = { error: '', field: '', email: '' };
    render({ scroll: 'top' });
    if (ui.pendingSuccess) {
      const info = ui.pendingSuccess;
      ui.pendingSuccess = null;
      openSuccessSheet(info);
    }
  }

  function getScroll() { return document.querySelector('.app-scroll'); }

  function render(opts) {
    opts = opts || {};
    const acc = currentAccount();
    const path = currentPath();
    const prev = getScroll();
    const keep = opts.scroll === 'keep' && prev ? prev.scrollTop : 0;
    let html;
    try {
      html = viewFor(acc, path);
    } catch (err) {
      console.error(err);
      html = '<div class="view">' + statusBar() + '<div class="page"><div class="empty"><div class="empty__icon">' + icon('alert') +
        '</div><h3>Something went wrong</h3><p>Please reload the page to continue.</p></div></div></div>';
    }
    appRoot.innerHTML = html;
    const next = getScroll();
    if (next) next.scrollTop = keep;
  }

  function viewFor(acc, path) {
    const seg = path.split('/').filter(Boolean);
    if (!acc) return seg[0] === 'signup' ? viewSignup() : viewSignin();
    switch (seg[0]) {
      case 'home': return viewHome(acc);
      case 'application':
        if (seg[1] === 'apply') return viewWizard(acc, seg[2]);
        if (acc.role === 'scholar') { replacePath('/scholar'); return blankView(); }
        return viewApplicationStatus(acc);
      case 'scholar':
        if (acc.role !== 'scholar') { replacePath('/home'); return blankView(); }
        return viewScholar(acc);
      case 'id':
        if (acc.role !== 'scholar') { replacePath('/home'); return blankView(); }
        return viewId(acc);
      case 'assistance':
        return acc.role === 'scholar' ? viewAssistance(acc) : viewAssistanceLocked(acc);
      case 'notifications':
        return seg[1] ? viewNotificationDetail(acc, seg[1]) : viewNotifications(acc);
      case 'profile':
        return seg[1] === 'edit' ? viewProfileEdit(acc) : viewProfile(acc);
      case 'settings': return viewSettings(acc);
      case 'help': return viewHelp(acc);
      default: return viewNotFound(acc);
    }
  }

  function blankView() {
    return '<div class="view">' + statusBar() + '</div>';
  }

  /* ---------------------------------------------------------- small helpers */

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
  }

  /* Official Calumpit Scholars seal (cut out for digital use) — see assets/img/seal.png */
  function sealImg(cls) {
    return '<img class="' + (cls || 'mark') + '" src="assets/img/seal.png" alt="" width="48" height="48" decoding="async">';
  }

  function brandHtml(mode) {
    return '<div class="auth__brand">' + sealImg() +
      '<div class="auth__brand-txt"><span class="auth__brand-name">ISKOLAR</span><span class="auth__brand-sub">Calumpit Scholarship</span></div></div>';
  }

  function statusBar(light) {
    return '<div class="statusbar' + (light ? ' statusbar--light' : '') + '" aria-hidden="true">' +
      '<span>9:41</span>' +
      '<span class="statusbar__icons">' +
      '<svg width="46" height="14" viewBox="0 0 46 14" fill="none">' +
      '<rect x="0" y="9" width="2.8" height="5" rx=".8" fill="currentColor"/>' +
      '<rect x="4.5" y="7" width="2.8" height="7" rx=".8" fill="currentColor"/>' +
      '<rect x="9" y="4.5" width="2.8" height="9.5" rx=".8" fill="currentColor"/>' +
      '<rect x="13.5" y="2" width="2.8" height="12" rx=".8" fill="currentColor"/>' +
      '<path d="M22 5.1a8 8 0 0 1 10.8 0M24.1 7.6a4.8 4.8 0 0 1 6.6 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<circle cx="27.4" cy="10.4" r="1.3" fill="currentColor"/>' +
      '<rect x="35" y="2.5" width="10" height="9" rx="2.6" stroke="currentColor" stroke-width="1.2" opacity=".55"/>' +
      '<rect x="36.8" y="4.3" width="5.6" height="5.4" rx="1.2" fill="currentColor"/>' +
      '<rect x="45.6" y="5.2" width="1.2" height="3.6" rx=".6" fill="currentColor" opacity=".55"/>' +
      '</svg></span></div>';
  }

  /* Notification preferences decide which updates appear in the app. */
  function prefKeyForNotification(n) {
    const cat = n && n.category;
    if (cat === 'Application' || cat === 'Account') return 'updates';
    if (cat === 'Distribution' || cat === 'Release') return 'releases';
    if (cat === 'Announcement') {
      if (n.id === 'ann-release') return 'releases';
      if (n.id === 'ann-renewal') return 'renewals';
      return 'announcements';
    }
    return 'updates';
  }

  function prefEnabled(acc, key) {
    const prefs = (acc && acc.prefs) || {};
    return prefs[key] !== false;
  }

  function visibleNotifications(acc) {
    return D.sortedNotifications(acc).filter(function (n) {
      return prefEnabled(acc, prefKeyForNotification(n));
    });
  }

  function visibleUnread(acc) {
    return visibleNotifications(acc).filter(function (n) { return !n.read; }).length;
  }

  function notificationButton(acc, mode) {
    const n = visibleUnread(acc);
    const cls = mode === 'framed' ? 'icon-btn icon-btn--framed' : mode === 'light' ? 'icon-btn icon-btn--light' : 'icon-btn';
    return '<button class="' + cls + '" type="button" data-action="go" data-to="/notifications" aria-label="Notifications' +
      (n ? ', ' + n + ' unread' : '') + '">' + icon('bell') +
      (n ? '<span class="icon-btn__badge" aria-hidden="true">' + (n > 9 ? '9+' : n) + '</span>' : '') + '</button>';
  }

  function topBar(opts) {
    let left = '';
    if (opts.back) {
      left = '<button class="icon-btn icon-btn--framed" type="button" data-action="go" data-to="' + esc(opts.back) +
        '" aria-label="Back">' + icon('arrow-left') + '</button>';
    }
    return '<header class="topbar' + (opts.back ? ' topbar--with-back' : '') + '">' + left +
      '<h1 class="topbar__title">' + esc(opts.title) + '</h1>' +
      (opts.action || '') + (opts.bell ? notificationButton(opts.bell) : '') + '</header>';
  }

  function bottomNav(acc, active) {
    const items = acc.role === 'scholar' ? [
      { key: 'home', label: 'Home', ico: 'home', to: '/home' },
      { key: 'scholar', label: 'Scholarship', ico: 'cap', to: '/scholar' },
      { key: 'id', label: 'ID', ico: 'qr', to: '/id' },
      { key: 'assistance', label: 'Assistance', ico: 'wallet', to: '/assistance' },
      { key: 'profile', label: 'Profile', ico: 'user', to: '/profile' }
    ] : [
      { key: 'home', label: 'Home', ico: 'home', to: '/home' },
      { key: 'application', label: 'Application', ico: 'file', to: '/application' },
      { key: 'notifications', label: 'Updates', ico: 'bell', to: '/notifications' },
      { key: 'profile', label: 'Profile', ico: 'user', to: '/profile' }
    ];
    return '<nav class="bottom-nav" aria-label="Primary">' + items.map(function (it) {
      const on = active === it.key;
      return '<button class="nav-item' + (on ? ' active' : '') + '" type="button" data-action="go" data-to="' + it.to + '"' +
        (on ? ' aria-current="page"' : '') + '><span class="nav-ico">' + icon(it.ico) + '</span><span>' + it.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function pill(text, cls) {
    return '<span class="pill ' + (cls || 'pill--neutral') + '">' + esc(text) + '</span>';
  }

  function humanList(items) {
    if (!items || !items.length) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + ' and ' + items[1];
    return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
  }

  function longDateWithDay(value) {
    const d = D.parseDate(value);
    if (!d) return '';
    try {
      return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (err) {
      return D.fmtLongDate(d);
    }
  }

  function plural(n, one, many) {
    return n === 1 ? one : (many || one + 's');
  }

  /* --------------------------------------------------------- form field HTML */

  function fieldHtml(opts) {
    const id = opts.id;
    const name = opts.name || id;
    const val = opts.value == null ? '' : String(opts.value);
    const err = opts.error || '';
    const req = !!opts.required;
    const aria = err ? ' aria-invalid="true" aria-describedby="' + id + '-error"' : '';
    let control = '';
    if (opts.type === 'select') {
      control = '<select class="select" id="' + id + '" name="' + name + '"' + (req ? ' required' : '') + aria +
        (opts.attrs ? ' ' + opts.attrs : '') + '>' +
        '<option value="">' + esc(opts.placeholder || 'Select one') + '</option>' +
        (opts.options || []).map(function (o) {
          const ov = typeof o === 'string' ? o : o.value;
          const ol = typeof o === 'string' ? o : o.label;
          return '<option value="' + esc(ov) + '"' + (val === String(ov) ? ' selected' : '') + '>' + esc(ol) + '</option>';
        }).join('') + '</select>';
    } else if (opts.type === 'textarea') {
      control = '<textarea class="textarea" id="' + id + '" name="' + name + '" placeholder="' + esc(opts.placeholder || '') + '"' +
        (req ? ' required' : '') + aria + '>' + esc(val) + '</textarea>';
    } else {
      const type = opts.type || 'text';
      control = '<input class="input" id="' + id + '" name="' + name + '" type="' + type + '" value="' + esc(val) +
        '" placeholder="' + esc(opts.placeholder || '') + '"' + (req ? ' required' : '') + aria +
        (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') +
        ' autocomplete="' + (opts.autocomplete || 'off') + '"' + (opts.attrs ? ' ' + opts.attrs : '') + '>';
    }
    const reqMark = req ? ' <span class="required-mark" aria-hidden="true">*</span>' : '';
    const optional = !req && opts.optional ? ' <span class="optional">Optional</span>' : '';
    return '<div class="field' + (err ? ' field--error' : '') + (opts.className ? ' ' + opts.className : '') + '">' +
      '<label for="' + id + '">' + esc(opts.label) + reqMark + optional + '</label>' + control +
      (err ? '<p class="field__error" id="' + id + '-error">' + icon('alert') + '<span>' + esc(err) + '</span></p>'
        : (opts.hint ? '<p class="field__hint">' + esc(opts.hint) + '</p>' : '')) +
      '</div>';
  }

  function selectOptions(list) {
    return list.map(function (x) { return { value: x, label: x }; });
  }

  /* -------------------------------------------------------------- toast */

  function clearToast() {
    clearTimeout(toastTimer);
    toastPath = null;
    if (toastRoot) toastRoot.innerHTML = '';
  }

  function showToast(message, ico) {
    if (!toastRoot) return;
    clearTimeout(toastTimer);
    toastPath = currentPath();
    toastRoot.innerHTML = '<div class="toast">' + icon(ico || 'check') + '<span>' + esc(message) + '</span></div>';
    toastTimer = setTimeout(function () {
      const el = toastRoot.firstElementChild;
      if (!el) return;
      el.classList.add('toast--leaving');
      setTimeout(function () { if (toastRoot.firstElementChild === el) { toastRoot.innerHTML = ''; toastPath = null; } }, 210);
    }, 2600);
  }

  /* -------------------------------------------------------------- sheets */

  function openSheet(opts) {
    clearTimeout(sheetTimer);
    const titleId = 'sheetTitle';
    sheetRoot.innerHTML =
      '<div class="sheet-backdrop" data-action="close-sheet"></div>' +
      '<section class="sheet" role="dialog" aria-modal="true" aria-labelledby="' + titleId + '">' +
        '<div class="sheet__grip"></div>' +
        '<div class="sheet__head"><h2 class="sheet__title" id="' + titleId + '">' + esc(opts.title) + '</h2>' +
        '<button class="icon-btn" type="button" data-action="close-sheet" aria-label="Close">' + icon('x') + '</button></div>' +
        '<div class="sheet__body">' + opts.body + '</div>' +
        (opts.foot ? '<div class="sheet__foot' + (opts.footStack ? ' sheet__foot--stack' : '') + '">' + opts.foot + '</div>' : '') +
      '</section>';
    requestAnimationFrame(function () {
      sheetRoot.classList.add('is-open');
      const f = sheetRoot.querySelector('.sheet .icon-btn');
      if (f) f.focus({ preventScroll: true });
    });
  }

  function closeSheet(immediate) {
    if (!sheetRoot) return;
    clearTimeout(sheetTimer);
    if (!sheetRoot.firstElementChild) return;
    sheetRoot.classList.remove('is-open');
    if (immediate) {
      sheetRoot.innerHTML = '';
    } else {
      sheetTimer = setTimeout(function () {
        if (!sheetRoot.classList.contains('is-open')) sheetRoot.innerHTML = '';
      }, 290);
    }
  }

  function openQrOverlay(acc) {
    const s = acc.scholar;
    const svg = window.QR.toSvg(D.qrPayload(acc), { label: 'Scholar QR code' });
    overlayRoot.innerHTML =
      '<div class="qr-overlay" role="dialog" aria-modal="true" aria-label="Enlarged scholar QR code">' +
        '<div class="qr-overlay__top"><div><span>Scholar QR</span><strong>' + esc(D.displayName(acc.profile)) + '</strong></div>' +
        '<button class="icon-btn icon-btn--light" type="button" data-action="close-qr" aria-label="Close QR code">' + icon('x') + '</button></div>' +
        '<div class="qr-overlay__body">' +
          '<div class="qr-overlay__code">' + svg + '</div>' +
          '<p class="qr-overlay__name display">' + esc(D.displayName(acc.profile)) + '</p>' +
          '<p class="qr-overlay__id">' + esc(s.scholarId) + '</p>' +
          '<p class="qr-overlay__hint">Present this code to authorized Municipal Scholarship Office personnel. Turn your screen brightness up so it scans easily.</p>' +
          '<button class="btn btn--amber" type="button" data-action="close-qr">Done</button>' +
        '</div>' +
      '</div>';
    const btn = overlayRoot.querySelector('button');
    if (btn) btn.focus({ preventScroll: true });
  }

  function closeQr(immediate) {
    if (overlayRoot) overlayRoot.innerHTML = '';
  }

  function focusFirstError() {
    const el = appRoot.querySelector('.field--error input, .field--error select, .field--error textarea, .check--error input, .declaration.is-error input');
    if (el) el.focus({ preventScroll: false });
  }

  function copyText(text, okMessage) {
    function fallback() {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? okMessage : 'Could not copy automatically.', ok ? 'check' : 'alert');
      } catch (err) {
        showToast('Could not copy automatically.', 'alert');
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(okMessage, 'check'); }, fallback);
    } else {
      fallback();
    }
  }

  /* ==========================================================================
     Sign in & create account
     ========================================================================== */

  function viewSignin() {
    const st = ui.signin;
    const emailField = fieldHtml({
      id: 'signinEmail', name: 'email', label: 'Email address', type: 'email',
      value: st.field === 'email' || st.field === 'auth' ? st.email : '', placeholder: 'you@example.com',
      error: st.field === 'email' ? st.error : '', required: true, autocomplete: 'email', inputmode: 'email'
    });
    /* Wrong credentials are explained once, in the alert above the form. */
    const pwError = st.field === 'password' ? st.error : '';

    return '<div class="view">' + statusBar() +
      '<div class="app-scroll auth-scroll" id="appScroll"><div class="auth auth--signin">' +
        '<div class="auth__brand">' + sealImg() +
          '<div class="auth__brand-txt"><span class="auth__brand-name">ISKOLAR</span><span class="auth__brand-sub">Calumpit Scholarship</span></div></div>' +
        '<header class="auth__head"><h1 class="display auth__title">Welcome back.</h1>' +
          '<p class="auth__lead">Sign in to follow your application, show your scholar ID, and keep up with your assistance.</p></header>' +
        (st.error && st.field === 'auth' ? '<div class="callout callout--red auth__alert" role="alert">' + icon('alert') + '<p>' + esc(st.error) + '</p></div>' : '') +
        '<form class="auth__form" data-form="signin" novalidate>' +
          emailField +
          '<div class="field' + (pwError ? ' field--error' : '') + '">' +
            '<label for="signinPassword">Password</label>' +
            '<div class="input-wrap"><input class="input" id="signinPassword" name="password" type="password" placeholder="Enter your password" autocomplete="current-password"' +
              (pwError ? ' aria-invalid="true" aria-describedby="signinPassword-error"' : '') + '>' +
              '<button class="input-wrap__btn" type="button" data-action="toggle-password" data-target="signinPassword" aria-label="Show password">' + icon('eye', 'icon--sm') + '</button></div>' +
            (pwError ? '<p class="field__error" id="signinPassword-error">' + icon('alert') + '<span>' + esc(pwError) + '</span></p>' : '') +
          '</div>' +
          '<div class="auth__forgot"><button class="link" type="button" data-action="forgot-password">Forgot password?</button></div>' +
          '<button class="btn btn--primary auth__submit" type="submit">Sign in' + icon('chevron') + '</button>' +
        '</form>' +
        '<p class="auth__foot">New applicant? <a class="link" href="#/signup">Create an account</a></p>' +
        '<p class="auth__fine">Official scholarship portal · Municipality of Calumpit. <button class="link" type="button" data-action="privacy">Privacy notice</button></p>' +
      '</div></div></div>';
  }

  function viewSignup() {
    const st = ui.signup;
    const v = st.values;
    const e = st.errors;
    function sf(id, key, label, opts) {
      return fieldHtml(Object.assign({ id: id, name: key, label: label, value: v[key] || '', error: e[key] }, opts));
    }
    function passwordField(id, key, label, placeholder, autocomplete) {
      const err = e[key];
      return '<div class="field' + (err ? ' field--error' : '') + '">' +
        '<label for="' + id + '">' + esc(label) + '</label>' +
        '<div class="input-wrap"><input class="input" id="' + id + '" name="' + key + '" type="password" placeholder="' + esc(placeholder) + '" autocomplete="' + autocomplete + '"' +
          (err ? ' aria-invalid="true" aria-describedby="' + id + '-error"' : '') + '>' +
          '<button class="input-wrap__btn" type="button" data-action="toggle-password" data-target="' + id + '" aria-label="Show password">' + icon('eye', 'icon--sm') + '</button></div>' +
        (err ? '<p class="field__error" id="' + id + '-error">' + icon('alert') + '<span>' + esc(err) + '</span></p>' : '') +
        '</div>';
    }
    const agreeErr = e.agree;

    return '<div class="view">' + statusBar() +
      '<div class="app-scroll auth-scroll" id="appScroll"><div class="auth auth--signup">' +
        '<button class="link auth__back" type="button" data-action="go" data-to="/signin">' + icon('arrow-left') + ' Back to sign in</button>' +
        '<div class="auth__brand">' + sealImg() +
          '<div class="auth__brand-txt"><span class="auth__brand-name">ISKOLAR</span><span class="auth__brand-sub">Calumpit Scholarship</span></div></div>' +
        '<header class="auth__head"><h1 class="display auth__title">Create your account</h1>' +
          '<p class="auth__lead">Start your scholarship application and keep every update in one place.</p></header>' +
        (st.alert ? '<div class="callout callout--red auth__alert" role="alert">' + icon('alert') + '<p>' + esc(st.alert) + '</p></div>' : '') +
        '<form class="auth__form" data-form="signup" novalidate>' +
          '<h2 class="form-subhead">Your name</h2>' +
          '<div class="form-row">' +
            sf('signupFirst', 'firstName', 'First name', { placeholder: 'Maria Sofia', required: true, autocomplete: 'given-name' }) +
            sf('signupLast', 'lastName', 'Last name', { placeholder: 'Dela Cruz', required: true, autocomplete: 'family-name' }) +
          '</div>' +
          sf('signupMiddle', 'middleName', 'Middle name', { placeholder: 'Ledesma', optional: true, autocomplete: 'additional-name' }) +
          '<h2 class="form-subhead">Contact details</h2>' +
          sf('signupMobile', 'mobile', 'Mobile number', { type: 'tel', inputmode: 'tel', placeholder: '0917 555 0142', required: true, autocomplete: 'tel', hint: 'Use the mobile number that can receive calls from the office.' }) +
          sf('signupEmail', 'email', 'Email address', { type: 'email', inputmode: 'email', placeholder: 'you@example.com', required: true, autocomplete: 'email' }) +
          '<h2 class="form-subhead">Password</h2>' +
          passwordField('signupPassword', 'password', 'Password', 'At least 8 characters', 'new-password') +
          passwordField('signupConfirm', 'confirm', 'Confirm password', 'Enter your password again', 'new-password') +
          '<div class="field">' +
            '<label class="check' + (agreeErr ? ' check--error' : '') + '"><input type="checkbox" id="signupAgree" name="agree"' + (v.agree ? ' checked' : '') + '>' +
            '<span>I agree to the privacy notice and consent to the processing of my personal information for the Iskolar Calumpit Educational Assistance Program.</span></label>' +
            (agreeErr ? '<p class="field__error">' + icon('alert') + '<span>' + esc(agreeErr) + '</span></p>' : '') +
          '</div>' +
          '<button class="btn btn--primary auth__submit auth__submit--gap" type="submit">Create account' + icon('chevron') + '</button>' +
        '</form>' +
        '<p class="auth__foot">Already have an account? <a class="link" href="#/signin">Sign in</a></p>' +
        '<p class="auth__fine">Official scholarship portal · Municipality of Calumpit.</p>' +
      '</div></div></div>';
  }

  function handleSignin(form) {
    const email = String(form.elements.email.value || '').trim();
    const pw = String(form.elements.password.value || '');
    ui.signin = { error: '', field: '', email: email };
    if (!email) { ui.signin.error = 'Enter your email address.'; ui.signin.field = 'email'; render({ scroll: 'keep' }); focusFirstError(); return; }
    if (!pw) { ui.signin.error = 'Enter your password.'; ui.signin.field = 'password'; render({ scroll: 'keep' }); focusFirstError(); return; }
    const acc = Object.keys(db.accounts).map(function (k) { return db.accounts[k]; })
      .filter(function (a) { return String(a.email || '').toLowerCase() === email.toLowerCase(); })[0];
    if (!acc || acc.password !== pw) {
      ui.signin.error = 'That email and password do not match an account.';
      ui.signin.field = 'auth';
      render({ scroll: 'keep' });
      const pwInput = document.getElementById('signinPassword');
      if (pwInput) { pwInput.focus(); pwInput.select(); }
      return;
    }
    ui.signin = { error: '', field: '', email: '' };
    db.sessionId = acc.id;
    saveDB();
    go('/home');
  }

  function handleSignup(form) {
    const get = function (n) { return String((form.elements[n] && form.elements[n].value) || '').trim(); };
    const vals = {
      firstName: get('firstName'), middleName: get('middleName'), lastName: get('lastName'),
      mobile: get('mobile'), email: get('email'), agree: !!(form.elements.agree && form.elements.agree.checked)
    };
    const password = String(form.elements.password.value || '');
    const confirm = String(form.elements.confirm.value || '');
    const errors = {};
    if (!vals.firstName) errors.firstName = 'Enter your first name.';
    if (!vals.lastName) errors.lastName = 'Enter your last name.';
    if (!vals.mobile) errors.mobile = 'Enter your mobile number.';
    else if (!D.validMobile(vals.mobile)) errors.mobile = 'Enter a valid 11-digit mobile number, e.g. 0917 555 0142.';
    if (!vals.email) errors.email = 'Enter your email address.';
    else if (!D.validEmail(vals.email)) errors.email = 'Enter a valid email address.';
    else if (Object.keys(db.accounts).some(function (k) { return String(db.accounts[k].email || '').toLowerCase() === vals.email.toLowerCase(); })) {
      errors.email = 'An account with this email already exists. Sign in instead.';
    }
    if (!password) errors.password = 'Create a password.';
    else if (password.length < 8) errors.password = 'Use at least 8 characters.';
    if (!confirm) errors.confirm = 'Enter your password again.';
    else if (confirm !== password) errors.confirm = 'The passwords do not match.';
    if (!vals.agree) errors.agree = 'Please agree to the privacy notice to create an account.';

    if (Object.keys(errors).length) {
      ui.signup = { errors: errors, values: vals, alert: 'Please check the highlighted fields.' };
      render({ scroll: 'keep' });
      focusFirstError();
      return;
    }

    const id = 'acc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const now = D.isoNow();
    const profile = {
      firstName: vals.firstName, middleName: vals.middleName, lastName: vals.lastName, preferredName: '',
      birthdate: '', sex: '', civilStatus: '',
      mobile: D.prettyMobile(vals.mobile), email: vals.email,
      house: '', street: '', barangay: '',
      emergencyName: '', emergencyRelation: '', emergencyMobile: ''
    };
    const acc = {
      id: id, email: vals.email, password: password, role: 'applicant', demo: false,
      createdAt: now, applicantId: newApplicantId(),
      profile: profile, prefs: { updates: true, releases: true, renewals: true, announcements: true },
      notifications: D.newApplicantNotifications()
    };
    db.accounts[id] = acc;
    db.sessionId = id;
    saveDB();
    ui.signup = freshSignupState();
    go('/home');
    showToast('Account created. Welcome to Iskolar.');
  }

  function newApplicantId() {
    let n;
    do {
      n = 'CMP-APP-2026-' + String(Math.floor(1000 + Math.random() * 9000));
    } while (Object.keys(db.accounts).some(function (k) { return db.accounts[k].applicantId === n; }));
    return n;
  }

  /* ==========================================================================
     Home
     ========================================================================== */

  function heroMotif(cls) {
    return '<svg class="' + (cls || 'hero__motif') + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<g fill="currentColor">' +
        '<path d="M56 10 56 60 24 60Z"/>' +
        '<path d="M64 10 96 60 64 60Z"/>' +
        '<path d="M12 66 108 66 89 92 31 92Z"/>' +
      '</g>' +
      '<path d="M30 103c6-4.6 15-4.6 21 0s15 4.6 21 0 15-4.6 21 0" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>' +
      '</svg>';
  }

  function categoryIcon(cat) {
    if (cat === 'Distribution' || cat === 'Release') return 'wallet';
    if (cat === 'Announcement') return 'info';
    return 'file';
  }

  function miniStepsHtml(app) {
    return '<div class="mini-steps" aria-label="Application progress">' + D.miniSteps(app).map(function (s) {
      return '<div class="mini-step is-' + s.state + '"><span class="mini-step__bar"></span><span class="mini-step__label">' + esc(s.label) + '</span></div>';
    }).join('') + '</div>';
  }

  function quickGrid(items) {
    return '<div class="quick-grid">' + items.map(function (q) {
      const attr = q.action ? 'data-action="' + q.action + '"' : 'data-action="go" data-to="' + q.to + '"';
      return '<button class="quick" type="button" ' + attr + '>' +
        '<span class="quick__top">' + icon(q.icon) + icon('chevron', 'quick__arrow') + '</span>' +
        '<strong>' + esc(q.title) + '</strong><span>' + esc(q.sub) + '</span></button>';
    }).join('') + '</div>';
  }

  function updatesList(acc, limit) {
    const list = visibleNotifications(acc).slice(0, limit || 3);
    if (!list.length) {
      return '<div class="card card--pad"><p class="small">No updates yet. Announcements and reminders from the Scholarship Office will appear here.</p></div>';
    }
    return '<div class="update-list card">' + list.map(function (n) {
      return '<button class="update-row' + (n.read ? '' : ' is-unread') + '" type="button" data-action="open-notif" data-id="' + esc(n.id) + '">' +
        '<span class="update-row__icon">' + icon(categoryIcon(n.category)) + '</span>' +
        '<span class="update-row__txt"><span class="update-row__meta">' + esc(n.category || 'Update') + ' · ' + esc(D.fmtDate(n.date)) + '</span>' +
        '<span class="update-row__title">' + esc(n.title) + '</span></span>' +
        (n.read ? '' : '<span class="unread-dot update-row__dot" aria-label="Unread"></span>') + '</button>';
    }).join('') + '</div>';
  }

  function nextReleaseCard(next) {
    const d = D.parseDate(next.date);
    const day = d ? d.getDate() : '';
    const month = d ? D.fmtDate(d).split(' ')[1] : '';
    return '<section class="next-release card" aria-label="Next assistance release">' +
      '<div class="next-release__head"><span class="next-release__label">Next release</span>' + pill('Scheduled', 'pill--gold') + '</div>' +
      '<p class="next-release__amount display">' + esc(D.fmtPeso(next.amount)) + '</p>' +
      '<p class="next-release__type">' + esc(next.type) + ' · ' + esc(next.semester) + '</p>' +
      '<div class="next-release__date">' +
        '<span class="date-chip"><b>' + esc(day) + '</b><span>' + esc(month) + '</span></span>' +
        '<div><strong>' + esc(longDateWithDay(next.date)) + '</strong>' +
        '<span>Claim at the Municipal Scholarship Office, 8:00 AM – 5:00 PM</span></div>' +
      '</div>' +
      '<div class="btn-row">' +
        '<button class="btn btn--primary btn--md" type="button" data-action="go" data-to="/id">' + icon('qr', 'icon--sm') + 'Show QR ID</button>' +
        '<button class="btn btn--ghost btn--md" type="button" data-action="go" data-to="/assistance">All records</button>' +
      '</div>' +
    '</section>';
  }

  function viewHome(acc) {
    const body = acc.role === 'scholar' ? homeScholar(acc) : homeApplicant(acc);
    return '<div class="view">' + statusBar() + body + bottomNav(acc, 'home') + '</div>';
  }

  function homeHead(acc) {
    return '<header class="home-head">' +
      '<div><p class="home-hello">' + esc(D.greeting()) + ',</p><h1 class="display home-name">' + esc(D.shortName(acc.profile)) + '</h1></div>' +
      notificationButton(acc, 'framed') + '</header>';
  }

  function homeScholar(acc) {
    const s = acc.scholar;
    const next = D.nextRelease(acc);
    const quicks = [
      { icon: 'qr', title: 'QR ID', sub: 'Show at the office', to: '/id' },
      { icon: 'wallet', title: 'Assistance', sub: 'Releases & schedules', to: '/assistance' },
      { icon: 'cap', title: 'Scholarship', sub: 'Details & renewal', to: '/scholar' },
      { icon: 'help', title: 'Help & office', sub: 'Contact & FAQs', to: '/help' }
    ];
    const releaseSection = next
      ? nextReleaseCard(next)
      : '<div class="card card--pad" style="margin-top:12px"><div class="empty" style="padding:14px 8px">' +
          '<span class="empty__icon">' + icon('wallet') + '</span>' +
          '<h3>No upcoming release scheduled</h3>' +
          '<p>New release dates from the Municipal Scholarship Office will appear here.</p>' +
          '<button class="btn btn--ghost btn--md" type="button" data-action="go" data-to="/assistance">View assistance history</button>' +
        '</div></div>';

    return '<main class="app-scroll" id="appScroll"><div class="page home">' +
      homeHead(acc) +
      '<section class="hero hero--scholar" aria-label="Scholarship summary">' + heroMotif() +
        '<div class="hero__top"><span class="hero__eyebrow">Iskolar Calumpit · A.Y. ' + esc(s.ay) + '</span>' + pill(s.status, 'pill--green') + '</div>' +
        '<h2 class="hero__title display">Educational Assistance Program</h2>' +
        '<p class="hero__id">Scholar ID <b>' + esc(s.scholarId) + '</b></p>' +
        '<div class="hero__meta">' +
          '<div><span>School</span><b>' + esc(s.school) + '</b></div>' +
          '<div><span>Course &amp; year</span><b>' + esc(s.course + ' · ' + s.yearLevel) + '</b></div>' +
        '</div>' +
      '</section>' +
      releaseSection +
      '<div class="section-head"><h2>Quick actions</h2></div>' + quickGrid(quicks) +
      '<div class="section-head"><h2>Latest updates</h2><button class="link" type="button" data-action="go" data-to="/notifications">View all' + icon('chevron') + '</button></div>' +
      updatesList(acc, 3) +
    '</div></main>';
  }

  function homeApplicant(acc) {
    const app = acc.application;
    const n = visibleUnread(acc);
    let hero, alert = '', quicks;
    const notifQuick = { icon: 'bell', title: 'Updates', sub: n ? n + ' unread' : 'All caught up', to: '/notifications' };
    const helpQuick = { icon: 'help', title: 'Help & office', sub: 'Contact & FAQs', to: '/help' };

    if (!app) {
      hero = '<section class="hero hero--applicant" aria-label="Scholarship application">' + heroMotif() +
          '<div class="hero__top"><span class="hero__eyebrow">A.Y. 2026–2027 applications</span>' + pill('Open', 'pill--gold-on-dark') + '</div>' +
          '<h2 class="hero__title display">Your scholarship starts here</h2>' +
          '<p class="hero__id">Apply until <b>15 January 2027</b></p>' +
          '<div class="hero__meta">' +
            '<div><span>Who may apply</span><b>Senior High and College students residing in Calumpit</b></div>' +
            '<div><span>Requirements</span><b>Six documents, uploaded in the app</b></div>' +
          '</div>' +
        '</section>';
      alert = '<div class="home-alert">' +
        '<div class="callout callout--neutral">' + icon('info') + '<div><strong>Ready when you are.</strong><p>The application takes about five steps. You can save your progress and return to it anytime.</p></div></div>' +
        '<button class="btn btn--primary" type="button" data-action="start-application">Start application' + icon('chevron') + '</button></div>';
      quicks = [
        { icon: 'edit', title: 'Start application', sub: 'Five short steps', action: 'start-application' },
        { icon: 'cap', title: 'Requirements guide', sub: 'What you need', to: '/help' },
        notifQuick, helpQuick
      ];
    } else {
      const st = D.STATUS[app.status] || { label: app.status, pill: 'pill--neutral', homeTitle: 'Your application' };
      const docsCount = D.docsUploaded(app).length;
      hero = '<section class="hero hero--applicant" aria-label="Application summary">' + heroMotif() +
          '<div class="hero__top"><span class="hero__eyebrow">A.Y. 2026–2027 application</span>' + pill(st.label, st.pill) + '</div>' +
          '<h2 class="hero__title display">' + esc(st.homeTitle) + '</h2>' +
          '<p class="hero__id">Reference <b>' + esc(app.id) + '</b> · ' + docsCount + ' of ' + D.DOC_TYPES.length + ' requirements uploaded</p>' +
          miniStepsHtml(app) +
        '</section>';

      const editable = D.canEditApplication(app);
      if (app.status === 'draft') {
        alert = '<div class="home-alert"><div class="callout callout--blue">' + icon('info') +
          '<div><strong>Your draft is saved.</strong><p>Complete your details, upload your requirements, and submit before 15 January 2027.</p></div></div>' +
          '<button class="btn btn--primary" type="button" data-action="go" data-to="/application/apply/1">Continue application' + icon('chevron') + '</button></div>';
      } else if (app.status === 'incomplete') {
        const missing = D.missingDocsList(app);
        if (missing.length) {
          const intro = missing.length === 1
            ? missing[0].name + ' is still missing.'
            : humanList(missing.map(function (d) { return d.name; })) + ' are still missing.';
          const attr = missing.length === 1
            ? 'data-action="doc-sheet" data-doc="' + missing[0].id + '" data-context="status"'
            : 'data-action="go" data-to="/application"';
          alert = '<div class="home-alert"><div class="callout callout--red">' + icon('alert') +
            '<div><strong>' + esc(missing.length === 1 ? 'One requirement is missing' : missing.length + ' requirements are missing') + '</strong><p>' + esc(intro) + ' Upload on or before 8 January 2027 so the office can continue reviewing your application.</p></div></div>' +
            '<button class="btn btn--primary" type="button" ' + attr + '>' + icon('upload', 'icon--sm') + 'Upload ' + (missing.length === 1 ? 'requirement' : 'requirements') + '</button></div>';
        } else {
          alert = '<div class="home-alert"><div class="callout callout--green">' + icon('check') +
            '<div><strong>All requirements are uploaded.</strong><p>Review your application and resubmit it so the Scholarship Office can continue the review.</p></div></div>' +
            '<button class="btn btn--primary" type="button" data-action="go" data-to="/application/apply/5">Review and resubmit</button></div>';
        }
      } else if (app.status === 'submitted') {
        alert = '<div class="home-alert"><div class="callout callout--blue">' + icon('file') +
          '<div><strong>Application received.</strong><p>The office is checking your documents. We will notify you when your application moves to the next stage.</p></div></div></div>';
      } else if (app.status === 'under_review') {
        alert = '<div class="home-alert"><div class="callout">' + icon('clock') +
          '<div><strong>Under review by the committee.</strong><p>No action is needed right now. We will notify you once a decision is available.</p></div></div></div>';
      } else if (app.status === 'rejected') {
        alert = '<div class="home-alert"><div class="callout callout--red">' + icon('alert') +
          '<div><strong>Application not approved</strong><p>' + esc(app.remarks || 'Review the remarks from the Scholarship Office and update your application if you wish to reapply.') + '</p></div></div>' +
          '<button class="btn btn--primary" type="button" data-action="go" data-to="/application/apply/1">Update and resubmit' + icon('chevron') + '</button></div>';
      } else if (app.status === 'approved') {
        alert = '<div class="home-alert"><div class="callout callout--green">' + icon('check') +
          '<div><strong>Application approved</strong><p>' + esc(app.remarks || 'Visit the Municipal Scholarship Office to complete your scholar record.') + '</p></div></div></div>';
      }

      if (editable) {
        const isDraft = app.status === 'draft';
        quicks = [
          { icon: 'file', title: isDraft ? 'Application status' : 'My application', sub: 'Track progress & remarks', to: '/application' },
          { icon: 'edit', title: isDraft ? 'Continue application' : 'Update application', sub: isDraft ? 'Pick up where you left off' : 'Edit details or requirements', to: '/application/apply/1' },
          notifQuick, helpQuick
        ];
      } else {
        quicks = [
          { icon: 'file', title: 'My application', sub: st.label + ' · view details', to: '/application' },
          { icon: 'cap', title: 'Requirements guide', sub: 'What you need', to: '/help' },
          notifQuick, helpQuick
        ];
      }
    }

    return '<main class="app-scroll" id="appScroll"><div class="page home">' +
      homeHead(acc) + hero + alert +
      '<div class="section-head"><h2>Quick actions</h2></div>' + quickGrid(quicks) +
      '<div class="section-head"><h2>Latest updates</h2><button class="link" type="button" data-action="go" data-to="/notifications">View all' + icon('chevron') + '</button></div>' +
      updatesList(acc, 3) +
    '</div></main>';
  }

  /* ==========================================================================
     Application status & documents
     ========================================================================== */

  function createDraft(acc) {
    const p = acc.profile;
    if (!acc.applicantId) acc.applicantId = newApplicantId();
    return {
      id: acc.applicantId, status: 'draft',
      submittedAt: null, reviewedAt: null, decidedAt: null, updatedAt: D.isoNow(),
      remarks: '', missingDocs: [], docs: {}, declaration: false, declarationAt: null,
      data: {
        firstName: p.firstName || '', middleName: p.middleName || '', lastName: p.lastName || '', preferredName: p.preferredName || '',
        birthdate: p.birthdate || '', sex: p.sex || '', civilStatus: p.civilStatus || '',
        mobile: p.mobile || '', email: p.email || '', house: p.house || '', street: p.street || '', barangay: p.barangay || '',
        emergencyName: p.emergencyName || '', emergencyRelation: p.emergencyRelation || '', emergencyMobile: p.emergencyMobile || '',
        father: '', mother: '', guardian: '', monthlyIncome: '', dependents: '',
        school: '', schoolType: '', level: '', course: '', yearLevel: '', average: '', units: null, schoolAddress: ''
      }
    };
  }

  function timelineHtml(app) {
    const steps = D.timelineFor(app);
    return '<ol class="timeline">' + steps.map(function (step) {
      let marker = '';
      if (step.state === 'done' || step.state === 'approved') marker = icon('check');
      else if (step.state === 'attention' || step.state === 'rejected') marker = icon('alert');
      else if (step.state === 'current') marker = '<span class="tl-marker__dot"></span>';
      return '<li class="tl-item tl-item--' + step.state + '"><span class="tl-marker">' + marker + '</span>' +
        '<div class="tl-body"><strong>' + esc(step.title) + '</strong><span>' + esc(step.desc) + '</span></div></li>';
    }).join('') + '</ol>';
  }

  function docsListHtml(app, withButtons) {
    return D.DOC_TYPES.map(function (doc) {
      const file = app.docs && app.docs[doc.id];
      const isDraft = app.status === 'draft';
      const cls = file ? ' is-done' : (isDraft ? '' : ' is-missing');
      let state;
      if (withButtons && !file) {
        state = '<button class="btn btn--sm btn--soft" type="button" data-action="doc-sheet" data-doc="' + doc.id + '" data-context="status">Upload</button>';
      } else if (withButtons && file) {
        state = '<button class="btn btn--sm btn--ghost" type="button" data-action="doc-sheet" data-doc="' + doc.id + '" data-context="status">Replace</button>';
      } else if (file) {
        state = '<span class="doc-check" aria-label="Uploaded">' + icon('check') + '</span>';
      } else {
        state = isDraft ? '' : '<span class="doc-flag" aria-label="Missing">' + icon('alert') + '</span>';
      }
      const sub = file ? esc(file.fileName) + ' · ' + esc(D.fmtDate(file.uploadedAt))
        : (isDraft ? 'Not uploaded yet' : 'Not uploaded');
      return '<div class="doc-row' + cls + '"><span class="doc-row__icon">' + icon('file') + '</span>' +
        '<span class="doc-row__txt"><strong>' + esc(doc.name) + '</strong><span>' + sub + '</span></span>' +
        '<span class="doc-row__state">' + state + '</span></div>';
    }).join('');
  }

  function viewApplicationStatus(acc) {
    const app = acc.application;
    const top = topBar({ title: 'My application', bell: acc });
    if (!app) {
      return '<div class="view">' + statusBar() + top +
        '<main class="app-scroll" id="appScroll"><div class="page">' +
          '<div class="card empty"><span class="empty__icon">' + icon('edit') + '</span>' +
          '<h3>No application yet</h3><p>Start your scholarship application for A.Y. 2026–2027. Your progress is saved as you go.</p>' +
          '<button class="btn btn--primary" type="button" data-action="start-application">Start application' + icon('chevron') + '</button></div>' +
        '</div></main>' + bottomNav(acc, 'application') + '</div>';
    }

    const st = D.STATUS[app.status] || { label: app.status, pill: 'pill--neutral', homeTitle: 'Your application' };
    const editable = D.canEditApplication(app);
    const missing = D.missingDocsList(app);
    const isDraft = app.status === 'draft';

    let meta = '';
    if (isDraft) meta = app.updatedAt ? 'Last saved ' + D.fmtDateTime(app.updatedAt) + ' · Not yet submitted' : 'Not yet submitted';
    else if (app.status === 'rejected') meta = 'Decision issued ' + D.fmtDateTime(app.decidedAt || app.updatedAt);
    else if (app.status === 'approved') meta = 'Approved ' + D.fmtDateTime(app.decidedAt || app.updatedAt);
    else meta = 'Submitted ' + D.fmtDateTime(app.submittedAt) + (app.status === 'under_review' && app.reviewedAt ? ' · Reviewed ' + D.fmtDateTime(app.reviewedAt) : '');

    let message = '';
    if (app.status === 'incomplete') {
      message = '<div class="callout callout--red" style="margin-top:12px">' + icon('alert') +
        '<div><strong>Action needed from you</strong><p>' + esc(app.remarks || 'One or more requirements are missing. Upload them so the office can continue reviewing your application.') + '</p></div></div>';
    } else if (app.status === 'rejected') {
      message = '<div class="callout callout--red" style="margin-top:12px">' + icon('alert') +
        '<div><strong>Remarks from the Scholarship Office</strong><p>' + esc(app.remarks || 'Your application was not approved for this cycle.') + '</p></div></div>';
    } else if (app.status === 'under_review' && app.remarks) {
      message = '<div class="callout callout--blue" style="margin-top:12px">' + icon('info') +
        '<div><strong>Message from the Scholarship Office</strong><p>' + esc(app.remarks) + '</p></div></div>';
    } else if (app.status === 'submitted') {
      message = '<div class="callout callout--blue" style="margin-top:12px">' + icon('info') +
        '<div><strong>Application received</strong><p>' + (app.remarks ? esc(app.remarks) : 'The office will review your documents next. No action is needed right now.') + '</p></div></div>';
    } else if (app.status === 'approved') {
      message = '<div class="callout callout--green" style="margin-top:12px">' + icon('check') +
        '<div><strong>Application approved</strong><p>' + esc(app.remarks || 'Visit the Municipal Scholarship Office to complete your scholar record.') + '</p></div></div>';
    }

    let actions = '';
    if (app.status === 'draft') {
      actions = '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="/application/apply/1">Continue application' + icon('chevron') + '</button></div>';
    } else if (app.status === 'incomplete' && missing.length) {
      const attr = missing.length === 1
        ? 'data-action="doc-sheet" data-doc="' + missing[0].id + '" data-context="status"'
        : 'data-action="go" data-to="/application/apply/4"';
      actions = '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn btn--primary" type="button" ' + attr + '>' + icon('upload', 'icon--sm') + (missing.length === 1 ? 'Upload requirement' : 'Upload requirements') + '</button>' +
        '<button class="btn btn--ghost" type="button" data-action="go" data-to="/application/apply/1">Edit application</button></div>';
    } else if (app.status === 'incomplete') {
      actions = '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="/application/apply/5">Review and resubmit</button>' +
        '<button class="btn btn--ghost" type="button" data-action="go" data-to="/application/apply/1">Edit application</button></div>';
    } else if (app.status === 'rejected') {
      actions = '<div class="btn-row" style="margin-top:12px">' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="/application/apply/1">Update and resubmit' + icon('chevron') + '</button></div>';
    }

    const missingSection = (app.status === 'incomplete' && missing.length)
      ? '<div class="section-head"><h2>Missing requirements</h2><span class="section-head__meta">' + missing.length + ' to upload</span></div>' +
        '<div class="card doc-list">' + docsListHtml(app, true) + '</div>'
      : '';

    return '<div class="view">' + statusBar() + top +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<section class="status-card card">' +
          '<div class="status-card__top">' + pill(st.label, st.pill) + '<span class="status-card__ref">Ref. ' + esc(app.id) + '</span></div>' +
          '<h2 class="display status-card__title">' + esc(st.homeTitle) + '</h2>' +
          '<p class="status-card__meta">' + esc(meta) + '</p>' +
        '</section>' +
        message + actions +
        missingSection +
        '<div class="section-head"><h2>Application progress</h2></div>' +
        '<div class="card card--pad">' + timelineHtml(app) + '</div>' +
        '<div class="section-head"><h2>Requirements</h2><span class="section-head__meta">' + D.docsUploaded(app).length + ' of ' + D.DOC_TYPES.length + ' uploaded</span></div>' +
        '<div class="card doc-list">' + docsListHtml(app, false) + '</div>' +
        '<p class="page-note">Questions about your application? <button class="link" type="button" data-action="go" data-to="/help">Help &amp; office info</button></p>' +
      '</div></main>' + bottomNav(acc, 'application') + '</div>';
  }

  /* ------------------------------------------------------- document sheet */

  function openDocSheet(docId, context) {
    const acc = currentAccount();
    const app = acc && acc.application;
    const doc = D.DOC_TYPES.filter(function (d) { return d.id === docId; })[0];
    if (!doc || !app || !D.canEditApplication(app)) return;
    const cur = app.docs && app.docs[docId];
    const canRemove = !!cur && context === 'wizard';
    const body = '<div class="doc-sheet">' +
      '<p class="doc-sheet__name">' + esc(doc.name) + '</p>' +
      '<p class="doc-sheet__hint">' + esc(doc.hint) + '</p>' +
      (cur ? '<div class="doc-sheet__current">' + icon('file') + '<div><b>' + esc(cur.fileName) + '</b><span>Uploaded ' + esc(D.fmtDateTime(cur.uploadedAt)) + '</span></div></div>' : '') +
      '<label class="file-drop" for="docFileInput"><span class="file-drop__ico">' + icon('upload') + '</span><strong>' + (cur ? 'Choose a replacement file' : 'Choose a file') + '</strong><span>PDF, JPG or PNG · up to 5 MB</span></label>' +
      '<input class="sr-only" id="docFileInput" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-doc-input="1" data-doc="' + doc.id + '" data-context="' + (context || 'status') + '">' +
      '<button class="btn btn--ghost btn--block" type="button" data-action="doc-sample" data-doc="' + doc.id + '" data-context="' + (context || 'status') + '">' + icon('file', 'icon--sm') + 'Use a sample file instead</button>' +
      '<p class="doc-sheet__privacy">Supported formats: PDF, JPG, or PNG up to 5 MB. Ensure all document details are clear and legible.</p>' +
    '</div>';
    let foot = '<button class="btn btn--ghost" type="button" data-action="close-sheet">Cancel</button>';
    if (canRemove) {
      foot = '<button class="btn btn--ghost" type="button" data-action="doc-remove" data-doc="' + doc.id + '">Remove file</button>' +
        '<button class="btn btn--primary" type="button" data-action="close-sheet">Done</button>';
    }
    openSheet({ title: cur ? 'Replace requirement' : 'Upload requirement', body: body, foot: foot });
  }

  function setSheetError(message) {
    const wrap = sheetRoot.querySelector('.doc-sheet');
    if (!wrap) return;
    let el = wrap.querySelector('.doc-sheet__error');
    if (!el) {
      el = document.createElement('p');
      el.className = 'field__error doc-sheet__error';
      wrap.insertBefore(el, wrap.firstChild);
    }
    el.innerHTML = icon('alert') + '<span>' + esc(message) + '</span>';
    el.scrollIntoView({ block: 'nearest' });
  }

  function saveUploadedDoc(docId, fileName) {
    const acc = currentAccount();
    const app = acc && acc.application;
    const doc = D.DOC_TYPES.filter(function (d) { return d.id === docId; })[0];
    if (!doc || !app) return;
    if (!app.docs) app.docs = {};
    app.docs[docId] = { fileName: fileName, uploadedAt: D.isoNow() };
    if (Array.isArray(app.missingDocs)) {
      app.missingDocs = app.missingDocs.filter(function (id) { return id !== docId; });
    }
    app.updatedAt = D.isoNow();
    wizardErrors = {};
    wizardValues = null;
    saveDB();
    closeSheet();
    showToast(doc.name + ' uploaded.', 'check');
    render({ scroll: 'keep' });
  }

  function handleDocFile(file, docId, context) {
    const okExt = /\.(pdf|jpe?g|png)$/i.test(file.name || '');
    const okType = ['application/pdf', 'image/jpeg', 'image/png'].indexOf(file.type) !== -1;
    if (!okExt && !okType) {
      setSheetError('That file type is not supported. Choose a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSheetError('That file is larger than 5 MB. Choose a smaller file.');
      return;
    }
    saveUploadedDoc(docId, file.name);
  }

  function handleDocSample(docId, context) {
    const acc = currentAccount();
    const app = acc && acc.application;
    const doc = D.DOC_TYPES.filter(function (d) { return d.id === docId; })[0];
    if (!doc || !app) return;
    const last = String((acc.profile.lastName || 'scholar')).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'scholar';
    const ext = doc.id === 'id_photo' ? '.jpg' : '.pdf';
    saveUploadedDoc(docId, last + '_' + doc.id + '_sample' + ext);
  }

  function handleDocRemove(docId, context) {
    if (context !== 'wizard') return;
    const acc = currentAccount();
    const app = acc && acc.application;
    if (!app || !app.docs || !app.docs[docId]) return;
    delete app.docs[docId];
    if (Array.isArray(app.missingDocs)) {
      if (app.missingDocs.indexOf(docId) === -1) app.missingDocs.push(docId);
    } else {
      app.missingDocs = [docId];
    }
    app.updatedAt = D.isoNow();
    wizardErrors = {};
    wizardValues = null;
    saveDB();
    closeSheet();
    showToast('File removed.', 'check');
    render({ scroll: 'keep' });
  }

  /* ==========================================================================
     Application wizard
     ========================================================================== */

  const WIZARD_COPY = {
    1: ['Personal details', 'Tell us who you are and how the Scholarship Office can reach you.'],
    2: ['Family background', 'A few details about your household help the committee assess your application.'],
    3: ['Academic details', 'Tell us where you study and how you are doing this school year.'],
    4: ['Requirements', 'Upload a clear copy or photo of each requirement. PDF, JPG, or PNG, up to 5 MB each.'],
    5: ['Review and submit', 'Check your answers before submitting. You can go back to any step to make changes.']
  };
  const RELATIONS = ['Father', 'Mother', 'Guardian', 'Sibling', 'Relative', 'Other'];
  const SCHOOL_TYPES = ['Public', 'Private'];

  function wf(values, errors, id, label, opts) {
    return fieldHtml(Object.assign({ id: id, label: label, value: values[id], error: errors[id] }, opts || {}));
  }

  function viewWizard(acc, stepParam) {
    if (acc.role === 'scholar') { replacePath('/scholar'); return blankView(); }
    const app = acc.application;
    if (!app || !D.canEditApplication(app)) { replacePath('/application'); return blankView(); }
    let step = stepParam ? parseInt(stepParam, 10) : 1;
    if (!(step >= 1 && step <= 5)) step = 1;
    const values = wizardValues || app.data;
    const meta = D.WIZARD_STEPS[step - 1];
    const editingFromReview = wizardReturnToReview && step < 5;
    const submitLabel = step === 5
      ? (app.status === 'draft' ? 'Submit application' : 'Resubmit application')
      : (editingFromReview ? 'Save & return to review' : 'Continue');

    const bars = D.WIZARD_STEPS.map(function (s) {
      return '<span class="' + (s.n < step ? 'is-done' : s.n === step ? 'is-current' : '') + '"></span>';
    }).join('');

    return '<div class="view">' + statusBar() +
      '<header class="topbar topbar--with-back">' +
        '<button class="icon-btn icon-btn--framed" type="button" data-action="wizard-exit" aria-label="Save and exit">' + icon('x') + '</button>' +
        '<h1 class="topbar__title">Application</h1>' +
        (editingFromReview ? '<button class="link topbar__link" type="button" data-action="wizard-goto" data-step="5">Review</button>' : '') +
      '</header>' +
      '<div class="wizard-head">' +
        '<div class="wizard-bars" aria-hidden="true">' + bars + '</div>' +
        '<div class="wizard-head__row"><span>Step ' + step + ' of 5' + (editingFromReview ? ' · Editing from review' : '') + '</span><b>' + esc(meta.label) + '</b></div>' +
      '</div>' +
      '<main class="app-scroll" id="appScroll"><div class="page wizard-page">' +
        '<form id="wizardForm" data-form="wizard" novalidate>' + wizardStepHtml(acc, app, step, values, wizardErrors) + '</form>' +
      '</div></main>' +
      '<footer class="wizard-foot">' +
        (step > 1 ? '<button class="btn btn--ghost btn--secondary" type="button" data-action="wizard-back">' + icon('arrow-left', 'icon--sm') + 'Back</button>' : '') +
        '<button class="btn btn--primary" type="submit" form="wizardForm">' + esc(submitLabel) + icon(step === 5 || editingFromReview ? 'check' : 'chevron') + '</button>' +
      '</footer>' +
    '</div>';
  }

  function wizardStepHtml(acc, app, step, v, e) {
    const copy = WIZARD_COPY[step];
    const head = '<h2 class="display wizard-title">' + copy[0] + '</h2><p class="wizard-lead">' + copy[1] + '</p>';
    const errKeys = Object.keys(e || {}).filter(function (k) { return k !== '_form'; });
    const errSummary = errKeys.length
      ? '<div class="callout callout--red" style="margin-bottom:14px" role="alert">' + icon('alert') +
        '<div><strong>Please check your entries</strong><p>Fix the ' + errKeys.length + ' highlighted ' + plural(errKeys.length, 'field') + ' below before continuing.</p></div></div>'
      : '';
    const legend = '<p class="form-legend"><span class="required-mark" aria-hidden="true">*</span> Required field</p>';

    if (step === 1) {
      return head + errSummary + legend +
        '<h3 class="form-subhead">Basic information</h3>' +
        '<div class="form-row">' +
          wf(v, e, 'firstName', 'First name', { placeholder: 'Maria Sofia', required: true, autocomplete: 'given-name' }) +
          wf(v, e, 'lastName', 'Last name', { placeholder: 'Dela Cruz', required: true, autocomplete: 'family-name' }) +
        '</div>' +
        '<div class="form-row">' +
          wf(v, e, 'middleName', 'Middle name', { placeholder: 'Ledesma', optional: true, autocomplete: 'additional-name' }) +
          wf(v, e, 'preferredName', 'Nickname', { placeholder: 'Sofia', optional: true }) +
        '</div>' +
        '<div class="form-row">' +
          wf(v, e, 'birthdate', 'Birthdate', { type: 'date', required: true, autocomplete: 'bday', attrs: 'max="' + D.isoDate(new Date()) + '"' }) +
          wf(v, e, 'sex', 'Sex', { type: 'select', options: ['Female', 'Male'], placeholder: 'Select', required: true }) +
        '</div>' +
        wf(v, e, 'civilStatus', 'Civil status', { type: 'select', options: ['Single', 'Married', 'Widowed', 'Separated'], placeholder: 'Select', required: true }) +
        '<h3 class="form-subhead">Contact details</h3>' +
        '<div class="form-row">' +
          wf(v, e, 'mobile', 'Mobile number', { type: 'tel', inputmode: 'tel', placeholder: '0917 555 0142', required: true, autocomplete: 'tel' }) +
          wf(v, e, 'email', 'Email address', { type: 'email', inputmode: 'email', placeholder: 'you@example.com', required: true, autocomplete: 'email' }) +
        '</div>' +
        '<h3 class="form-subhead">Home address</h3>' +
        '<div class="form-row form-row--wide">' +
          wf(v, e, 'house', 'House no.', { placeholder: '24', optional: true }) +
          wf(v, e, 'street', 'Street or purok', { placeholder: 'Purok 3, San Jose Road', required: true, autocomplete: 'address-line1' }) +
        '</div>' +
        wf(v, e, 'barangay', 'Barangay', { type: 'select', options: D.BARANGAYS, placeholder: 'Select your barangay', required: true }) +
        '<h3 class="form-subhead">In case of emergency</h3>' +
        wf(v, e, 'emergencyName', 'Contact person', { placeholder: 'Ramon L. Dela Cruz', required: true }) +
        '<div class="form-row">' +
          wf(v, e, 'emergencyRelation', 'Relationship', { type: 'select', options: RELATIONS, placeholder: 'Select', required: true }) +
          wf(v, e, 'emergencyMobile', 'Contact number', { type: 'tel', inputmode: 'tel', placeholder: '0917 555 0108', required: true }) +
        '</div>';
    }
    if (step === 2) {
      return head + errSummary + legend +
        '<h3 class="form-subhead">Parents &amp; guardian</h3>' +
        wf(v, e, 'father', "Father's full name", { placeholder: 'Ramon L. Dela Cruz', required: true }) +
        wf(v, e, 'mother', "Mother's full name (maiden name)", { placeholder: 'Lourdes C. Ledesma', required: true }) +
        wf(v, e, 'guardian', 'Guardian’s full name', { placeholder: 'If someone other than your parents supports your studies', optional: true }) +
        '<h3 class="form-subhead">Household &amp; income</h3>' +
        wf(v, e, 'monthlyIncome', 'Monthly family income', { type: 'select', options: D.INCOME_RANGES, placeholder: 'Select the income range', required: true }) +
        wf(v, e, 'dependents', 'Number of dependents', {
          type: 'number', required: true, inputmode: 'numeric', attrs: 'min="0" max="20" step="1"', placeholder: 'e.g. 3',
          hint: 'Count everyone in the household who depends on the same income, including you.'
        }) +
        '<div class="callout callout--neutral">' + icon('shield') +
          '<p>Household information is used only to assess eligibility for the educational assistance program.</p></div>';
    }
    if (step === 3) {
      return head + errSummary + legend +
        '<h3 class="form-subhead">School &amp; program</h3>' +
        wf(v, e, 'school', 'School or institution', { placeholder: 'Bulacan State University', required: true }) +
        '<div class="form-row">' +
          wf(v, e, 'schoolType', 'School type', { type: 'select', options: SCHOOL_TYPES, placeholder: 'Select', required: true }) +
          wf(v, e, 'level', 'Education level', { type: 'select', options: D.LEVELS, placeholder: 'Select', required: true }) +
        '</div>' +
        wf(v, e, 'course', 'Course or strand', { placeholder: 'e.g. BS Civil Engineering or STEM', required: true }) +
        '<h3 class="form-subhead">Academic standing</h3>' +
        '<div class="form-row">' +
          wf(v, e, 'yearLevel', 'Year level', { type: 'select', options: D.YEAR_LEVELS, placeholder: 'Select', required: true }) +
          wf(v, e, 'average', 'General average', { type: 'number', required: true, inputmode: 'decimal', attrs: 'min="75" max="100" step="0.01"', placeholder: 'e.g. 92.25' }) +
        '</div>' +
        wf(v, e, 'units', 'Units enrolled this semester', {
          type: 'number', optional: true, inputmode: 'numeric', attrs: 'min="1" max="30" step="1"', placeholder: 'e.g. 20',
          hint: 'College students only. Leave blank for senior high school.'
        }) +
        wf(v, e, 'schoolAddress', 'School address', { placeholder: 'City or municipality, province', required: true }) +
        '<div class="callout callout--neutral">' + icon('info') +
          '<p>Use the general weighted average from your latest report card or transcript. The committee may verify it against your submitted records.</p></div>';
    }
    if (step === 4) {
      const uploaded = D.docsUploaded(app);
      const pct = Math.round((uploaded.length / D.DOC_TYPES.length) * 100);
      const items = D.DOC_TYPES.map(function (doc) {
        const file = app.docs && app.docs[doc.id];
        return '<div class="upload-item' + (file ? ' is-done' : '') + '">' +
          '<span class="upload-item__icon">' + icon(file ? 'check' : 'file') + '</span>' +
          '<div class="upload-item__txt"><strong>' + esc(doc.name) + ' <span class="required-mark" aria-hidden="true">*</span></strong>' +
            '<span class="upload-item__hint">' + esc(doc.hint) + '</span>' +
            (file ? '<span class="is-file">' + esc(file.fileName) + ' · ' + esc(D.fmtDate(file.uploadedAt)) + '</span>' : '') +
          '</div>' +
          '<button class="btn btn--sm ' + (file ? 'btn--ghost' : 'btn--soft') + '" type="button" data-action="doc-sheet" data-doc="' + doc.id + '" data-context="wizard">' + (file ? 'Replace' : 'Upload') + '</button>' +
        '</div>';
      }).join('');
      return head +
        '<div class="upload-progress">' +
          '<div class="upload-progress__row"><span><b>' + uploaded.length + '</b> of ' + D.DOC_TYPES.length + ' uploaded</span><span>' + (uploaded.length === D.DOC_TYPES.length ? 'Ready' : (D.DOC_TYPES.length - uploaded.length) + ' remaining') + '</span></div>' +
          '<div class="bar' + (uploaded.length === D.DOC_TYPES.length ? '' : ' bar--gold') + '"><span style="width:' + pct + '%"></span></div>' +
        '</div>' +
        (e._form ? '<div class="callout callout--red" style="margin-bottom:12px" role="alert">' + icon('alert') + '<p>' + esc(e._form) + '</p></div>' : '') +
        '<div class="upload-list">' + items + '</div>' +
        (uploaded.length === D.DOC_TYPES.length
          ? '<div class="callout callout--green">' + icon('check') + '<p><strong>All requirements are ready.</strong> You can still change any file before you submit.</p></div>'
          : '<p class="small">Tap a requirement to upload a file. You can also save and close this application and come back later.</p>');
    }
    return wizardReviewHtml(acc, app, v, e);
  }

  function reviewRow(label, value, missing) {
    return '<div class="review-row"><dt>' + esc(label) + '</dt><dd>' + (missing ? '<span class="missing-text">' : '') + esc(value) + (missing ? '</span>' : '') + '</dd></div>';
  }

  function reviewCard(title, step, body) {
    return '<section class="review-card card"><div class="review-card__head"><h3>' + esc(title) + '</h3>' +
      '<button class="link" type="button" data-action="wizard-goto" data-step="' + step + '" data-from-review="1">Edit</button></div>' +
      '<div class="review-rows">' + body + '</div></section>';
  }

  function wizardReviewHtml(acc, app, v, e) {
    const p = acc.profile;
    const name = [v.firstName, v.middleName, v.lastName].filter(Boolean).join(' ') || D.displayName({ firstName: v.firstName, middleName: v.middleName, lastName: v.lastName });
    const birth = v.birthdate ? D.fmtLongDate(v.birthdate) + (D.ageFrom(v.birthdate) != null ? ' (' + D.ageFrom(v.birthdate) + ' years old)' : '') : 'Not provided';
    const addr = [v.house, v.street, v.barangay ? 'Brgy. ' + v.barangay : '', 'Calumpit, Bulacan'].filter(Boolean).join(', ');
    const emergency = v.emergencyName ? v.emergencyName + (v.emergencyRelation ? ' (' + v.emergencyRelation + ')' : '') + ' · ' + D.prettyMobile(v.emergencyMobile).replace(/ /g, '\u00A0') : 'Not provided';
    const currentApp = acc.application;
    const personal = reviewCard('Personal details', 1,
      reviewRow('Full name', name || 'Not provided', !name) +
      reviewRow('Birthdate', birth) +
      reviewRow('Sex / Civil status', [v.sex, v.civilStatus].filter(Boolean).join(' · ') || 'Not provided') +
      reviewRow('Mobile number', D.prettyMobile(v.mobile) || 'Not provided') +
      reviewRow('Email address', v.email || 'Not provided') +
      reviewRow('Home address', addr || 'Not provided', !addr) +
      reviewRow('Emergency contact', emergency));
    const family = reviewCard('Family background', 2,
      reviewRow('Father', v.father || 'Not provided') +
      reviewRow('Mother', v.mother || 'Not provided') +
      reviewRow('Guardian', v.guardian || 'None provided') +
      reviewRow('Monthly family income', v.monthlyIncome || 'Not provided') +
      reviewRow('Dependents', (v.dependents === '' || v.dependents == null) ? 'Not provided' : String(v.dependents)));
    const academic = reviewCard('Academic details', 3,
      reviewRow('School', [v.school, v.schoolType ? '(' + v.schoolType + ')' : ''].filter(Boolean).join(' ') || 'Not provided') +
      reviewRow('Education level', v.level || 'Not provided') +
      reviewRow('Course or strand', v.course || 'Not provided') +
      reviewRow('Year level', v.yearLevel || 'Not provided') +
      reviewRow('General average', v.average === '' || v.average == null ? 'Not provided' : String(v.average)) +
      reviewRow('Units enrolled', v.units === '' || v.units == null ? 'Not applicable' : String(v.units) + ' units') +
      reviewRow('School address', v.schoolAddress || 'Not provided'));
    const docRows = D.DOC_TYPES.map(function (doc) {
      const file = currentApp.docs && currentApp.docs[doc.id];
      return '<div class="review-doc' + (file ? '' : ' is-missing') + '"><span>' + esc(doc.name) + '</span>' +
        '<b>' + (file ? esc(file.fileName) + ' · ' + esc(D.fmtDate(file.uploadedAt)) : 'Not uploaded') + '</b></div>';
    }).join('');
    const docs = '<section class="review-card card"><div class="review-card__head"><h3>Requirements (' + D.docsUploaded(currentApp).length + '/' + D.DOC_TYPES.length + ')</h3>' +
      '<button class="link" type="button" data-action="wizard-goto" data-step="4" data-from-review="1">Edit</button></div>' +
      '<div class="review-rows">' + docRows + '</div></section>';
    const decl = '<div class="declaration card' + (e.declaration ? ' is-error' : '') + '">' +
      '<label class="check"><input type="checkbox" id="declaration" name="declaration"' + (currentApp.declaration ? ' checked' : '') + '>' +
      '<span>I certify that the information and documents submitted are true and correct to the best of my knowledge. I understand that any false statement may disqualify my application.</span></label>' +
      (e.declaration ? '<p class="field__error declaration__error">' + icon('alert') + '<span>' + esc(e.declaration) + '</span></p>' : '') +
      '<p class="declaration__note">' + icon('lock') + '<span>After submitting, your name, birthdate, and academic details are locked. You can still update your contact details in your profile.</span></p></div>';

    return '<h2 class="display wizard-title">Review and submit</h2>' +
      '<p class="wizard-lead">Reference <b>' + esc(currentApp.id) + '</b>. Check your answers before submitting.</p>' +
      personal + family + academic + docs + decl;
  }

  /* ----------------------------------------------------- wizard handlers */

  function currentWizardStep() {
    const m = currentPath().match(/^\/application\/apply\/(\d+)/);
    const n = m ? parseInt(m[1], 10) : 1;
    return (n >= 1 && n <= 5) ? n : 1;
  }

  function collectWizard(form, app) {
    const d = Object.assign({}, app.data || {});
    if (form) {
      new FormData(form).forEach(function (value, key) {
        if (key !== 'declaration' && typeof value === 'string') d[key] = value;
      });
    }
    return d;
  }

  function validateWizardStep(acc, raw, step, app) {
    const errors = {};
    const d = Object.assign({}, raw || {});
    Object.keys(d).forEach(function (k) { if (typeof d[k] === 'string') d[k] = d[k].trim(); });

    if (step === 1) {
      if (!d.firstName) errors.firstName = 'Enter your first name.';
      if (!d.lastName) errors.lastName = 'Enter your last name.';
      if (!d.birthdate) errors.birthdate = 'Enter your birthdate.';
      else {
        const bd = D.parseDate(d.birthdate);
        const today = new Date();
        if (!bd || isNaN(bd.getTime()) || bd > today) errors.birthdate = 'Enter a valid birthdate.';
        else {
          const age = D.ageFrom(d.birthdate);
          if (age == null || age < 12 || age > 60) errors.birthdate = 'Applicants must be between 12 and 60 years old.';
        }
      }
      if (!d.sex) errors.sex = 'Select your sex.';
      if (!d.civilStatus) errors.civilStatus = 'Select your civil status.';
      if (!d.mobile) errors.mobile = 'Enter your mobile number.';
      else if (!D.validMobile(d.mobile)) errors.mobile = 'Enter a valid 11-digit mobile number, e.g. 0917 555 0142.';
      else d.mobile = D.prettyMobile(d.mobile);
      if (!d.email) errors.email = 'Enter your email address.';
      else if (!D.validEmail(d.email)) errors.email = 'Enter a valid email address.';
      else if (Object.keys(db.accounts).some(function (k) {
        const a = db.accounts[k];
        return a.id !== acc.id && String(a.email || '').toLowerCase() === d.email.toLowerCase();
      })) errors.email = 'An account already uses this email address.';
      if (!d.street) errors.street = 'Enter your street or purok.';
      if (!d.barangay) errors.barangay = 'Select your barangay.';
      if (!d.emergencyName) errors.emergencyName = 'Enter an emergency contact person.';
      if (!d.emergencyRelation) errors.emergencyRelation = 'Select your relationship to the contact.';
      if (!d.emergencyMobile) errors.emergencyMobile = 'Enter the contact number.';
      else if (!D.validMobile(d.emergencyMobile)) errors.emergencyMobile = 'Enter a valid 11-digit mobile number.';
      else d.emergencyMobile = D.prettyMobile(d.emergencyMobile);
    }

    if (step === 2) {
      if (!d.father) errors.father = "Enter your father's full name.";
      if (!d.mother) errors.mother = "Enter your mother's full name.";
      if (!d.monthlyIncome) errors.monthlyIncome = 'Select your household income range.';
      if (d.dependents === '' || d.dependents == null) errors.dependents = 'Enter the number of dependents.';
      else {
        const n = Number(d.dependents);
        if (!isFinite(n) || Math.floor(n) !== n || n < 0 || n > 20) errors.dependents = 'Enter a whole number from 0 to 20.';
        else d.dependents = n;
      }
    }

    if (step === 3) {
      if (!d.school) errors.school = 'Enter your school or institution.';
      if (!d.schoolType) errors.schoolType = 'Select your school type.';
      if (!d.level) errors.level = 'Select your education level.';
      if (!d.course) errors.course = 'Enter your course or strand.';
      if (!d.yearLevel) errors.yearLevel = 'Select your year level.';
      else if (d.level) {
        const isSHS = d.level === 'Senior High School';
        const grade = /^Grade /.test(d.yearLevel);
        if (isSHS !== grade) errors.yearLevel = 'Choose a year level that matches your education level.';
      }
      if (d.average === '' || d.average == null) errors.average = 'Enter your general average.';
      else {
        const n = Number(d.average);
        if (!isFinite(n) || n < 75 || n > 100) errors.average = 'Enter a general average from 75 to 100.';
        else d.average = Math.round(n * 100) / 100;
      }
      if (d.level === 'Senior High School') {
        d.units = null;
      } else if (d.units === '' || d.units == null) {
        d.units = null;
      } else {
        const u = Number(d.units);
        if (!isFinite(u) || Math.floor(u) !== u || u < 1 || u > 30) errors.units = 'Enter units from 1 to 30, or leave blank.';
        else d.units = u;
      }
      if (!d.schoolAddress) errors.schoolAddress = 'Enter your school address.';
    }

    if (step === 4) {
      const missing = D.DOC_TYPES.filter(function (doc) { return !(app && app.docs && app.docs[doc.id]); });
      if (missing.length) {
        errors._form = missing.length === 1
          ? '1 requirement is still missing. Upload it to continue.'
          : missing.length + ' requirements are still missing. Upload them to continue.';
      }
    }

    return { errors: errors, data: d };
  }

  function commitWizardStep(acc, step, data, now) {
    const app = acc.application;
    app.data = Object.assign({}, app.data, data);
    app.updatedAt = now;
    if (step === 1) {
      const keys = ['firstName', 'middleName', 'lastName', 'preferredName', 'birthdate', 'sex', 'civilStatus',
        'mobile', 'email', 'house', 'street', 'barangay', 'emergencyName', 'emergencyRelation', 'emergencyMobile'];
      keys.forEach(function (k) { acc.profile[k] = data[k] == null ? '' : data[k]; });
      acc.profile.email = data.email;
      acc.email = String(data.email).toLowerCase();
    }
    if (step === 3) app.data.units = data.units == null ? null : data.units;
  }

  function handleWizardSubmit(form) {
    const acc = currentAccount();
    if (!acc || !acc.application || !D.canEditApplication(acc.application)) return;
    const app = acc.application;
    const step = currentWizardStep();
    const now = D.isoNow();

    if (step < 5) {
      const raw = collectWizard(form, app);
      const res = validateWizardStep(acc, raw, step, app);
      if (Object.keys(res.errors).length) {
        wizardValues = raw;
        wizardErrors = res.errors;
        render({ scroll: 'top' });
        focusFirstError();
        return;
      }
      commitWizardStep(acc, step, res.data, now);
      saveDB();
      wizardErrors = {};
      wizardValues = null;
      if (wizardReturnToReview) {
        wizardReturnToReview = false;
        go('/application/apply/5');
      } else {
        go('/application/apply/' + (step + 1));
      }
      return;
    }

    /* Final review: make sure every earlier step still passes. */
    for (let s = 1; s <= 4; s++) {
      const check = validateWizardStep(acc, app.data, s, app);
      if (Object.keys(check.errors).length) {
        wizardErrors = {};
        wizardValues = null;
        wizardReturnToReview = true;
        go('/application/apply/' + s);
        showToast('Please complete the required fields in Step ' + s + '.', 'alert');
        return;
      }
    }

    const decl = form.querySelector('#declaration');
    if (!decl || !decl.checked) {
      wizardErrors = { declaration: 'Please tick the certification box before submitting.' };
      render({ scroll: 'keep' });
      focusFirstError();
      return;
    }

    app.declaration = true;
    saveDB();
    openSubmitConfirmSheet(acc, app);
  }

  function openSubmitConfirmSheet(acc, app) {
    const wasDraft = app.status === 'draft';
    const d = app.data || {};
    const fullName = [d.firstName, d.middleName, d.lastName].filter(Boolean).join(' ') || D.displayName(acc.profile);
    openSheet({
      title: wasDraft ? 'Confirm submission?' : 'Confirm resubmission?',
      body: '<p style="margin-bottom:12px">Please confirm that all details and uploaded documents are accurate. Once submitted, your name, birthdate, and academic details are locked for review.</p>' +
        '<dl class="info-list" style="margin-bottom:4px">' +
          infoRow('Applicant', fullName) +
          infoRow('School', d.school || '—') +
          infoRow('Requirements', D.docsUploaded(app).length + ' of ' + D.DOC_TYPES.length + ' uploaded') +
        '</dl>',
      foot: '<button class="btn btn--ghost" type="button" data-action="close-sheet">Review again</button>' +
        '<button class="btn btn--primary" type="button" data-action="confirm-submit">' + icon('check', 'icon--sm') + (wasDraft ? 'Confirm & submit' : 'Confirm & resubmit') + '</button>'
    });
  }

  function finalizeWizardSubmission() {
    const acc = currentAccount();
    if (!acc || !acc.application || !D.canEditApplication(acc.application)) return;
    const app = acc.application;
    const now = D.isoNow();

    if (!app.id) app.id = newApplicantId();
    acc.applicantId = app.id;

    for (let s = 1; s <= 3; s++) {
      const res = validateWizardStep(acc, app.data, s, app);
      commitWizardStep(acc, s, res.data, now);
    }

    const wasDraft = app.status === 'draft';
    app.status = 'submitted';
    app.submittedAt = now;
    app.reviewedAt = null;
    app.decidedAt = null;
    app.updatedAt = now;
    app.remarks = '';
    app.missingDocs = [];
    app.declaration = true;
    app.declarationAt = now;

    const notif = {
      id: 'ntf-submitted-' + Date.now(), kind: 'notification', category: 'Application',
      title: wasDraft ? 'Application submitted' : 'Application resubmitted',
      date: now, read: false,
      body: 'We received your application for the Iskolar Calumpit Educational Assistance Program. Your reference number is ' + app.id + '.\n\nKeep this number for your records. We will notify you when your application moves to the next stage.',
      action: { label: 'View application', to: '/application' }
    };
    acc.notifications = [notif].concat(acc.notifications || []);
    saveDB();
    closeSheet(true);
    wizardErrors = {};
    wizardValues = null;
    wizardReturnToReview = false;
    ui.pendingSuccess = { wasDraft: wasDraft };
    go('/application');
  }

  function openSuccessSheet(info) {
    const acc = currentAccount();
    if (!acc || !acc.application) return;
    const app = acc.application;
    openSheet({
      title: info.wasDraft ? 'Application submitted' : 'Application resubmitted',
      body: '<div class="success-sheet">' +
        '<span class="success-sheet__ico">' + icon('check') + '</span>' +
        '<p class="success-sheet__lead">' + (info.wasDraft
          ? 'Your application is now with the Municipal Scholarship Office.'
          : 'Your updated application is back with the Municipal Scholarship Office.') + '</p>' +
        '<div class="success-ref"><span>Reference number</span><b>' + esc(app.id) + '</b></div>' +
        '<p class="small">Save this reference. Follow every step under <b>My application</b> &mdash; we will notify you when there is an update.</p>' +
      '</div>',
      foot: '<button class="btn btn--ghost" type="button" data-action="copy-app-ref">' + icon('file', 'icon--sm') + 'Copy reference</button>' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="/application">View status</button>'
    });
  }

  function saveWizardDraft(form) {
    const acc = currentAccount();
    if (!acc || !acc.application || !D.canEditApplication(acc.application)) return false;
    const step = currentWizardStep();
    if (step <= 4 && form) {
      acc.application.data = collectWizard(form, acc.application);
      acc.application.updatedAt = D.isoNow();
      saveDB();
    }
    return true;
  }

  function wizardExit() {
    const form = document.getElementById('wizardForm');
    const saved = saveWizardDraft(form);
    wizardErrors = {};
    wizardValues = null;
    wizardReturnToReview = false;
    go('/application');
    if (saved) showToast('Progress saved. You can continue anytime.');
  }

  function wizardBack() {
    const step = currentWizardStep();
    if (step <= 1) return;
    const form = document.getElementById('wizardForm');
    if (step <= 4) saveWizardDraft(form);
    wizardErrors = {};
    wizardValues = null;
    go('/application/apply/' + (step - 1));
  }

  function wizardGoto(step, fromReview) {
    const form = document.getElementById('wizardForm');
    if (currentWizardStep() <= 4) saveWizardDraft(form);
    wizardErrors = {};
    wizardValues = null;
    if (fromReview) wizardReturnToReview = true;
    else if (step === 5) wizardReturnToReview = false;
    go('/application/apply/' + step);
  }

  /* ==========================================================================
     Scholarship details & scholar ID
     ========================================================================== */

  function infoRow(label, value) {
    return '<div class="info-row"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function sortedVerifications(s) {
    return (s.verifications || []).slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  }

  function viewScholar(acc) {
    const s = acc.scholar;
    const r = s.renewal;
    const ver = sortedVerifications(s);
    const avg = s.generalAverage != null ? Number(s.generalAverage).toFixed(2) : '—';

    const renewal = r ? '<section class="card renewal-card" aria-label="Scholarship renewal">' +
      '<div class="renewal-card__head"><span class="renewal-card__ico">' + icon('refresh') + '</span>' +
        '<div><h3>Renewal for A.Y. ' + esc(r.ay) + '</h3><p>Opens ' + esc(D.fmtLongDate(r.opens)) + ' · Closes ' + esc(D.fmtLongDate(r.closes)) + '</p></div></div>' +
      '<ul class="renewal-req">' + r.requirements.map(function (x) {
        return '<li>' + icon('check') + '<span>' + esc(x) + '</span></li>';
      }).join('') + '</ul>' +
      '<div class="callout callout--neutral">' + icon('info') +
        '<p>The renewal form opens in the app on ' + esc(D.fmtLongDate(r.opens)) + '. Prepare your requirements ahead of time.</p></div>' +
    '</section>' : '';

    const history = ver.length
      ? '<div class="card history-list">' + ver.map(function (v) {
          return '<div class="history-row"><span class="history-row__ico">' + icon('shield') + '</span>' +
            '<div class="history-row__txt"><strong>' + esc(v.purpose) + '</strong>' +
            '<span>' + esc(D.fmtDateTime(v.date)) + ' · ' + esc(v.office) + '</span></div></div>';
        }).join('') + '</div>'
      : '<div class="card card--pad"><p class="small">No QR verifications yet. Each time office personnel verify your scholar QR, it will be listed here.</p></div>';

    return '<div class="view">' + statusBar() + topBar({ title: 'Scholarship', bell: acc }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<section class="sch-head card" aria-label="Scholarship summary">' +
          '<div class="sch-head__top">' + pill(s.status, 'pill--green') + '<span class="sch-head__ay">A.Y. ' + esc(s.ay) + ' · ' + esc(s.sem) + '</span></div>' +
          '<h2 class="display sch-head__title">' + esc(s.program) + '</h2>' +
          '<p class="sch-head__id">Scholar ID <b>' + esc(s.scholarId) + '</b></p>' +
          '<div class="sch-head__school">' + icon('cap') + '<div><strong>' + esc(s.school) + '</strong>' +
            '<span>' + esc(s.campus) + ' · ' + esc(s.course) + ', ' + esc(s.yearLevel) + '</span></div></div>' +
        '</section>' +
        '<div class="section-head"><h2>Academic record</h2></div>' +
        '<div class="card info-list">' +
          infoRow('School', s.school) + infoRow('Campus', s.campus) + infoRow('Course', s.course) +
          infoRow('Year level', s.yearLevel) + infoRow('General average', avg) +
          infoRow('Units enrolled', s.units ? s.units + ' units' : 'Not applicable') +
          infoRow('Scholar since', s.scholarSince) + infoRow('Approved on', D.fmtDate(s.approvedOn)) +
        '</div>' +
        '<div class="section-head"><h2>Renewal</h2></div>' + renewal +
        '<div class="section-head"><h2>ID verification history</h2></div>' + history +
        '<p class="page-note">Need to correct a scholar record? <button class="link" type="button" data-action="go" data-to="/help">Contact the office</button></p>' +
      '</div></main>' + bottomNav(acc, 'scholar') + '</div>';
  }

  function qrSvgFor(acc) {
    try {
      return window.QR.toSvg(D.qrPayload(acc), { label: 'Scholar QR code' });
    } catch (err) {
      console.error(err);
      return '';
    }
  }

  function viewId(acc) {
    const s = acc.scholar;
    const name = D.displayName(acc.profile);
    const svg = qrSvgFor(acc);
    const ver = sortedVerifications(s);

    const history = ver.length
      ? '<div class="id-history">' + ver.map(function (v) {
          return '<div class="id-history__row"><span class="id-history__ico">' + icon('shield') + '</span>' +
            '<div class="id-history__txt"><strong>' + esc(v.purpose) + '</strong>' +
            '<span>' + esc(D.fmtDateTime(v.date)) + ' · ' + esc(v.office) + '</span></div></div>';
        }).join('') + '</div>'
      : '<p class="id-empty">No verifications yet.</p>';

    return '<div class="view view--id">' + statusBar() +
      '<main class="app-scroll" id="appScroll"><div class="id-page">' +
        '<header class="id-head"><h1 class="display id-title">Scholar ID</h1>' + notificationButton(acc, 'light') + '</header>' +

        '<section class="sid-card" aria-label="Digital scholar identification card">' +
          heroMotif('sid-card__watermark') +
          '<div class="sid-card__top">' +
            '<div class="sid-brand">' + sealImg() + '<div><strong>iskolar</strong><span>Calumpit Scholarship</span></div></div>' +
            pill(s.status, 'pill--green') +
          '</div>' +
          '<div class="sid-person">' +
            '<span class="sid-avatar">' + esc(D.initials(acc.profile)) + '</span>' +
            '<div><h2>' + esc(name) + '</h2><p>' + esc(s.course) + ' · ' + esc(s.yearLevel) + '</p></div>' +
          '</div>' +
          '<dl class="sid-meta">' +
            '<div><dt>Scholar ID</dt><dd>' + esc(s.scholarId) + '</dd></div>' +
            '<div><dt>Valid for</dt><dd class="sid-meta__ay">A.Y. ' + esc(s.ay) + '</dd></div>' +
          '</dl>' +
        '</section>' +

        '<section class="qr-panel" aria-label="Scholar QR code">' +
          '<div class="qr-panel__top">' + icon('qr', 'icon--sm') + '<span>Scholar QR</span></div>' +
          (svg ? '<div class="qr-frame">' + svg + '</div>' : '<p class="small">QR code is unavailable.</p>') +
          '<p class="qr-panel__hint">Present this code to authorized Municipal Scholarship Office personnel when claiming assistance or verifying your scholar record.</p>' +
        '</section>' +
        '<div class="id-actions btn-row">' +
          '<button class="btn btn--primary" type="button" data-action="open-qr">' + icon('qr', 'icon--sm') + 'Enlarge QR</button>' +
          '<button class="btn btn--ghost" type="button" data-action="copy-scholar-id">' + icon('file', 'icon--sm') + 'Copy ID</button>' +
        '</div>' +

        '<section class="id-section"><h2 class="display id-section__title">Scholar record</h2>' +
          '<dl class="id-info">' +
            '<div class="id-info__row"><dt>Program</dt><dd>' + esc(s.program) + '</dd></div>' +
            '<div class="id-info__row"><dt>School</dt><dd>' + esc(s.school) + '</dd></div>' +
            '<div class="id-info__row"><dt>Course &amp; year</dt><dd>' + esc(s.course) + ' · ' + esc(s.yearLevel) + '</dd></div>' +
            '<div class="id-info__row"><dt>Scholar since</dt><dd>' + esc(s.scholarSince) + '</dd></div>' +
            '<div class="id-info__row"><dt>Approved on</dt><dd>' + esc(D.fmtLongDate(s.approvedOn)) + '</dd></div>' +
          '</dl>' +
        '</section>' +

        '<section class="id-section"><h2 class="display id-section__title">Verification history</h2>' + history + '</section>' +
        '<p class="id-note">' + icon('shield') + '<span>Keep your QR code private. It contains your scholar ID and name, and is meant only for authorized office personnel.</span></p>' +
      '</div></main>' + bottomNav(acc, 'id') + '</div>';
  }

  /* ==========================================================================
     Financial assistance
     ========================================================================== */

  function faRowHtml(d) {
    const dt = D.parseDate(d.date);
    const day = dt ? dt.getDate() : '';
    const mon = dt ? D.fmtDate(dt).split(' ')[1] : '';
    const scheduled = d.status === 'Scheduled';
    const refText = d.ref ? 'Ref. ' + d.ref : 'Ref. pending';
    const dateLabel = (scheduled ? 'Scheduled ' : 'Claimed ') + D.fmtDate(d.date);
    return '<button class="fa-row' + (scheduled ? ' is-scheduled' : '') + '" type="button" data-action="fa-open" data-id="' + esc(d.id) + '">' +
      '<span class="fa-cal"><b>' + esc(day) + '</b><span>' + esc(mon) + '</span></span>' +
      '<span class="fa-row__txt">' +
        '<strong>' + esc(d.type) + '</strong>' +
        '<span>A.Y. ' + esc(d.schoolYear) + ' · ' + esc(d.semester) + '</span>' +
        '<span class="fa-row__sub">' + esc(dateLabel) + ' · ' + esc(refText) + '</span>' +
      '</span>' +
      '<span class="fa-row__amt"><b>' + esc(D.fmtPeso(d.amount)) + '</b>' + pill(d.status, scheduled ? 'pill--gold' : 'pill--green') + '</span>' +
      icon('chevron', 'fa-row__chev') +
    '</button>';
  }

  function viewAssistance(acc) {
    const years = D.schoolYears(acc);
    if (assistanceFilter !== 'all' && years.indexOf(assistanceFilter) === -1) assistanceFilter = 'all';
    const all = D.disbursementsSorted(acc);
    const rows = assistanceFilter === 'all' ? all : all.filter(function (d) { return d.schoolYear === assistanceFilter; });
    const totals = D.totalsFor(acc, assistanceFilter === 'all' ? null : assistanceFilter);

    const label = assistanceFilter === 'all' ? 'Total released · all records' : 'Total released · A.Y. ' + assistanceFilter;
    const summary = '<section class="fa-summary" aria-label="Assistance summary">' + heroMotif('fa-summary__motif') +
      '<p class="fa-summary__label">' + esc(label) + '</p>' +
      '<p class="fa-summary__total display">' + esc(D.fmtPeso(totals.released)) + '</p>' +
      '<div class="fa-summary__foot"><span>' + totals.releasedCount + ' ' + plural(totals.releasedCount, 'release') + ' completed</span>' +
        (totals.scheduled > 0 ? '<span class="fa-summary__sched">' + esc(D.fmtPeso(totals.scheduled)) + ' scheduled</span>' : '') +
      '</div>' +
    '</section>';

    const chips = '<div class="chip-row" role="group" aria-label="Filter by school year">' +
      '<button class="chip' + (assistanceFilter === 'all' ? ' is-active' : '') + '" type="button" data-action="fa-filter" data-filter="all">All years<span class="chip__count">' + all.length + '</span></button>' +
      years.map(function (y) {
        const c = all.filter(function (d) { return d.schoolYear === y; }).length;
        return '<button class="chip' + (assistanceFilter === y ? ' is-active' : '') + '" type="button" data-action="fa-filter" data-filter="' + esc(y) + '">A.Y. ' + esc(y) + '<span class="chip__count">' + c + '</span></button>';
      }).join('') + '</div>';

    let groups = '';
    if (!rows.length) {
      groups = '<div class="card empty"><span class="empty__icon">' + icon('wallet') + '</span>' +
        '<h3>' + (all.length ? 'No records for A.Y. ' + esc(assistanceFilter) : 'No assistance records yet') + '</h3>' +
        '<p>' + (all.length ? 'Try selecting another school year or view all records.' : 'Financial assistance releases and schedules will appear here once processed.') + '</p>' +
        (all.length ? '<button class="btn btn--ghost btn--md" type="button" data-action="fa-filter" data-filter="all">Show all years</button>' : '') +
      '</div>';
    } else {
      const listYears = assistanceFilter === 'all' ? years : [assistanceFilter];
      groups = listYears.map(function (y) {
        const gr = rows.filter(function (d) { return d.schoolYear === y; });
        if (!gr.length) return '';
        const t = D.totalsFor(acc, y);
        const meta = gr.length + ' ' + plural(gr.length, 'record') + (t.released > 0 ? ' · ' + D.fmtPeso(t.released) + ' released' : '');
        return '<section class="fa-group"><div class="fa-group__head"><span>A.Y. ' + esc(y) + '</span><span>' + esc(meta) + '</span></div>' +
          '<div class="card fa-list">' + gr.map(faRowHtml).join('') + '</div></section>';
      }).join('');
    }

    return '<div class="view">' + statusBar() + topBar({ title: 'Assistance', bell: acc }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        summary + chips + groups +
        '<p class="page-note">Something does not look right? <button class="link" type="button" data-action="go" data-to="/help">Contact the office</button></p>' +
      '</div></main>' + bottomNav(acc, 'assistance') + '</div>';
  }

  function openFaSheet(id) {
    const acc = currentAccount();
    if (!acc || !acc.scholar) return;
    const d = (acc.scholar.disbursements || []).filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    const scheduled = d.status === 'Scheduled';
    const body = '<div class="fa-detail">' +
      '<div class="fa-detail__status">' + pill(d.status, scheduled ? 'pill--gold' : 'pill--green') + '</div>' +
      '<p class="fa-detail__amount display">' + esc(D.fmtPeso(d.amount)) + '</p>' +
      '<p class="fa-detail__type">' + esc(d.type) + ' · ' + esc(d.semester) + '</p>' +
      '<dl class="info-list">' +
        infoRow('School year', 'A.Y. ' + d.schoolYear) +
        infoRow(scheduled ? 'Scheduled release' : 'Release date', D.fmtDateTime(d.date)) +
        infoRow('Reference no.', d.ref || 'Assigned upon release') +
        infoRow('Method', d.method || 'At the Municipal Scholarship Office') +
        (d.receivedBy ? infoRow('Received by', d.receivedBy) : '') +
      '</dl>' +
      (d.note ? '<p class="fa-detail__note">' + esc(d.note) + '</p>' : '') +
    '</div>';
    const foot = scheduled
      ? '<button class="btn btn--ghost" type="button" data-action="close-sheet">Close</button>' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="/id">' + icon('qr', 'icon--sm') + 'Open QR ID</button>'
      : '<button class="btn btn--primary" type="button" data-action="close-sheet">Close</button>';
    openSheet({ title: 'Assistance record', body: body, foot: foot });
  }

  function viewAssistanceLocked(acc) {
    return '<div class="view">' + statusBar() + topBar({ title: 'Assistance', back: '/home', bell: acc }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<div class="card empty" style="margin-top:6px"><span class="empty__icon">' + icon('wallet') + '</span>' +
        '<h3>Available once approved</h3>' +
        '<p>Financial assistance records appear here after your application is approved and you become an active scholar.</p>' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="' + (acc.application ? '/application' : '/home') + '">' +
          (acc.application ? 'View my application' : 'Go to home') + icon('chevron') + '</button></div>' +
      '</div></main>' + bottomNav(acc, '') + '</div>';
  }

  /* ==========================================================================
     Notifications & announcements
     ========================================================================== */

  function dateGroupLabel(value) {
    const d = D.parseDate(value);
    if (!d) return '';
    const now = new Date();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (D.isoDate(d) === D.isoDate(now)) return 'Today';
    if (D.isoDate(d) === D.isoDate(yesterday)) return 'Yesterday';
    return D.fmtLongDate(d);
  }

  function previewText(body) {
    const first = String(body || '').split(/\n{2,}/)[0].replace(/\s+/g, ' ').trim();
    return first.length > 150 ? first.slice(0, 147).trimEnd() + '…' : first;
  }

  function noticePill(cat) {
    if (cat === 'Announcement') return 'pill--gold';
    if (cat === 'Application') return 'pill--blue';
    return 'pill--green';
  }

  function noticeRowHtml(n) {
    const unread = !n.read;
    return '<button class="notice-row' + (unread ? ' is-unread' : '') + '" type="button" data-action="open-notif" data-id="' + esc(n.id) + '">' +
      '<span class="notice-row__icon">' + icon(categoryIcon(n.category)) + '</span>' +
      '<span class="notice-row__txt">' +
        '<span class="notice-row__meta">' + esc(n.category || 'Update') + (unread ? ' · New' : '') + '</span>' +
        '<span class="notice-row__title">' + esc(n.title) + '</span>' +
        '<span class="notice-row__preview">' + esc(previewText(n.body)) + '</span>' +
      '</span>' +
      '<span class="notice-row__flag">' + (unread ? '<span class="unread-dot" aria-label="Unread"></span>' : '') + '</span>' +
    '</button>';
  }

  function viewNotifications(acc) {
    const all = visibleNotifications(acc);
    const unread = all.filter(function (n) { return !n.read; });
    if (notifFilter === 'unread' && !unread.length) notifFilter = 'all';
    const list = notifFilter === 'unread' ? unread : all;

    const action = unread.length
      ? '<button class="topbar__action" type="button" data-action="mark-all-read">Mark all read</button>' : '';
    const chips = '<div class="chip-row" role="group" aria-label="Filter notifications">' +
      '<button class="chip' + (notifFilter === 'all' ? ' is-active' : '') + '" type="button" data-action="notif-filter" data-filter="all">All<span class="chip__count">' + all.length + '</span></button>' +
      '<button class="chip' + (notifFilter === 'unread' ? ' is-active' : '') + '" type="button" data-action="notif-filter" data-filter="unread">Unread<span class="chip__count">' + unread.length + '</span></button>' +
    '</div>';

    let content;
    if (!list.length) {
      content = '<div class="card empty"><span class="empty__icon">' + icon('bell') + '</span>' +
        '<h3>You are all caught up</h3><p>New announcements and application updates from the Scholarship Office will appear here.</p></div>';
    } else {
      const groups = [];
      const seen = {};
      list.forEach(function (n) {
        const label = dateGroupLabel(n.date);
        if (!seen[label]) { seen[label] = []; groups.push({ label: label, items: seen[label] }); }
        seen[label].push(n);
      });
      content = groups.map(function (g) {
        return '<section class="notice-group"><h2 class="notice-date">' + esc(g.label) + '</h2>' +
          '<div class="notice-list card">' + g.items.map(noticeRowHtml).join('') + '</div></section>';
      }).join('');
    }

    return '<div class="view">' + statusBar() + topBar({ title: 'Notifications', action: action, bell: false }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' + chips + content +
        '<p class="page-note">Choose which updates you receive in <button class="link" type="button" data-action="go" data-to="/settings">notification settings</button>.</p>' +
      '</div></main>' + bottomNav(acc, acc.role === 'applicant' ? 'notifications' : '') + '</div>';
  }

  function viewNotificationDetail(acc, id) {
    const n = (acc.notifications || []).filter(function (x) { return x.id === id; })[0];
    const isAnnouncement = !!n && n.category === 'Announcement';
    const top = topBar({ title: isAnnouncement ? 'Announcement' : 'Notification', back: '/notifications' });
    if (!n) {
      return '<div class="view">' + statusBar() + top +
        '<main class="app-scroll" id="appScroll"><div class="page">' +
          '<div class="card empty"><span class="empty__icon">' + icon('bell') + '</span><h3>Update not found</h3>' +
          '<p>This notification may have been removed or is no longer available.</p>' +
          '<button class="btn btn--primary" type="button" data-action="go" data-to="/notifications">View all notifications</button></div>' +
        '</div></main>' + bottomNav(acc, acc.role === 'applicant' ? 'notifications' : '') + '</div>';
    }
    if (!n.read) { n.read = true; saveDB(); }
    const paras = String(n.body || '').split(/\n{2,}/).filter(Boolean).map(function (para) {
      return '<p>' + esc(para).replace(/\n/g, '<br>') + '</p>';
    }).join('');

    return '<div class="view">' + statusBar() + top +
      '<main class="app-scroll" id="appScroll"><div class="page notice-detail">' +
        '<div class="notice-detail__card">' +
          '<div class="notice-detail__meta">' + pill(n.category || 'Update', noticePill(n.category)) +
            '<span>' + esc(D.fmtDateTime(n.date)) + '</span></div>' +
          '<h1 class="display notice-detail__title">' + esc(n.title) + '</h1>' +
          '<div class="notice-detail__body">' + paras + '</div>' +
          (n.action ? '<div class="notice-detail__actions"><button class="btn btn--primary" type="button" data-action="notif-action" data-id="' + esc(n.id) + '">' +
            esc(n.action.label) + icon('chevron') + '</button></div>' : '') +
          '<div class="notice-detail__foot">' + icon('shield', 'icon--sm') +
            '<span>From the Municipal Scholarship Office · Municipality of Calumpit, Bulacan</span></div>' +
        '</div>' +
      '</div></main>' + bottomNav(acc, acc.role === 'applicant' ? 'notifications' : '') + '</div>';
  }

  /* ==========================================================================
     Profile, personal information, settings & help
     ========================================================================== */

  function menuRow(attrs, ico, title, sub) {
    return '<button class="menu-row" type="button" ' + attrs + '>' +
      '<span class="menu-row__icon">' + icon(ico) + '</span>' +
      '<span class="menu-row__txt"><strong>' + esc(title) + '</strong><span>' + esc(sub) + '</span></span>' +
      icon('chevron', 'menu-row__chev') + '</button>';
  }

  function viewProfile(acc) {
    const isScholar = acc.role === 'scholar';
    const p = acc.profile || {};
    const n = visibleUnread(acc);
    const idText = isScholar ? acc.scholar.scholarId : (acc.applicantId || '');
    const addr = D.addressLine(p);
    let accountRows = menuRow('data-action="go" data-to="/profile/edit"', 'user', 'Personal information', 'Update contact details and address');
    if (isScholar) {
      accountRows += menuRow('data-action="go" data-to="/scholar"', 'cap', 'Scholarship details', 'Academic record and renewal');
      accountRows += menuRow('data-action="go" data-to="/id"', 'qr', 'Digital scholar ID', 'Open your QR identification');
    } else if (acc.application) {
      const st = D.STATUS[acc.application.status] || { label: 'Application' };
      accountRows += menuRow('data-action="go" data-to="/application"', 'file', 'My application', st.label + ' · view status and remarks');
    }
    accountRows += menuRow('data-action="go" data-to="/notifications"', 'bell', 'Notifications', n ? n + ' unread' : 'No unread updates');
    accountRows += menuRow('data-action="go" data-to="/settings"', 'sliders', 'Notification settings', 'Choose which updates you receive');

    const supportRows = menuRow('data-action="go" data-to="/help"', 'help', 'Help & office', 'Contact details and common questions');
    const settingsBtn = '<button class="icon-btn" type="button" data-action="go" data-to="/settings" aria-label="Settings">' + icon('sliders') + '</button>';

    return '<div class="view">' + statusBar() + topBar({ title: 'Profile', action: settingsBtn }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<section class="profile-card card">' +
          '<span class="avatar avatar--xl avatar--dark">' + esc(D.initials(p)) + '</span>' +
          '<div class="profile-card__txt"><h2>' + esc(D.displayName(p)) + '</h2>' +
            '<p>' + esc(acc.email) + '</p>' +
            '<div class="profile-card__meta">' + (isScholar ? pill('Scholar', 'pill--green') : pill('Applicant', 'pill--blue')) +
              (idText ? '<span>' + esc(idText) + '</span>' : '') + '</div>' +
          '</div>' +
        '</section>' +
        '<div class="section-head"><h2>Contact &amp; address</h2><button class="link" type="button" data-action="go" data-to="/profile/edit">Edit</button></div>' +
        '<div class="card info-list">' +
          infoRow('Mobile', p.mobile ? D.prettyMobile(p.mobile) : 'Not provided') +
          infoRow('Address', addr || 'Not provided') +
          infoRow('Emergency', p.emergencyName ? p.emergencyName + (p.emergencyRelation ? ' (' + p.emergencyRelation + ')' : '') : 'Not provided') +
        '</div>' +
        '<div class="section-head"><h2>Account</h2></div>' +
        '<div class="card menu-card">' + accountRows + '</div>' +
        '<div class="section-head"><h2>Support</h2></div>' +
        '<div class="card menu-card">' + supportRows + '</div>' +
        '<button class="btn btn--ghost profile-signout" type="button" data-action="signout">' + icon('logout', 'icon--sm') + 'Sign out</button>' +
        '<p class="profile-foot">Iskolar · Calumpit Scholarship<br>Version 2.0 · Municipality of Calumpit, Bulacan</p>' +
      '</div></main>' + bottomNav(acc, 'profile') + '</div>';
  }

  function viewProfileEdit(acc) {
    const p = acc.profile;
    const values = ui.profile.values || p;
    const errors = ui.profile.errors || {};
    function pf(id, key, label, opts) {
      return fieldHtml(Object.assign({ id: id, name: key, label: label, value: values[key], error: errors[key] }, opts || {}));
    }
    const top = topBar({ title: 'Personal information', back: '/profile' });

    return '<div class="view">' + statusBar() + top +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<section class="identity-card card">' +
          '<div class="identity-card__head"><h2>Registered identity</h2><span class="pill pill--neutral">' + icon('lock') + 'Locked</span></div>' +
          '<dl>' +
            infoRow('Full name', D.displayName(p)) +
            infoRow('Birthdate', p.birthdate ? D.fmtLongDate(p.birthdate) : 'Not provided') +
            infoRow('Sex', p.sex || 'Not provided') +
            infoRow('Civil status', p.civilStatus || 'Not provided') +
          '</dl>' +
          '<p class="identity-card__note">Your name, birthdate, sex, and civil status cannot be changed here. ' +
            (acc.role === 'applicant' ? 'Update them in your application before submitting, or visit the Scholarship Office.' : 'Visit the Municipal Scholarship Office if a correction is needed.') + '</p>' +
        '</section>' +
        '<form id="profileForm" data-form="profile" novalidate>' +
          '<h3 class="form-subhead">Contact details</h3>' +
          pf('profMobile', 'mobile', 'Mobile number', { type: 'tel', inputmode: 'tel', placeholder: '0917 555 0142', required: true, autocomplete: 'tel' }) +
          pf('profEmail', 'email', 'Email address', { type: 'email', inputmode: 'email', placeholder: 'you@example.com', required: true, autocomplete: 'email', hint: 'You will use this email address to sign in.' }) +
          '<h3 class="form-subhead">Home address</h3>' +
          '<div class="form-row form-row--wide">' +
            pf('profHouse', 'house', 'House no.', { placeholder: '24', optional: true }) +
            pf('profStreet', 'street', 'Street or purok', { placeholder: 'Purok 3, San Jose Road', required: true, autocomplete: 'address-line1' }) +
          '</div>' +
          pf('profBarangay', 'barangay', 'Barangay', { type: 'select', options: D.BARANGAYS, placeholder: 'Select your barangay', required: true }) +
          '<h3 class="form-subhead">Emergency contact</h3>' +
          pf('profEmergencyName', 'emergencyName', 'Contact person', { placeholder: 'Ramon L. Dela Cruz', required: true }) +
          '<div class="form-row">' +
            pf('profEmergencyRelation', 'emergencyRelation', 'Relationship', { type: 'select', options: RELATIONS, placeholder: 'Select', required: true }) +
            pf('profEmergencyMobile', 'emergencyMobile', 'Contact number', { type: 'tel', inputmode: 'tel', placeholder: '0917 555 0108', required: true }) +
          '</div>' +
          '<p class="form-footnote">These changes are saved in this browser only' + (acc.application ? ' and are reflected in your application.' : '.') + '</p>' +
        '</form>' +
      '</div></main>' +
      '<footer class="wizard-foot">' +
        '<button class="btn btn--ghost btn--secondary" type="button" data-action="go" data-to="/profile">Cancel</button>' +
        '<button class="btn btn--primary" type="submit" form="profileForm">Save changes</button>' +
      '</footer>' +
    '</div>';
  }

  function handleProfileSave(form) {
    const acc = currentAccount();
    if (!acc) return;
    const get = function (n) { return String((form.elements[n] && form.elements[n].value) || '').trim(); };
    const vals = {
      mobile: get('mobile'), email: get('email'), house: get('house'), street: get('street'), barangay: get('barangay'),
      emergencyName: get('emergencyName'), emergencyRelation: get('emergencyRelation'), emergencyMobile: get('emergencyMobile')
    };
    const errors = {};
    if (!vals.mobile) errors.mobile = 'Enter your mobile number.';
    else if (!D.validMobile(vals.mobile)) errors.mobile = 'Enter a valid 11-digit mobile number, e.g. 0917 555 0142.';
    if (!vals.email) errors.email = 'Enter your email address.';
    else if (!D.validEmail(vals.email)) errors.email = 'Enter a valid email address.';
    else if (Object.keys(db.accounts).some(function (k) {
      const a = db.accounts[k];
      return a.id !== acc.id && String(a.email || '').toLowerCase() === vals.email.toLowerCase();
    })) errors.email = 'Another account already uses this email address.';
    if (!vals.street) errors.street = 'Enter your street or purok.';
    if (!vals.barangay) errors.barangay = 'Select your barangay.';
    if (!vals.emergencyName) errors.emergencyName = 'Enter an emergency contact person.';
    if (!vals.emergencyRelation) errors.emergencyRelation = 'Select your relationship to the contact.';
    if (!vals.emergencyMobile) errors.emergencyMobile = 'Enter the contact number.';
    else if (!D.validMobile(vals.emergencyMobile)) errors.emergencyMobile = 'Enter a valid 11-digit mobile number.';

    if (Object.keys(errors).length) {
      ui.profile = { values: vals, errors: errors };
      render({ scroll: 'keep' });
      focusFirstError();
      return;
    }

    const now = D.isoNow();
    const clean = {
      mobile: D.prettyMobile(vals.mobile), email: vals.email, house: vals.house, street: vals.street, barangay: vals.barangay,
      emergencyName: vals.emergencyName, emergencyRelation: vals.emergencyRelation, emergencyMobile: D.prettyMobile(vals.emergencyMobile)
    };
    Object.keys(clean).forEach(function (k) { acc.profile[k] = clean[k]; });
    acc.email = vals.email.toLowerCase();
    if (acc.application && acc.application.data) {
      Object.keys(clean).forEach(function (k) { acc.application.data[k] = clean[k]; });
      acc.application.updatedAt = now;
    }
    saveDB();
    ui.profile = { values: null, errors: {} };
    go('/profile');
    showToast('Personal details updated.');
  }

  const NOTIFICATION_PREFS = [
    { key: 'updates', title: 'Application updates', desc: 'Status changes, missing requirements, and decisions.' },
    { key: 'releases', title: 'Release reminders', desc: 'Scheduled financial assistance and claim dates.' },
    { key: 'renewals', title: 'Renewal reminders', desc: 'When the next scholarship renewal opens and closes.' },
    { key: 'announcements', title: 'Municipal announcements', desc: 'Office hours, application deadlines, and program notices.' }
  ];

  function viewSettings(acc) {
    const prefs = acc.prefs || {};
    const rows = NOTIFICATION_PREFS.map(function (p) {
      return '<label class="pref-row"><span class="pref-row__txt"><strong>' + esc(p.title) + '</strong><span>' + esc(p.desc) + '</span></span>' +
        '<span class="switch"><input type="checkbox" role="switch" data-pref="' + p.key + '" aria-label="' + esc(p.title) + '"' + (prefs[p.key] !== false ? ' checked' : '') + '></span></label>';
    }).join('');

    return '<div class="view">' + statusBar() + topBar({ title: 'Settings', back: '/profile' }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<div class="section-head"><h2>Notifications</h2></div>' +
        '<div class="card pref-list">' + rows + '</div>' +
        '<p class="small" style="margin:10px 2px 0">These settings control which updates and reminders appear in the app.</p>' +

        '<div class="section-head"><h2>App data</h2></div>' +
        '<div class="card card--pad">' +
          '<p class="small" style="margin-bottom:13px">Resetting clears locally saved changes on this device and restores the default account records.</p>' +
          '<button class="btn btn--danger btn--md" type="button" data-action="reset-data" style="width:100%">' + icon('refresh', 'icon--sm') + 'Reset app data</button>' +
        '</div>' +

        '<div class="section-head"><h2>About</h2></div>' +
        '<div class="card info-list">' +
          infoRow('Version', '2.0') +
          infoRow('Office', 'Municipal Scholarship Office') +
          infoRow('Municipality', 'Calumpit, Bulacan') +
        '</div>' +
        '<p class="page-note"><button class="link" type="button" data-action="privacy">Read the privacy notice</button></p>' +
      '</div></main></div>';
  }

  function viewHelp(acc) {
    const faqs = [
      { q: 'Who can apply for the scholarship?', a: '<p>Senior high school and college students residing in Calumpit, Bulacan may apply for the Iskolar Calumpit Educational Assistance Program. Check the application form for the academic requirements for your level.</p>' },
      { q: 'What requirements do I need to prepare?', a: '<p>Prepare a PSA Birth Certificate, Certificate of Enrollment, latest Report Card or Transcript, Proof of Income (Certificate of Indigency, ITR, or latest payslip), a 2×2 ID photo, and a Certificate of Good Moral Character.</p>' },
      { q: 'How long does the review take?', a: '<p>After you submit a complete application, the Scholarship Office verifies your documents and the committee evaluates it. You will receive an in-app notification at each change in status. Incomplete applications take longer to process.</p>' },
      { q: 'What happens if a requirement is missing?', a: '<p>Your application is marked <b>Incomplete</b>. Open your application to see which requirement is missing and upload it before the deadline shown in your notification. Once complete, review and resubmit your application.</p>' },
      { q: 'How do I claim financial assistance?', a: '<p>Approved scholars claim their assistance at the Municipal Scholarship Office on the scheduled release date. Open your Scholar QR ID in the app and present it to authorized personnel. Unclaimed assistance may be claimed until the date stated in the release announcement.</p>' },
      { q: 'How do I use my scholar QR ID?', a: '<p>Open <b>ID</b> from the bottom navigation, then tap <b>Enlarge QR</b>. Office personnel scan it to verify your identity and scholar record. Keep your QR code private and share it only with authorized personnel.</p>' },
      { q: 'How do I update my personal information?', a: '<p>Go to <b>Profile</b> → <b>Personal information</b> to update your mobile number, email address, home address, and emergency contact. Your name, birthdate, sex, and civil status are locked — visit the Scholarship Office if a correction is needed.</p>' },
      { q: 'How is my personal information protected?', a: '<p>Your personal information is handled in accordance with the Data Privacy Act of 2012 (RA 10173) and used solely for processing your Iskolar Calumpit scholarship application and assistance records.</p>' }
    ];
    const faqHtml = faqs.map(function (f) {
      return '<details class="faq-item"><summary>' + esc(f.q) + icon('chevron') + '</summary><div class="faq-item__body">' + f.a + '</div></details>';
    }).join('');

    return '<div class="view">' + statusBar() + topBar({ title: 'Help & office', back: '/home' }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<section class="office-card card">' +
          '<div class="office-card__top"><span class="office-card__seal">' + icon('pin') + '</span>' +
            '<div><h2>Municipal Scholarship Office</h2><p>Municipal Hall, Poblacion, Calumpit, Bulacan</p></div></div>' +
          '<div class="office-card__rows">' +
            '<div class="office-row">' + icon('clock') + '<div><b>Office hours</b><span>Monday to Friday · 8:00 AM – 5:00 PM</span></div></div>' +
            '<div class="office-row">' + icon('phone') + '<div><b>Telephone</b><span>(044) 000-0000</span></div></div>' +
            '<div class="office-row">' + icon('mail') + '<div><b>Email</b><span>scholarship@calumpit.gov.ph</span></div></div>' +
          '</div>' +
        '</section>' +
        '<div class="section-head"><h2>Common questions</h2></div>' +
        '<div class="card faq">' + faqHtml + '</div>' +
        '<p class="page-note">Still need help? Visit the Municipal Scholarship Office during office hours.</p>' +
      '</div></main></div>';
  }

  function viewNotFound(acc) {
    return '<div class="view">' + statusBar() + topBar({ title: 'Not found', back: '/home' }) +
      '<main class="app-scroll" id="appScroll"><div class="page">' +
        '<div class="card empty" style="margin-top:6px"><span class="empty__icon">' + icon('alert') + '</span>' +
        '<h3>We could not find that page</h3><p>The link may be out of date. Head back home to continue where you left off.</p>' +
        '<button class="btn btn--primary" type="button" data-action="go" data-to="/home">Go to home' + icon('chevron') + '</button></div>' +
      '</div></main>' + bottomNav(acc, '') + '</div>';
  }

  /* ==========================================================================
     Account & informational sheets
     ========================================================================== */

  function openForgotSheet() {
    openSheet({
      title: 'Forgot password?',
      body: '<p style="margin-bottom:12px">For security reasons, password resets cannot be completed automatically in this portal.</p>' +
        '<p style="margin-bottom:12px">Please visit the Municipal Scholarship Office at the Municipal Hall, Poblacion, Calumpit, Bulacan during office hours (Monday to Friday, 8:00 AM – 5:00 PM) with a valid ID to request an account reset.</p>' +
        '<p class="small" style="margin-top:12px">If you remember your password, close this notice and sign in with your registered email address.</p>',
      foot: '<button class="btn btn--primary" type="button" data-action="close-sheet">Got it</button>'
    });
  }

  function openPrivacySheet() {
    openSheet({
      title: 'Privacy notice',
      body: '<div class="notice-detail__body" style="font-size:13.5px">' +
        '<p>The <b>Iskolar Calumpit Educational Assistance Program</b> of the Municipality of Calumpit, Bulacan processes personal information solely for evaluating scholarship applications, verifying scholar eligibility, and administering educational assistance.</p>' +
        '<p>Information you provide — including your profile details, family and academic background, and submitted requirements — is handled in accordance with the Data Privacy Act of 2012 (RA 10173) and is accessible only to authorized Municipal Scholarship Office personnel.</p>' +
        '<p>For questions regarding your personal data or to request corrections to locked identity fields, please visit the Municipal Scholarship Office during office hours.</p>' +
      '</div>',
      foot: '<button class="btn btn--primary" type="button" data-action="close-sheet">Close</button>'
    });
  }

  function openSignoutSheet() {
    openSheet({
      title: 'Sign out?',
      body: '<p>You will need to sign in again to view your application, scholar ID, and assistance records. Your saved data stays in this browser.</p>',
      foot: '<button class="btn btn--ghost" type="button" data-action="close-sheet">Cancel</button>' +
        '<button class="btn btn--primary" type="button" data-action="signout-confirm">' + icon('logout', 'icon--sm') + 'Sign out</button>'
    });
  }

  function openResetSheet() {
    openSheet({
      title: 'Reset app data?',
      body: '<div class="callout callout--red">' + icon('alert') +
        '<div><strong>This cannot be undone.</strong><p>All locally saved accounts, applications, uploaded requirement records, notifications, and settings on this device will be removed and default records will be restored.</p></div></div>',
      foot: '<button class="btn btn--ghost" type="button" data-action="close-sheet">Cancel</button>' +
        '<button class="btn btn--danger" type="button" data-action="reset-confirm">' + icon('refresh', 'icon--sm') + 'Reset data</button>'
    });
  }

  function resetPrototypeState() {
    wizardErrors = {};
    wizardValues = null;
    wizardReturnToReview = false;
    assistanceFilter = 'all';
    notifFilter = 'all';
    ui.signin = { error: '', field: '', email: '' };
    ui.signup = freshSignupState();
    ui.profile = { values: null, errors: {} };
    ui.pendingSuccess = null;
  }

  /* ==========================================================================
     Event delegation
     ========================================================================== */

  document.addEventListener('click', function (ev) {
    const target = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!target) return;
    const action = target.dataset.action;
    const acc = currentAccount();

    switch (action) {
      case 'go': {
        const to = target.dataset.to || '/home';
        closeSheet(true);
        if (currentPath() === to) render({ scroll: 'top' });
        else go(to);
        break;
      }
      case 'toggle-password': {
        const input = document.getElementById(target.dataset.target || '');
        if (!input) break;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        target.innerHTML = icon(show ? 'eye-off' : 'eye', 'icon--sm');
        target.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        break;
      }
      case 'forgot-password':
        openForgotSheet();
        break;
      case 'privacy':
        openPrivacySheet();
        break;
      case 'start-application': {
        if (!acc) break;
        if (acc.role === 'scholar') { go('/scholar'); break; }
        if (!acc.application) {
          acc.application = createDraft(acc);
          saveDB();
        }
        if (D.canEditApplication(acc.application)) go('/application/apply/1');
        else go('/application');
        break;
      }
      case 'open-notif': {
        const id = target.dataset.id;
        if (id) go('/notifications/' + id);
        break;
      }
      case 'notif-filter':
        notifFilter = target.dataset.filter === 'unread' ? 'unread' : 'all';
        render({ scroll: 'keep' });
        break;
      case 'mark-all-read': {
        if (!acc) break;
        const ids = {};
        visibleNotifications(acc).forEach(function (n) { ids[n.id] = true; });
        (acc.notifications || []).forEach(function (n) { if (ids[n.id]) n.read = true; });
        saveDB();
        render({ scroll: 'keep' });
        showToast('All updates marked as read.');
        break;
      }
      case 'notif-action': {
        if (!acc) break;
        const n = (acc.notifications || []).filter(function (x) { return x.id === target.dataset.id; })[0];
        if (!n || !n.action) break;
        const to = n.action.to || '/home';
        closeSheet(true);
        go(to);
        break;
      }
      case 'fa-filter':
        assistanceFilter = target.dataset.filter || 'all';
        render({ scroll: 'keep' });
        break;
      case 'fa-open':
        openFaSheet(target.dataset.id);
        break;
      case 'doc-sheet':
        openDocSheet(target.dataset.doc, target.dataset.context || 'status');
        break;
      case 'doc-sample':
        handleDocSample(target.dataset.doc, target.dataset.context || 'status');
        break;
      case 'doc-remove':
        handleDocRemove(target.dataset.doc, target.dataset.context || 'wizard');
        break;
      case 'close-sheet':
        closeSheet();
        break;
      case 'open-qr':
        if (acc && acc.scholar) openQrOverlay(acc);
        break;
      case 'close-qr':
        closeQr();
        break;
      case 'copy-scholar-id':
        if (acc && acc.scholar) copyText(acc.scholar.scholarId, 'Scholar ID copied.');
        break;
      case 'wizard-exit':
        wizardExit();
        break;
      case 'wizard-back':
        wizardBack();
        break;
      case 'wizard-goto': {
        const step = parseInt(target.dataset.step, 10);
        if (step >= 1 && step <= 5) wizardGoto(step, target.dataset.fromReview === '1');
        break;
      }
      case 'confirm-submit':
        finalizeWizardSubmission();
        break;
      case 'copy-app-ref':
        if (acc && acc.application) copyText(acc.application.id, 'Reference number copied.');
        break;
      case 'signout':
        openSignoutSheet();
        break;
      case 'signout-confirm':
        closeSheet(true);
        if (db) { db.sessionId = null; saveDB(); }
        resetPrototypeState();
        go('/signin');
        showToast('You have signed out.');
        break;
      case 'reset-data':
        openResetSheet();
        break;
      case 'reset-confirm': {
        closeSheet(true);
        try { localStorage.removeItem(D.DB_KEY); } catch (err) { /* ignore */ }
        db = D.seedDB();
        saveDB();
        resetPrototypeState();
        go('/signin');
        showToast('App data has been reset.');
        break;
      }
      default:
        break;
    }
  });

  document.addEventListener('submit', function (ev) {
    const form = ev.target && ev.target.closest ? ev.target.closest('form[data-form]') : null;
    if (!form) return;
    ev.preventDefault();
    const kind = form.dataset.form;
    if (kind === 'signin') handleSignin(form);
    else if (kind === 'signup') handleSignup(form);
    else if (kind === 'wizard') handleWizardSubmit(form);
    else if (kind === 'profile') handleProfileSave(form);
  });

  document.addEventListener('change', function (ev) {
    const t = ev.target;
    if (!t || !t.matches) return;

    if (t.matches('input[data-pref]')) {
      const acc = currentAccount();
      if (!acc) return;
      acc.prefs = acc.prefs || {};
      const key = t.dataset.pref;
      acc.prefs[key] = !!t.checked;
      saveDB();
      const def = NOTIFICATION_PREFS.filter(function (p) { return p.key === key; })[0];
      showToast((def ? def.title : 'Setting') + (t.checked ? ' turned on.' : ' turned off.'), t.checked ? 'check' : 'info');
      return;
    }

    if (t.matches('input[data-doc-input]')) {
      const file = t.files && t.files[0];
      const doc = t.dataset.doc;
      const ctx = t.dataset.context || 'status';
      t.value = '';
      if (file) handleDocFile(file, doc, ctx);
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' && ev.key !== 'Esc') return;
    if (overlayRoot && overlayRoot.firstElementChild) { closeQr(); return; }
    if (sheetRoot && sheetRoot.firstElementChild) closeSheet();
  });

  /* ==========================================================================
     Splash screen
     ========================================================================== */

  function startSplash() {
    const splash = document.getElementById('splash');
    function reveal() {
      document.body.classList.remove('is-booting');
      document.body.classList.add('is-ready');
      if (!splash) return;
      splash.classList.add('splash--leaving');
      setTimeout(function () {
        if (splash.parentNode) splash.parentNode.removeChild(splash);
      }, 620);
    }
    if (!splash) { reveal(); return; }
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(function () {
      requestAnimationFrame(reveal);
    }, reduce ? 260 : 2150);
  }

  /* ==========================================================================
     Boot
     ========================================================================== */

  db = loadDB();
  window.addEventListener('hashchange', onRoute);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onRoute);
  } else {
    onRoute();
  }
  startSplash();
})();
