'use strict';

/* ============================================================
   الثوابت والبيانات التجريبية
   ============================================================ */

const APP_META = {
  name: 'المركز الإعلامي لمجمع البحوث الإسلامية',
  shortName: 'المركز الإعلامي',
  version: '1.1.0',
  dbVersion: 4,
  demoPassword: '123456'
};

const ROLES = {
  secretary: {
    id: 'secretary', level: 'leader', order: 1,
    label: 'الأمين العام لمجمع البحوث الإسلامية', short: 'الأمين العام', icon: 'award'
  },
  director: {
    id: 'director', level: 'leader', order: 2,
    label: 'مدير المركز الإعلامي', short: 'مدير المركز', icon: 'star'
  },
  supervisor: {
    id: 'supervisor', level: 'leader', order: 3,
    label: 'مشرف التقنية', short: 'مشرف التقنية', icon: 'shield'
  },
  member: {
    id: 'member', level: 'member', order: 4,
    label: 'عضو المركز الإعلامي', short: 'عضو', icon: 'user'
  }
};

const LEADER_ROLE_IDS = ['secretary', 'director', 'supervisor'];

const SPECIALTIES = {
  photo: { id: 'photo', name: 'تصوير فوتوغرافي', icon: 'camera', short: 'التصوير' },
  montage: { id: 'montage', name: 'مونتاج', icon: 'film', short: 'المونتاج' },
  editor: { id: 'editor', name: 'تحرير صحفي', icon: 'pen', short: 'التحرير' },
  design: { id: 'design', name: 'تصميم جرافيك', icon: 'palette', short: 'التصميم' },
  live: { id: 'live', name: 'بث مباشر', icon: 'broadcast', short: 'البث' },
  social: { id: 'social', name: 'سوشيال ميديا', icon: 'share', short: 'السوشيال' },
  translation: { id: 'translation', name: 'ترجمة لغة إنجليزي والنشر على صفحة اللغة الإنجليزية', icon: 'lang', short: 'ترجمة إنجليزي' },
  dev: { id: 'dev', name: 'تصوير ومونتاج وبرمجة', icon: 'code', short: 'برمجة' }
};

const ENTITIES = [
  { id: 'dawa', name: 'الإدارة المركزية للدعوة والإعلام الديني', short: 'الدعوة والإعلام الديني', icon: 'mosque', tone: 'emerald' },
  { id: 'culture', name: 'الإدارة المركزية للثقافة الإسلامية', short: 'الثقافة الإسلامية', icon: 'book', tone: 'gold' },
  { id: 'committee', name: 'الإدارة المركزية للجنة العليا للدعوة', short: 'اللجنة العليا للدعوة', icon: 'users', tone: 'teal' },
  { id: 'council', name: 'الإدارة العامة لشئون مجلس المجمع ولجانه', short: 'مجلس المجمع ولجانه', icon: 'building', tone: 'indigo' },
  { id: 'library', name: 'الإدارة المركزية لمكتبة الأزهر الشريف', short: 'مكتبة الأزهر الشريف', icon: 'library', tone: 'emerald' },
  { id: 'astronomy', name: 'مركز الأزهر العالمي للفلك الشرعي وعلوم الفضاء', short: 'الفلك الشرعي وعلوم الفضاء', icon: 'star', tone: 'gold' },
  { id: 'research', name: 'الإدارة المركزية للبحوث الإسلامية', short: 'البحوث الإسلامية', icon: 'search', tone: 'teal' },
  { id: 'secretary-office', name: 'الإدارة العامة لمكتب الأمين العام', short: 'مكتب الأمين العام', icon: 'briefcase', tone: 'indigo' },
  { id: 'media-center', name: 'أعمال خاصة بالمركز الإعلامي', short: 'المركز الإعلامي', icon: 'aperture', tone: 'plum' },
  { id: 'conferences', name: 'مؤتمرات وتغطيات خارجية', short: 'مؤتمرات وتغطيات خارجية', icon: 'globe', tone: 'blue' }
];

const STATUS = {
  new: { id: 'new', label: 'لسه لها وقت', icon: 'sparkles', order: 1, color: 'ok' },
  inprogress: { id: 'inprogress', label: 'قيد التنفيذ', icon: 'clock', order: 2, color: 'warn' },
  done: { id: 'done', label: 'مكتملة', icon: 'checkCircle', order: 3, color: 'ok' },
  overdue: { id: 'overdue', label: 'متأخرة', icon: 'alert', order: 0, color: 'danger' }
};

const PRIORITIES = {
  normal: { id: 'normal', label: 'عادية', order: 1 },
  high: { id: 'high', label: 'مهمة', order: 2 },
  urgent: { id: 'urgent', label: 'عاجلة', order: 3 }
};

