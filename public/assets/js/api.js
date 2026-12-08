'use strict';

/* ============================================================
   عميل API — يتصل بخادم Express/MongoDB على نفس النطاق
   ============================================================ */

const API_BASE = (function () {
  const custom = window.MC_API_BASE;
  if (custom) return String(custom).replace(/\/$/, '');
  return '/api';
})();

let authToken = localStorage.getItem('mc_token') || '';

function setToken(token) {
  authToken = token || '';
  if (token) localStorage.setItem('mc_token', token);
  else localStorage.removeItem('mc_token');
}

function getToken() {
  return authToken;
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch (e) {
    return { message: text };
  }
}

async function request(endpoint, options) {
  const config = Object.assign({}, options || {});
  const headers = Object.assign(
    { 'Content-Type': 'application/json' },
    config.headers || {}
  );

  if (authToken) headers.Authorization = 'Bearer ' + authToken;
  config.headers = headers;

  let response;
  try {
    response = await fetch(API_BASE + endpoint, config);
  } catch (error) {
    throw new Error('تعذّر الاتصال بالخادم. تحقق من الإنترنت أو من تشغيل الخادم.');
  }

  const data = await parseResponse(response);

  if (response.status === 401) {
    setToken('');
  }

  if (!response.ok) {
    const error = new Error(data.message || 'حدث خطأ في الخادم.');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/* ---------- المصادقة ---------- */

async function login(username, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setToken(data.token);
  return data;
}

async function register(userData) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
}

async function logout() {
  setToken('');
}

async function getMe() {
  return request('/auth/me');
}

async function forgotPassword(identifier) {
  return request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ identifier }) });
}

async function resetPassword(token, newPassword) {
  return request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) });
}

async function forcePasswordChange(newPassword) {
  return request('/auth/force-password-change', { method: 'POST', body: JSON.stringify({ newPassword }) });
}

async function changePassword(currentPassword, newPassword) {
  return request('/auth/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

/* ---------- المستخدمون ---------- */

async function getDirectory() {
  return request('/users/directory');
}

async function getUsers() {
  return request('/users');
}

async function getUser(id) {
  return request('/users/' + encodeURIComponent(id));
}

async function updateUser(id, data) {
  return request('/users/' + encodeURIComponent(id), {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

async function deleteUser(id) {
  return request('/users/' + encodeURIComponent(id), { method: 'DELETE' });
}

async function toggleUser(id) {
  return request('/users/' + encodeURIComponent(id) + '/toggle', { method: 'PUT' });
}

async function resetUserPassword(id, password) {
  return request('/users/' + encodeURIComponent(id) + '/password', {
    method: 'PUT',
    body: JSON.stringify({ password }),
  });
}

/* ---------- المهام ---------- */

async function getTasks(filters) {
  const f = filters || {};
  const params = new URLSearchParams();
  if (f.entity && f.entity !== 'all') params.append('entity', f.entity);
  if (f.status && f.status !== 'all') params.append('status', f.status);
  if (f.member && f.member !== 'all') params.append('member', f.member);
  if (f.priority && f.priority !== 'all') params.append('priority', f.priority);
  if (f.q) params.append('q', f.q);
  const query = params.toString() ? '?' + params.toString() : '';
  return request('/tasks' + query);
}

async function getTask(id) {
  return request('/tasks/' + encodeURIComponent(id));
}

async function createTask(taskData) {
  return request('/tasks', {
    method: 'POST',
    body: JSON.stringify(taskData),
  });
}

async function updateTask(id, taskData) {
  return request('/tasks/' + encodeURIComponent(id), {
    method: 'PUT',
    body: JSON.stringify(taskData),
  });
}

async function updateTaskStatus(id, statusData) {
  return request('/tasks/' + encodeURIComponent(id) + '/status', {
    method: 'PUT',
    body: JSON.stringify(statusData),
  });
}

async function deleteTask(id) {
  return request('/tasks/' + encodeURIComponent(id), { method: 'DELETE' });
}

async function getTaskStats() {
  return request('/tasks/stats/summary');
}

/* ---------- الجهات ---------- */

async function getEntities() {
  return request('/entities');
}

/* ---------- الإعدادات ---------- */

async function getSettings() {
  return request('/settings');
}

async function updateSettings(data) {
  return request('/settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/* ---------- الإدارة والنسخ الاحتياطي ---------- */

async function exportData() {
  return request('/admin/export');
}

async function resetData() {
  return request('/admin/reset', { method: 'POST' });
}

async function clearTasks() {
  return request('/admin/clear-tasks', { method: 'POST' });
}

async function getPresence() {
  return request('/presence');
}

async function getActiveUsers() {
  return request('/presence/active');
}

window.API = {
  setToken: setToken,
  getToken: getToken,
  login: login,
  register: register,
  logout: logout,
  getMe: getMe,
  changePassword: changePassword,
  forcePasswordChange: forcePasswordChange,
  forgotPassword: forgotPassword,
  resetPassword: resetPassword,
  getDirectory: getDirectory,
  getUsers: getUsers,
  getUser: getUser,
  updateUser: updateUser,
  deleteUser: deleteUser,
  toggleUser: toggleUser,
  resetUserPassword: resetUserPassword,
  getTasks: getTasks,
  getTask: getTask,
  createTask: createTask,
  updateTask: updateTask,
  updateTaskStatus: updateTaskStatus,
  deleteTask: deleteTask,
  getTaskStats: getTaskStats,
  getEntities: getEntities,
  getSettings: getSettings,
  updateSettings: updateSettings,
  exportData: exportData,
  resetData: resetData,
  clearTasks: clearTasks,
  getPresence: getPresence,
  getActiveUsers: getActiveUsers,
};
