import { Router } from 'express';

export const router = Router();

router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Login' });
});

router.get('/signup', (req, res) => {
  res.render('auth/signup', { title: 'Sign up' });
});

router.post('/login', (req, res) => {
  // TODO: implement authentication
  res.redirect('/');
});

router.post('/signup', (req, res) => {
  // TODO: implement registration
  res.redirect('/auth/login');
});

router.post('/logout', (req, res) => {
  // TODO: clear cookie/session
  res.redirect('/');
});
