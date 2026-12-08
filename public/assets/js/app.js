'use strict';

/* ============================================================
   منطق التطبيق — التوجيه، الصلاحيات، النوافذ، والتحديث الفوري
   ============================================================ */

let deferredInstallPrompt = null;
let ActiveRoute = { name: 'dashboard' };
let presenceTimer = null;

document.addEventListener('DOMContentLoaded', async function () {
  Store.subscribe(function () { paintPresence(); });
  // إظهار حالة التحميل حتى تكتمل تهيئة المتجر
  const app = document.getElementById('app');
  if (app) app.innerHTML = '<div style="text-align:center;padding:40px;color:#6b7a72;font-family:Cairo,sans-serif">جاري تحميل النظام...</div>';
  
  await Store.init();
  bindGlobalEvents();
  handleRoute();
  registerServiceWorker();
});

/* ============================================================
   التوجيه
   ============================================================ */

function parseHashRoute() {
  const parts = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return { name: 'unknown' };
  if ((parts[0] === 'members' || parts[0] === 'member') && parts[1]) return { name: 'member', id: parts[1] };
  if (parts[0] === 'member-report' && parts[1]) return { name: 'memberReport', id: parts[1] };
  if (['dashboard', 'tasks', 'members', 'reports', 'settings', 'profile'].indexOf(parts[0]) > -1) {
    return { name: parts[0] };
  }
  return { name: 'unknown' };
}

function resolveRoute(user) {
  let route = parseHashRoute();
  const fallback = isLeader(user) ? 'dashboard' : 'profile';

  if (isLeader(user)) {
    if (['dashboard', 'tasks', 'members', 'member', 'memberReport', 'reports', 'settings'].indexOf(route.name) === -1) {
      route = { name: fallback };
    }
    if (route.name === 'member' || route.name === 'memberReport') {
      const target = Store.getUserSync(route.id);
      if (!target) route = { name: route.name === 'memberReport' ? 'reports' : 'members' };
    }
  } else {
    if (['profile', 'settings', 'memberReport'].indexOf(route.name) === -1) route = { name: 'profile' };
    if (route.name === 'memberReport' && route.id !== user.id) route = { name: 'profile' };
  }

  let path;
  if (route.name === 'member') path = '#/members/' + route.id;
  else if (route.name === 'memberReport') path = '#/member-report/' + route.id;
  else path = '#/' + route.name;
  if (location.hash !== path) {
    try { history.replaceState(null, '', path); } catch (e) { location.hash = path; }
  }
  return route;
}

function pageTitle(route) {
  const user = Store.currentUser();
  if (route.name === 'member') {
    const target = Store.getUserSync(route.id);
    return target ? target.name : 'ملف العضو';
  }
  const titles = { memberReport: 'تقرير الإنجاز',
    dashboard: 'لوحة القيادة',
    tasks: 'المهام والتكليفات',
    members: 'أعضاء المركز',
    reports: 'التقارير والإحصاءات',
    settings: user && !isLeader(user) ? 'إعدادات حسابي' : 'إعدادات النظام',
    profile: 'ملفي الشخصي'
  };
  return titles[route.name] || 'المركز الإعلامي';
}

async function handleRoute() {
  if (isResetRoute()) { renderResetPassword(); return; }
  const user = Store.currentUser();
  if (!user) { renderLogin(); return; }
  if (user.mustChangePassword && user.role !== 'supervisor') { renderForcedPasswordChange(); return; }
  ActiveRoute = resolveRoute(user);
  await renderShell(user, ActiveRoute);
}

function refreshShellKeepRoute() {
  const user = Store.currentUser();
  if (!user) { renderLogin(); return; }
  ActiveRoute = resolveRoute(user);
  renderShell(user, ActiveRoute);
}

async function refreshShellKeepRouteAsync() {
  const user = Store.currentUser();
  if (!user) { renderLogin(); return; }
  ActiveRoute = resolveRoute(user);
  await renderShell(user, ActiveRoute);
}

async function renderRouteView() {
  const user = Store.currentUser();
  if (!user) { renderLogin(); return; }
  const route = ActiveRoute;
  const view = document.getElementById('view');
  if (!view) return;

  let html = '';
  if (route.name === 'dashboard') html = await viewDashboard(user);
  else if (route.name === 'tasks') html = await viewTasks(user);
  else if (route.name === 'members') html = await viewMembers(user);
  else if (route.name === 'member') {
    const target = Store.getUserSync(route.id);
    if (!target) { try { history.replaceState(null, '', '#/members'); } catch (e) { location.hash = '#/members'; } await renderRouteView(); return; }
    html = await viewProfile(user, target);
  } else if (route.name === 'reports') html = await viewReports();
  else if (route.name === 'memberReport') {
    const target = Store.getUserSync(route.id);
    if (!target) { try { history.replaceState(null, '', '#/reports'); } catch (e) { location.hash = '#/reports'; } await renderRouteView(); return; }
    html = await viewMemberReport(user, target);
  }
  else if (route.name === 'settings') html = await viewSettings(user);
  else if (route.name === 'profile') html = await viewProfile(user, user);
  else html = emptyState('الصفحة غير موجودة', 'عد إلى الصفحة الرئيسية للمتابعة.', 'info');

  view.innerHTML = html;
  paintPresence();
  document.title = pageTitle(route) + ' • ' + (Store.state.settings.centerName || APP_META.name);
}

async function renderShell(user, route) {
  startPresence();
  ActiveRoute = route;
  const settings = Store.state.settings;
  const role = roleInfo(user);
  const notifs = await Store.notificationsFor(user);
  const notifCount = notifs.length;
  const title = pageTitle(route);
  const activeName = route.name === 'member' ? 'members' : route.name;
  const nav = navTemplate(user, activeName);
  const userTasks = await Store.tasksFor(user.id);
  const pending = userTasks.filter(function (t) { return t.status !== 'done'; }).length;

  document.title = title + ' • ' + (settings.centerName || APP_META.name);

  const app = document.getElementById('app');
  app.innerHTML = '<div class="app-shell">' +
    '<div class="drawer-backdrop" id="drawer-backdrop" data-action="close-drawer"></div>' +
    '<aside class="sidebar" id="sidebar" aria-label="القائمة الرئيسية">' +
      '<div class="sidebar-brand">' + logoMark() +
        '<div class="sidebar-brand-text"><strong>' + escapeHtml(settings.centerName || APP_META.name) + '</strong><span>منظومة إدارة التكليفات والإنجاز</span></div>' +
      '</div>' +
      '<nav class="side-nav">' + nav + '</nav>' +
      '<div class="sidebar-foot">' +
        '<div class="sidebar-user">' + avatar(user, 'sm') +
          '<div class="sidebar-user-text"><strong>' + escapeHtml(user.name) + '</strong><span>' + escapeHtml(role.short) + (pending && !isLeader(user) ? ' • ' + fmtNumber(pending) + ' مهمة' : '') + '</span></div>' +
          '<button class="icon-btn" data-action="logout" title="تسجيل الخروج" aria-label="تسجيل الخروج">' + icon('logout', 15) + '</button>' +
        '</div>' +
        '<div class="sidebar-version">الإصدار ' + APP_META.version + ' — MongoDB Atlas</div>' +
      '</div>' +
    '</aside>' +
    '<div class="main-wrap">' +
      '<header class="topbar">' +
        '<button class="icon-btn topbar-toggle" data-action="toggle-sidebar" aria-label="فتح القائمة" aria-controls="sidebar">' + icon('menu', 20) + '</button>' +
        logoTopbar() +
        '<div class="topbar-heading"><h2>' + escapeHtml(title) + '</h2><div class="topbar-crumb"><span>' + escapeHtml(settings.centerName || APP_META.name) + '</span> ' + icon('arrowLeft', 11) + ' <span>' + escapeHtml(title) + '</span></div></div>' +
        '<div class="topbar-actions">' +
          '<span class="topbar-date">' + icon('calendar', 14) + ' ' + fmtDate(todayISO()) + '</span>' +
          '<button class="btn btn-gold btn-sm topbar-assign" data-action="open-assign" title="إضافة مهمة جديدة">' + icon('plus', 16) + '<span class="topbar-assign-text">' + (isLeader(user) ? 'تكليف مهمة' : 'إضافة مهمة') + '</span></button>' +
          '<button class="icon-btn" data-action="open-notifications" aria-label="التنبيهات" title="التنبيهات">' + icon('bell', 19) + (notifCount ? '<span class="notif-dot">' + fmtNumber(notifCount) + '</span>' : '') + '</button>' +
          '<button class="user-button" data-action="open-account-menu" aria-label="قائمة الحساب">' + avatar(user, 'sm') +
            '<span class="user-button-text"><strong>' + escapeHtml(firstName(user.name)) + '</strong><span>' + escapeHtml(role.short) + '</span></span>' +
          '</button>' +
        '</div>' +
      '</header>' +
      '<main id="view" class="content" tabindex="-1"></main>' +
    '</div>' +
    '<button class="fab" data-action="open-assign" aria-label="إضافة مهمة جديدة" title="إضافة مهمة جديدة">' + icon('plus', 22) + '<span>' + (isLeader(user) ? 'تكليف مهمة' : 'إضافة مهمة') + '</span></button>' +
  '</div>';

  await renderRouteView();
}

