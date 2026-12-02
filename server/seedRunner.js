/* منطق إنشاء البيانات الأولية — مشترك بين سكربت seed ومسار التهيئة الأولى. */
const User = require('./models/User');
const Task = require('./models/Task');
const Entity = require('./models/Entity');
const Settings = require('./models/Settings');
const seed = require('./seedData');

function at(date, time) {
  return new Date(date + 'T' + (time || '14:00:00'));
}

function plusDays(date, days) {
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d;
}

function buildTask(item, index, userIds) {
  const assigneeId = userIds[item.assignee];
  const assignedById = userIds[item.assignedBy];
  if (!assigneeId || !assignedById) {
    throw new Error('مستخدم غير معروف في بيانات المهمة: ' + item.title);
  }

  const updates = [];
  let completedAt = null;
  let updatedAt = at(item.assignedAt, '09:15:00');

  if (item.status === 'done') {
    completedAt = at(item.dueDate, '14:00:00');
    updatedAt = completedAt;
    updates.push({
      id: 'up-seed-' + index,
      by: assigneeId,
      at: completedAt,
      status: 'done',
      note: 'تم إنجاز المهمة وتسليم المخرجات المطلوبة.',
      link: '',
    });
  } else if (item.status === 'inprogress') {
    updatedAt = plusDays(item.assignedAt, 2);
    updates.push({
      id: 'up-seed-' + index,
      by: assigneeId,
      at: updatedAt,
      status: 'inprogress',
      note: 'العمل جارٍ وفق الخطة، وتم إنجاز الجزء الأول من المخرجات.',
      link: '',
    });
  }

  return {
    title: item.title,
    entity: item.entity,
    assigneeId,
    assignedById,
    assignedAt: item.assignedAt,
    dueDate: item.dueDate,
    priority: item.priority,
    status: item.status,
    description: item.description,
    updates,
    createdAt: at(item.assignedAt, '09:15:00'),
    updatedAt,
    completedAt,
  };
}

/**
 * ينشئ الحسابات والجهات والإعدادات والمهام التجريبية.
 * @param {{ force?: boolean }} options
 * @returns {Promise<{skipped: boolean, existingUsers?: number, users?: number, entities?: number, tasks?: number}>}
 */
async function seedDatabase(options) {
  const force = !!(options && options.force);

  const existing = await User.countDocuments();
  if (existing > 0 && !force) {
    return { skipped: true, existingUsers: existing };
  }

  if (force) {
    await Promise.all([
      Task.deleteMany({}),
      Entity.deleteMany({}),
      Settings.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const userIds = {};
  for (const user of seed.USERS) {
    const created = await User.create({
      name: user.name,
      username: user.username,
      password: seed.DEMO_PASSWORD,
      role: user.role,
      specialty: user.specialty,
      title: user.title,
      active: true,
    });
    userIds[user.username] = created._id;
  }

  if ((await Entity.countDocuments()) === 0) {
    await Entity.insertMany(seed.ENTITIES);
  }

  await Settings.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { centerName: seed.SETTINGS.centerName, logoData: seed.SETTINGS.logoData } },
    { upsert: true, setDefaultsOnInsert: true }
  );

  const tasks = seed.TASKS.map(function (item, index) {
    return buildTask(item, index, userIds);
  });
  if ((await Task.countDocuments()) === 0) {
    await Task.insertMany(tasks);
  }

  return {
    skipped: false,
    users: seed.USERS.length,
    entities: seed.ENTITIES.length,
    tasks: tasks.length,
  };
}

module.exports = seedDatabase;
