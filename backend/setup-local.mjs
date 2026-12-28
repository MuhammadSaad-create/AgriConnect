import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const db = 'agriconnect_aazain';
const role = 'agriconnect_app';
const host = '127.0.0.1';
async function create() {
  if (existsSync('.env')) throw Error('Found an existing .env. No changes made. Check it before continuing.');
  if (!process.stdin.isTTY) throw Error('Run this command in an interactive PowerShell window.');
  const silent = new Writable({write(chunk, encoding, done) { done(); }});
  const rl = createInterface({input: process.stdin, output: silent, terminal: true});
  console.log('Enter your local PostgreSQL password for postgres (typing is hidden), then press Enter.');
  let password;
  try { password = await rl.question(''); } finally { rl.close(); }
  if (!password) throw Error('No password entered.');
  const client = new pg.Client({host,port:5432,user:'postgres',database:'postgres',password,ssl:false});
  await client.connect();
  try {
    const taken = await client.query('SELECT 1 FROM pg_database WHERE datname=$1 UNION ALL SELECT 1 FROM pg_roles WHERE rolname=$2',[db,role]);
    if (taken.rowCount) throw Error('Database agriconnect_aazain or role agriconnect_app already exists. No changes made.');
    const key = randomBytes(32).toString('hex');
    const jwt = randomBytes(48).toString('hex');
    await client.query("CREATE ROLE agriconnect_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD '"+key+"'");
    await client.query('CREATE DATABASE agriconnect_aazain OWNER agriconnect_app');
    const env = [
      'NODE_ENV=development','APP_NAME=AgriConnect','PORT=3001','DB_HOST='+host,'DB_PORT=5432',
      'DB_USERNAME='+role,'DB_PASSWORD='+key,'DB_NAME='+db,'JWT_SECRET='+jwt,
      'JWT_EXPIRES_IN=1d','FRONTEND_URL=http://localhost:5173',''
    ];
    writeFileSync('.env',env.join('\n'),{flag:'wx',mode:0o600});
    console.log('Created local database, application role and private .env.');
  } finally { await client.end(); }
}
try {
  if (!existsSync('dist/database/data-source.js')) throw Error('Run npm.cmd run build first.');
  for (const name of ['DB_HOST','DB_PORT','DB_USERNAME','DB_PASSWORD','DB_NAME','JWT_SECRET','PORT','FRONTEND_URL']) {
    if (process.env[name] !== undefined) throw Error('Existing shell variable '+name+' detected. Start a clean shell first.');
  }
  await create();
  const result = spawnSync(process.execPath,['node_modules/typeorm/cli.js','migration:run','-d','dist/database/data-source.js'],{stdio:'inherit'});
  if (result.status !== 0) throw Error('Migration failed. Keep .env and the database. Check the error above before retrying migrations.');
  console.log('Local setup complete. Run npm.cmd run start:dev');
} catch (e) {
  console.error('Setup stopped:',e.message);
  process.exitCode=1;
}
