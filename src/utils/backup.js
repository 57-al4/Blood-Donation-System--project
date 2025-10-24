import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const outDir = path.join(process.cwd(), 'backups');
if(!fs.existsSync(outDir)) fs.mkdirSync(outDir);

const db = process.env.DB_NAME || 'easy_blood';
const user = process.env.DB_USER || 'root';
const pass = process.env.DB_PASSWORD || '';
const host = process.env.DB_HOST || '127.0.0.1';
const file = path.join(outDir, `${db}-${new Date().toISOString().replace(/[:.]/g,'-')}.sql`);

const cmd = `mysqldump -h ${host} -u ${user} ${pass ? `-p${pass}` : ''} ${db} > "${file}"`;

exec(cmd, (err) => {
  if(err){
    console.error('Backup failed:', err.message);
    process.exitCode = 1;
  }else{
    console.log('Backup saved to', file);
  }
});