function navTemplate(user, activeName) {
  const userTasks = Store.tasksFor(user.id);
  const pending = userTasks.filter(function (t) { return t.status !== 'done'; }).length;
  const notifs = Store.notificationsFor(user);
  const alerts = notifs.length;
  let items;

  if (isLeader(user)) {
    items = [
      { name: 'dashboard', label: 'لوحة القيادة', icon: 'dashboard' },
      { name: 'tasks', label: 'المهام والتكليفات', icon: 'tasks', badge: alerts },
      { name: 'members', label: 'أعضاء المركز', icon: 'users' },
      { name: 'reports', label: 'التقارير والإحصاءات', icon: 'print' },
      { name: 'settings', label: 'إعدادات النظام', icon: 'settings' }
    ];
  } else {
    items = [
      { name: 'profile', label: 'ملفي الشخصي', icon: 'user', badge: pending },
      { name: 'settings', label: 'إعدادات حسابي', icon: 'settings' }
    ];
  }

  return '<div class="nav-label">القائمة الرئيسية</div>' + items.map(function (item) {
    return '<a class="nav-link ' + (activeName === item.name ? 'is-active' : '') + '" href="#/' + item.name + '"' + (activeName === item.name ? ' aria-current="page"' : '') + '>' +
      icon(item.icon, 19) + '<span>' + item.label + '</span>' +
      (item.badge ? '<span class="nav-badge">' + fmtNumber(item.badge) + '</span>' : '') +
    '</a>';
  }).join('') +
  (isLeader(user) ? '<div class="nav-label">إدارة سريعة</div>' +
    '<button class="nav-link" data-action="open-assign" style="text-align:start;background:transparent;border:0;width:100%">' + icon('plus', 19) + '<span>تكليف مهمة جديدة</span></button>' : '');
}

/* ============================================================
   تسجيل الدخول والخروج
   ============================================================ */

function renderLogin() {
  closeModal();
  document.getElementById('app').innerHTML = viewLogin();
  const settings = Store.state.settings;
  document.title = 'تسجيل الدخول • ' + (settings.centerName || APP_META.name);
  setTimeout(function () {
    const input = document.getElementById('login-username');
    if (input && !input.value) input.focus();
  }, 60);
}

async function afterLogin(user) {
  const target = isLeader(user) ? 'dashboard' : 'profile';
  try { history.replaceState(null, '', '#/' + target); } catch (e) { location.hash = '#/' + target; }
  await handleRoute();
  showToast('أهلاً بك ' + user.name + ' — تم تسجيل الدخول بنجاح.');
}

function logout() {
  Store.logout();
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
  renderLogin();
  showToast('تم تسجيل الخروج بنجاح.', 'info');
}

/* ============================================================
   الأحداث العامة
   ============================================================ */

