/* سجل تدقيق بسيط — لا يُسجَّل أي كلمة مرور أو توكن. */
let AuditLog = null;
try { AuditLog = require('../models/AuditLog'); } catch (e) { AuditLog = null; }

function clientIp(req) {
  if (!req) return null;
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.ip || (req.connection && req.connection.remoteAddress) || null;
}

/**
 * @param {object} entry { action, actor, target, req }
 */
async function writeAudit(entry) {
  try {
    if (!AuditLog) return;
    const actor = entry.actor || null;
    const target = entry.target || null;
    await AuditLog.create({
      action: entry.action,
      actorId: actor ? actor._id : null,
      actorUsername: actor ? actor.username : null,
      targetId: target ? target._id : null,
      targetUsername: target ? target.username : null,
      ip: clientIp(entry.req),
      at: new Date(),
    });
  } catch (e) {
    console.error('[audit] failed:', e.message);
  }
}

module.exports = { writeAudit, clientIp };
