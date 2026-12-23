import nextEnv from '@next/env';
import { Pool } from 'pg';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

nextEnv.loadEnvConfig(process.cwd());
const branchIndex=process.argv.indexOf('--branch');
if(branchIndex!==-1) {
 const output=execFileSync(process.execPath,[`${process.env.APPDATA}/npm/node_modules/neon/dist/index.js`,'connection-string',process.argv[branchIndex+1],'--no-analytics'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 const url=output.match(/postgres(?:ql)?:\/\/[^\s]+/);
 if(!url)throw new Error('No branch connection returned');
 process.env.DATABASE_URL_UNPOOLED=url[0];
}
if (!process.env.DATABASE_URL_UNPOOLED) throw new Error('DATABASE_URL_UNPOOLED is required');
const pool = new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED.replace('sslmode=require','sslmode=verify-full'),max:1});
const db = await pool.connect();
try {
 const existing=await db.query("select table_schema,table_name from information_schema.tables where table_schema in ('public','auth') order by 1,2");
 console.log('Existing application tables:',existing.rows.map(r=>`${r.table_schema}.${r.table_name}`).join(', ') || '(none)');
 if(process.argv.includes('--inspect'))process.exitCode=0;
 else {
 await db.query('SELECT pg_advisory_lock(87301822)');
 await db.query('CREATE TABLE IF NOT EXISTS public.cr_schema_migrations (name text primary key, sha256 text not null, applied_at timestamptz not null default now())');
 const files = ['neon/migrations/000_identity.sql', ...(await readdir('neon/migrations/application')).filter(name=>name.endsWith('.sql')).sort().map(name=>`neon/migrations/application/${name}`), 'neon/migrations/999_directory.sql','neon/migrations/1000_directory_types.sql','neon/migrations/1001_directory_types.sql','neon/migrations/1002_live_projections.sql'];
 for (const file of files) {
  const sql=await readFile(file,'utf8');const hash=createHash('sha256').update(sql).digest('hex');
  // Keep historical ledger keys so existing Neon databases do not replay moved migrations.
  const migrationName=file.replace('neon/migrations/application/', 'supabase/migrations/');
  const applied=await db.query('SELECT sha256 FROM public.cr_schema_migrations WHERE name=$1',[migrationName]);
  if(applied.rowCount){if(applied.rows[0].sha256!==hash)throw new Error(`Applied migration changed: ${file}`);continue;}
  await db.query('BEGIN');
  try { await db.query(sql.replace(/^\uFEFF/,'')); await db.query('INSERT INTO public.cr_schema_migrations(name,sha256) VALUES($1,$2)',[migrationName,hash]); await db.query('COMMIT');console.log(`Applied ${file}`); }
  catch(error){await db.query('ROLLBACK');throw error;}
 }
 const colleges=JSON.parse(await readFile('lib/cee-directory.json','utf8'));
 await db.query('BEGIN');
 for(const c of colleges) await db.query(`INSERT INTO public.colleges(id,name,district,type,short,color,url,published,btech_course_count) VALUES($1,$2,$3,$4,$5,$6,$7,true,$8) ON CONFLICT(id) DO NOTHING`,[c.id,c.name,c.district,c.type,c.short,c.color,c.url,c.btech_course_count??null]);
 await db.query('COMMIT');
 console.log(`Directory seed: ${colleges.length} factual CEE college records; existing records preserved.`);
 }
} finally { await db.query('ROLLBACK');await db.query('SELECT pg_advisory_unlock(87301822)');db.release();await pool.end(); }