function bindGlobalEvents() {
  document.addEventListener('click', async function (e) {
    const backdrop = e.target.closest('.modal-backdrop');
    if (backdrop && e.target === backdrop) { closeModal(); return; }

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const action = actionEl.getAttribute('data-action');
      try {
        await handleAction(action, actionEl, e);
      } catch (err) {
        console.error(err);
        showToast(err.message || 'حدث خطأ غير متوقع.', 'error');
      }
    }

    if (e.target.closest('a[href^="#/"]')) closeDrawer();
  });

  document.addEventListener('submit', async function (e) {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    try {
      await handleForm(form);
    } catch (err) {
      console.error(err);
      showFormError(form, err.message || 'تعذّر إتمام العملية.');
    }
  });

  document.addEventListener('input', function (e) {
    // مؤشر قوة كلمة المرور
    if (e.target && e.target.name === 'next' && (e.target.closest('[data-form=force-password-change]') || e.target.closest('[data-form=admin-force-password]') || e.target.closest('[data-form=reset-password]'))) {
      const box = document.getElementById(e.target.closest('[data-form=force-password-change]') ? 'force-strength' : (e.target.closest('[data-form=admin-force-password]') ? 'admin-pw-strength' : null));
      renderStrengthInto(box, e.target.value);
    }
    const el = e.target.closest('[data-filter]');
    if (!el || el.tagName === 'SELECT') return;
    ViewState.taskFilters[el.getAttribute('data-filter')] = el.value;
    scheduleFilterRender();
  });

  document.addEventListener('change', function (e) {
    const el = e.target.closest('[data-filter]');
    if (!el || el.tagName !== 'SELECT') return;
    ViewState.taskFilters[el.getAttribute('data-filter')] = el.value;
    renderRouteView();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.querySelector('.modal-backdrop')) closeModal();
      closeDrawer();
    }
  });

  window.addEventListener('hashchange', function () {
    closeDrawer();
    handleRoute();
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  window.addEventListener('online', function () { showToast('عاد الاتصال بالإنترنت.', 'info'); });
  window.addEventListener('offline', function () { showToast('انقطع الاتصال — تعذّر تحديث البيانات حتى عودة الشبكة.', 'info'); });
}

const scheduleFilterRender = debounce(function () {
  renderRouteView();
  const input = document.getElementById('task-search');
  if (input) {
    input.focus();
    const len = input.value.length;
    try { input.setSelectionRange(len, len); } catch (e) { /* تجاهل */ }
  }
}, 260);

/* ============================================================
   معالجة الإجراءات
   ============================================================ */

async function handleAction(action, el, event) {
  switch (action) {
    case 'toggle-sidebar':
      document.getElementById('sidebar').classList.toggle('is-open');
      document.getElementById('drawer-backdrop').classList.toggle('is-open');
      break;
    case 'close-drawer':
      closeDrawer();
      break;
    case 'forgot-password':
      openForgotModal();
      break;
    case 'toggle-password': {
      const wrap = el.closest('.field-input');
      const input = wrap ? wrap.querySelector('input') : null;
      if (!input) break;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      el.innerHTML = icon(show ? 'eyeOff' : 'eye', 17);
      el.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
      input.focus();
      break;
    }
    case 'quick-login': {
      const res = await Store.login(el.getAttribute('data-username'), APP_META.demoPassword);
      if (!res.ok) { showToast(res.error, 'error'); return; }
      await afterLogin(res.user);
      break;
    }
    case 'logout':
      logout();
      break;
    case 'open-assign':
      await openAssignModal({ assigneeId: el.getAttribute('data-assignee') || null });
      break;
    case 'edit-task':
      await openAssignModal({ taskId: el.getAttribute('data-task-id') });
      break;
    case 'task-detail':
      openTaskDetail(el.getAttribute('data-task-id'));
      break;
    case 'status-task':
      openStatusModal(el.getAttribute('data-task-id'));
      break;
    case 'delete-task':
      await deleteTaskFlow(el.getAttribute('data-task-id'));
      break;
    case 'report-period':
      ViewState.reportPeriod = el.getAttribute('data-period') || 'all';
      renderRouteView();
      break;
    case 'member-report-period':
      ViewState.memberReportPeriod = el.getAttribute('data-period') || 'all';
      renderRouteView();
      break;
    case 'profile-entity':
      ViewState.profileEntity = el.getAttribute('data-entity') || 'all';
      renderRouteView();
      break;
    case 'profile-status':
      ViewState.profileStatus = el.getAttribute('data-status') || 'all';
      renderRouteView();
      break;
    case 'reset-task-filters':
      resetTaskFilters();
      renderRouteView();
      break;
    case 'open-member':
      openMemberModal(null);
      break;
    case 'edit-member':
      openMemberModal(el.getAttribute('data-member-id'));
      break;
    case 'toggle-member':
      await toggleMemberFlow(el.getAttribute('data-member-id'));
      break;
    case 'admin-force-password':
      openAdminForcePasswordModal(el.getAttribute('data-member-id'));
      break;
    case 'reset-member-password':
      await resetMemberPasswordFlow(el.getAttribute('data-member-id'));
      break;
    case 'upload-logo':
      pickLogoFile();
      break;
    case 'reset-logo':
      await resetLogoFlow();
      break;
    case 'reset-center-name':
      await resetCenterNameFlow();
      break;
    case 'export-json':
      await exportBackup();
      break;
    case 'clear-tasks':
      await clearTasksFlow();
      break;
    case 'reset-data':
      await resetDataFlow();
      break;
    case 'print-report':
      window.print();
      break;
    case 'export-csv':
      exportCSV();
      break;
    case 'install-app':
      installApp();
      break;
    case 'open-notifications':
      openNotifications();
      break;
    case 'open-account-menu':
      openAccountMenu();
      break;
    case 'close-modal':
      closeModal();
      break;
    default:
      console.warn('إجراء غير معروف:', action);
  }
}

/* ============================================================
   النماذج
   ============================================================ */

async function handleForm(form) {
  const type = form.getAttribute('data-form');
  const fd = new FormData(form);

  if (type === 'login') {
    const res = await Store.login(fd.get('username'), fd.get('password'));
    const box = document.getElementById('login-error');
    if (!res.ok) {
      if (box) {
        box.hidden = false;
        box.querySelector('span').textContent = res.error;
      }
      const pass = document.getElementById('login-password');
      if (pass) { pass.value = ''; pass.focus(); }
      return;
    }
    if (box) box.hidden = true;
    await afterLogin(res.user);
    return;
  }

  if (type === 'task') {
    const taskId = form.getAttribute('data-task-id');
    const payload = {
      title: fd.get('title'),
      entity: fd.get('entity'),
      assigneeId: fd.get('assigneeId') || (memberSelfAssign() ? Store.currentUser().id : null),
      priority: fd.get('priority'),
      assignedAt: fd.get('assignedAt'),
      dueDate: fd.get('dueDate'),
      description: fd.get('description'),
      status: fd.get('status') || null
    };
    if (taskId) {
      const task = await Store.updateTask(taskId, payload);
      closeModal();
      await refreshShellKeepRouteAsync();
      showToast('تم حفظ تعديلات المهمة «' + clip(task.title, 40) + '».');
    } else {
      const task = await Store.createTask(payload);
      const assignee = Store.getUserSync(task.assigneeId);
      closeModal();
      await refreshShellKeepRouteAsync();
      showToast('تم توجيه المهمة «' + clip(task.title, 40) + '» إلى ' + (assignee ? assignee.name : 'العضو') + '.');
    }
    return;
  }

  if (type === 'status') {
    const taskId = form.getAttribute('data-task-id');
    const status = fd.get('status');
    const task = await Store.updateStatus(taskId, status, fd.get('note'), fd.get('link'));
    const assignee = Store.getUserSync(task.assigneeId);
    const userTasks = await Store.tasksFor(task.assigneeId);
    const stats = Store.summarize(userTasks);
    closeModal();
    await refreshShellKeepRouteAsync();
    if (status === 'done') {
      showToast('تم إنجاز المهمة. نسبة إنجاز ' + (assignee ? assignee.name : 'العضو') + ' أصبحت ' + fmtPercent(stats.percent) + '.');
    } else {
      showToast('تم تحديث حالة المهمة إلى «' + STATUS[status].label + '».', 'info');
    }
    return;
  }

  if (type === 'member') {
    const memberId = form.getAttribute('data-member-id');
    const payload = {
      name: fd.get('name'),
      username: fd.get('username'),
      specialty: fd.get('specialty') || null,
      title: fd.get('title') || undefined,
      email: (fd.get('email') === '' ? null : (fd.get('email') || undefined)),
      password: fd.get('password'),
      active: fd.get('active') === 'on',
      role: fd.get('role') || undefined
    };
    if (memberId) {
      await Store.updateMember(memberId, payload);
      closeModal();
      await refreshShellKeepRouteAsync();
      showToast('تم تحديث بيانات العضو بنجاح.');
    } else {
      const member = await Store.addMember(payload);
      closeModal();
      await refreshShellKeepRouteAsync();
      showToast('تمت إضافة العضو ' + member.name + ' بنجاح. يمكنه الدخول باسم المستخدم ' + member.username + '.');
    }
    return;
  }

  if (type === 'forgot-password') {
    const r = await Store.forgotPassword(fd.get('identifier') || '');
    showToast((r && r.message) || 'إن وُجد حساب مطابق، أُرسل رابط إعادة التعيين.', 'info');
    closeModal();
    return;
  }

  if (type === 'reset-password') {
    const newPassword = String(fd.get('next') || '');
    if (newPassword !== String(fd.get('confirm') || '')) throw new Error('كلمتا المرور الجديدتان غير متطابقتين.');
    const r = await Store.resetPassword(fd.get('token') || resetTokenFromHash(), newPassword);
    showToast((r && r.message) || 'تم تغيير كلمة المرور.', 'success');
    try { history.replaceState(null, '', '#/'); } catch (e) { location.hash = '#/'; }
    renderLogin();
    return;
  }

  if (type === 'force-password-change') {
    const newPassword = String(fd.get('next') || '');
    if (newPassword !== String(fd.get('confirm') || '')) throw new Error('كلمتا المرور الجديدتان غير متطابقتين.');
    if (newPassword.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
    await Store.forcePasswordChange(newPassword);
    showToast('تم تغيير كلمة المرور.', 'success');
    await handleRoute();
    return;
  }

  if (type === 'admin-force-password') {
    const memberId = form.getAttribute('data-member-id');
    const member = Store.getUserSync(memberId);
    if (!member) throw new Error('المستخدم غير موجود.');
    if (member.role === 'supervisor') throw new Error('لا يمكن تغيير كلمة مرور المشرف.');
    const viewer = Store.currentUser();
    if (viewer && memberId === viewer.id) throw new Error('استخدم المسار العادي.');
    const newPassword = String(fd.get('next') || '');
    if (newPassword !== String(fd.get('confirm') || '')) throw new Error('كلمتا المرور غير متطابقتين.');
    if (newPassword.length < 6) throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
    if (!window.confirm('سيُسجَّل المستخدم خروجه من كل أجهزته، ويُطالب بتغيير كلمة المرور عند أول دخول. لا يُرسَل أي إشعار له. المتابعة؟')) return;
    await Store.adminForcePassword(memberId, newPassword);
    closeModal();
    await refreshShellKeepRouteAsync();
    showToast('تم تغيير كلمة المرور وإنهاء جلسات المستخدم.', 'success');
    return;
  }

  if (type === 'password') {
    const user = Store.currentUser();
    if (!user) throw new Error('انتهت الجلسة.');
    const next = String(fd.get('next') || '');
    if (next !== String(fd.get('confirm') || '')) throw new Error('كلمتا المرور الجديدتان غير متطابقتين.');
    await Store.changePassword(user.id, fd.get('current'), next);
    form.reset();
    showToast('تم تغيير كلمة المرور بنجاح.');
    return;
  }

  if (type === 'identity') {
    const name = String(fd.get('centerName') || '').trim();
    await Store.changeCenterName(name);
    await refreshShellKeepRouteAsync();
    showToast('تم تحديث اسم المركز في الواجهة.');
    return;
  }
}

function showFormError(form, message) {
  let box = form.querySelector('[data-form-error]');
  if (!box) {
    box = document.createElement('div');
    box.className = 'auth-error';
    box.setAttribute('data-form-error', '');
    box.innerHTML = icon('alert', 16) + '<span></span>';
    form.prepend(box);
  }
  box.hidden = false;
  box.querySelector('span').textContent = message;
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* ============================================================
   النوافذ المنبثقة
   ============================================================ */

let lastFocusedElement = null;

function openModal(opts) {
  const root = document.getElementById('modal-root');
  lastFocusedElement = document.activeElement;
  root.innerHTML = '<div class="modal-backdrop">' +
    '<div class="modal ' + (opts.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-head">' +
        '<div class="modal-title-wrap"><h2 id="modal-title">' + escapeHtml(opts.title) + '</h2>' +
        (opts.subtitle ? '<p>' + escapeHtml(opts.subtitle) + '</p>' : '') + '</div>' +
        '<button class="modal-close" type="button" data-action="close-modal" aria-label="إغلاق النافذة">' + icon('close', 16) + '</button>' +
      '</div>' +
      opts.content +
    '</div>' +
  '</div>';
  document.body.style.overflow = 'hidden';
  setTimeout(function () {
    const target = root.querySelector('[autofocus], input:not([type="hidden"]), select, textarea, .modal-close');
    if (target) target.focus();
  }, 40);
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = '';
  document.body.style.overflow = '';
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    try { lastFocusedElement.focus(); } catch (e) { /* تجاهل */ }
  }
  lastFocusedElement = null;
}

function closeDrawer() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('drawer-backdrop');
  if (sidebar) sidebar.classList.remove('is-open');
  if (backdrop) backdrop.classList.remove('is-open');
}

/* ---------- تكليف / تعديل مهمة ---------- */

function memberSelfAssign() {
  const user = Store.currentUser();
  return !!user && !isLeader(user);
}

function memberOptions(selectedId, includeInactiveId) {
  const list = Store.members();
  if (includeInactiveId) {
    const extra = Store.getUserSync(includeInactiveId);
    if (extra && !list.some(function (m) { return m.id === extra.id; })) list.push(extra);
  }
  return list.map(function (m) {
    const sp = getSpecialty(m.specialty);
    return '<option value="' + m.id + '" ' + (selectedId === m.id ? 'selected' : '') + '>' +
      escapeHtml(m.name) + (sp ? ' — ' + escapeHtml(sp.name) : '') + (m.active ? '' : ' (موقوف)') + '</option>';
  }).join('');
}

async function openAssignModal(opts) {
  const user = Store.currentUser();
  const options = opts || {};
  const memberSelf = !options.taskId && !isLeader(user);

  if (!user) { showToast('انتهت الجلسة، يرجى تسجيل الدخول مجدداً.', 'error'); return; }
  // تعديل المهمة لمشرف التقنية فقط
  if (options.taskId && !isSupervisor(user)) { showToast('تعديل المهمة لمشرف التقنية فقط.', 'error'); return; }
  const task = options.taskId ? Store.getTask(options.taskId) : null;
  if (options.taskId && !task) { showToast('المهمة غير موجودة.', 'error'); return; }

  const entityList = Store.entities().length ? Store.entities() : ENTITIES;
  const selectedAssignee = task ? task.assigneeId : (memberSelf ? user.id : (options.assigneeId || (Store.members()[0] || {}).id));
  const selectedEntity = task ? task.entity : (options.entity || entityList[0].id);
  const issuer = task ? Store.getUserSync(task.assignedById) : user;
  const defaultAssignedAt = task ? task.assignedAt : todayISO();
  const defaultDueDate = task ? task.dueDate : addDaysISO(7);

  const entityOpts = entityList.map(function (e) {
    return '<option value="' + e.id + '" ' + (selectedEntity === e.id ? 'selected' : '') + '>' + escapeHtml(e.name) + '</option>';
  }).join('');
  const priorityOpts = Object.keys(PRIORITIES).map(function (k) {
    return '<option value="' + k + '" ' + (task && task.priority === k ? 'selected' : (!task && k === 'high' ? 'selected' : '')) + '>' + PRIORITIES[k].label + '</option>';
  }).join('');
  const statusOpts = task ? Object.keys(STATUS).filter(function (k) { return k !== 'overdue'; }).map(function (k) {
    return '<option value="' + k + '" ' + (task.status === k ? 'selected' : '') + '>' + STATUS[k].label + '</option>';
  }).join('') : '';

  // حقل المسؤول: مخفي للعضو نفسه، أو غير متاح للتعديل إلا لمشرف التقنية
  const assigneeField = memberSelf
    ? '<input type="hidden" name="assigneeId" value="' + escapeHtml(user.id) + '">' +
      '<div class="field"><label>المسؤول عن المهمة</label><div class="identity-note" style="padding:10px 12px">' + icon('user', 15) + ' <span>' + escapeHtml(user.name) + ' (أنت)</span></div></div>'
    : '<div class="field"><label for="task-assignee">العضو المكلف <span class="req">*</span></label><select id="task-assignee" name="assigneeId" required>' + memberOptions(selectedAssignee, task ? task.assigneeId : null) + '</select></div>';

  const body = '<form class="modal-form" data-form="task" data-task-id="' + (task ? task.id : '') + '">' +
    '<div class="modal-body">' +
      '<div class="auth-error" data-form-error hidden>' + icon('alert', 16) + '<span></span></div>' +
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="task-title">عنوان المهمة <span class="req">*</span></label><input id="task-title" name="title" type="text" required maxlength="160" placeholder="مثال: تغطية ندوة «الوسطية في الخطاب الدعوي»" value="' + escapeHtml(task ? task.title : '') + '"></div>' +
        '<div class="field"><label for="task-entity">الجهة الطالبة <span class="req">*</span></label><select id="task-entity" name="entity" required>' + entityOpts + '</select></div>' +
        assigneeField +
        '<div class="field"><label for="task-priority">الأولوية</label><select id="task-priority" name="priority">' + priorityOpts + '</select></div>' +
        (task ? '<div class="field"><label for="task-status">حالة المهمة</label><select id="task-status" name="status">' + statusOpts + '</select></div>' : '') +
        '<div class="field"><label for="task-assigned">تاريخ التكليف</label><input id="task-assigned" name="assignedAt" type="date" value="' + escapeHtml(defaultAssignedAt) + '" required></div>' +
        '<div class="field"><label for="task-due">الموعد النهائي <span class="req">*</span></label><input id="task-due" name="dueDate" type="date" value="' + escapeHtml(defaultDueDate) + '" required></div>' +
        '<div class="field span-2"><label for="task-description">وصف المهمة والمتطلبات</label><textarea id="task-description" name="description" rows="3" maxlength="900" placeholder="اكتب تفاصيل المهمة والمخرجات المطلوبة…">' + escapeHtml(task ? task.description : '') + '</textarea></div>' +
        '<div class="form-section-label">' + icon('shield', 14) + ' بيانات التكليف</div>' +
        '<div class="identity-note span-2">' + icon('info', 15) +
          '<span>التكليف صادر من <strong>' + escapeHtml(issuer ? issuer.name : user.name) + '</strong> — ' + escapeHtml(issuer ? roleInfo(issuer).label : roleInfo(user).label) + '. ستظهر المهمة للعضو في خانة الإشعارات، وتُضاف إنجازاتها له وللتقرير الإجمالي، ولا يجوز حذفها إلا عن طريق مشرف التقنية.</span>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="modal-foot">' +
      '<button class="btn btn-gold" type="submit">' + icon(task ? 'check' : 'arrowLeft', 16) + (task ? ' حفظ التعديلات' : (memberSelf ? ' إضافة المهمة' : ' توجيه المهمة')) + '</button>' +
      '<button class="btn btn-ghost" type="button" data-action="close-modal">إلغاء</button>' +
    '</div>' +
  '</form>';

  openModal({
    title: task ? 'تعديل المهمة' : (memberSelf ? 'إضافة مهمة جديدة' : 'تكليف مهمة جديدة'),
    subtitle: task ? 'حدّث بيانات المهمة أو أعد توجيهها إلى عضو آخر.' : (memberSelf ? 'أضف مهمة أنجزتها أو ستُنجز؛ تُضاف لإنجازك وللتقرير الإجمالي ولا يجوز حذفها إلا من مشرف التقنية.' : 'وجّه المهمة مباشرة إلى أحد أعضاء المركز مع تحديد الجهة والأولوية والموعد.'),
    content: body,
    size: ''
  });
}
/* ---------- تحديث حالة المهمة ---------- */

function openStatusModal(taskId) {
  const user = Store.currentUser();
  const task = Store.getTask(taskId);
  if (!task) { showToast('المهمة غير موجودة.', 'error'); return; }
  if (!isSupervisor(user) && task.assigneeId !== user.id) { showToast('لا تملك صلاحية تحديث هذه المهمة.', 'error'); return; }
  const latestLink = latestUpdate(task, function (u) { return !!u.link; });
  const statusOptions = ['new', 'inprogress', 'done'].map(function (k) {
    return '<div class="status-option"><input type="radio" id="status-' + k + '" name="status" value="' + k + '" ' + (task.status === k ? 'checked' : '') + '><label for="status-' + k + '">' + icon(STATUS[k].icon, 16) + ' ' + STATUS[k].label + '</label></div>';
  }).join('');

  const body = '<form class="modal-form" data-form="status" data-task-id="' + task.id + '">' +
    '<div class="modal-body">' +
      '<div class="auth-error" data-form-error hidden>' + icon('alert', 16) + '<span></span></div>' +
      '<div class="detail-desc" style="margin-bottom:14px"><strong style="color:var(--emerald-900)">' + escapeHtml(task.title) + '</strong><div class="muted" style="font-size:10px;margin-top:3px">' + escapeHtml((getEntity(task.entity) || {}).name || '') + ' • الموعد النهائي ' + fmtDate(task.dueDate) + '</div></div>' +
      '<div class="field"><label>حالة المهمة <span class="req">*</span></label><div class="status-options">' + statusOptions + '</div></div>' +
      '<div class="field" style="margin-top:14px"><label for="status-note">ملاحظات الإنجاز</label><textarea id="status-note" name="note" rows="3" maxlength="1200" placeholder="صف ما تم إنجازه، أو سبب التأخير، أو أي ملاحظات للقيادة…"></textarea><div class="form-hint">تُضاف الملاحظة إلى سجل المهمة ويراها العضو والقيادة.</div></div>' +
      '<div class="field"><label for="status-link">رابط الملفات المنجزة</label><input id="status-link" name="link" type="url" inputmode="url" placeholder="https://drive.google.com/…" value="' + escapeHtml(latestLink ? latestLink.link : '') + '" dir="ltr"><div class="form-hint">رابط اختياري لمجلد أو ملف الإنجاز (Drive، OneDrive، إلخ).</div></div>' +
      '<div class="identity-note" style="margin-top:14px">' + icon('target', 15) + '<span>عند اختيار «مكتملة» يُحتسب الإنجاز فوراً في مؤشر العضو ولوحة القيادة، ويُسجَّل تاريخ الإنجاز تلقائياً.</span></div>' +
    '</div>' +
    '<div class="modal-foot">' +
      '<button class="btn btn-gold" type="submit">' + icon('check', 16) + ' حفظ التحديث</button>' +
      '<button class="btn btn-ghost" type="button" data-action="close-modal">إلغاء</button>' +
    '</div>' +
  '</form>';

  openModal({
    title: 'تحديث حالة المهمة',
    subtitle: 'سجّل تقدم العمل وأرفق ملاحظات الإنجاز أو رابط الملفات.',
    content: body
  });
}

/* ---------- تفاصيل المهمة ---------- */

function openTaskDetail(taskId) {
  const user = Store.currentUser();
  const task = Store.getTask(taskId);
  if (!task) { showToast('المهمة غير موجودة.', 'error'); return; }
  const own = task.assigneeId === user.id;
  if (!isLeader(user) && !own) { showToast('لا تملك صلاحية عرض هذه المهمة.', 'error'); return; }
  const assignee = Store.getUserSync(task.assigneeId);
  const issuer = Store.getUserSync(task.assignedById);
  const entity = getEntity(task.entity);
  const updates = (task.updates || []).slice().reverse();
  const links = [];
  (task.updates || []).forEach(function (u) {
    if (u.link && u.link !== '#' && links.indexOf(u.link) === -1) links.push(u.link);
  });

  const updateTimeline = updates.length ? '<div class="update-timeline">' + updates.map(function (u) {
    const actor = Store.getUserSync(u.by);
    const st = STATUS[u.status] || STATUS.new;
    return '<div class="update-item">' +
      '<span class="update-icon status-' + st.id + '">' + icon(st.icon, 14) + '</span>' +
      '<div class="update-body"><div class="update-title">' + escapeHtml(actor ? actor.name : '—') + ' <span>— ' + st.label + '</span></div>' +
      '<div class="update-meta">' + fmtDateTime(u.at) + '</div>' +
      (u.note ? '<div class="update-note">' + escapeHtml(u.note) + '</div>' : '') +
      (u.link ? '<a class="update-link" href="' + safeUrl(u.link) + '" target="_blank" rel="noopener noreferrer">' + icon('link', 12) + ' ' + escapeHtml(formatFileLink(u.link)) + '</a>' : '') +
      '</div></div>';
  }).join('') + '</div>' : '<div class="empty-state" style="padding:18px"><p>لم تُسجَّل تحديثات على هذه المهمة بعد.</p></div>';

  const body = '<div class="modal-body">' +
    '<div class="row gap-1 wrap" style="margin-bottom:10px">' + statusBadge(task.status, task) + priorityBadge(task.priority) + overdueBadge(task) + (entity ? '<span class="entity-badge tone-' + entity.tone + '">' + icon(entity.icon, 13) + ' ' + escapeHtml(entity.name) + '</span>' : '') + '</div>' +
    '<h3 style="font-size:18px;color:var(--emerald-950);margin-bottom:14px;line-height:1.65">' + escapeHtml(task.title) + '</h3>' +
    '<div class="detail-grid">' +
      '<div class="detail-item"><div class="k">العضو المكلف</div><div class="v">' + (assignee ? avatar(assignee, 'xs') + ' ' + escapeHtml(assignee.name) : '—') + '</div></div>' +
      '<div class="detail-item"><div class="k">التخصص</div><div class="v">' + escapeHtml(assignee && getSpecialty(assignee.specialty) ? getSpecialty(assignee.specialty).name : '—') + '</div></div>' +
      '<div class="detail-item"><div class="k">التكليف صادر من</div><div class="v">' + escapeHtml(issuer ? issuer.name : '—') + ' <span class="muted" style="font-weight:500">(' + escapeHtml(issuer ? roleInfo(issuer).short : '') + ')</span></div></div>' +
      '<div class="detail-item"><div class="k">الموعد النهائي</div><div class="v" style="' + (isOverdue(task) ? 'color:var(--danger)' : '') + '">' + fmtDate(task.dueDate) + (isOverdue(task) ? ' — ' + dueLabel(task.dueDate) : '') + '</div></div>' +
      '<div class="detail-item"><div class="k">تاريخ التكليف</div><div class="v">' + fmtDate(task.assignedAt) + '</div></div>' +
      '<div class="detail-item"><div class="k">تاريخ الإنجاز</div><div class="v">' + (task.completedAt ? fmtDate(task.completedAt, 'dateTime') : '—') + '</div></div>' +
      '<div class="detail-item wide"><div class="k">وصف المهمة</div><div class="detail-desc" style="margin-top:4px">' + (task.description ? escapeHtml(task.description) : 'لا يوجد وصف إضافي.') + '</div></div>' +
      (links.length ? '<div class="detail-item wide"><div class="k">روابط الملفات المنجزة</div><div class="v" style="margin-top:4px">' + links.map(function (l) {
        return '<a class="task-file" href="' + safeUrl(l) + '" target="_blank" rel="noopener noreferrer">' + icon('link', 13) + ' ' + escapeHtml(formatFileLink(l)) + '</a>';
      }).join('') + '</div></div>' : '') +
    '</div>' +
    '<div class="form-section-label" style="display:flex">' + icon('refresh', 14) + ' سجل التحديثات والإنجاز</div>' +
    updateTimeline +
  '</div>' +
  '<div class="modal-foot">' +
    (isLeader(user) || own ? '<button class="btn btn-gold" data-action="status-task" data-task-id="' + task.id + '">' + icon('edit', 15) + ' تحديث الحالة</button>' : '') +
    (isSupervisor(user) ? '<button class="btn btn-outline" data-action="edit-task" data-task-id="' + task.id + '">' + icon('settings', 15) + ' تعديل المهمة</button>' : '') +
    '<button class="btn btn-ghost" data-action="close-modal">إغلاق</button>' +
    '<span class="spacer"></span>' +
    (isSupervisor(user) ? '<button class="btn btn-soft-danger btn-sm" data-action="delete-task" data-task-id="' + task.id + '">' + icon('trash', 14) + ' حذف</button>' : '') +
  '</div>';

  openModal({
    title: 'تفاصيل المهمة',
    subtitle: 'المعلومات الكاملة وسجل التحديثات.',
    content: body,
    size: 'modal-lg'
  });
}

/* ---------- إضافة / تعديل عضو ---------- */

function openMemberModal(memberId) {
  const user = Store.currentUser();
  if (!isSupervisor(user)) { showToast('لا تملك صلاحية إدارة الأعضاء.', 'error'); return; }
  const member = memberId ? Store.getUserSync(memberId) : null;
  if (memberId && !member) { showToast('العضو غير موجود.', 'error'); return; }
  const specialtyOpts = '<option value="">— بدون تخصص —</option>' + Object.keys(SPECIALTIES).map(function (k) {
    return '<option value="' + k + '" ' + (member && member.specialty === k ? 'selected' : '') + '>' + SPECIALTIES[k].name + '</option>';
  }).join('');
  const isLeadership = !!member && member.role && member.role !== 'member';
  const currentRole = member ? member.role : 'member';
  const ROLE_IDS = ['member', 'secretary', 'director', 'supervisor'];
  const roleOpts = ROLE_IDS.map(function (r) {
    const label = (typeof roleInfo === 'function' ? roleInfo({ role: r }).label : r);
    return '<option value="' + r + '" ' + (currentRole === r ? 'selected' : '') + '>' + escapeHtml(label) + '</option>';
  }).join('');

  const body = '<form class="modal-form" data-form="member" data-member-id="' + (member ? member.id : '') + '">' +
    '<div class="modal-body">' +
      '<div class="auth-error" data-form-error hidden>' + icon('alert', 16) + '<span></span></div>' +
      '<div class="form-grid">' +
        '<div class="field span-2"><label for="member-name">الاسم <span class="req">*</span></label><input id="member-name" name="name" type="text" required maxlength="80" placeholder="الاسم الكامل" value="' + escapeHtml(member ? member.name : '') + '"></div>' +
        '<div class="field"><label for="member-username">اسم المستخدم <span class="req">*</span></label><input id="member-username" name="username" type="text" required pattern="[a-z0-9._\\-]{3,24}" dir="ltr" placeholder="username" value="' + escapeHtml(member ? member.username : '') + '"><div class="form-hint">حروف لاتينية صغيرة وأرقام فقط.</div></div>' +
        '<div class="field"><label for="member-email">البريد الإلكتروني</label><input id="member-email" name="email" type="email" maxlength="254" dir="ltr" placeholder="name@example.com" value="' + escapeHtml(member ? member.email : '') + '"><div class="form-hint">يُربط بالحساب ويُستخدم لـ «نسيت كلمة المرور».</div></div>' +
        '<div class="field"><label for="member-title">الصفة / المسمى الوظيفي</label><input id="member-title" name="title" type="text" maxlength="120" placeholder="مثال: مدير المركز الإعلامي" value="' + escapeHtml(member ? member.title : '') + '"></div>' +
        '<div class="field"><label for="member-specialty">التخصص</label><select id="member-specialty" name="specialty">' + specialtyOpts + '</select></div>' +
        (member ? '<div class="field"><label for="member-role">الصلاحية / الدور</label><select id="member-role" name="role">' + roleOpts + '</select><div class="form-hint">مشرف التقنية وحده يغيّر الصلاحيات. الترقية/التخفيض تسري فوراً.</div></div>' : '') +
        '<div class="field"><label for="member-password">' + (member ? 'كلمة مرور جديدة (اختياري)' : 'كلمة المرور <span class="req">*</span>') + '</label><input id="member-password" name="password" type="password" autocomplete="new-password" ' + (member ? '' : 'required') + ' minlength="6" placeholder="٦ أحرف على الأقل"><div class="form-hint">' + (member ? 'اتركها فارغة للإبقاء على كلمة المرور الحالية.' : 'كلمة مرور أولية للحساب.') + '</div></div>' +
        (member ? '<div class="field" style="justify-content:center"><label>حالة الحساب</label><label style="display:flex;align-items:center;gap:8px;font-weight:600;padding-top:10px"><input type="checkbox" name="active" ' + (member.active ? 'checked' : '') + ' style="width:18px;min-height:18px;accent-color:var(--emerald-700)"> حساب نشط</label></div>' : '') +
        '<div class="identity-note span-2">' + icon('shield', 15) + '<span>بصفتك مشرف التقنية، تملك صلاحية تعديل الملف الشخصي لأي مستخدم (اسم، مستخدم، صفة، تخصص، صلاحية، حالة، كلمة مرور).</span></div>' +
      '</div>' +
    '</div>' +
    '<div class="modal-foot">' +
      '<button class="btn btn-gold" type="submit">' + icon('check', 16) + (member ? ' حفظ التعديلات' : ' إضافة') + '</button>' +
      '<button class="btn btn-ghost" type="button" data-action="close-modal">إلغاء</button>' +
    '</div>' +
  '</form>';

  openModal({
    title: member ? 'تعديل الملف الشخصي' : 'إضافة مستخدم جديد',
    subtitle: member ? 'حدّث البيانات أو كلمة المرور أو الصلاحية.' : 'أنشئ حساباً شخصياً.',
    content: body
  });
}/* ---------- التنبيهات وقائمة الحساب ---------- */

async function openNotifications() {
  const user = Store.currentUser();
  const items = await Store.notificationsFor(user);
  const content = '<div class="modal-body" style="padding-top:10px">' +
    (items.length ? '<div class="attention-list" style="margin:0 -26px">' + items.map(function (task) {
      const assignee = Store.getUserSync(task.assigneeId);
      const entity = getEntity(task.entity);
      return '<button class="attention-item" data-action="task-detail" data-task-id="' + task.id + '">' +
        '<span class="attention-dot ' + (isOverdue(task) ? '' : 'soon') + '"></span>' +
        '<span class="attention-body"><span class="attention-title">' + escapeHtml(task.title) + '</span>' +
        '<span class="attention-meta"><span>' + escapeHtml(assignee ? assignee.name : '') + '</span><span class="sep"></span><span>' + escapeHtml(entity ? entity.short : '') + '</span><span class="sep"></span>' + statusBadge(task.status, task) + '</span></span>' +
        '<span class="attention-due">' + (isOverdue(task) ? dueLabel(task.dueDate) : fmtDate(task.dueDate, 'short')) + '</span>' +
      '</button>';
    }).join('') + '</div>' : emptyState('لا توجد تنبيهات', 'كل المهام ضمن مواعيدها، لا توجد مهام متأخرة أو عاجلة.', 'checkCircle')) +
  '</div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">إغلاق</button></div>';

  openModal({
    title: 'التنبيهات والمهام العاجلة',
    subtitle: items.length ? fmtNumber(items.length) + ' مهمة تحتاج انتباهك' : 'لا توجد تنبيهات حالياً',
    content: content,
    size: 'modal-sm'
  });
}

function openAccountMenu() {
  const user = Store.currentUser();
  if (!user) return;
  const role = roleInfo(user);
  const content = '<div class="modal-body">' +
    '<div class="row gap-2" style="margin-bottom:16px">' + avatar(user, 'lg') +
      '<div><strong style="font-size:15px">' + escapeHtml(user.name) + '</strong><div class="muted" style="font-size:11px">' + escapeHtml(role.label) + '</div><div class="muted" style="font-size:10px;direction:ltr;text-align:right">@' + escapeHtml(user.username) + '</div></div>' +
    '</div>' +
    '<div class="backup-actions">' +
      (isMember(user) ? '<a class="backup-action" href="#/profile" data-action="close-modal">' + icon('user', 17) + '<span><strong>ملفي الشخصي</strong><span>المهام ومؤشر الإنجاز</span></span></a>' : '') +
      '<a class="backup-action" href="#/settings" data-action="close-modal">' + icon('settings', 17) + '<span><strong>إعدادات الحساب</strong><span>كلمة المرور والتطبيق</span></span></a>' +
      '<button class="backup-action" data-action="install-app">' + icon('download', 17) + '<span><strong>تثبيت التطبيق</strong><span>على الهاتف أو الكمبيوتر</span></span></button>' +
      '<button class="backup-action" data-action="logout">' + icon('logout', 17) + '<span><strong>تسجيل الخروج</strong><span>إنهاء الجلسة الحالية</span></span></button>' +
    '</div>' +
  '</div>';

  openModal({ title: 'قائمة الحساب', content: content, size: 'modal-sm' });
}

/* ============================================================
   إدارة المهام والأعضاء والبيانات
   ============================================================ */

async function deleteTaskFlow(taskId) {
  const user = Store.currentUser();
  if (!isSupervisor(user)) { showToast('لا تملك صلاحية حذف المهام. الحذف لمشرف التقنية فقط.', 'error'); return; }
  const task = Store.getTask(taskId);
  if (!task) return;
  if (!window.confirm('هل أنت متأكد من حذف المهمة «' + task.title + '»؟ لا يمكن التراجع عن هذا الإجراء.')) return;
  await Store.deleteTask(taskId);
  closeModal();
  await refreshShellKeepRouteAsync();
  showToast('تم حذف المهمة.', 'info');
}

async function toggleMemberFlow(memberId) {
  const member = Store.getUserSync(memberId);
  if (!member) return;
  const wasActive = member.active;
  const message = wasActive
    ? 'هل تريد إيقاف حساب «' + member.name + '»؟ لن يتمكن من تسجيل الدخول حتى إعادة تنشيطه.'
    : 'هل تريد إعادة تنشيط حساب «' + member.name + '»؟';
  if (!window.confirm(message)) return;
  const result = await Store.toggleMember(memberId);
  await refreshShellKeepRouteAsync();
  showToast(result && result.active ? 'تم تنشيط الحساب.' : 'تم إيقاف الحساب.', 'info');
}

async function resetMemberPasswordFlow(memberId) {
  const member = Store.getUserSync(memberId);
  if (!member) return;
  if (!window.confirm('هل تريد إعادة كلمة مرور «' + member.name + '» إلى القيمة الافتراضية ' + APP_META.demoPassword + '؟')) return;
  await Store.resetMemberPassword(memberId);
  showToast('أُعيدت كلمة المرور إلى ' + APP_META.demoPassword + ' للعضو ' + member.name + '.', 'info');
}

function pickLogoFile() {
  const user = Store.currentUser();
  if (!isSupervisor(user)) { showToast('لا تملك صلاحية تعديل الشعار.', 'error'); return; }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/svg+xml,image/webp,image/gif';
  input.style.display = 'none';
  document.body.appendChild(input);
  input.addEventListener('change', function () {
    const file = input.files && input.files[0];
    document.body.removeChild(input);
    if (!file) return;
    if (!/^image\//.test(file.type)) { showToast('يرجى اختيار ملف صورة صالح.', 'error'); return; }
    if (file.size > 1.5 * 1024 * 1024) { showToast('حجم الشعار يتجاوز 1.5 ميجابايت. اختر صورة أصغر.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = async function () {
      try {
        await Store.updateSettings({ logoData: reader.result });
        await refreshShellKeepRouteAsync();
        showToast('تم تحديث شعار المركز بنجاح.');
      } catch (err) {
        showToast(err.message || 'تعذّر حفظ الشعار.', 'error');
      }
    };
    reader.onerror = function () { showToast('تعذّرت قراءة ملف الصورة.', 'error'); };
    reader.readAsDataURL(file);
  });
  input.click();
}

async function resetLogoFlow() {
  if (!window.confirm('هل تريد استعادة الشعار الافتراضي؟')) return;
  await Store.resetLogo();
  await refreshShellKeepRouteAsync();
  showToast('تمت استعادة الشعار الافتراضي.', 'info');
}

async function resetCenterNameFlow() {
  await Store.updateSettings({ centerName: APP_META.name });
  await refreshShellKeepRouteAsync();
  showToast('تمت استعادة الاسم الرسمي للمركز.', 'info');
}

async function exportBackup() {
  try {
    const data = await Store.exportData();
    const name = 'media-center-backup-' + todayISO() + '.json';
    downloadText(name, JSON.stringify(data, null, 2), 'application/json');
    showToast('تم تنزيل النسخة الاحتياطية.');
  } catch (err) {
    showToast(err.message || 'تعذّر تصدير النسخة الاحتياطية.', 'error');
  }
}

async function resetDataFlow() {
  if (!window.confirm('سيتم حذف جميع المهام الحالية وإعادة البيانات التجريبية للمهام والجهات. الحسابات وكلمات المرور لن تتغير. هل تريد المتابعة؟')) return;
  await Store.resetData();
  await refreshShellKeepRouteAsync();
  showToast('تمت إعادة تعيين البيانات التجريبية.', 'info');
}

async function exportCSV() {
  const rows = [['عنوان المهمة', 'الجهة', 'العضو المكلف', 'التخصص', 'صادر من', 'تاريخ التكليف', 'الموعد النهائي', 'الأولوية', 'الحالة', 'تاريخ الإنجاز', 'آخر ملاحظة', 'رابط الملفات']];
  const tasks = await Store.allTasks();
  tasks.forEach(function (task) {
    const assignee = Store.getUserSync(task.assigneeId);
    const issuer = Store.getUserSync(task.assignedById);
    const entity = getEntity(task.entity);
    const note = latestUpdate(task, function (u) { return !!u.note; });
    const link = latestUpdate(task, function (u) { return !!u.link; });
    rows.push([
      task.title,
      entity ? entity.name : '',
      assignee ? assignee.name : '',
      assignee && getSpecialty(assignee.specialty) ? getSpecialty(assignee.specialty).name : '',
      issuer ? roleInfo(issuer).short : '',
      task.assignedAt,
      task.dueDate,
      PRIORITIES[task.priority] ? PRIORITIES[task.priority].label : '',
      STATUS[task.status] ? STATUS[task.status].label : '',
      task.completedAt ? fmtDate(task.completedAt, 'compact') : '',
      note ? note.note : '',
      link ? link.link : ''
    ]);
  });
  const csv = rows.map(function (row) { return row.map(csvCell).join(','); }).join('\r\n');
  downloadText('media-center-tasks-' + todayISO() + '.csv', csv, 'text/csv');
  showToast('تم تصدير ملف CSV للمهام.');
}

/* ============================================================
   PWA والتثبيت
   ============================================================ */

function installApp() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(function (choice) {
      if (choice && choice.outcome === 'accepted') showToast('تم تثبيت التطبيق بنجاح.');
      deferredInstallPrompt = null;
    });
    return;
  }
  const content = '<div class="modal-body">' +
    '<div class="install-card">' +
      '<span class="install-icon">' + icon('download', 23) + '</span>' +
      '<div><h4 style="margin-bottom:4px">تثبيت التطبيق على جهازك</h4><p class="muted" style="font-size:11px;line-height:1.9">يمكن تثبيت المنصة كتطبيق مستقل على الهاتف أو الكمبيوتر من خلال قائمة المتصفح.</p></div>' +
    '</div>' +
    '<ol style="margin-top:16px;padding-inline-start:20px;font-size:11.5px;line-height:2.1;color:var(--ink-soft)">' +
      '<li>في Chrome أو Edge: افتح قائمة المتصفح (⋮) واختر <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li>' +
      '<li>في Safari على iPhone: اضغط زر المشاركة ثم <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li>' +
      '<li>يجب تشغيل الموقع عبر خادم محلي (localhost) أو HTTPS لتفعيل التثبيت والعمل دون اتصال.</li>' +
    '</ol>' +
    '<div class="identity-note">' + icon('info', 15) + '<span>للتشغيل المحلي استخدم <strong>npm run dev</strong> بعد إعداد <code style="direction:ltr">.env</code>، ثم افتح <code style="direction:ltr">http://localhost:5000</code>.</span></div>' +
  '</div><div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">إغلاق</button></div>';
  openModal({ title: 'تثبيت التطبيق', subtitle: 'خطوات التثبيت على الأجهزة المختلفة', content: content, size: 'modal-sm' });
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function (err) {
      console.warn('تعذّر تسجيل عامل الخدمة:', err);
    });
  });
}

