const express = require('express');
const asyncHandler = require('express-async-handler');
const Settings = require('../models/Settings');
const { protect, supervisorOnly } = require('../middleware/auth');

const router = express.Router();

const DEFAULTS = {
  centerName: 'المركز الإعلامي لمجمع البحوث الإسلامية',
  logoData: null,
};

function serialize(doc) {
  return {
    centerName: doc.centerName || DEFAULTS.centerName,
    logoData: doc.logoData || null,
  };
}

// GET /api/settings — عام (تحتاجه شاشة الدخول لعرض الشعار والاسم)
router.get('/', asyncHandler(async (req, res) => {
  const doc = await Settings.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main', ...DEFAULTS } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  res.json(serialize(doc));
}));

// PUT /api/settings — القيادة فقط
router.put('/', protect, supervisorOnly, asyncHandler(async (req, res) => {
  let doc = await Settings.findOne({ key: 'main' });
  if (!doc) doc = new Settings({ key: 'main', ...DEFAULTS });

  if (req.body.centerName !== undefined) {
    const name = String(req.body.centerName).trim();
    if (!name) {
      res.status(400);
      throw new Error('اسم المركز مطلوب.');
    }
    doc.centerName = name;
  }

  if (req.body.logoData !== undefined) {
    const logo = req.body.logoData;
    if (logo !== null && typeof logo !== 'string') {
      res.status(400);
      throw new Error('صيغة الشعار غير صالحة.');
    }
    if (logo && !/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,/i.test(logo)) {
      res.status(400);
      throw new Error('يجب رفع الشعار كصورة Base64 صالحة.');
    }
    if (logo && logo.length > 3 * 1024 * 1024) {
      res.status(400);
      throw new Error('حجم الشعار كبير جداً. الحد الأقصى 1.5 ميجابايت للصورة الأصلية.');
    }
    doc.logoData = logo || null;
  }

  await doc.save();
  res.json(serialize(doc));
}));

module.exports = router;

