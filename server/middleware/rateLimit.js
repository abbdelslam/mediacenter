/* محدّد معدل طلبات بسيط في الذاكرة — يحمي المصادقة من القوة الغاشمة وإغراق الـ API.
   (للإنتاج بتوسعة أفقية على Vercel، يُفضّل حل مشترك مثل Upstash Ratelimit.) */

function createRateLimit(options) {
  const windowMs = (options && options.windowMs) || 15 * 60 * 1000;
  const max = (options && options.max) || 100;
  const keyFn = (options && options.keyFn) || function (req) { return req.ip || 'unknown'; };
  const store = new Map();

  // تنظيف دوري
  setInterval(function () {
    const now = Date.now();
    store.forEach(function (v, k) { if (now - v.start > windowMs) store.delete(k); });
  }, windowMs).unref();

  return function rateLimit(req, res, next) {
    const key = String(keyFn(req));
    const now = Date.now();
    let entry = store.get(key);
    if (!entry || now - entry.start > windowMs) {
      entry = { start: now, count: 0 };
      store.set(key, entry);
    }
    entry.count += 1;

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil((entry.start + windowMs) / 1000)));

    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.start + windowMs - now) / 1000)));
      return res.status(429).json({ message: 'طلبات كثيرة جداً. انتظر قليلاً ثم أعد المحاولة.' });
    }
    next();
  };
}

module.exports = { createRateLimit };
