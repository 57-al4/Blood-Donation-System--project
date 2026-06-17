import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('events/index', { title: 'Events' });
});

router.get('/new', (req, res) => {
  res.render('events/new', { title: 'Create Event' });
});
