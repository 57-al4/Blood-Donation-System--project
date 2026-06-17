import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('hospital/index', { title: 'Hospital' });
});

router.get('/stock', (req, res) => {
  res.render('hospital/stock', { title: 'Blood Stock' });
});

router.get('/requests', (req, res) => {
  res.render('hospital/requests', { title: 'Approvals' });
});
