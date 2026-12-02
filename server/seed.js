const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/db');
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

async function run() {
  const force = process.argv.includes('--force');

  await connectDB();

  const existing = await User.countDocuments();
  if (existing > 0 && !force) {
    console.log('توجد بيانات بالفعل (' + existing + ' مستخدم). استخدم --force لإعادة البناء من الصفر.');
    return;
  }

  if (force) {
    await Promise.all([
      Task.deleteMany({}),
      Entity.deleteMany({}),
      Settings.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log('تم حذف البيانات القديمة.');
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

  await Entity.insertMany(seed.ENTITIES);
  await Settings.create(seed.SETTINGS);

  const tasks = seed.TASKS.map(function (item, index) {
    return buildTask(item, index, userIds);
  });
  await Task.insertMany(tasks);

  console.log('تم إنشاء ' + seed.USERS.length + ' حساباً، و' + seed.ENTITIES.length + ' جهة، و' + tasks.length + ' مهمة.');
  console.log('كلمة المرور الموحدة: ' + seed.DEMO_PASSWORD);
  console.log('غيّر كلمات المرور الافتراضية قبل الاستخدام الفعلي.');
}

run()
  .then(function () {
    return require('mongoose').disconnect();
  })
  .then(function () {
    process.exit(0);
  })
  .catch(function (error) {
    console.error('فشل إنشاء البيانات:', error.message);
    process.exit(1);
  });