const DEMO_ACCOUNTS = [
  { username: 'ameen', name: 'فضيلة الأمين العام ا.د محمد عبدالدايم الجندي', role: 'secretary', specialty: null },
  { username: 'director', name: 'مدير المركز الإعلامي ا.د محمد ورداني', role: 'director', specialty: null },
  { username: 'tech', name: 'مشرف التقنية عبدالسلام سرحان', role: 'supervisor', specialty: null },
  { username: 'tarek', name: 'طارق الأشهب', role: 'member', specialty: 'design' },
  { username: 'khaled', name: 'خالد عبادة', role: 'member', specialty: 'editor' },
  { username: 'abdel-salam-member', name: 'عبدالسلام سرحان', role: 'member', specialty: 'montage' },
  { username: 'mahmoud', name: 'محمود جمال', role: 'member', specialty: 'translation' },
  { username: 'ahmed', name: 'أحمد أبوزيد', role: 'member', specialty: 'dev' },
  { username: 'kholoud', name: 'خلود مختار', role: 'member', specialty: 'montage' }
];

function roleInfo(user) {
  return (user && ROLES[user.role]) || ROLES.member;
}

function isLeader(user) {
  return !!user && LEADER_ROLE_IDS.indexOf(user.role) > -1;
}

function isSupervisor(user) {
  return !!user && user.role === 'supervisor';
}

function isMember(user) {
  return !!user && user.role === 'member';
}

function getEntity(id) {
  if (typeof Store !== 'undefined' && Store && typeof Store.getEntity === 'function') {
    const found = Store.getEntity(id);
    if (found) return found;
  }
  return ENTITIES.find(function (e) { return e.id === id; }) || null;
}

function getSpecialty(id) {
  return SPECIALTIES[id] || null;
}

/* ---------------- بناء الحالة التجريبية ---------------- */

function _seedUpdate(by, at, status, note, link) {
  return { id: uid('up'), by: by, at: at, status: status, note: note || '', link: link ? normalizeLink(link) : '' };
}

function _seedTask(o) {
  const updates = (o.updates || []).map(function (u) {
    return _seedUpdate(u[0], u[1], u[2], u[3], u[4]);
  });
  let completedAt = null;
  if (o.status === 'done') {
    const doneUpdates = updates.filter(function (u) { return u.status === 'done'; });
    completedAt = doneUpdates.length ? doneUpdates[doneUpdates.length - 1].at : (o.dueDate + 'T12:00:00.000Z');
  }
  const last = updates.length ? updates[updates.length - 1].at : (o.assignedAt + 'T09:15:00.000Z');
  return {
    id: o.id,
    title: o.title,
    entity: o.entity,
    assigneeId: o.assigneeId,
    assignedById: o.assignedById,
    assignedAt: o.assignedAt,
    dueDate: o.dueDate,
    priority: o.priority || 'normal',
    status: o.status || 'new',
    description: o.description || '',
    updates: updates,
    createdAt: o.assignedAt + 'T09:15:00.000Z',
    updatedAt: last,
    completedAt: completedAt
  };
}

function _seedUser(o) {
  return {
    id: o.id,
    name: o.name,
    username: o.username,
    passwordHash: hashPassword(APP_META.demoPassword),
    role: o.role,
    specialty: o.specialty || null,
    title: o.title || ROLES[o.role].label,
    active: true,
    createdAt: '2026-01-12T08:00:00.000Z'
  };
}

const SEED_USERS = [
  _seedUser({ id: 'u-ameen', name: 'فضيلة الأمين العام ا.د محمد عبدالدايم الجندي', username: 'ameen', role: 'secretary', title: 'الأمين العام لمجمع البحوث الإسلامية' }),
  _seedUser({ id: 'u-director', name: 'مدير المركز الإعلامي ا.د محمد ورداني', username: 'director', role: 'director', title: 'مدير المركز الإعلامي' }),
  _seedUser({ id: 'u-tech', name: 'مشرف التقنية عبدالسلام سرحان', username: 'tech', role: 'supervisor', title: 'مشرف التقنية' }),
  _seedUser({ id: 'u-tarek', name: 'طارق الأشهب', username: 'tarek', role: 'member', specialty: 'design', title: 'عضو المركز الإعلامي' }),
  _seedUser({ id: 'u-khaled', name: 'خالد عبادة', username: 'khaled', role: 'member', specialty: 'editor', title: 'عضو المركز الإعلامي' }),
  _seedUser({ id: 'u-abdel-salam-member', name: 'عبدالسلام سرحان', username: 'abdel-salam-member', role: 'member', specialty: 'montage', title: 'عضو المركز الإعلامي' }),
  _seedUser({ id: 'u-mahmoud', name: 'محمود جمال', username: 'mahmoud', role: 'member', specialty: 'translation', title: 'عضو المركز الإعلامي' }),
  _seedUser({ id: 'u-ahmed', name: 'أحمد أبوزيد', username: 'ahmed', role: 'member', specialty: 'dev', title: 'عضو المركز الإعلامي' }),
  _seedUser({ id: 'u-kholoud', name: 'خلود مختار', username: 'kholoud', role: 'member', specialty: 'montage', title: 'عضو المركز الإعلامي' })
];

const SEED_TASKS = [];

function seedState() {
  const createdAt = new Date().toISOString();
  return {
    version: APP_META.dbVersion,
    settings: {
      centerName: APP_META.name,
      logoData: null,
      createdAt: createdAt
    },
    users: JSON.parse(JSON.stringify(SEED_USERS)),
    tasks: JSON.parse(JSON.stringify(SEED_TASKS)),
    meta: {
      seededAt: createdAt,
      updatedAt: createdAt
    }
  };
}

