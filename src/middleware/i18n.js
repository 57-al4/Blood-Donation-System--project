import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const en = JSON.parse(fs.readFileSync(path.join(__dirname, '../../locales/en.json'), 'utf-8'));
const ur = JSON.parse(fs.readFileSync(path.join(__dirname, '../../locales/ur.json'), 'utf-8'));

export function i18nMiddleware(req, res, next){
  const lang = (req.query.lang || req.cookies?.lang || 'en').toLowerCase();
  const dict = lang === 'ur' ? ur : en;
  res.locals.t = (key) => dict[key] || key;
  res.locals.lang = lang;
  res.locals.dir = lang === 'ur' ? 'rtl' : 'ltr';
  next();
}