/* ============================================================
   الرسائل المنبثقة
   ============================================================ */

function showToast(message, type) {
  const root = document.getElementById('toasts');
  if (!root) return;
  const kind = type || 'success';
  const el = document.createElement('div');
  el.className = 'toast is-' + kind;
  el.setAttribute('role', 'status');
  el.innerHTML = icon(kind === 'error' ? 'alert' : kind === 'info' ? 'info' : 'checkCircle', 17) + '<span>' + escapeHtml(message) + '</span>';
  root.appendChild(el);
  setTimeout(function () {
    el.classList.add('is-leaving');
    setTimeout(function () { el.remove(); }, 260);
  }, 4600);
}




async function clearTasksFlow() {
  if (!isSupervisor(Store.currentUser())) { showToast('لا تملك صلاحية حذف المهام.', 'error'); return; }
  if (!window.confirm('سيتم حذف كل المهام الحالية نهائياً للبدء من الصفر. هل أنت متأكد؟')) return;
  await Store.clearTasks();
  await refreshShellKeepRouteAsync();
  showToast('تم حذف جميع المهام.', 'success');
}

function startPresence() {
  if (presenceTimer) clearInterval(presenceTimer);
  const tick = function () { if (Store.currentUser()) { Store.refreshPresence(); } };
  tick();
  presenceTimer = setInterval(tick, 15000);
}

