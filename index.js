// نقطة دخول التطبيق: Express + الواجهة الثابتة + API
// على Vercel يتعرّف المشروع تلقائياً على تطبيق Express من هذا الملف،
// وتُخدم ملفات public/ عبر شبكة Vercel، بينما يعمل /api داخل Vercel Function.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./server/config/db');
const { notFound, errorHandler } = require('./server/middleware/error');
const { createRateLimit } = require('./server/middleware/rateLimit');

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || String(process.env.JWT_SECRET).length < 16)) {
  console.error('[FATAL] JWT_SECRET غير مضبوط أو قصير جداً في بيئة الإنتاج.');
}

const app = express();

app.disable('x-powered-by');
// CORS: مقصور على أصل الواجهة عند ضبط CLIENT_URL
app.use(cors({ origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL] : true, methods: ['GET','POST','PUT','DELETE'], allowedHeaders: ['Content-Type','Authorization','x-setup-key'] }));
// ترويسات أمان
app.use(function (req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; manifest-src 'self'; worker-src 'self'");
  if (process.env.NODE_ENV === 'production') res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
app.use(express.json({ limit: '4mb' }));

// فحص الصحة قبل الاتصال بقاعدة البيانات (مفيد لمراقبة Vercel)
app.get('/api/health', function (req, res) {
  res.json({
    status: 'OK',
    message: 'Media Center API is running',
    time: new Date().toISOString(),
  });
});

// تأكيد الاتصال بقاعدة البيانات لكل طلب API (يُعاد استخدام الاتصال)
app.use('/api', async function (req, res, next) {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    res.status(503).json({
      message: 'تعذّر الاتصال بقاعدة البيانات. تحقق من إعداد MONGODB_URI وسماح الشبكة في MongoDB Atlas.',
    });
  }
});

app.use('/api/auth', createRateLimit({ windowMs: 15 * 60 * 1000, max: 60 }), require('./server/routes/auth'));
app.use('/api/users', require('./server/routes/users'));
app.use('/api/presence', require('./server/routes/presence'));
app.use('/api/tasks', require('./server/routes/tasks'));
app.use('/api/entities', require('./server/routes/entities'));
app.use('/api/settings', require('./server/routes/settings'));
app.use('/api/admin', require('./server/routes/admin'));
app.use('/api/setup', require('./server/routes/setup'));

// خدمة الواجهة محلياً. على Vercel تُخدم ملفات public/ تلقائياً عبر الشبكة،
// لذلك لا نستخدم express.static هناك (Vercel يتجاهلها).
if (!process.env.VERCEL) {
  const publicDir = path.join(__dirname, 'public');
  app.use(express.static(publicDir));
  app.get('*', function (req, res, next) {
    if (req.path === '/api' || req.path.indexOf('/api/') === 0) return next();
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

// على Vercel لا تعمل express.static، والمسار / يصل إلى Express مباشرة،
// لذا نوجّهه إلى ملف الواجهة الذي يخدمه Vercel من مجلد public.
app.get('/', function (req, res) {
  res.redirect(302, '/index.html');
});

app.use('/api', notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, function () {
    console.log('Server running in ' + (process.env.NODE_ENV || 'development') + ' mode on port ' + PORT);
  });
}

module.exports = app;
