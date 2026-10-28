import 'server-only';
import { databaseClient } from '@/lib/neon/database';

export function createPublicDatabaseClient() {
  if (!process.env.DATABASE_URL) return null;
  return databaseClient();
}
