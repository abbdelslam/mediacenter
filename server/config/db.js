const mongoose = require('mongoose');

let connectionPromise = null;

/**
 * اتصال واحد قابل لإعادة الاستخدام (مناسب لبيئة Vercel Serverless).
 * لا نستدعي process.exit هنا حتى لا يُسقط الطلب الحالي، بل نرمي خطأ
 * ليعالجه middleware الأخطاء ويعيد استجابة JSON واضحة.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI غير مضبوط. أضف رابط MongoDB Atlas في متغيرات البيئة.');
  }

  connectionPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    })
    .then(function (conn) {
      console.log('MongoDB Connected: ' + conn.connection.host);
      return conn.connection;
    })
    .catch(function (error) {
      connectionPromise = null;
      throw error;
    });

  return connectionPromise;
}

mongoose.connection.on('disconnected', function () {
  connectionPromise = null;
});

module.exports = connectDB;
