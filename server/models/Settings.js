const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'main',
      unique: true,
    },
    centerName: {
      type: String,
      default: 'المركز الإعلامي لمجمع البحوث الإسلامية',
      trim: true,
      maxlength: [90, 'اسم المركز طويل جداً'],
    },
    logoData: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