function paintPresence() {
  const el = document.getElementById('presence-panel');
  if (!el) return;
  const p = Store.presence();
  el.innerHTML = presencePanelHtml(p.users || [], p);
}

function presencePanelHtml(users, p) {
  const online = (users || []).filter(function (u) { return u.online; });
  const offline = (users || []).filter(function (u) { return !u.online; });
  const row = function (u, isOnline) {
    return '<div class="presence-item">' + avatar(u, 'sm') +
      '<span class="presence-name">' + escapeHtml(u.name) + '</span>' +
      '<span class="presence-role muted">' + escapeHtml(roleInfo(u).short) + '</span>' +
      '<span class="presence-state ' + (isOnline ? 'online' : 'offline') + '">' + (isOnline ? 'متصل' : 'غير متصل') + '</span>' +
      '<span class="presence-dot ' + (isOnline ? 'online' : 'offline') + '" title="' + (isOnline ? 'نشط الآن / متصل' : 'غير نشط / لا يفتح التطبيق') + '"></span></div>';
  };
  const onlineList = online.length ? online.map(function (u) { return row(u, true); }).join('')
    : '<p class="muted" style="font-size:11px;margin:4px 0">لا يوجد أحد متصل الآن.</p>';
  const offlineList = offline.length ? offline.map(function (u) { return row(u, false); }).join('')
    : '<p class="muted" style="font-size:11px;margin:4px 0">لا يوجد أعضاء غير متصلين.</p>';
  return '<div class="card-head"><div><h3>' + icon('users', 17) + ' نشط الآن</h3><div class="sub">الأعضاء المتواجدون أونلاين الآن على التطبيق (تحديث لحظي)</div></div>' +
    '<span class="badge badge-status status-done"><span class="presence-dot online" style="margin-inline-end:5px"></span>' + fmtNumber(online.length) + ' متصل</span></div>' +
    '<div class="presence-subhead"><span class="presence-dot online"></span> المتصلون الآن <span class="n">' + fmtNumber(online.length) + '</span></div>' +
    '<div class="presence-list">' + onlineList + '</div>' +
    '<div class="presence-subhead offline"><span class="presence-dot offline"></span> غير النشطين / لا يفتحون التطبيق <span class="n">' + fmtNumber(offline.length) + '</span></div>' +
    '<div class="presence-list">' + offlineList + '</div>';
}
function isResetRoute() {
  return (location.hash || '').replace(/^#\/?/, '').split('/')[0] === 'reset-password';
}
function resetTokenFromHash() {
  const parts = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[1]) return parts[1];
  const q = (location.hash || '').split('?')[1] || '';
  const m = q.match(/(?:^|&)token=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}
function openForgotModal() {
  openModal({
    title: 'نسيت كلمة المرور',
    subtitle: 'أدخل اسم المستخدم أو البريد الإلكتروني المسجّل، وسنرسل رابط إعادة التعيين إليه.',
    content:
      '<form class="modal-form" data-form="forgot-password">' +
        '<div class="modal-body">' +
          '<div class="field"><label for="forgot-id">اسم المستخدم أو البريد الإلكتروني <span class="req">*</span></label>' +
            '<input id="forgot-id" name="identifier" type="text" dir="ltr" required autocomplete="username" placeholder="username or name@example.com"></div>' +
          '<div class="form-hint">إن لم يكن للحساب بريد مسجّل، يتواصل مع مشرف التقنية. لا يُكشف وجود الحساب.</div>' +
        '</div>' +
        '<div class="modal-foot"><button class="btn btn-gold" type="submit">' + icon('key', 15) + ' إرسال الرابط</button>' +
          '<button class="btn btn-ghost" type="button" data-action="close-modal">إلغاء</button></div>' +
      '</form>',
    size: 'modal-sm'
  });
}
function renderResetPassword() {
  closeModal();
  const app = document.getElementById('app');
  const token = resetTokenFromHash();
  const settings = Store.state.settings || {};
  app.innerHTML =
    '<div class="auth"><section class="auth-panel" style="flex:1;display:flex;align-items:center;justify-content:center;padding:24px">' +
      '<div class="auth-card" style="width:100%;max-width:420px">' +
        '<div class="auth-card-top"><div class="overline">' + icon('key', 13) + ' إعادة تعيين كلمة المرور</div><h2>كلمة مرور جديدة</h2><p>اختر كلمة مرور جديدة (٦ أحرف على الأقل).</p></div>' +
        '<form class="auth-form" data-form="reset-password">' +
          '<div class="auth-error" data-form-error hidden>' + icon('alert', 16) + '<span></span></div>' +
          '<input type="hidden" name="token" value="' + escapeHtml(token) + '">' +
          '<div class="field"><label for="reset-next">كلمة المرور الجديدة</label><input id="reset-next" name="next" type="password" autocomplete="new-password" minlength="6" required></div>' +
          '<div class="field"><label for="reset-confirm">تأكيد كلمة المرور</label><input id="reset-confirm" name="confirm" type="password" autocomplete="new-password" minlength="6" required></div>' +
          '<button class="btn btn-gold btn-lg auth-submit" type="submit">تعيين كلمة المرور</button>' +
        '</form>' +
        '<div class="row" style="justify-content:center;margin-top:10px"><a class="btn-link" href="#/">العودة لتسجيل الدخول</a></div>' +
      '</div></section></div>';
  document.title = 'إعادة تعيين كلمة المرور • ' + (settings.centerName || APP_META.name);
}
/* ---------- مؤشر قوة كلمة المرور ---------- */
function passwordStrength(value) {
  const pw = String(value || '');
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^a-zA-Z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: score, level: 0, label: 'ضعيفة', pct: 20 };
  if (score === 2) return { score: score, level: 1, label: 'متوسطة', pct: 45 };
  if (score === 3) return { score: score, level: 2, label: 'جيدة', pct: 70 };
  if (score === 4) return { score: score, level: 3, label: 'قوية', pct: 88 };
  return { score: score, level: 4, label: 'قوية جداً', pct: 100 };
}

