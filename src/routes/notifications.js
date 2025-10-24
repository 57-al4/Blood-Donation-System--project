import { Router } from 'express';
import { sendEmail, sendSMS } from '../utils/notify.js';

export const router = Router();

router.get('/', (req, res) => {
  res.render('notifications/index', { title: 'Notifications' });
});

router.post('/test-email', async (req, res) => {
  try{
    const id = await sendEmail({ to: req.body.to || 'test@example.com', subject: 'Test Email', text: 'This is a test email from Easy Blood.' });
    res.json({ ok: true, id });
  }catch(err){
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/test-sms', async (req, res) => {
  await sendSMS({ to: req.body.to || '+920000000000', text: 'Test SMS from Easy Blood' });
  res.json({ ok: true });
});
