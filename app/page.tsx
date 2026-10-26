import { testAccount } from '@/lib/auth/testing';
import { getColleges } from '@/lib/colleges';
import Explorer from '@/components/explorer';
import { authClient } from '@/lib/auth/server';

export const dynamic = 'force-dynamic';
export default async function Home() {
  const [{ colleges, source }, client, preview] = await Promise.all([getColleges(), authClient(), testAccount()]);
  const user = client ? (await client.auth.getUser()).data.user : null;
  return <Explorer colleges={colleges} source={source} signedIn={Boolean(user || preview)} />;
}
