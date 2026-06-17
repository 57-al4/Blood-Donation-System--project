import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('donor/index', { title: 'Donor' });
});

router.get('/history', (req, res) => {
  res.render('donor/history', { title: 'Donation History' });
});

router.get('/availability', (req, res) => {
  res.render('donor/availability', { title: 'Availability' });
});
