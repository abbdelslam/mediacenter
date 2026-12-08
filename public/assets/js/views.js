'use strict';

/* ============================================================
   واجهات العرض — المركز الإعلامي لمجمع البحوث الإسلامية
   ============================================================ */

const ViewState = {
  profileFor: null,
  profileEntity: 'all',
  profileStatus: 'all',
  reportPeriod: 'all',
  memberReportPeriod: 'all',
  taskFilters: { q: '', entity: 'all', status: 'all', member: 'all', priority: 'all' }
};

function resetTaskFilters() {
  ViewState.taskFilters = { q: '', entity: 'all', status: 'all', member: 'all', priority: 'all' };
}

function logoFull() {
  const custom = Store.state.settings.logoData;
  const src = custom || 'assets/img/logo-white.svg';
  return '<img class="auth-logo" src="' + escapeHtml(src) + '" alt="شعار مجمع البحوث الإسلامية">';
}

function logoMark() {
  const custom = Store.state.settings.logoData;
  const src = custom || 'assets/img/logo-mark-white.svg';
  return '<img class="sidebar-logo" src="' + escapeHtml(src) + '" alt="شعار مجمع البحوث الإسلامية">';
}

function logoTopbar() {
  const custom = Store.state.settings.logoData;
  const src = custom || 'assets/img/logo-mark-white.svg';
  return '<span class="topbar-logo-badge" aria-hidden="true"><img src="' + escapeHtml(src) + '" alt=""></span>';
}

function logoSeal() {
  const custom = Store.state.settings.logoData;
  const src = custom || 'assets/img/logo-mark-white.svg';
  return '<img class="report-seal-logo" src="' + escapeHtml(src) + '" alt="شعار مجمع البحوث الإسلامية">';
}

function previewLogo() {
  const custom = Store.state.settings.logoData;
  if (custom) return '<img src="' + escapeHtml(custom) + '" alt="الشعار الحالي">';
  return '<img src="assets/img/logo-mark-white.svg" alt="الشعار الافتراضي">';
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'صباح الخير';
  if (h < 17) return 'طاب مساؤك';
  return 'مساء الخير';
}

function firstName(name) {
  return String(name || '').replace(/^(أ\.د\.|أ\.|د\.|م\.)\s*/, '').split(/\s+/)[0] || '';
}

/* ============================================================
   تسجيل الدخول
   ============================================================ */

function demoAccessEnabled() {
  if (window.MC_DEMO === true) return true;
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
}

function viewLogin() {
  const settings = Store.state.settings;
  const showDemo = demoAccessEnabled();
  const demoRows = DEMO_ACCOUNTS.map(function (acc) {
    const role = ROLES[acc.role];
    const sub = acc.role === 'member' ? (SPECIALTIES[acc.specialty] ? SPECIALTIES[acc.specialty].name : 'عضو') : role.short;
    return '<button type="button" class="demo-account" data-action="quick-login" data-username="' + escapeHtml(acc.username) + '" title="دخول سريع بحساب ' + escapeHtml(acc.name) + '">' +
      '<strong>' + escapeHtml(acc.name) + '</strong>' +
      '<span>' + escapeHtml(sub) + '</span>' +
      '</button>';
  }).join('');

  return '<div class="auth">' +
    '<section class="auth-brand">' +
      '<div class="auth-brand-inner">' +
        logoFull() +
        '<div class="auth-kicker">' + icon('star', 13) + ' منصة إدارة العمل الإعلامي</div>' +
        '<h1>' + escapeHtml(settings.centerName || APP_META.name) + '</h1>' +
        '<div class="auth-brand-line"></div>' +
        '<p>منظومة مؤسسية متكاملة لمتابعة التكليفات، وقياس إنجاز الأعضاء، وتوثيق الأعمال الإعلامية لمجمع البحوث الإسلامية.</p>' +
        '<div class="auth-features">' +
          '<span>' + icon('shield', 13) + ' صلاحيات دقيقة</span>' +
          '<span>' + icon('chart', 13) + ' متابعة لحظية</span>' +
          '<span>' + icon('camera', 13) + ' أرشيف الإنجاز</span>' +
        '</div>' +
      '</div>' +
    '</section>' +
    '<section class="auth-panel">' +
      '<div class="auth-card">' +
        '<div class="auth-card-top">' +
          '<div class="overline">' + icon('lock', 13) + ' الدخول إلى النظام</div>' +
          '<h2>أهلاً بك مجدداً</h2>' +
          '<p>سجّل الدخول بحسابك للاطلاع على مهامك ومؤشرات الإنجاز.</p>' +
        '</div>' +
        '<form class="auth-form" data-form="login" novalidate>' +
          '<div class="auth-error" id="login-error" role="alert" hidden>' + icon('alert', 16) + '<span></span></div>' +
          '<div class="field">' +
            '<label for="login-username">اسم المستخدم</label>' +
            '<div class="field-input">' + icon('user', 18) +
              '<input id="login-username" name="username" type="text" autocomplete="username" placeholder="مثال: director" required>' +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<label for="login-password">كلمة المرور</label>' +
            '<div class="field-input">' + icon('lock', 18) +
              '<input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="أدخل كلمة المرور" required>' +
              '<button type="button" class="toggle-password" data-action="toggle-password" aria-label="إظهار كلمة المرور">' + icon('eye', 17) + '</button>' +
            '</div>' +
          '</div>' +
          '<button class="btn btn-gold btn-lg auth-submit" type="submit">' + icon('logout', 18) + ' تسجيل الدخول</button>' +
          '<div class="row" style="justify-content:center;margin-top:8px"><button type="button" class="btn-link" data-action="forgot-password">' + icon('key', 13) + ' نسيت كلمة المرور؟</button></div>' +
          '<div class="auth-note">' + icon('info', 15) +
            '<span>بياناتك محفوظة على خادم المركز وتُحدَّث لحظياً. لا تشارك كلمة المرور مع أي شخص.</span>' +
          '</div>' +
        '</form>' +
        (showDemo
          ? '<details class="demo-box">' +
              '<summary>' + icon('sparkles', 15) + ' حسابات تجريبية للدخول السريع ' + icon('chevronDown', 14) + '</summary>' +
              '<div class="demo-grid">' + demoRows + '</div>' +
              '<div class="demo-hint">كلمة المرور الموحدة لجميع الحسابات: <code>123456</code></div>' +
            '</details>'
          : '<div class="auth-note" style="margin-top:14px">' + icon('shield', 15) +
              '<span>الحسابات تُدار من قِبل إدارة المركز. تواصل مع مشرف التقنية إذا نسيت كلمة المرور.</span>' +
            '</div>') +
        '<div class="demo-hint" style="margin-top:16px">المركز الإعلامي لمجمع البحوث الإسلامية — جميع الحقوق محفوظة</div>' +
      '</div>' +
    '</section>' +
  '</div>';
}

/* ============================================================
   لوحة القيادة
   ============================================================ */

async function activityFeed(limit) {
  const events = await Store.activity(limit || 7);
  if (!events.length) return emptyState('لا يوجد نشاط بعد', 'ستظهر هنا التكليفات والتحديثات فور إضافتها.', 'clock');
  return '<div class="timeline">' + events.map(function (ev) {
    const task = ev.task;
    const actor = Store.getUser(ev.by);
    if (ev.type === 'created') {
      const assignee = Store.getUser(task.assigneeId);
      return '<div class="timeline-item">' +
        '<span class="timeline-icon tone-gold">' + icon('plus', 13) + '</span>' +
        '<div class="timeline-body">' +
          '<div class="timeline-title"><span>' + escapeHtml(actor ? firstName(actor.name) : 'القيادة') + '</span> كلّف <span>' + escapeHtml(assignee ? assignee.name : 'عضو') + '</span> بمهمة «' + escapeHtml(clip(task.title, 58)) + '»</div>' +
          '<div class="timeline-meta">' + fmtDateTime(ev.at) + ' • ' + escapeHtml((getEntity(task.entity) || {}).short || '') + '</div>' +
        '</div>' +
      '</div>';
    }
    const status = STATUS[ev.update.status] || STATUS.new;
    return '<div class="timeline-item">' +
      '<span class="timeline-icon tone-emerald">' + icon(status.id === 'done' ? 'check' : status.icon, 13) + '</span>' +
      '<div class="timeline-body">' +
        '<div class="timeline-title"><span>' + escapeHtml(actor ? firstName(actor.name) : 'عضو') + '</span> حدّث مهمة «' + escapeHtml(clip(task.title, 52)) + '» إلى ' + statusBadge(status.id) + '</div>' +
        '<div class="timeline-meta">' + fmtDateTime(ev.at) + '</div>' +
        (ev.update.note ? '<div class="timeline-note">' + escapeHtml(clip(ev.update.note, 150)) + '</div>' : '') +
      '</div>' +
    '</div>';
  }).join('') + '</div>';
}

