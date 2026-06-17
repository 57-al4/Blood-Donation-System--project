import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('receiver/index', { title: 'Receiver' });
});

router.get('/search', (req, res) => {
  res.render('receiver/search', { title: 'Find Donors' });
});

router.get('/requests/new', (req, res) => {
  res.render('receiver/new-request', { title: 'New Blood Request' });
});