function renderStrengthInto(el, value) {
  if (!el) return;
  const s = passwordStrength(value);
  const bars = [1, 2, 3, 4].map(function (n) { return '<i class="strength-seg ' + (n <= s.level ? 'on s' + s.level : '') + '"></i>'; }).join('');
  el.innerHTML = '<div class="strength-bar">' + bars + '</div><span class="strength-label s' + s.level + '">' + s.label + '</span>';
}

/* ---------- تغيير إجباري لكلمة المرور عند أول دخول ---------- */
function renderForcedPasswordChange() {
  closeModal();
  const app = document.getElementById('app');
  const settings = Store.state.settings || {};
  app.innerHTML =
    '<div class="auth"><section class="auth-panel" style="flex:1;display:flex;align-items:center;justify-content:center;padding:24px">' +
      '<div class="auth-card" style="width:100%;max-width:440px">' +
        '<div class="auth-card-top"><div class="overline">' + icon('key', 13) + ' تغيير كلمة المرور مطلوب</div><h2>تعيين كلمة مرور جديدة</h2><p>وضع المشرف كلمة مؤقتة. يجب تعيين كلمة مرور جديدة مختلفة عنها (٦ أحرف على الأقل) قبل المتابعة.</p></div>' +
        '<form class="auth-form" data-form="force-password-change">' +
          '<div class="auth-error" data-form-error hidden>' + icon('alert', 16) + '<span></span></div>' +
          '<div class="field"><label for="force-next">كلمة المرور الجديدة <span class="req">*</span></label><input id="force-next" name="next" type="password" autocomplete="new-password" minlength="6" required></div>' +
          '<div class="field"><label for="force-confirm">تأكيد كلمة المرور <span class="req">*</span></label><input id="force-confirm" name="confirm" type="password" autocomplete="new-password" minlength="6" required></div>' +
          '<div class="password-strength" id="force-strength"></div>' +
          '<button class="btn btn-gold btn-lg auth-submit" type="submit">تعيين والدخول</button>' +
        '</form>' +
        '<div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn-link" data-action="logout">تسجيل الخروج</button></div>' +
      '</div></section></div>';
  document.title = 'تغيير كلمة المرور • ' + (settings.centerName || APP_META.name);
  renderStrengthInto(document.getElementById('force-strength'), '');
}