async function viewDashboard(user) {
  const stats = await Store.overallStats();
  const breakdown = await Store.entityBreakdown();
  const performance = await Store.memberPerformance();
  const attention = (await Store.attentionTasks(true)).slice(0, 5);
  const role = roleInfo(user);
  const membersList = await Store.members();

  const hero = '<section class="page-hero">' +
    '<div class="hero-copy">' +
      '<div class="eyebrow">' + icon('sparkles', 14) + ' لوحة القيادة • ' + escapeHtml(fmtDate(todayISO())) + '</div>' +
      '<h1>' + greeting() + '، ' + escapeHtml(firstName(user.name)) + '</h1>' +
      '<p>نظرة شاملة على إنجاز الإدارات والجهات وأداء أعضاء المركز الإعلامي، مع إمكانية التكليف والمتابعة الفورية.</p>' +
    '</div>' +
    '<div class="hero-actions">' +
      '<button class="btn btn-gold" data-action="open-assign">' + icon('plus', 18) + ' تكليف مهمة جديدة</button>' +
      '<a class="btn btn-outline-gold" href="#/reports">' + icon('print', 17) + ' التقرير الشامل</a>' +
    '</div>' +
  '</section>';

  const statCards = '<div class="stat-grid">' +
    '<div class="stat-card tone-emerald"><span class="stat-icon">' + icon('target', 22) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(stats.total) + '</div><div class="stat-label">إجمالي المهام</div></div><span class="stat-foot">' + fmtNumber(membersList.length) + ' أعضاء</span></div>' +
    '<div class="stat-card tone-emerald"><span class="stat-icon">' + icon('checkCircle', 22) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(stats.done) + '</div><div class="stat-label">المهام المكتملة</div></div><span class="stat-foot">' + fmtPercent(stats.percent) + '</span></div>' +
    '<div class="stat-card tone-gold"><span class="stat-icon">' + icon('clock', 22) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(stats.inprogress) + '</div><div class="stat-label">قيد التنفيذ</div></div><span class="stat-foot">' + fmtNumber(stats.new) + ' جديدة</span></div>' +
    '<div class="stat-card tone-danger"><span class="stat-icon">' + icon('alert', 22) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(stats.overdue) + '</div><div class="stat-label">مهام متأخرة</div></div><span class="stat-foot">تحتاج متابعة</span></div>' +
  '</div>';

  const entityRows = breakdown.map(function (row) {
    const entity = row.entity;
    return '<div class="entity-progress tone-' + entity.tone + '">' +
      '<div class="entity-progress-top">' +
        '<span class="entity-progress-icon">' + icon(entity.icon, 17) + '</span>' +
        '<span class="entity-progress-name">' + escapeHtml(entity.name) + '</span>' +
        '<span class="entity-progress-count"><b>' + fmtNumber(row.done) + '</b> / ' + fmtNumber(row.total) + ' منجزة</span>' +
      '</div>' +
      '<div class="row gap-1"><div class="grow">' + progressBar(row.percent, entity.tone, 'sm') + '</div><span class="entity-progress-count">' + fmtPercent(row.percent) + '</span></div>' +
    '</div>';
  }).join('');

  const entityCard = '<section class="card">' +
    '<div class="card-head"><div><h3>' + icon('chart', 19) + ' إنجاز الإدارات والجهات</h3><div class="sub">إجمالي المهام المنجزة لكل جهة من إجمالي مهامها</div></div>' +
    '<a class="btn btn-outline btn-sm" href="#/tasks">كل المهام ' + icon('arrowLeft', 14) + '</a></div>' +
    '<div class="entity-progress-list">' + entityRows + '</div>' +
  '</section>';

  const overallCard = '<section class="card overall-card">' +
    '<div class="overall-main">' +
      '<div class="donut-wrap">' + donut(stats.percent, { size: 142, stroke: 11, caption: 'الإنجاز العام' }) + '</div>' +
      '<div class="overall-meta">' +
        '<h3>المؤشر العام للمركز</h3>' +
        '<p>نسبة المهام المكتملة من إجمالي التكليفات على مستوى الإدارات والجهات.</p>' +
        '<div class="overall-legend">' +
          '<div class="legend-item" style="--c:#2a8662"><span class="dot"></span> مكتملة ' + fmtNumber(stats.done) + '</div>' +
          '<div class="legend-item" style="--c:#c08a24"><span class="dot"></span> قيد التنفيذ ' + fmtNumber(stats.inprogress) + '</div>' +
          '<div class="legend-item" style="--c:#4f88a8"><span class="dot"></span> جديدة ' + fmtNumber(stats.new) + '</div>' +
          '<div class="legend-item" style="--c:#a83e36"><span class="dot"></span> متأخرة ' + fmtNumber(stats.overdue) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="divider"></div>' +
    '<div class="row gap-1" style="justify-content:space-between"><span class="muted" style="font-size:10.5px">آخر تحديث للبيانات</span><span class="soft" style="font-size:10.5px;font-weight:700">' + fmtDateTime(Store.state.meta.updatedAt) + '</span></div>' +
  '</section>';

  const memberRows = performance.map(function (p) {
    const sp = getSpecialty(p.user.specialty);
    return '<a class="member-perf" href="#/members/' + p.user.id + '">' +
      avatar(p.user, 'sm') +
      '<div class="member-perf-info">' +
        '<div class="member-perf-name">' + escapeHtml(p.user.name) + (sp ? '<span class="tiny">' + escapeHtml(sp.name) + '</span>' : '') + '</div>' +
        '<div class="member-perf-bar">' + progressBar(p.percent, p.percent >= 70 ? 'emerald' : 'gold') + '<span class="member-perf-pct">' + fmtPercent(p.percent) + '</span></div>' +
        '<div class="member-perf-counts">' + fmtNumber(p.done) + ' منجزة • ' + fmtNumber(p.inprogress) + ' قيد التنفيذ • ' + fmtNumber(p.total) + ' إجمالي</div>' +
      '</div>' +
      '<span class="muted">' + icon('arrowLeft', 15) + '</span>' +
    '</a>';
  }).join('');

  const membersCard = '<section class="card">' +
    '<div class="card-head"><div><h3>' + icon('users', 19) + ' نسبة إنجاز الأعضاء</h3><div class="sub">مؤشر إنجاز كل عضو على حدة</div></div>' +
    '<a class="btn btn-outline btn-sm" href="#/members">إدارة الأعضاء ' + icon('arrowLeft', 14) + '</a></div>' +
    '<div class="member-perf-list">' + (memberRows || emptyState('لا يوجد أعضاء', 'أضف أعضاء المركز للبدء.', 'users')) + '</div>' +
  '</section>';

  const attentionRows = attention.length ? attention.map(function (task) {
    const assignee = Store.getUser(task.assigneeId);
    const entity = getEntity(task.entity);
    return '<button class="attention-item" data-action="task-detail" data-task-id="' + task.id + '">' +
      '<span class="attention-dot ' + (isOverdue(task) ? '' : 'soon') + '"></span>' +
      '<span class="attention-body">' +
        '<span class="attention-title">' + escapeHtml(clip(task.title, 62)) + '</span>' +
        '<span class="attention-meta"><span>' + escapeHtml(assignee ? assignee.name : '—') + '</span><span class="sep"></span><span>' + escapeHtml(entity ? entity.short : '') + '</span><span class="sep"></span><span>' + (STATUS[task.status] || {}).label + '</span></span>' +
      '</span>' +
      '<span class="attention-due">' + (isOverdue(task) ? dueLabel(task.dueDate) : fmtDate(task.dueDate, 'short')) + '</span>' +
    '</button>';
  }).join('') : emptyState('لا مهام عاجلة', 'جميع المهام تحت السيطرة حالياً.', 'checkCircle');

  const attentionCard = '<section class="card">' +
    '<div class="card-head"><div><h3>' + icon('alert', 19) + ' مهام تحتاج متابعة</h3><div class="sub">المتأخرة والعاجلة والقريبة من موعدها</div></div>' +
    '<a class="btn btn-ghost btn-sm" href="#/tasks">عرض الكل</a></div>' +
    '<div class="attention-list">' + attentionRows + '</div>' +
  '</section>';

  return '<div class="view-enter">' + hero + statCards +
    '<div class="dash-grid">' + entityCard + overallCard + '</div>' +
    '<div class="dash-grid">' + membersCard + attentionCard + '</div>' +
    '<section class="card" style="margin-top:16px">' +
      '<div class="card-head"><div><h3>' + icon('refresh', 19) + ' آخر التحديثات</h3><div class="sub">سجل مباشر للتكليفات وتحديثات الإنجاز</div></div>' +
      '<span class="badge badge-status status-done"><span class="dot"></span> مباشر</span></div>' +
      await activityFeed(7) +
    '</section>' +
  '</div>';
}

/* ============================================================
   الملف الشخصي للعضو
   ============================================================ */

function latestUpdate(task, predicate) {
  const updates = (task.updates || []).slice().reverse();
  for (let i = 0; i < updates.length; i++) {
    if (!predicate || predicate(updates[i])) return updates[i];
  }
  return null;
}

