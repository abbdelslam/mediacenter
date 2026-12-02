const mongoose = require('mongoose');

const entitySchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
  },
  short: {
    type: String,
    required: true,
  },
  icon: {
    type: String,
    default: 'folder',
  },
  tone: {
    type: String,
    default: 'emerald',
  },
}, { timestamps: true });

module.exports = mongoose.model('Entity', entitySchema);