/* ---------- نافذة المشرف: تغيير كلمة مرور مستخدم ---------- */
function openAdminForcePasswordModal(memberId) {
  const viewer = Store.currentUser();
  if (!isSupervisor(viewer)) { showToast('لا تملك الصلاحية.', 'error'); return; }
  const member = Store.getUserSync(memberId);
  if (!member) { showToast('المستخدم غير موجود.', 'error'); return; }
  if (member.role === 'supervisor') { showToast('لا يمكن تغيير كلمة مرور المشرف.', 'error'); return; }
  if (member.id === viewer.id) { showToast('استخدم المسار العادي لتغيير كلمة مرورك.', 'error'); return; }

  const body =
    '<form class="modal-form" data-form="admin-force-password" data-member-id="' + escapeHtml(member.id) + '">' +
      '<div class="modal-body">' +
        '<div class="auth-error" data-form-error hidden>' + icon('alert', 16) + '<span></span></div>' +
        '<p class="muted" style="font-size:11.5px;margin-bottom:12px">المستخدم: <strong>' + escapeHtml(member.name) + '</strong> (<code>' + escapeHtml(member.username) + '</code>) — الدور: ' + escapeHtml(roleInfo(member).short) + '</p>' +
        '<div class="field"><label for="admin-pw-next">كلمة المرور الجديدة <span class="req">*</span></label><input id="admin-pw-next" name="next" type="password" autocomplete="new-password" minlength="6" required></div>' +
        '<div class="field"><label for="admin-pw-confirm">تأكيد كلمة المرور <span class="req">*</span></label><input id="admin-pw-confirm" name="confirm" type="password" autocomplete="new-password" minlength="6" required></div>' +
        '<div class="password-strength" id="admin-pw-strength"></div>' +
      '</div>' +
      '<div class="modal-foot">' +
        '<button class="btn btn-gold" type="submit">' + icon('key', 15) + ' تغيير كلمة المرور</button>' +
        '<button class="btn btn-ghost" type="button" data-action="close-modal">إلغاء</button>' +
      '</div></form>';

  openModal({
    title: 'تغيير كلمة المرور',
    subtitle: 'سيُسجَّل المستخدم خروجه من كل أجهزته، ويُطالب بتغيير كلمة المرور عند أول دخول. لا يُرسَل أي إشعار له.',
    content: body,
    size: 'modal-sm'
  });
  renderStrengthInto(document.getElementById('admin-pw-strength'), '');
}