function taskCard(task, opts) {
  const options = opts || {};
  const assignee = Store.getUser(task.assigneeId);
  const issuer = Store.getUser(task.assignedById);
  const entity = getEntity(task.entity);
  const latestNote = latestUpdate(task, function (u) { return !!u.note; });
  const latestLink = latestUpdate(task, function (u) { return !!u.link; });
  const overdue = isOverdue(task);
  const due = dueLabel(task.dueDate);
  const showAssignee = !!options.showAssignee;

  return '<article class="task-card status-' + task.status + (task.status === 'done' ? ' is-done' : '') + '">' +
    '<div class="task-top">' +
      '<div class="task-badges">' + statusBadge(task.status, task) + priorityBadge(task.priority) + overdueBadge(task) + '</div>' +
      '<span class="task-due ' + (overdue ? 'is-overdue' : '') + '">' + icon('calendar', 12) + ' ' + fmtDate(task.dueDate, 'short') + (overdue && due ? ' • ' + due : '') + '</span>' +
    '</div>' +
    '<h3 class="task-title">' + escapeHtml(task.title) + '</h3>' +
    (task.description ? '<p class="task-desc">' + escapeHtml(task.description) + '</p>' : '') +
    (showAssignee && assignee ? '<div class="task-assignee-row">' + avatar(assignee, 'xs') + ' <span>المكلف: <strong>' + escapeHtml(assignee.name) + '</strong></span></div>' : '') +
    '<div class="task-meta">' +
      '<div class="task-meta-item"><span>الجهة الطالبة</span><strong title="' + escapeHtml(entity ? entity.name : '') + '">' + escapeHtml(entity ? entity.short : '—') + '</strong></div>' +
      '<div class="task-meta-item"><span>التكليف صادر من</span><strong title="' + escapeHtml(issuer ? issuer.name : '') + '">' + escapeHtml(issuer ? roleInfo(issuer).short : '—') + '</strong></div>' +
      '<div class="task-meta-item"><span>تاريخ التكليف</span><strong>' + fmtDate(task.assignedAt, 'compact') + '</strong></div>' +
      '<div class="task-meta-item"><span>الموعد النهائي</span><strong style="' + (overdue ? 'color:var(--danger)' : '') + '">' + fmtDate(task.dueDate, 'compact') + '</strong></div>' +
    '</div>' +
    (latestNote ? '<div class="task-note">' + icon('pen', 13) + '<span>' + escapeHtml(clip(latestNote.note, 140)) + '</span></div>' : '') +
    (latestLink ? '<a class="task-file" href="' + safeUrl(latestLink.link) + '" target="_blank" rel="noopener noreferrer">' + icon('link', 13) + ' الملفات المنجزة — ' + escapeHtml(formatFileLink(latestLink.link)) + '</a>' : '') +
    '<div class="task-actions">' +
      '<button class="btn btn-outline btn-sm" data-action="task-detail" data-task-id="' + task.id + '">' + icon('eye', 14) + ' التفاصيل</button>' +
      (options.canUpdate ? '<button class="btn btn-sm ' + (task.status === 'done' ? 'btn-outline' : '') + '" data-action="status-task" data-task-id="' + task.id + '">' + icon('edit', 14) + ' ' + (task.status === 'done' ? 'تعديل الإنجاز' : 'تحديث الحالة') + '</button>' : '') +
      (options.canEdit ? '<button class="btn btn-ghost btn-sm btn-icon" data-action="edit-task" data-task-id="' + task.id + '" title="تعديل المهمة" aria-label="تعديل المهمة">' + icon('settings', 14) + '</button>' : '') +
    '</div>' +
  '</article>';
}

function sortTasks(tasks) {
  // المهام غير المكتملة أولاً (الأحدث أولاً)، ثم المهام المكتملة في خانة منفصلة (الأحدث إنجازاً أولاً)
  return tasks.slice().sort(function (a, b) {
    if ((a.status === 'done') !== (b.status === 'done')) return a.status === 'done' ? 1 : -1;
    if (a.status === 'done') return new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt);
    return taskCreatedAt(b) - taskCreatedAt(a) || (parseISO(a.dueDate) - parseISO(b.dueDate));
  });
}

