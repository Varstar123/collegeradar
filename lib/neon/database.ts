import 'server-only';
import { Pool, types } from 'pg';
import { attachDatabasePool } from '@vercel/functions';

// Match the JSON shapes used by the directory and chat UI.
types.setTypeParser(20, Number);
types.setTypeParser(1184, value => new Date(value).toISOString());
const state = globalThis as typeof globalThis & { collegeRadarPool?: Pool };
export const pool = state.collegeRadarPool ?? new Pool({
  connectionString: process.env.DATABASE_URL?.replace('sslmode=require', 'sslmode=verify-full'),
  max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000,
});
state.collegeRadarPool = pool;
if(!pool.listenerCount('error'))pool.on('error', () => console.error('A Neon database connection was interrupted.'));
attachDatabasePool(pool);

const tables = new Set(['colleges', 'profiles', 'college_surveys', 'community_messages', 'community_suggestions']);
const procedures = new Set(['community_clear_expired_restrictions', 'verify_student_membership', 'assign_user_role', 'complete_community_profile', 'verify_current_enrollment', 'submit_college_survey', 'college_survey_summary', 'message_reaction_summary', 'message_poll_summary', 'set_message_reaction', 'set_poll_vote', 'ranked_suggestions', 'set_suggestion_vote']);
const identifier = (value: string) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error('Invalid database identifier');
  return `"${value}"`;
};

export async function accountQuery(text: string, values: unknown[], accountId: string | null) {
  const connection = await pool.connect();
  try {
    await connection.query('BEGIN');
    // SET LOCAL never leaks a user's identity into a pooled connection.
    await connection.query("SELECT set_config('cr.account_id', $1, true)", [accountId ?? '']);
    await connection.query(`SET LOCAL ROLE ${accountId ? 'authenticated' : 'anon'}`);
    const result = await connection.query(text, values);
    await connection.query('COMMIT');
    return result;
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  } finally { connection.release(); }
}

// A small server-only compatibility surface keeps existing business actions and
// RLS policies intact. No arbitrary SQL or database credentials reach browsers.
export function databaseClient(accountId: string | null = null) {
  return {
    from(table: string) {
      if (!tables.has(table)) throw new Error('Unknown application table');
      return new Query(table, accountId);
    },
    async rpc(name: string, args: Record<string, unknown> = {}) {
      if (!procedures.has(name)) throw new Error('Unknown application procedure');
      const keys = Object.keys(args);
      try {
        const result = await accountQuery(`SELECT * FROM public.${identifier(name)}(${keys.map((key, index) => `${identifier(key)} => $${index + 1}`).join(',')})`, keys.map(key => args[key]), accountId);
        return { data: result.rows, error: null };
      } catch { return { data: null, error: { message: 'The database request could not be completed.' } }; }
    },
  };
}

class Query implements PromiseLike<{ data: any; error: { message: string } | null }> {
  private fields = '*';
  private filters: { column: string; operator: string; value: unknown }[] = [];
  private sorting: string[] = [];
  private count = 1000;
  private one: 'required' | 'optional' | null = null;
  private operation: 'select' | 'insert' | 'delete' = 'select';
  private inserted: Record<string, unknown> = {};
  constructor(private table: string, private accountId: string | null) {}
  select(fields: string) { this.fields = fields; return this; }
  eq(column: string, value: unknown) { this.filters.push({ column, operator: '=', value }); return this; }
  neq(column: string, value: unknown) { this.filters.push({ column, operator: '<>', value }); return this; }
  order(column: string, options?: { ascending?: boolean }) { this.sorting.push(`m.${identifier(column)} ${options?.ascending === false ? 'DESC' : 'ASC'}`); return this; }
  limit(count: number) { this.count = Math.max(1, Math.min(1000, Math.floor(count))); return this; }
  single() { this.one = 'required'; return this; }
  maybeSingle() { this.one = 'optional'; return this; }
  insert(value: Record<string, unknown>) { this.operation = 'insert'; this.inserted = value; return this; }
  delete() { this.operation = 'delete'; return this; }
  private async execute() {
    try {
      const values: unknown[] = [];
      const parameter = (value: unknown) => { values.push(value); return `$${values.length}`; };
      let sql: string;
      if (this.operation === 'insert') {
        const keys = Object.keys(this.inserted);
        sql = `INSERT INTO public.${identifier(this.table)} (${keys.map(identifier).join(',')}) VALUES (${keys.map(key => parameter(typeof this.inserted[key] === 'object' && this.inserted[key] !== null ? JSON.stringify(this.inserted[key]) : this.inserted[key])).join(',')})`;
      } else {
        const parts = this.fields.split(',reply:');
        const fields = parts[0] === '*' ? 'm.*' : parts[0].split(',').map(field => `m.${identifier(field.trim())}`).join(',');
        const reply = parts.length > 1 && this.table === 'community_messages';
        sql = this.operation === 'delete'
          ? `DELETE FROM public.${identifier(this.table)} m`
          : `SELECT ${fields}${reply ? ", (SELECT json_build_object('id',r.id,'author_name',r.author_name,'body',r.body) FROM public.community_messages r WHERE r.id=m.reply_to) AS reply" : ''} FROM public.${identifier(this.table)} m`;
        if (this.filters.length) sql += ` WHERE ${this.filters.map(filter => `m.${identifier(filter.column)} ${filter.operator} ${parameter(filter.value)}`).join(' AND ')}`;
        if (this.operation === 'select') {
          if (this.sorting.length) sql += ` ORDER BY ${this.sorting.join(',')}`;
          sql += ` LIMIT ${parameter(this.count)}`;
        }
      }
      const result = await accountQuery(sql, values, this.accountId);
      if (this.one && (result.rows.length > 1 || (this.one === 'required' && result.rows.length !== 1))) throw new Error('Expected one row');
      return { data: this.one ? result.rows[0] ?? null : result.rows, error: null };
    } catch { return { data: null, error: { message: 'The database request could not be completed.' } }; }
  }
  then<TResult1 = { data: any; error: { message: string } | null }, TResult2 = never>(onfulfilled?: ((value: { data: any; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null, onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}
