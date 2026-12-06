function notFound(req, res) {
  res.status(404).json({ message: 'المسار المطلوب غير موجود: ' + req.method + ' ' + req.originalUrl });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  let message = err.message || 'حدث خطأ غير متوقع في الخادم.';

  if (err.name === 'CastError') {
    status = 404;
    message = 'العنصر المطلوب غير موجود.';
  }

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.keys(err.errors || {}).map(function (key) {
      return err.errors[key].message;
    }).join(' — ') || 'بيانات غير صالحة.';
  }

  if (err.code === 11000) {
    status = 400;
    const field = Object.keys(err.keyPattern || {})[0] || 'القيمة';
    message = field === 'username' ? 'اسم المستخدم مستخدم بالفعل.' : 'هذه القيمة مستخدمة بالفعل.';
  }

  if (status >= 500) {
    console.error('[API ERROR]', err);
    message = 'حدث خطأ غير متوقع في الخادم.';
  }

  res.status(status).json({ message: message });
}

module.exports = { notFound, errorHandler };
