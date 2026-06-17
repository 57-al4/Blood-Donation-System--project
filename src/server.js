import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import expressLayouts from 'express-ejs-layouts';
import { i18nMiddleware } from './middleware/i18n.js';
import { fileURLToPath } from 'url';

import { router as donorRouter } from './routes/donor.js';
import { router as receiverRouter } from './routes/receiver.js';
import { router as hospitalRouter } from './routes/hospital.js';
import { router as adminRouter } from './routes/admin.js';
import { router as authRouter } from './routes/auth.js';
import { router as eventsRouter } from './routes/events.js';
import { router as reportsRouter } from './routes/reports.js';
import { router as paymentsRouter } from './routes/payments.js';
import { router as chatbotRouter } from './routes/chatbot.js';
import { router as gamificationRouter } from './routes/gamification.js';
import { router as notificationsRouter } from './routes/notifications.js';

import './utils/cron.js';

dotenv.config();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

app.use(helmet());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use(i18nMiddleware);

const limiter = rateLimit({ windowMs: 60 * 1000, max: 100 });
app.use(limiter);

app.locals.appName = 'Easy Blood';

app.get('/', (req, res) => {
  res.render('home', { title: 'Home' });
});

app.use('/auth', authRouter);
app.use('/donor', donorRouter);
app.use('/receiver', receiverRouter);
app.use('/hospital', hospitalRouter);
app.use('/admin', adminRouter);
app.use('/events', eventsRouter);
app.use('/reports', reportsRouter);
app.use('/payments', paymentsRouter);
app.use('/chatbot', chatbotRouter);
app.use('/gamification', gamificationRouter);
app.use('/notifications', notificationsRouter);

app.use((req, res) => {
  res.status(404).render('404', { title: 'Not Found' });
});

const PORT = process.env.PORT || 0; // 0 lets OS pick a free port in this environment
app.listen(PORT, () => {
  const addr = app.address?.();
  // app.address is available on the returned Server, but express doesn't expose it; fallback
  console.log(`Server running on port ${PORT}`);
});