function taskCreatedAt(task) {
  const d = new Date(task.createdAt || task.assignedAt || 0);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

function splitTasks(tasks) {
  const pending = [];
  const completed = [];
  tasks.forEach(function (t) { (t.status === 'done' ? completed : pending).push(t); });
  pending.sort(function (a, b) { return taskCreatedAt(b) - taskCreatedAt(a) || (parseISO(a.dueDate) - parseISO(b.dueDate)); });
  completed.sort(function (a, b) { return new Date(b.completedAt || b.updatedAt || 0) - new Date(a.completedAt || a.updatedAt || 0); });
  return { pending: pending, completed: completed };
}

async function viewProfile(viewer, target) {
  const isSelf = viewer.id === target.id;
  const leaderViewer = isLeader(viewer);
  const canEdit = isSupervisor(viewer);
  const canAssign = leaderViewer;
  const canAddSelf = !leaderViewer;

  if (ViewState.profileFor !== target.id) {
    ViewState.profileFor = target.id;
    ViewState.profileEntity = 'all';
    ViewState.profileStatus = 'all';
  }

  const allTasks = await Store.tasksFor(target.id);
  const stats = Store.summarize(allTasks);
  const breakdown = await Store.entityBreakdown(allTasks);
  const activeEntity = ViewState.profileEntity;
  const activeStatus = ViewState.profileStatus;
  const entityTasks = activeEntity === 'all' ? allTasks : allTasks.filter(function (t) { return t.entity === activeEntity; });
  const counts = Store.summarize(entityTasks);
  const visibleTasks = sortTasks(activeStatus === 'all' ? entityTasks : entityTasks.filter(function (t) { return t.status === activeStatus; }));
  const specialty = getSpecialty(target.specialty);

  const hero = '<section class="profile-hero">' +
    '<div class="profile-main">' +
      avatar(target, 'xl') +
      '<div class="profile-identity">' +
        '<div class="profile-name-row"><h1>' + escapeHtml(target.name) + '</h1>' + specialtyChip(target) + '</div>' +
        '<div class="profile-sub">' +
          '<span>' + escapeHtml(roleInfo(target).label) + '</span><span class="sep"></span>' +
          '<span>عضو منذ ' + fmtDate(target.createdAt, 'compact') + '</span><span class="sep"></span>' +
          '<span>' + fmtNumber(allTasks.length) + ' مهمة مكلف بها</span>' + (target.email ? '<span class="sep"></span><span dir="ltr" class="muted">' + escapeHtml(target.email) + '</span>' : '') +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="profile-hero-actions">' +
      (leaderViewer && !isSelf ? '<a class="btn btn-sm btn-outline-gold" href="#/members">' + icon('arrowRight', 15) + ' دليل الأعضاء</a>' : '') +
      (leaderViewer && !isSelf ? '<button class="btn btn-gold" data-action="open-assign" data-assignee="' + target.id + '">' + icon('plus', 17) + ' تكليف مهمة</button>' : '') +
      (isSelf && !leaderViewer ? '<button class="btn btn-gold" data-action="open-assign">' + icon('plus', 17) + ' إضافة مهمة جديدة</button>' : '') +
      (isSelf ? '<a class="btn btn-sm btn-outline-gold" href="#/settings">' + icon('settings', 15) + ' إعدادات الحساب</a>' : '') +
      '<a class="btn btn-sm btn-outline-gold" href="#/member-report/' + target.id + '" title="تقرير إنجاز قابل للطباعة">' + icon('print', 15) + ' تقرير الإنجاز</a>' +
      (canEdit ? '<button class="btn btn-sm btn-outline-gold" data-action="edit-member" data-member-id="' + target.id + '">' + icon('edit', 15) + ' تعديل الملف الشخصي</button>' : '') +
    '</div>' +
  '</section>';

  const kpi = '<section class="kpi-panel">' +
    '<div class="kpi-donut">' + donut(stats.percent, { size: 132, stroke: 11, caption: 'نسبة الإنجاز' }) + '</div>' +
    '<div class="kpi-main">' +
      '<div class="kpi-heading">' +
        '<h3>' + icon('target', 18) + ' مؤشر الإنجاز الفردي <span class="badge badge-priority prio-high" style="font-size:9px">KPI</span></h3>' +
        '<span class="kpi-percent">' + fmtPercent(stats.percent) + '</span>' +
      '</div>' +
      '<div class="kpi-bar-row"><div class="grow">' + progressBar(stats.percent, 'emerald', 'lg') + '</div><span class="kpi-label">' + fmtNumber(stats.done) + ' من ' + fmtNumber(stats.total) + ' مهمة</span></div>' +
      '<div class="kpi-metrics">' +
        '<div class="kpi-metric">' + icon('checkCircle', 15) + '<div><b>' + fmtNumber(stats.done) + '</b><span>مكتملة</span></div></div>' +
        '<div class="kpi-metric">' + icon('clock', 15) + '<div><b>' + fmtNumber(stats.inprogress) + '</b><span>قيد التنفيذ</span></div></div>' +
        '<div class="kpi-metric">' + icon('sparkles', 15) + '<div><b>' + fmtNumber(stats.new) + '</b><span>جديدة</span></div></div>' +
        '<div class="kpi-metric">' + icon('alert', 15) + '<div><b style="color:var(--danger)">' + fmtNumber(stats.overdue) + '</b><span>متأخرة</span></div></div>' +
      '</div>' +
    '</div>' +
  '</section>';

  const allChip = '<button type="button" class="all-tasks-chip ' + (activeEntity === 'all' ? 'is-active' : '') + '" data-action="profile-entity" data-entity="all" aria-pressed="' + (activeEntity === 'all') + '">' +
    icon('folder', 14) + ' جميع المهام <span class="count">' + fmtNumber(allTasks.length) + '</span></button>';

  const entityCards = breakdown.map(function (row) {
    const entity = row.entity;
    return '<button type="button" class="entity-card tone-' + entity.tone + (activeEntity === entity.id ? ' is-active' : '') + '" data-action="profile-entity" data-entity="' + entity.id + '" aria-pressed="' + (activeEntity === entity.id) + '">' +
      '<div class="entity-card-top"><span class="entity-card-icon">' + icon(entity.icon, 17) + '</span><span class="entity-card-pct">' + fmtPercent(row.percent) + '</span></div>' +
      '<div class="entity-card-name">' + escapeHtml(entity.name) + '</div>' +
      '<div class="entity-card-counts"><span><i style="--c:#2a8662"></i> ' + fmtNumber(row.done) + ' منجزة</span><span><i style="--c:#c08a24"></i> ' + fmtNumber(row.inprogress) + ' جارية</span></div>' +
      progressBar(row.percent, entity.tone, 'sm') +
    '</button>';
  }).join('');

  const statusFilters = [
    { id: 'all', label: 'كل الحالات', count: entityTasks.length },
    { id: 'new', label: 'جديدة', count: counts.new },
    { id: 'inprogress', label: 'قيد التنفيذ', count: counts.inprogress },
    { id: 'done', label: 'مكتملة', count: counts.done }
  ].map(function (f) {
    return '<button class="filter-chip ' + (activeStatus === f.id ? 'is-active' : '') + '" data-action="profile-status" data-status="' + f.id + '">' + f.label + ' <span class="n">' + fmtNumber(f.count) + '</span></button>';
  }).join('');

  const selectedEntity = activeEntity === 'all' ? null : getEntity(activeEntity);
  const split = splitTasks(visibleTasks);
  const renderGrid = function (list) {
    return '<div class="task-grid">' + list.map(function (task) {
      return taskCard(task, { canUpdate: canEdit || (isSelf && !leaderViewer), canEdit: canEdit && !isSelf });
    }).join('') + '</div>';
  };
  const emptyNote = activeStatus === 'all' ? 'لا توجد مهام في هذه الجهة' : 'لا توجد مهام بهذه الحالة';
  let taskGrid = '';
  if (!visibleTasks.length) {
    taskGrid = emptyState(
      emptyNote,
      leaderViewer && !isSelf ? 'يمكنك تكليف العضو بمهمة جديدة توجّه إلى هذه الجهة.' : 'ستظهر المهام هنا فور تكليفك بها.',
      'tasks'
    );
  } else {
    if (split.pending.length) {
      taskGrid += '<div class="task-subhead"><span class="dot pending"></span>المهام غير المكتملة <span class="n">' + fmtNumber(split.pending.length) + '</span></div>' + renderGrid(split.pending);
    }
    if (split.completed.length) {
      taskGrid += '<div class="task-subhead completed"><span class="dot done"></span>المهام المكتملة <span class="n">' + fmtNumber(split.completed.length) + '</span></div>' + renderGrid(split.completed);
    }
  }

  const taskSection = '<section class="card task-list-card">' +
    '<div class="task-list-head">' +
      '<div><h3>' + (selectedEntity ? escapeHtml(selectedEntity.name) : 'جميع مهام ' + escapeHtml(firstName(target.name))) + '</h3>' +
      '<p>' + fmtNumber(visibleTasks.length) + ' مهمة معروضة من إجمالي ' + fmtNumber(entityTasks.length) + ' في هذا النطاق</p></div>' +
      '<div class="task-toolbar">' + statusFilters + '</div>' +
    '</div>' +
    '<div class="task-list-body">' + taskGrid + '</div>' +
  '</section>';

  return '<div class="view-enter">' + hero + kpi +
    '<div class="entity-tabs-head"><h2>' + icon('building', 18) + ' إدارات وجهات المجمع</h2><div>' + allChip + '</div></div>' +
    '<div class="entity-grid">' + entityCards + '</div>' +
    taskSection +
  '</div>';
}

/* ============================================================
   صفحة المهام والتكليفات
   ============================================================ */

function filterTasks() {
  const f = ViewState.taskFilters;
  const q = f.q.trim().toLowerCase();
  return Store.allTasks().filter(function (task) {
    if (f.entity !== 'all' && task.entity !== f.entity) return false;
    if (f.status !== 'all' && task.status !== f.status) return false;
    if (f.priority !== 'all' && task.priority !== f.priority) return false;
    if (f.member !== 'all' && task.assigneeId !== f.member) return false;
    if (q) {
      const assignee = Store.getUser(task.assigneeId);
      const entity = getEntity(task.entity);
      const hay = [task.title, task.description, assignee ? assignee.name : '', entity ? entity.name : ''].join(' ').toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
}

function taskTable(tasks, opts) {
  const options = opts || {};
  if (!tasks.length) {
    return emptyState('لا توجد مهام مطابقة', 'جرّب تعديل عوامل التصفية أو إضافة تكليف جديد.', 'tasks');
  }
  const rows = sortTasks(tasks).map(function (task) {
    const assignee = Store.getUser(task.assigneeId);
    const issuer = Store.getUser(task.assignedById);
    const entity = getEntity(task.entity);
    const overdue = isOverdue(task);
    return '<tr>' +
      '<td><div class="cell-main">' + escapeHtml(clip(task.title, 68)) + '</div><div class="cell-sub">' + entityBadge(task.entity) + (overdue ? overdueBadge(task) : '') + '</div></td>' +
      '<td><div class="cell-person">' + (assignee ? avatar(assignee, 'sm') : '') + '<div><strong>' + escapeHtml(assignee ? assignee.name : '—') + '</strong><span>' + escapeHtml(assignee && getSpecialty(assignee.specialty) ? getSpecialty(assignee.specialty).name : '') + '</span></div></div></td>' +
      '<td>' + escapeHtml(issuer ? roleInfo(issuer).short : '—') + '</td>' +
      '<td class="nowrap">' + fmtDate(task.assignedAt, 'compact') + '</td>' +
      '<td class="nowrap" style="' + (overdue ? 'color:var(--danger);font-weight:700' : '') + '">' + fmtDate(task.dueDate, 'compact') + (overdue ? '<div class="cell-sub" style="color:var(--danger)">' + dueLabel(task.dueDate) + '</div>' : '') + '</td>' +
      '<td>' + priorityBadge(task.priority) + '</td>' +
      '<td>' + statusBadge(task.status, task) + '</td>' +
      '<td><div class="actions-cell">' +
        '<button class="btn btn-outline btn-sm" data-action="task-detail" data-task-id="' + task.id + '">عرض</button>' +
        (options.canManage ? '<button class="btn btn-ghost btn-sm" data-action="edit-task" data-task-id="' + task.id + '" title="تعديل">' + icon('edit', 13) + '</button>' : '') +
      '</div></td>' +
    '</tr>';
  }).join('');
  return '<div class="table-scroll"><table class="data-table">' +
    '<thead><tr><th>المهمة والجهة</th><th>العضو المكلف</th><th>صادر من</th><th>تاريخ التكليف</th><th>الموعد النهائي</th><th>الأولوية</th><th>الحالة</th><th>إجراء</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
  '</table></div>';
}

function taskTableSections(tasks, opts) {
  const split = splitTasks(tasks);
  if (!tasks.length) return taskTable(tasks, opts);
  let out = '';
  if (split.pending.length) {
    out += '<div class="task-subhead"><span class="dot pending"></span>المهام غير المكتملة <span class="n">' + fmtNumber(split.pending.length) + '</span></div>' + taskTable(split.pending, opts);
  }
  if (split.completed.length) {
    out += '<div class="task-subhead completed"><span class="dot done"></span>المهام المكتملة <span class="n">' + fmtNumber(split.completed.length) + '</span></div>' + taskTable(split.completed, opts);
  }
  return out;
}
async function viewTasks(user) {
  const filtered = filterTasks();
  const members = await Store.members();
  const f = ViewState.taskFilters;
  const isFiltered = f.q || f.entity !== 'all' || f.status !== 'all' || f.member !== 'all' || f.priority !== 'all';

  const entityList = Store.entities().length ? Store.entities() : ENTITIES;
  const entityOptions = entityList.map(function (e) {
    return '<option value="' + e.id + '" ' + (f.entity === e.id ? 'selected' : '') + '>' + escapeHtml(e.short) + '</option>';
  }).join('');
  const memberOptions = members.map(function (m) {
    return '<option value="' + m.id + '" ' + (f.member === m.id ? 'selected' : '') + '>' + escapeHtml(m.name) + ' — ' + escapeHtml(getSpecialty(m.specialty) ? getSpecialty(m.specialty).name : '') + '</option>';
  }).join('');
  const statusOptions = ['new', 'inprogress', 'done'].map(function (k) {
    return '<option value="' + k + '" ' + (f.status === k ? 'selected' : '') + '>' + STATUS[k].label + '</option>';
  }).join('');
  const priorityOptions = Object.keys(PRIORITIES).map(function (k) {
    return '<option value="' + k + '" ' + (f.priority === k ? 'selected' : '') + '>' + PRIORITIES[k].label + '</option>';
  }).join('');

  return '<div class="view-enter">' +
    '<div class="section-head" style="margin-top:0">' +
      '<div><h2>' + icon('tasks', 20) + ' المهام والتكليفات</h2><p>إدارة دورة حياة المهام وتوجيهها إلى أعضاء المركز ومتابعة إنجازها.</p></div>' +
      '<button class="btn btn-gold" data-action="open-assign">' + icon('plus', 17) + ' تكليف مهمة جديدة</button>' +
    '</div>' +
    '<form class="filters-card" data-form="task-filters">' +
      '<div class="filter-field filter-search"><label for="task-search">بحث</label><div class="field-input">' + icon('search', 15) + '<input id="task-search" type="search" placeholder="ابحث بعنوان المهمة أو العضو أو الجهة…" value="' + escapeHtml(f.q) + '" data-filter="q"></div></div>' +
      '<div class="filter-field"><label for="filter-entity">الجهة</label><select id="filter-entity" data-filter="entity"><option value="all">كل الجهات</option>' + entityOptions + '</select></div>' +
      '<div class="filter-field"><label for="filter-member">العضو المكلف</label><select id="filter-member" data-filter="member"><option value="all">كل الأعضاء</option>' + memberOptions + '</select></div>' +
      '<div class="filter-field"><label for="filter-status">الحالة</label><select id="filter-status" data-filter="status"><option value="all">كل الحالات</option>' + statusOptions + '</select></div>' +
      '<div class="filter-field"><label for="filter-priority">الأولوية</label><select id="filter-priority" data-filter="priority"><option value="all">كل الأولويات</option>' + priorityOptions + '</select></div>' +
      (isFiltered ? '<button type="button" class="btn btn-ghost btn-sm" data-action="reset-task-filters">' + icon('close', 14) + ' مسح</button>' : '') +
    '</form>' +
    '<div class="stat-grid" style="margin-bottom:14px">' +
      '<div class="stat-card tone-emerald"><span class="stat-icon">' + icon('tasks', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(filtered.length) + '</div><div class="stat-label">نتائج العرض</div></div></div>' +
      '<div class="stat-card tone-gold"><span class="stat-icon">' + icon('clock', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(filtered.filter(function (t) { return t.status === 'inprogress'; }).length) + '</div><div class="stat-label">قيد التنفيذ</div></div></div>' +
      '<div class="stat-card tone-emerald"><span class="stat-icon">' + icon('checkCircle', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(filtered.filter(function (t) { return t.status === 'done'; }).length) + '</div><div class="stat-label">مكتملة</div></div></div>' +
      '<div class="stat-card tone-danger"><span class="stat-icon">' + icon('alert', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(filtered.filter(isOverdue).length) + '</div><div class="stat-label">متأخرة</div></div></div>' +
    '</div>' +
    '<div class="card table-card">' +
      '<div class="table-toolbar"><div><h3>سجل التكليفات</h3><p>إجمالي ' + fmtNumber(Store.allTasks().length) + ' مهمة في النظام</p></div><span class="count">عرض ' + fmtNumber(filtered.length) + ' مهمة</span></div>' +
      taskTableSections(filtered, { canManage: isSupervisor(user) }) +
    '</div>' +
  '</div>';
}

/* ============================================================
   دليل الأعضاء
   ============================================================ */

function memberCard(member) {
  const stats = Store.summarize(Store.tasksFor(member.id));
  const sp = getSpecialty(member.specialty);
  return '<article class="member-card">' +
    '<div class="member-card-head">' +
      avatar(member, 'lg') +
      '<div class="member-card-id"><h3>' + escapeHtml(member.name) + '</h3><p>' + escapeHtml(sp ? sp.name : 'عضو المركز') + '</p></div>' +
      '<span class="member-status-dot ' + (member.active ? '' : 'off') + '" title="' + (member.active ? 'نشط' : 'موقوف') + '"></span>' +
    '</div>' +
    '<div class="row gap-1 wrap">' + specialtyChip(member) + '<span class="badge ' + (member.active ? 'badge-status status-done' : 'badge-status status-new') + '">' + (member.active ? 'نشط' : 'موقوف') + '</span></div>' +
    '<div class="member-card-kpis">' +
      '<div class="member-kpi"><b>' + fmtNumber(stats.total) + '</b><span>إجمالي</span></div>' +
      '<div class="member-kpi"><b>' + fmtNumber(stats.done) + '</b><span>منجزة</span></div>' +
      '<div class="member-kpi"><b>' + fmtNumber(stats.inprogress) + '</b><span>قيد التنفيذ</span></div>' +
    '</div>' +
    '<div class="member-card-progress"><div class="top"><span>مؤشر الإنجاز</span><b>' + fmtPercent(stats.percent) + '</b></div>' + progressBar(stats.percent, stats.percent >= 70 ? 'emerald' : 'gold', 'sm') + '</div>' +
    '<div class="member-card-foot">' +
      '<a class="btn btn-outline btn-sm" href="#/members/' + member.id + '">' + icon('eye', 14) + ' الملف الشخصي</a>' +
      '<a class="btn btn-ghost btn-sm btn-icon" href="#/member-report/' + member.id + '" title="تقرير الإنجاز" aria-label="تقرير الإنجاز">' + icon('print', 14) + '</a>' +
      '<button class="btn btn-gold btn-sm" data-action="open-assign" data-assignee="' + member.id + '" title="تكليف مهمة">' + icon('plus', 14) + ' تكليف</button>' +
    '</div>' +
  '</article>';
}

async function viewMembers(viewer) {
  const active = await Store.members();
  const inactive = (await Store.members(false)).filter(function (m) { return !m.active; });
  let avg = 0;
  if (active.length) {
    const tasksPromises = active.map(function (m) { return Store.tasksFor(m.id); });
    const allMemberTasks = await Promise.all(tasksPromises);
    const totalPct = allMemberTasks.reduce(function (sum, tasks, i) {
      return sum + Store.summarize(tasks).percent;
    }, 0);
    avg = Math.round(totalPct / active.length);
  }
  return '<div class="view-enter">' +
    '<div class="section-head" style="margin-top:0">' +
      '<div><h2>' + icon('users', 20) + ' أعضاء المركز الإعلامي</h2><p>دليل الأعضاء ومؤشرات إنجازهم، مع إمكانية التكليف المباشر.</p></div>' +
      (viewer && isSupervisor(viewer) ? '<button class="btn btn-gold" data-action="open-member">' + icon('userPlus', 17) + ' إضافة عضو</button>' : '') +
    '</div>' +
    '<div class="stat-grid" style="margin-bottom:16px">' +
      '<div class="stat-card tone-emerald"><span class="stat-icon">' + icon('users', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(active.length) + '</div><div class="stat-label">أعضاء نشطون</div></div></div>' +
      '<div class="stat-card tone-gold"><span class="stat-icon">' + icon('award', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtPercent(avg) + '</div><div class="stat-label">متوسط الإنجاز</div></div></div>' +
      '<div class="stat-card tone-blue"><span class="stat-icon">' + icon('camera', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(new Set(active.map(function (m) { return m.specialty; })).size) + '</div><div class="stat-label">تخصصات مختلفة</div></div></div>' +
      '<div class="stat-card tone-danger"><span class="stat-icon">' + icon('power', 21) + '</span><div class="stat-body"><div class="stat-value">' + fmtNumber(inactive.length) + '</div><div class="stat-label">حسابات موقوفة</div></div></div>' +
    '</div>' +
    '<div class="cards-grid">' + active.map(memberCard).join('') + inactive.map(memberCard).join('') + '</div>' +
    (viewer && isSupervisor(viewer) ? leadershipSection() : '') +
    '<section class="card" id="presence-panel" style="margin-top:18px"></section>' +
    (active.length + inactive.length === 0 ? emptyState('لا يوجد أعضاء', 'أضف أول عضو إلى المركز الإعلامي.', 'users') : '') +
  '</div>';
}

/* ============================================================
   فريق القيادة تحت إشراف مشرف التقنية
   ============================================================ */
function leadershipSection() {
  const list = Store.leaders();
  if (!list.length) return '';
  const cards = list.map(function (l) {
    return '<article class="member-card">' +
      '<div class="member-card-head">' + avatar(l, 'lg') +
        '<div class="member-card-id"><h3>' + escapeHtml(l.name) + '</h3><p>' + escapeHtml(roleInfo(l).label) + '</p></div>' +
      '</div>' +
      '<div class="member-card-foot">' +
        '<a class="btn btn-outline btn-sm" href="#/members/' + l.id + '">' + icon('eye', 14) + ' الملف الشخصي</a>' +
        '<button class="btn btn-gold btn-sm" data-action="edit-member" data-member-id="' + l.id + '" title="تعديل">' + icon('edit', 14) + ' تعديل</button>' +
        (l.role === 'supervisor' ? '' : '<button class="btn btn-ghost btn-sm" data-action="admin-force-password" data-member-id="' + l.id + '" title="تغيير كلمة المرور">' + icon('key', 14) + '</button>') +
      '</div>' +
    '</article>';
  }).join('');
  return '<div class="entity-tabs-head" style="margin-top:24px"><h2>' + icon('shield', 18) + ' فريق القيادة (تحت إشرافك)</h2><div></div></div><div class="cards-grid">' + cards + '</div>';
}

/* ============================================================
   فترات التقارير الزمنية
   ============================================================ */
const REPORT_PERIODS = [
  { id: 'month', label: 'شهرية', months: 1 },
  { id: 'quarter', label: '3 شهور', months: 3 },
  { id: 'half', label: '6 شهور', months: 6 },
  { id: 'year', label: 'سنوية', months: 12 }
];

function periodRange(periodId, base) {
  const now = base ? new Date(base) : new Date();
  const period = REPORT_PERIODS.filter(function (p) { return p.id === periodId; })[0];
  if (!period) return null;
  const start = new Date(now.getTime());
  start.setMonth(start.getMonth() - period.months);
  start.setHours(0, 0, 0, 0);
  return { start: start.getTime(), end: now.getTime() + 86400000, label: period.label };
}

function taskInPeriod(task, range) {
  if (!range) return true;
  const dates = [task.completedAt, task.assignedAt, task.createdAt, task.updatedAt];
  for (let i = 0; i < dates.length; i++) {
    if (!dates[i]) continue;
    const t = new Date(dates[i]).getTime();
    if (isNaN(t)) continue;
    if (t >= range.start && t <= range.end) return true;
  }
  return false;
}

function filterByPeriod(tasks, periodId) {
  const range = periodRange(periodId);
  if (!range) return tasks.slice();
  return tasks.filter(function (t) { return taskInPeriod(t, range); });
}

function periodLabel(periodId) {
  const p = REPORT_PERIODS.filter(function (x) { return x.id === periodId; })[0];
  return p ? p.label : 'كل الفترات';
}
/* ============================================================
   التقارير
   ============================================================ */

function signaturesBlock(leaders) {
  const sigRoles = [
    { role: 'supervisor', label: 'مشرف الموقع' },
    { role: 'director', label: 'مدير المركز الإعلامي' },
    { role: 'secretary', label: 'الأمين العام' }
  ];
  return sigRoles.map(function (s) {
    const leader = (leaders || []).filter(function (l) { return l.role === s.role; })[0];
    return '<div class="signature"><div class="line"></div><b>' + escapeHtml(leader ? leader.name : '') + '</b><span>' + escapeHtml(s.label) + '</span></div>';
  }).join('');
}

function reportPeriodBar(periodId, actionName) {
  const buttons = [{ id: 'all', label: 'كل الفترات' }].concat(REPORT_PERIODS).map(function (p) {
    return '<button type="button" class="filter-chip ' + (periodId === p.id ? 'is-active' : '') + '" data-action="' + actionName + '" data-period="' + p.id + '">' + p.label + '</button>';
  }).join('');
  return '<div class="task-toolbar no-print" style="margin-bottom:14px"><span class="muted" style="font-size:11px;margin-inline-end:8px">الفترة الزمنية:</span>' + buttons + '</div>';
}

function periodNote(periodId) {
  if (periodId === 'all') return 'إجمالي كل المهام';
  const range = periodRange(periodId);
  return 'الفترة الزمنية: ' + periodLabel(periodId) + ' (' + fmtDate(new Date(range.start).toISOString()) + ' — ' + fmtDate(todayISO()) + ')';
}

async function viewReports() {
  const period = ViewState.reportPeriod || 'all';
  const allTasks = await Store.allTasks();
  const tasks = filterByPeriod(allTasks, period);
  const stats = Store.summarize(tasks);
  const breakdown = Store.entityBreakdown(tasks);
  const membersList = Store.members();
  const performance = membersList.map(function (user) {
    const userTasks = tasks.filter(function (t) { return t.assigneeId === user.id; });
    return Object.assign({ user: user, tasks: userTasks }, Store.summarize(userTasks));
  }).sort(function (a, b) { return b.percent - a.percent || b.done - a.done; });
  const completed = tasks.filter(function (t) { return t.status === 'done'; })
    .sort(function (a, b) { return new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt); })
    .slice(0, 10);
  const leaders = await Store.leaders();

  const entityRows = breakdown.map(function (row) {
    return '<tr>' +
      '<td>' + escapeHtml(row.entity.name) + '</td>' +
      '<td>' + fmtNumber(row.total) + '</td>' +
      '<td>' + fmtNumber(row.done) + '</td>' +
      '<td>' + fmtNumber(row.inprogress) + '</td>' +
      '<td>' + fmtNumber(row.new) + '</td>' +
      '<td>' + fmtNumber(row.overdue) + '</td>' +
      '<td><strong>' + fmtPercent(row.percent) + '</strong></td>' +
    '</tr>';
  }).join('');

  const memberRows = performance.map(function (p) {
    const sp = getSpecialty(p.user.specialty);
    return '<tr>' +
      '<td>' + escapeHtml(p.user.name) + '</td>' +
      '<td>' + escapeHtml(sp ? sp.name : '—') + '</td>' +
      '<td>' + fmtNumber(p.total) + '</td>' +
      '<td>' + fmtNumber(p.done) + '</td>' +
      '<td>' + fmtNumber(p.inprogress) + '</td>' +
      '<td>' + fmtNumber(p.overdue) + '</td>' +
      '<td><strong>' + fmtPercent(p.percent) + '</strong></td>' +
      '<td class="no-print"><a class="btn btn-ghost btn-sm" href="#/member-report/' + p.user.id + '">' + icon('print', 12) + ' تقرير</a></td>' +
    '</tr>';
  }).join('');

  const completedRows = completed.map(function (task) {
    const assignee = Store.getUser(task.assigneeId);
    const entity = getEntity(task.entity);
    return '<tr>' +
      '<td>' + escapeHtml(clip(task.title, 58)) + '</td>' +
      '<td>' + escapeHtml(entity ? entity.short : '') + '</td>' +
      '<td>' + escapeHtml(assignee ? assignee.name : '') + '</td>' +
      '<td>' + fmtDate(task.completedAt || task.updatedAt, 'compact') + '</td>' +
    '</tr>';
  }).join('');

  const signatures = signaturesBlock(leaders);

  return '<div class="view-enter">' +
    '<div class="section-head no-print" style="margin-top:0">' +
      '<div><h2>' + icon('print', 20) + ' التقرير الإحصائي الشامل</h2><p>ملخص تنفيذي لإنجاز الإدارات والجهات وأداء أعضاء المركز الإعلامي.</p></div>' +
      '<div class="row gap-1 wrap"><button class="btn btn-gold" data-action="print-report">' + icon('print', 16) + ' طباعة التقرير</button><button class="btn btn-outline" data-action="export-csv">' + icon('download', 16) + ' تصدير CSV</button></div>' +
    '</div>' +
    reportPeriodBar(period, 'report-period') +
    '<div class="report-shell report-one-page">' +
      '<div class="report-head"><div class="report-seal">' + logoSeal() + '</div><div class="report-title"><h1>المركز الإعلامي لمجمع البحوث الإسلامية</h1><p>تقرير إنجاز الإدارات والجهات وأداء الأعضاء — ' + escapeHtml(periodLabel(period)) + '</p></div><div class="report-meta">تاريخ الإصدار<br><strong>' + fmtDate(todayISO()) + '</strong><br><span>سري — للاستخدام الداخلي</span></div></div>' +
      '<div class="report-period-note">' + escapeHtml(periodNote(period)) + '</div>' +
      '<div class="report-kpis">' +
        '<div class="report-kpi"><b>' + fmtNumber(stats.total) + '</b><span>إجمالي المهام</span></div>' +
        '<div class="report-kpi"><b>' + fmtNumber(stats.done) + '</b><span>المهام المكتملة</span></div>' +
        '<div class="report-kpi"><b>' + fmtNumber(stats.inprogress) + '</b><span>قيد التنفيذ</span></div>' +
        '<div class="report-kpi"><b>' + fmtPercent(stats.percent) + '</b><span>نسبة الإنجاز العام</span></div>' +
      '</div>' +
      '<div class="report-section"><h2>إنجاز الإدارات والجهات</h2><table class="report-table"><thead><tr><th>الإدارة / الجهة</th><th>الإجمالي</th><th>منجزة</th><th>قيد التنفيذ</th><th>جديدة</th><th>متأخرة</th><th>النسبة</th></tr></thead><tbody>' + entityRows + '</tbody><tfoot><tr><td>الإجمالي العام</td><td>' + fmtNumber(stats.total) + '</td><td>' + fmtNumber(stats.done) + '</td><td>' + fmtNumber(stats.inprogress) + '</td><td>' + fmtNumber(stats.new) + '</td><td>' + fmtNumber(stats.overdue) + '</td><td>' + fmtPercent(stats.percent) + '</td></tr></tfoot></table></div>' +
      '<div class="report-section"><h2>أداء أعضاء المركز الإعلامي</h2><table class="report-table"><thead><tr><th>العضو</th><th>التخصص</th><th>الإجمالي</th><th>منجزة</th><th>قيد التنفيذ</th><th>متأخرة</th><th>نسبة الإنجاز</th><th class="no-print"></th></tr></thead><tbody>' + memberRows + '</tbody></table></div>' +
      '<div class="report-section"><h2>أحدث المهام المكتملة</h2><table class="report-table"><thead><tr><th>المهمة</th><th>الجهة</th><th>العضو</th><th>تاريخ الإنجاز</th></tr></thead><tbody>' + completedRows + '</tbody></table></div>' +
      '<div class="report-signatures">' + signatures + '</div>' +
      '<div class="report-meta" style="margin-top:20px;text-align:center">أُصدر هذا التقرير آلياً من منظومة المركز الإعلامي — ' + fmtDateTime(new Date().toISOString()) + '</div>' +
    '</div>' +
  '</div>';
}
/* ============================================================
   الإعدادات
   ============================================================ */

function settingsIdentity() {
  const settings = Store.state.settings;
  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('image', 18) + ' الهوية والشعار</h3><div class="sub">شعار المجمع والاسم المعروض في الواجهة</div></div></div>' +
    '<div class="settings-body">' +
      '<div class="logo-preview">' + previewLogo() + '</div>' +
      '<div class="logo-actions">' +
        '<button class="btn btn-outline btn-sm" data-action="upload-logo">' + icon('upload', 15) + ' رفع شعار جديد</button>' +
        (settings.logoData ? '<button class="btn btn-ghost btn-sm" data-action="reset-logo">' + icon('refresh', 14) + ' استعادة الافتراضي</button>' : '') +
      '</div>' +
      '<div class="form-hint" style="margin-top:6px">PNG أو SVG أو JPG — بحد أقصى 1.5 ميجابايت. يُفضّل شعار بخلفية شفافة.</div>' +
      '<div class="settings-block">' +
        '<h4>' + icon('building', 15) + ' اسم المركز</h4>' +
        '<form data-form="identity" class="stack gap-1">' +
          '<input type="text" name="centerName" value="' + escapeHtml(settings.centerName || APP_META.name) + '" required maxlength="90" aria-label="اسم المركز">' +
          '<div class="row gap-1"><button class="btn btn-sm" type="submit">' + icon('check', 14) + ' حفظ الاسم</button><button class="btn btn-ghost btn-sm" type="button" data-action="reset-center-name">استعادة الاسم الرسمي</button></div>' +
        '</form>' +
      '</div>' +
    '</div>' +
  '</section>';
}

function settingsAccount(user) {
  const role = roleInfo(user);
  const sp = getSpecialty(user.specialty);
  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('user', 18) + ' الحساب الشخصي</h3><div class="sub">بياناتك وكلمة المرور</div></div></div>' +
    '<div class="settings-body">' +
      '<div class="row gap-2" style="margin-bottom:14px">' + avatar(user, 'lg') + '<div><strong style="font-size:14px">' + escapeHtml(user.name) + '</strong><div class="muted" style="font-size:10.5px">' + escapeHtml(role.label) + (sp ? ' • ' + escapeHtml(sp.name) : '') + '</div></div></div>' +
      '<div class="info-list">' +
        '<div class="info-row"><span class="k">اسم المستخدم</span><span class="v"><code>' + escapeHtml(user.username) + '</code></span></div>' +
        '<div class="info-row"><span class="k">الصفة</span><span class="v">' + escapeHtml(role.short) + '</span></div>' +
        '<div class="info-row"><span class="k">البريد الإلكتروني</span><span class="v"><code dir="ltr">' + escapeHtml(user.email || '—') + '</code></span></div>' +
        '<div class="info-row"><span class="k">التخصص</span><span class="v">' + escapeHtml(sp ? sp.name : '—') + '</span></div>' +
        '<div class="info-row"><span class="k">تاريخ الانضمام</span><span class="v">' + fmtDate(user.createdAt) + '</span></div>' +
      '</div>' +
      (canChangePassword(user)
        ? '<div class="settings-block">' +
          '<h4>' + icon('key', 15) + ' تغيير كلمة المرور</h4>' +
          '<form data-form="password" class="stack gap-1">' +
            '<input type="password" name="current" placeholder="كلمة المرور الحالية" autocomplete="current-password" required>' +
            '<input type="password" name="next" placeholder="كلمة المرور الجديدة (٦ أحرف على الأقل)" autocomplete="new-password" minlength="6" required>' +
            '<input type="password" name="confirm" placeholder="تأكيد كلمة المرور الجديدة" autocomplete="new-password" minlength="6" required>' +
            '<button class="btn btn-sm" type="submit" style="width:fit-content">' + icon('save', 14) + ' تحديث كلمة المرور</button>' +
          '</form>' +
        '</div>'
        : '<div class="form-hint" style="margin-top:12px">' + icon('shield', 14) + ' تغيير كلمة المرور لحسابك يخضع لسيطرة مشرف التقنية.</div>') +
    '</div>' +
  '</section>';
}

function canChangePassword(user) {
  if (!user) return false;
  if (isSupervisor(user)) return true;
  return user.role === 'member';
}

function settingsReadonlyIdentity() {
  const settings = Store.state.settings;
  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('image', 18) + ' الهوية والشعار</h3><div class="sub">الشعار والاسم المعروض (للعرض فقط)</div></div></div>' +
    '<div class="settings-body">' +
      '<div class="logo-preview">' + previewLogo() + '</div>' +
      '<div class="info-list">' +
        '<div class="info-row"><span class="k">اسم المركز</span><span class="v">' + escapeHtml(settings.centerName || APP_META.name) + '</span></div>' +
      '</div>' +
      '<div class="form-hint" style="margin-top:8px">التعديل على الهوية والشعار لمشرف التقنية فقط.</div>' +
    '</div>' +
  '</section>';
}

async function settingsMembersReadonly() {
  const members = await Store.members(false);
  const tasksPromises = members.map(function (m) { return Store.tasksFor(m.id); });
  const allMemberTasks = await Promise.all(tasksPromises);
  const rows = members.map(function (m, i) {
    const sp = getSpecialty(m.specialty);
    const stats = Store.summarize(allMemberTasks[i]);
    return '<tr>' +
      '<td><div class="cell-person">' + avatar(m, 'sm') + '<div><strong>' + escapeHtml(m.name) + '</strong><span>' + escapeHtml(m.username) + '</span></div></div></td>' +
      '<td>' + escapeHtml(sp ? sp.name : '—') + '</td>' +
      '<td>' + fmtNumber(stats.total) + ' مهمة</td>' +
      '<td><div class="progress-mini">' + progressBar(stats.percent, 'emerald', 'sm') + '<b>' + fmtPercent(stats.percent) + '</b></div></td>' +
      '<td>' + (m.active ? '<span class="badge badge-status status-done">نشط</span>' : '<span class="badge badge-status status-new">موقوف</span>') + '</td>' +
      '<td><a class="btn btn-outline btn-sm" href="#/members/' + m.id + '">' + icon('eye', 13) + ' الملف</a></td>' +
    '</tr>';
  }).join('');

  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('users', 18) + ' أعضاء المركز</h3><div class="sub">متابعة فقط — التعديل والباسوردات لمشرف التقنية</div></div></div>' +
    '<div class="table-scroll"><table class="data-table" style="min-width:680px"><thead><tr><th>العضو</th><th>التخصص</th><th>المهام</th><th>الإنجاز</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="table-footer"><span>الإجمالي ' + fmtNumber(members.length) + '</span></div>' +
  '</section>';
}

async function settingsMembers() {
  const members = await Store.members(false);
  const tasksPromises = members.map(function (m) { return Store.tasksFor(m.id); });
  const allMemberTasks = await Promise.all(tasksPromises);
  const rows = members.map(function (m, i) {
    const sp = getSpecialty(m.specialty);
    const stats = Store.summarize(allMemberTasks[i]);
    return '<tr>' +
      '<td><div class="cell-person">' + avatar(m, 'sm') + '<div><strong>' + escapeHtml(m.name) + '</strong><span>' + escapeHtml(m.username) + '</span></div></div></td>' +
      '<td>' + escapeHtml(sp ? sp.name : '—') + '</td>' +
      '<td>' + fmtNumber(stats.total) + ' مهمة</td>' +
      '<td><div class="progress-mini">' + progressBar(stats.percent, 'emerald', 'sm') + '<b>' + fmtPercent(stats.percent) + '</b></div></td>' +
      '<td>' + (m.active ? '<span class="badge badge-status status-done">نشط</span>' : '<span class="badge badge-status status-new">موقوف</span>') + '</td>' +
      '<td><div class="actions-cell">' +
        '<button class="btn btn-outline btn-sm" data-action="edit-member" data-member-id="' + m.id + '">تعديل</button>' +
        (m.role === 'supervisor' ? '' : '<button class="btn btn-ghost btn-sm" data-action="admin-force-password" data-member-id="' + m.id + '" title="تغيير كلمة المرور">' + icon('key', 13) + ' تغيير كلمة المرور</button>') +
        '<button class="btn btn-ghost btn-sm" data-action="reset-member-password" data-member-id="' + m.id + '" title="إعادة كلمة المرور">' + icon('key', 13) + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-action="toggle-member" data-member-id="' + m.id + '" title="' + (m.active ? 'إيقاف الحساب' : 'تنشيط الحساب') + '">' + icon('power', 13) + '</button>' +
      '</div></td>' +
    '</tr>';
  }).join('');

  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('users', 18) + ' إدارة الأعضاء</h3><div class="sub">إضافة حسابات الأعضاء وتعديلها وإيقافها</div></div>' +
    '<button class="btn btn-gold btn-sm" data-action="open-member">' + icon('userPlus', 15) + ' إضافة عضو</button></div>' +
    '<div class="table-scroll"><table class="data-table" style="min-width:760px"><thead><tr><th>العضو</th><th>التخصص</th><th>المهام</th><th>الإنجاز</th><th>الحالة</th><th>إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="table-footer"><span>كلمة المرور الافتراضية للحسابات الجديدة: <code style="direction:ltr;display:inline-block">' + APP_META.demoPassword + '</code></span><span>إجمالي ' + fmtNumber(members.length) + ' عضواً</span></div>' +
  '</section>';
}

async function settingsBackup(user) {
  const isLeaderUser = isSupervisor(user);
  const membersCount = Store.members(false).length;
  const tasksCount = Store.allTasks().length;
  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('shield', 18) + ' النسخ الاحتياطي والبيانات</h3><div class="sub">تصدير البيانات وإعادة تعيين النسخة التجريبية</div></div></div>' +
    '<div class="settings-body">' +
      '<div class="info-list" style="margin-bottom:12px">' +
        '<div class="info-row"><span class="k">عدد الأعضاء</span><span class="v">' + fmtNumber(membersCount) + '</span></div>' +
        '<div class="info-row"><span class="k">عدد المهام</span><span class="v">' + fmtNumber(tasksCount) + '</span></div>' +
        '<div class="info-row"><span class="k">آخر تحديث</span><span class="v">' + fmtDateTime(Store.state.meta.updatedAt) + '</span></div>' +
      '</div>' +
      '<div class="backup-actions">' +
        (isLeaderUser ? '<button class="backup-action" data-action="export-json">' + icon('download', 17) + '<span><strong>تنزيل نسخة احتياطية</strong><span>ملف JSON يشمل المهام والأعضاء والجهات والإعدادات</span></span></button>' : '') +
        (isLeaderUser ? '<button class="backup-action danger" data-action="reset-data">' + icon('refresh', 17) + '<span><strong>إعادة تعيين بيانات المهام</strong><span>حذف المهام الحالية والعودة للبيانات التجريبية مع الحفاظ على الحسابات</span></span></button>' : '') +
        (isLeaderUser ? '<button class="backup-action danger" data-action="clear-tasks">' + icon('trash', 17) + '<span><strong>حذف جميع المهام</strong><span>حذف كل المهام الحالية نهائياً للبدء من الصفر (لا يجوز حذف المهام إلا بمشرف التقنية)</span></span></button>' : '') +
        '<button class="backup-action" data-action="logout">' + icon('logout', 17) + '<span><strong>تسجيل الخروج</strong><span>إنهاء الجلسة الحالية على هذا الجهاز</span></span></button>' +
      '</div>' +
      '<div class="form-hint" style="margin-top:10px">لا تحتوي النسخة الاحتياطية على كلمات المرور. لاستعادة البيانات الكاملة استخدم نسخ MongoDB Atlas الاحتياطية.</div>' +
    '</div>' +
  '</section>';
}

async function settingsAbout(user) {
  const leaders = await Store.leaders();
  return '<section class="card settings-card">' +
    '<div class="card-head"><div><h3>' + icon('info', 18) + ' حول النظام</h3><div class="sub">معلومات المنصة والتثبيت</div></div></div>' +
    '<div class="settings-body">' +
      '<div class="install-card">' +
        '<span class="install-icon">' + icon('download', 23) + '</span>' +
        '<div class="grow">' +
          '<h4 style="margin-bottom:3px">تثبيت التطبيق على جهازك</h4>' +
          '<p class="muted" style="font-size:10.5px;line-height:1.8">يعمل النظام كتطبيق ويب تقدمي (PWA) ويمكن تثبيته على الهاتف أو الكمبيوتر والوصول إليه دون متصفح.</p>' +
          '<div class="row gap-1 wrap" style="margin-top:8px"><button class="btn btn-sm" data-action="install-app">' + icon('download', 14) + ' تثبيت التطبيق</button><span class="badge badge-status ' + (navigator.onLine ? 'status-done' : 'status-new') + '">' + (navigator.onLine ? 'متصل' : 'غير متصل') + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="settings-block">' +
        '<h4>' + icon('shield', 15) + ' الهيكل القيادي</h4>' +
        '<div class="info-list">' + leaders.map(function (l) {
          return '<div class="info-row"><span class="k">' + escapeHtml(roleInfo(l).short) + '</span><span class="v">' + escapeHtml(l.name) + '</span></div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="settings-block">' +
        '<div class="info-list">' +
          '<div class="info-row"><span class="k">إصدار النظام</span><span class="v">' + APP_META.version + '</span></div>' +
          '<div class="info-row"><span class="k">وضع التشغيل</span><span class="v">تطبيق ويب تقدمي — MongoDB Atlas</span></div>' +
          '<div class="info-row"><span class="k">المستخدم الحالي</span><span class="v">' + escapeHtml(user.name) + '</span></div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</section>';
}

async function viewSettings(user) {
  const supervisor = isSupervisor(user);
  const leaderView = isLeader(user);

  if (leaderView) {
    const identityBlock = supervisor ? await settingsIdentity() : settingsReadonlyIdentity();
    const membersBlock = supervisor ? await settingsMembers() : await settingsMembersReadonly();
    return '<div class="view-enter">' +
      '<div class="section-head" style="margin-top:0"><div><h2>' + icon('settings', 20) + ' إعدادات النظام</h2><p>' + (supervisor ? 'إدارة الهوية والشعار والحسابات والنسخ الاحتياطي.' : 'متابعة الأعضاء والحساب الشخصي — التعديل والباسوردات والصلاحيات تخضع لسيطرة مشرف التقنية.') + '</p></div></div>' +
      (supervisor ? '' : '<div class="identity-note no-print" style="margin-bottom:14px">' + icon('shield', 15) + ' <span>صلاحياتك متابعة فقط. التعديل على التطبيق والأعضاء والباسوردات وتغيير الصلاحيات يخضع لمشرف التقنية.</span></div>') +
      '<div class="settings-grid">' +
        identityBlock +
        await settingsAccount(user) +
        '<div class="span-2">' + membersBlock + '</div>' +
        await settingsBackup(user) +
        await settingsAbout(user) +
      '</div>' +
    '</div>';
  }
  return '<div class="view-enter">' +
    '<div class="section-head" style="margin-top:0"><div><h2>' + icon('settings', 20) + ' إعدادات حسابي</h2><p>بياناتك الشخصية وكلمة المرور وإعدادات التطبيق.</p></div></div>' +
    '<div class="settings-grid">' +
      await settingsAccount(user) +
      await settingsBackup(user) +
      '<div class="span-2">' + await settingsAbout(user) + '</div>' +
    '</div>' +
  '</div>';
}
/* ============================================================
   تقرير الإنجاز الفردي للعضو (صفحة منفصلة قابلة للطباعة — ورقة A4 واحدة)
   ============================================================ */
async function viewMemberReport(viewer, target) {
  const period = ViewState.memberReportPeriod || 'all';
  const leaderViewer = isLeader(viewer);
  const canPrint = viewer.id === target.id || leaderViewer;

  const allTasks = await Store.tasksFor(target.id);
  const tasks = filterByPeriod(allTasks, period);
  const stats = Store.summarize(tasks);
  const breakdown = Store.entityBreakdown(tasks).filter(function (r) { return r.total > 0; });
  const completed = tasks.filter(function (t) { return t.status === 'done'; })
    .sort(function (a, b) { return new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt); });
  const pending = tasks.filter(function (t) { return t.status !== 'done'; })
    .sort(function (a, b) { return taskCreatedAt(b) - taskCreatedAt(a); });
  const leaders = await Store.leaders();
  const specialty = getSpecialty(target.specialty);

  const entityRows = breakdown.map(function (row) {
    return '<tr>' +
      '<td>' + escapeHtml(row.entity.name) + '</td>' +
      '<td>' + fmtNumber(row.total) + '</td>' +
      '<td>' + fmtNumber(row.done) + '</td>' +
      '<td>' + fmtNumber(row.inprogress) + '</td>' +
      '<td>' + fmtNumber(row.overdue) + '</td>' +
      '<td><strong>' + fmtPercent(row.percent) + '</strong></td>' +
    '</tr>';
  }).join('');

  const taskRow = function (task) {
    const entity = getEntity(task.entity);
    return '<tr>' +
      '<td>' + escapeHtml(clip(task.title, 60)) + '</td>' +
      '<td>' + escapeHtml(entity ? entity.short : '') + '</td>' +
      '<td>' + fmtDate(task.assignedAt, 'compact') + '</td>' +
      '<td>' + fmtDate(task.dueDate, 'compact') + '</td>' +
      '<td>' + statusBadge(task.status, task) + '</td>' +
      '<td>' + fmtDate(task.completedAt || '', 'compact') + '</td>' +
    '</tr>';
  };

  return '<div class="view-enter">' +
    '<div class="section-head no-print" style="margin-top:0">' +
      '<div><h2>' + icon('print', 20) + ' تقرير إنجاز ' + escapeHtml(firstName(target.name)) + '</h2><p>تقرير إنجاز فردي منفصل لكل عضو — قابل للطباعة على ورقة A4 واحدة.</p></div>' +
      '<div class="row gap-1 wrap">' +
        (canPrint ? '<button class="btn btn-gold" data-action="print-report">' + icon('print', 16) + ' طباعة التقرير</button>' : '') +
        '<a class="btn btn-outline" href="#/members/' + target.id + '">' + icon('arrowRight', 16) + ' الملف الشخصي</a>' +
      '</div>' +
    '</div>' +
    reportPeriodBar(period, 'member-report-period') +
    '<div class="report-shell report-one-page member-report">' +
      '<div class="report-head">' +
        '<div class="report-seal">' + logoSeal() + '</div>' +
        '<div class="report-title"><h1>تقرير إنجاز العضو</h1><p>المركز الإعلامي لمجمع البحوث الإسلامية</p></div>' +
        '<div class="report-meta">تاريخ الإصدار<br><strong>' + fmtDate(todayISO()) + '</strong><br><span>سري — للاستخدام الداخلي</span></div>' +
      '</div>' +
      '<div class="member-report-id">' + avatar(target, 'lg') +
        '<div><h2 style="margin:0">' + escapeHtml(target.name) + '</h2>' +
        '<p class="muted" style="margin:3px 0 0;font-size:11px">' + escapeHtml(roleInfo(target).label) + (specialty ? ' • ' + escapeHtml(specialty.name) : '') + '</p>' +
        '<p class="muted" style="margin:2px 0 0;font-size:10px">المستخدم: <code>' + escapeHtml(target.username) + '</code></p></div>' +
      '</div>' +
      '<div class="report-period-note">' + escapeHtml(periodNote(period)) + '</div>' +
      '<div class="report-kpis">' +
        '<div class="report-kpi"><b>' + fmtNumber(stats.total) + '</b><span>إجمالي المهام</span></div>' +
        '<div class="report-kpi"><b>' + fmtNumber(stats.done) + '</b><span>مكتملة</span></div>' +
        '<div class="report-kpi"><b>' + fmtNumber(stats.inprogress) + '</b><span>قيد التنفيذ</span></div>' +
        '<div class="report-kpi"><b>' + fmtPercent(stats.percent) + '</b><span>نسبة الإنجاز</span></div>' +
      '</div>' +
      (breakdown.length ? '<div class="report-section"><h2>توزيع الإنجاز على الإدارات والجهات</h2><table class="report-table"><thead><tr><th>الإدارة / الجهة</th><th>الإجمالي</th><th>منجزة</th><th>قيد التنفيذ</th><th>متأخرة</th><th>النسبة</th></tr></thead><tbody>' + entityRows + '</tbody></table></div>' : '') +
      '<div class="report-section"><h2>المهام غير المكتملة <span class="n" style="font-size:9px;color:var(--muted)">(' + fmtNumber(pending.length) + ')</span></h2><table class="report-table"><thead><tr><th>المهمة</th><th>الجهة</th><th>التكليف</th><th>الموعد النهائي</th><th>الحالة</th><th>الإنجاز</th></tr></thead><tbody>' +
        (pending.length ? pending.map(taskRow).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">لا توجد مهام غير مكتملة</td></tr>') +
      '</tbody></table></div>' +
      '<div class="report-section"><h2>المهام المكتملة <span class="n" style="font-size:9px;color:var(--muted)">(' + fmtNumber(completed.length) + ')</span></h2><table class="report-table"><thead><tr><th>المهمة</th><th>الجهة</th><th>التكليف</th><th>الموعد النهائي</th><th>الحالة</th><th>الإنجاز</th></tr></thead><tbody>' +
        (completed.length ? completed.map(taskRow).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">لا توجد مهام مكتملة</td></tr>') +
      '</tbody></table></div>' +
      '<div class="report-signatures">' + signaturesBlock(leaders) + '</div>' +
      '<div class="report-meta" style="margin-top:18px;text-align:center">أُصدر هذا التقرير آلياً من منظومة المركز الإعلامي — ' + fmtDateTime(new Date().toISOString()) + '</div>' +
    '</div>' +
  '</div>';
}
