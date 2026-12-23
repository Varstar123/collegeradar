import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Call only inside the verification script's rolled-back transaction.
// A fully migrated branch must test its current functions, not replay an older
// migration that adds existing columns or replaces later authorization rules.
export async function applyVerificationMigration(db,name){
 const sql=await readFile(`neon/migrations/application/${name}`,'utf8');
 const ledger=await db.query("SELECT to_regclass('public.cr_schema_migrations') AS ledger");
 if(ledger.rows[0].ledger){
  const applied=await db.query('SELECT sha256 FROM public.cr_schema_migrations WHERE name=$1',[`supabase/migrations/${name}`]);
  if(applied.rowCount){
   assert.equal(applied.rows[0].sha256,createHash('sha256').update(sql).digest('hex'),`Applied migration changed: ${name}`);
   return;
  }
 }
 await db.query(sql.replace(/^\uFEFF/,''));
}
