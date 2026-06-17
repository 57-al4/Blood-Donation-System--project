import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sequelize, initDb } from '../models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main(){
  await initDb();
  const sql = fs.readFileSync(path.join(__dirname, '../../db/schema.sql'), 'utf-8');
  const queries = sql.split(/;\s*\n/).map(q => q.trim()).filter(Boolean);
  for(const q of queries){
    await sequelize.query(q);
  }
  console.log('Schema initialized');
  await sequelize.close();
}

main().catch(err => { console.error(err); process.exitCode = 1; });
