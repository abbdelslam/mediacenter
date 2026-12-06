/* مرسل بريد — يعمل إن ضُبط SMTP، وإلا يُتخطى بصمت (لا تُفشل العملية).
   يستخدم nodemailer إن كان مثبّتاً. لا يُرسل أي سرّ في الواجهة. */

let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) { nodemailer = null; }

function smtpConfigured() {
  return !!(process.env.SMTP_HOST && (process.env.SMTP_USER || process.env.SMTP_PASS) !== undefined && process.env.SMTP_FROM);
}

function buildTransport() {
  if (!nodemailer || !process.env.SMTP_HOST) return null;
  const port = Number(process.env.SMTP_PORT) || 587;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: String(process.env.SMTP_SECURE) === 'true' || port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
  });
}

/**
 * @returns {Promise<{sent:boolean, reason?:string}>}
 */
async function sendPasswordResetEmail(to, name, resetUrl) {
  if (!to) return { sent: false, reason: 'no-email' };
  const transport = buildTransport();
  if (!transport) return { sent: false, reason: 'smtp-not-configured' };

  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@media-center';
  const appName = process.env.APP_NAME || 'المركز الإعلامي';
  const safeName = String(name || '').replace(/[<>&]/g, '');
  const safeUrl = String(resetUrl || '').replace(/[<>"]/g, '');

  const html =
    '<div dir="rtl" style="font-family:Arial,Tahoma,sans-serif;max-width:560px;margin:auto">' +
    '<h2>' + appName + '</h2>' +
    '<p>أهلاً ' + safeName + '،</p>' +
    '<p>وصلنا طلب لإعادة تعيين كلمة المرور. اضغط الرابط أدناه (صالح لمدة ساعة واحدة):</p>' +
    '<p><a href="' + safeUrl + '" style="display:inline-block;background:#0b4a37;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">إعادة تعيين كلمة المرور</a></p>' +
    '<p>إن لم تطلب ذلك، تجاهل هذه الرسالة. كلمة مرورك لن تتغيّر.</p>' +
    '<p style="color:#888;font-size:12px">' + safeUrl + '</p>' +
    '</div>';

  try {
    await transport.sendMail({
      from,
      to,
      subject: appName + ' — إعادة تعيين كلمة المرور',
      text: 'إعادة تعيين كلمة المرور: ' + safeUrl + '\n(الرابط صالح لساعة واحدة. إن لم تطلب ذلك تجاهل الرسالة.)',
      html,
    });
    return { sent: true };
  } catch (e) {
    console.error('[mailer] send failed:', e.message);
    return { sent: false, reason: 'send-failed' };
  }
}

module.exports = { sendPasswordResetEmail, smtpConfigured };
