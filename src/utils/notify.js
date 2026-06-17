import nodemailer from 'nodemailer';
import webpush from 'web-push';

export async function sendEmail({ to, subject, text, html }){
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'localhost',
    port: Number(process.env.SMTP_PORT || 1025),
    secure: false
  });
  const info = await transport.sendMail({ from: process.env.EMAIL_FROM || 'no-reply@easyblood.local', to, subject, text, html });
  return info.messageId;
}

export async function sendSMS({ to, text }){
  // Integrate any SMS API here (Jazz/Easy/Twilio). Stub:
  console.log('[SMS]', to, text);
  return true;
}

export async function sendWebPush(subscription, payload){
  if(process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE){
    webpush.setVapidDetails('mailto:no-reply@easyblood.local', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
    await webpush.sendNotification(subscription, JSON.stringify(payload));
  } else {
    console.log('[WebPush disabled] Missing VAPID keys');
  }
}
