import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next){
  const token = req.cookies?.token || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
  if(!token) return res.redirect('/auth/login');
  try{
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev');
    req.user = payload;
    res.locals.user = payload;
    next();
  }catch(err){
    return res.redirect('/auth/login');
  }
}

export function requireRole(...roles){
  return (req, res, next) => {
    if(!req.user) return res.redirect('/auth/login');
    if(!roles.includes(req.user.role)) return res.status(403).render('404', { title: 'Forbidden' });
    next();
  };
}
