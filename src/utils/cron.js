import cron from 'node-cron';

// Daily reminders stub
cron.schedule('0 9 * * *', () => {
  console.log('[CRON] 9am reminders would be sent here');
});
