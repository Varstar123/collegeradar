import seed from './cee-directory.json';
import { createSupabaseClient } from './supabase/server';

export type College = Omit<(typeof seed)[number], 'cee_code' | 'btech_course_count'> & {
  cee_code?: string;
  btech_course_count?: number | null;
  autonomous?: boolean | null;
  image_url?: string | null;
};
export async function getColleges(): Promise<{ colleges: College[]; source: string }> {
  const client = createSupabaseClient();
  if (!client) return { colleges: seed, source: 'CEE 2025 directory · Database not configured' };
  const { data, error } = await client.from('colleges')
    .select('id,name,district,type,short,color,url,btech_course_count,autonomous,image_url').eq('published', true).order('name');
  if (error) throw new Error('The college directory could not be loaded. Check your Supabase configuration and migration.');
  const published = data as College[];
  const publishedById = new Map(published.map(college => [college.id, college]));
  const seedIds = new Set(seed.map(college => college.id));
  const colleges: College[] = seed.map(college => ({ ...college, ...publishedById.get(college.id) }));
  colleges.push(...published.filter(college => !seedIds.has(college.id)));
  return { colleges, source: 'College directory · Research verification in progress' };
}
