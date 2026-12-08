'use strict';

/* ============================================================
   المتجر — طبقة وسيطة بين الواجهة وواجهة API
   يحتفظ بذاكرة محلية متزامنة للقراءة السريعة، ويحدّثها من MongoDB
   بعد كل عملية كتابة.
   ============================================================ */

const Store = (function () {
  let currentUserData = null;
  let isInitialized = false;
  let initPromise = null;
  let lastUpdated = null;

  const subscribers = new Set();
  const usersCache = {};
  let tasksCache = [];
  let presenceCache = { users: [], active: [], onlineCount: 0, now: null };
  let entitiesCache = [];
  let settingsCache = {
    centerName: (typeof APP_META !== 'undefined' && APP_META.name) || 'المركز الإعلامي لمجمع البحوث الإسلامية',
    logoData: null,
  };

  const LEADER_ROLES = ['secretary', 'director', 'supervisor'];
  const ROLE_ORDER = { secretary: 1, director: 2, supervisor: 3, member: 4 };

  function idOf(value) {
    if (!value) return '';
    if (typeof value === 'object') return String(value._id || value.id || '');
    return String(value);
  }

  function emit() {
    const state = getState();
    subscribers.forEach(function (fn) {
      try { fn(state); } catch (error) { console.error(error); }
    });
  }

  function getState() {
    return {
      user: currentUserData,
      isAuthenticated: !!currentUserData,
      isInitialized: isInitialized,
      settings: settingsCache,
      meta: { updatedAt: lastUpdated || new Date().toISOString() },
    };
  }

  function subscribe(fn) {
    subscribers.add(fn);
    return function () { subscribers.delete(fn); };
  }

  function cacheUser(user) {
    if (!user) return null;
    const id = idOf(user);
    if (!id) return null;

    const previous = usersCache[id] || {};
    const next = {
      id: id,
      _id: id,
      name: user.name !== undefined ? user.name : (previous.name || ''),
      username: user.username !== undefined ? user.username : (previous.username || ''),
      role: user.role || previous.role || 'member',
      specialty: user.specialty !== undefined ? user.specialty : (previous.specialty || null),
      title: user.title !== undefined ? user.title : (previous.title || ''),
      email: user.email !== undefined ? (user.email || null) : (previous.email || null),
      mustChangePassword: user.mustChangePassword !== undefined ? !!user.mustChangePassword : !!previous.mustChangePassword,
      active: user.active !== undefined ? user.active : (previous.active !== false),
      createdAt: user.createdAt || previous.createdAt || null,
    };
    usersCache[id] = next;
    return next;
  }

  function normalizeTask(task) {
    if (!task) return null;
    const id = idOf(task);
    const assignee = task.assigneeId;
    const issuer = task.assignedById;

    if (assignee && typeof assignee === 'object') cacheUser(assignee);
    if (issuer && typeof issuer === 'object') cacheUser(issuer);

    return {
      id: id,
      _id: id,
      title: task.title || '',
      entity: task.entity || '',
      assigneeId: idOf(assignee),
      assignedById: idOf(issuer),
      assignedAt: task.assignedAt || '',
      dueDate: task.dueDate || '',
      priority: task.priority || 'normal',
      status: task.status || 'new',
      description: task.description || '',
      updates: (task.updates || []).map(function (update) {
        if (update.by && typeof update.by === 'object') cacheUser(update.by);
        return {
          id: update.id || '',
          by: idOf(update.by),
          at: update.at || '',
          status: update.status || 'new',
          note: update.note || '',
          link: update.link || '',
        };
      }),
      createdAt: task.createdAt || null,
      updatedAt: task.updatedAt || null,
      completedAt: task.completedAt || null,
      selfCreated: !!task.selfCreated,
    };
  }

  function normalizeEntity(entity) {
    return {
      id: entity.id,
      name: entity.name,
      short: entity.short,
      icon: entity.icon || 'folder',
      tone: entity.tone || 'emerald',
    };
  }

  async function loadAll() {
    const results = await Promise.all([
      API.getDirectory(),
      API.getTasks({}),
      API.getEntities(),
      API.getSettings(),
    ]);

    const directory = results[0] || [];
    const tasks = results[1] || [];
    const entities = results[2] || [];
    const settings = results[3] || {};

    directory.forEach(cacheUser);
    tasksCache = tasks.map(normalizeTask).filter(Boolean);
    entitiesCache = entities.length
      ? entities.map(normalizeEntity)
      : (typeof ENTITIES !== 'undefined' ? ENTITIES.map(normalizeEntity) : []);

    settingsCache = {
      centerName: settings.centerName || settingsCache.centerName,
      logoData: settings.logoData || null,
    };
    lastUpdated = new Date().toISOString();
  }

  async function init() {
    if (isInitialized) return getState();
    if (initPromise) return initPromise;

    initPromise = (async function () {
      try {
        const settings = await API.getSettings();
        settingsCache = {
          centerName: settings.centerName || settingsCache.centerName,
          logoData: settings.logoData || null,
        };
      } catch (error) {
        console.warn('تعذّر تحميل إعدادات المركز:', error.message);
      }

      const token = API.getToken();
      if (token) {
        try {
          currentUserData = cacheUser(await API.getMe());
          try {
            await loadAll();
          } catch (error) {
            console.warn('تعذّر تحميل بيانات النظام:', error.message);
          }
        } catch (error) {
          API.setToken('');
          currentUserData = null;
        }
      }

      isInitialized = true;
      emit();
      return getState();
    })();

    return initPromise;
  }

  function currentUser() {
    return currentUserData;
  }

  async function login(username, password) {
    try {
      const data = await API.login(username, password);
      currentUserData = cacheUser(data);

      try {
        await loadAll();
      } catch (error) {
        console.warn('تم الدخول لكن تعذّر تحميل البيانات:', error.message);
      }

      isInitialized = true;
      emit();
      return { ok: true, user: currentUserData };
    } catch (error) {
      return { ok: false, error: error.message || 'تعذّر تسجيل الدخول.' };
    }
  }

  function logout() {
    API.logout();
    currentUserData = null;
    tasksCache = [];
    Object.keys(usersCache).forEach(function (key) { delete usersCache[key]; });
    lastUpdated = null;
    isInitialized = false;
    initPromise = null;
    emit();
  }

  async function refresh() {
    await loadAll();
    emit();
  }

  function reloadFromStorage() {
    return refresh();
  }

  function allUsers() {
    return Object.keys(usersCache)
      .map(function (id) { return usersCache[id]; })
      .sort(function (a, b) {
        return (ROLE_ORDER[a.role] || 9) - (ROLE_ORDER[b.role] || 9) || String(a.name).localeCompare(String(b.name), 'ar');
      });
  }

  function members(activeOnly) {
    const list = allUsers().filter(function (user) { return user.role === 'member'; });
    if (activeOnly === false) return list;
    return list.filter(function (user) { return user.active !== false; });
  }

  function leaders() {
    return allUsers().filter(function (user) { return LEADER_ROLES.indexOf(user.role) > -1; });
  }

  function getUserSync(id) {
    const key = idOf(id);
    return key ? (usersCache[key] || null) : null;
  }

  function getUser(id) {
    return getUserSync(id);
  }

  function getEntity(id) {
    return entitiesCache.find(function (entity) { return entity.id === id; }) || null;
  }

  function entities() {
    return entitiesCache.slice();
  }

  function getTask(id) {
    const key = idOf(id);
    return tasksCache.find(function (task) { return task.id === key; }) || null;
  }

  function allTasks() {
    return tasksCache.slice();
  }

  function tasksFor(userId) {
    const key = idOf(userId);
    return tasksCache.filter(function (task) { return task.assigneeId === key; });
  }

  function isLeaderUser(user) {
    return !!user && LEADER_ROLES.indexOf(user.role) > -1;
  }

  function assertLeader(message) {
    if (!isLeaderUser(currentUserData)) {
      throw new Error(message || 'لا تملك صلاحية تنفيذ هذا الإجراء.');
    }
  }

  function isSupervisorUser(user) {
    return !!user && user.role === 'supervisor';
  }

  function assertSupervisor(message) {
    if (!isSupervisorUser(currentUserData)) {
      throw new Error(message || 'لا تملك صلاحية تنفيذ هذا الإجراء. هذا الإجراء لمشرف التقنية فقط.');
    }
  }

  async function refreshUsers() {
    const users = await API.getDirectory();
    (users || []).forEach(cacheUser);
  }

  async function refreshPresence() {
    try {
      const data = await API.getPresence();
      presenceCache = data || presenceCache;
      emit();
    } catch (e) {}
    return presenceCache;
  }

  function presence() { return presenceCache; }
  function activeNow() { return presenceCache.active || []; }
  function onlineCount() { return presenceCache.onlineCount || 0; }
  function isOnline(id) { const uid = idOf(id); return (presenceCache.users || []).some(function (u) { return idOf(u._id || u.id) === uid && u.online; }); }

  async function refreshTasks() {
    const tasks = await API.getTasks({});
    tasksCache = (tasks || []).map(normalizeTask).filter(Boolean);
    lastUpdated = new Date().toISOString();
  }

  async function createTask(payload) {
    if (!currentUserData) throw new Error('انتهت الجلسة، يرجى تسجيل الدخول مجدداً.');
    const created = await API.createTask({
      title: payload.title,
      entity: payload.entity,
      assigneeId: idOf(payload.assigneeId),
      assignedAt: payload.assignedAt,
      dueDate: payload.dueDate,
      priority: payload.priority || 'normal',
      description: payload.description || '',
    });
    await refreshTasks();
    emit();
    return getTask(idOf(created)) || normalizeTask(created);
  }

  async function updateTask(taskId, payload) {
    assertSupervisor('لا تملك صلاحية تعديل المهام.');
    await API.updateTask(idOf(taskId), {
      title: payload.title,
      entity: payload.entity,
      assigneeId: idOf(payload.assigneeId),
      assignedAt: payload.assignedAt,
      dueDate: payload.dueDate,
      priority: payload.priority,
      description: payload.description,
      status: payload.status || undefined,
    });
    await refreshTasks();
    emit();
    return getTask(taskId);
  }

  async function updateStatus(taskId, status, note, link) {
    if (!currentUserData) throw new Error('انتهت الجلسة، يرجى تسجيل الدخول مجدداً.');
    const task = getTask(taskId);
    if (!task) throw new Error('المهمة غير موجودة.');
    if (!isLeaderUser(currentUserData) && task.assigneeId !== currentUserData.id) {
      throw new Error('لا تملك صلاحية تعديل هذه المهمة.');
    }

    await API.updateTaskStatus(idOf(taskId), {
      status: status,
      note: note || '',
      link: link || '',
    });

    await refreshTasks();
    emit();
    return getTask(taskId);
  }

  async function deleteTask(taskId) {
    assertSupervisor('لا تملك صلاحية حذف المهام. الحذف لمشرف التقنية فقط.');
    await API.deleteTask(idOf(taskId));
    await refreshTasks();
    emit();
  }

  async function addMember(payload) {
    assertSupervisor('لا تملك صلاحية إدارة الأعضاء.');
    const created = await API.register({
      name: payload.name,
      username: payload.username,
      password: payload.password,
      specialty: payload.specialty,
      title: payload.title || 'عضو المركز الإعلامي',
      email: payload.email || null,
    });
    await refreshUsers();
    emit();
    return getUserSync(created._id) || normalizeUserResult(created);
  }

  function normalizeUserResult(user) {
    return cacheUser(user);
  }

  async function updateMember(memberId, payload) {
    assertSupervisor('لا تملك صلاحية تعديل الأعضاء.');
    const data = {
      name: payload.name,
      username: payload.username,
      specialty: payload.specialty,
      title: payload.title,
      active: payload.active,
      role: payload.role,
      email: payload.email,
    };
    if (payload.password) data.password = payload.password;

    await API.updateUser(idOf(memberId), data);
    await refreshUsers();
    emit();
    return getUserSync(memberId);
  }

  async function toggleMember(memberId) {
    assertSupervisor('لا تملك صلاحية إدارة الأعضاء.');
    const result = await API.toggleUser(idOf(memberId));
    await refreshUsers();
    emit();
    return result;
  }

  async function adminForcePassword(memberId, newPassword) {
    assertSupervisor('لا تملك صلاحية تغيير كلمات مرور المستخدمين.');
    // لا يُسمح بالاستهداف على الواجهة؛ الخادم يفرضه
    await API.resetUserPassword(idOf(memberId), newPassword);
    emit();
    return true;
  }

  async function resetMemberPassword(memberId) {
    assertSupervisor('لا تملك صلاحية إدارة الأعضاء.');
    await API.resetUserPassword(idOf(memberId), (typeof APP_META !== 'undefined' && APP_META.demoPassword) || '123456');
    emit();
    return true;
  }

  async function forgotPassword(identifier) {
    return API.forgotPassword(identifier);
  }
  async function resetPassword(token, newPassword) {
    return API.resetPassword(token, newPassword);
  }

  async function forcePasswordChange(newPassword) {
    const result = await API.forcePasswordChange(newPassword);
    if (result && result.token) API.setToken(result.token);
    currentUserData = cacheUser((result && result.user) || currentUserData);
    try { await loadAll(); } catch (e) { /* يُظهر الخطأ لاحقاً */ }
    emit();
    return result;
  }

  async function changePassword(userId, currentPassword, newPassword) {
    if (!currentUserData || currentUserData.id !== idOf(userId)) {
      throw new Error('انتهت الجلسة.');
    }
    return API.changePassword(currentPassword, newPassword);
  }

  async function updateSettings(patch) {
    assertSupervisor('لا تملك صلاحية تعديل إعدادات النظام.');
    const updated = await API.updateSettings(patch);
    settingsCache = {
      centerName: updated.centerName || settingsCache.centerName,
      logoData: updated.logoData || null,
    };
    emit();
    return settingsCache;
  }

  async function changeCenterName(name) {
    return updateSettings({ centerName: name });
  }

  async function resetLogo() {
    return updateSettings({ logoData: null });
  }

  async function exportData() {
    assertSupervisor('لا تملك صلاحية تصدير البيانات.');
    return API.exportData();
  }

  async function clearTasks() {
    assertSupervisor('لا تملك صلاحية حذف المهام.');
    const result = await API.clearTasks();
    await loadAll();
    emit();
    return result;
  }

  async function resetData() {
    assertSupervisor('لا تملك صلاحية إعادة تعيين البيانات.');
    const result = await API.resetData();
    await loadAll();
    emit();
    return result;
  }

  function isOverdue(task) {
    if (!task || task.status === 'done') return false;
    return new Date(task.dueDate + 'T23:59:59') < new Date();
  }

  function summarize(tasks) {
    const list = tasks || [];
    const total = list.length;
    const done = list.filter(function (task) { return task.status === 'done'; }).length;
    const inprogress = list.filter(function (task) { return task.status === 'inprogress'; }).length;
    const fresh = list.filter(function (task) { return task.status === 'new'; }).length;
    const overdue = list.filter(isOverdue).length;
    return {
      total: total,
      done: done,
      inprogress: inprogress,
      new: fresh,
      overdue: overdue,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }

  function entityBreakdown(taskList) {
    const tasks = taskList || tasksCache;
    return entitiesCache.map(function (entity) {
      const items = tasks.filter(function (task) { return task.entity === entity.id; });
      return Object.assign({ entity: entity }, summarize(items));
    });
  }

  function memberPerformance() {
    const tasks = tasksCache;
    return members().map(function (user) {
      const userTasks = tasks.filter(function (task) { return task.assigneeId === user.id; });
      return Object.assign({ user: user, tasks: userTasks }, summarize(userTasks));
    }).sort(function (a, b) {
      return b.percent - a.percent || b.done - a.done;
    });
  }

  function overallStats() {
    return summarize(tasksCache);
  }

  function activity(limit) {
    const events = [];
    tasksCache.forEach(function (task) {
      events.push({
        type: 'created',
        at: task.createdAt || (task.assignedAt + 'T09:15:00.000Z'),
        task: task,
        by: task.assignedById,
      });
      (task.updates || []).forEach(function (update) {
        events.push({
          type: 'update',
          at: update.at,
          task: task,
          by: update.by,
          update: update,
        });
      });
    });
    events.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
    return events.slice(0, limit || 10);
  }

  function needsAttention(task) {
    if (!task || task.status === 'done') return false;
    const due = new Date(task.dueDate + 'T23:59:59');
    return due < new Date(Date.now() + 3 * 86400000);
  }

  function attentionTasks() {
    return tasksCache.filter(needsAttention).sort(function (a, b) {
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }

  function notificationsFor(user) {
    if (!user) return [];
    const scope = isLeaderUser(user) ? tasksCache : tasksFor(user.id);
    // مهام جديدة (إشعار بالتكليف) + ما يحتاج متابعة
    const list = scope.filter(function (t) { return t.status === 'new' || needsAttention(t); });
    return list.sort(function (a, b) {
      const aNew = a.status === 'new', bNew = b.status === 'new';
      if (aNew && bNew) return new Date(b.createdAt || b.assignedAt || 0) - new Date(a.createdAt || a.assignedAt || 0);
      if (aNew) return -1;
      if (bNew) return 1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    });
  }

  return {
    init: init,
    subscribe: subscribe,
    get state() { return getState(); },
    currentUser: currentUser,
    login: login,
    logout: logout,
    refresh: refresh,
    reloadFromStorage: reloadFromStorage,
    allUsers: allUsers,
    members: members,
    leaders: leaders,
    getUserSync: getUserSync,
    getUser: getUser,
    getEntity: getEntity,
    entities: entities,
    getTask: getTask,
    allTasks: allTasks,
    tasksFor: tasksFor,
    createTask: createTask,
    updateTask: updateTask,
    updateStatus: updateStatus,
    deleteTask: deleteTask,
    addMember: addMember,
    updateMember: updateMember,
    toggleMember: toggleMember,
    resetMemberPassword: resetMemberPassword,
    adminForcePassword: adminForcePassword,
    changePassword: changePassword,
    forcePasswordChange: forcePasswordChange,
    forgotPassword: forgotPassword,
    resetPassword: resetPassword,
    updateSettings: updateSettings,
    changeCenterName: changeCenterName,
    resetLogo: resetLogo,
    exportData: exportData,
    resetData: resetData,
    refreshPresence: refreshPresence,
    presence: presence,
    activeNow: activeNow,
    onlineCount: onlineCount,
    isOnline: isOnline,
    clearTasks: clearTasks,
    summarize: summarize,
    entityBreakdown: entityBreakdown,
    memberPerformance: memberPerformance,
    overallStats: overallStats,
    activity: activity,
    attentionTasks: attentionTasks,
    notificationsFor: notificationsFor,
    now: function () { return new Date().toISOString(); },
  };
})();

