const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/db');
const seedDatabase = require('./seedRunner');

async function run() {
  const force = process.argv.includes('--force');

  await connectDB();

  const result = await seedDatabase({ force });

  if (result.skipped) {
    console.log('توجد بيانات بالفعل (' + result.existingUsers + ' مستخدم). استخدم --force لإعادة البناء من الصفر.');
    return;
  }

  console.log('تم إنشاء ' + result.users + ' حساباً، و' + result.entities + ' جهة، و' + result.tasks + ' مهمة.');
  console.log('كلمة المرور الموحدة: ' + (process.env.SEED_PASSWORD || '123456'));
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
