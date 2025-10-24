import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('payments/index', { title: 'Donations' });
});
