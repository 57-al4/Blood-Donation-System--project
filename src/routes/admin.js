import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('admin/index', { title: 'Admin Dashboard' });
});

router.get('/users', (req, res) => {
  res.render('admin/users', { title: 'Manage Users' });
});

router.get('/analytics', (req, res) => {
  res.render('admin/analytics', { title: 'Analytics' });
});
