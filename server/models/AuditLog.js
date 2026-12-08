const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  actorUsername: { type: String, default: null },
  targetId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  targetUsername: { type: String, default: null },
  ip: { type: String, default: null },
  at: { type: Date, default: Date.now },
});

auditLogSchema.index({ at: -1 });
auditLogSchema.index({ action: 1, at: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
