import {getAccount} from '@/lib/auth/server';
import {readPreloadedMessages} from '@/lib/community-preload-reader';
import {readMessages} from '@/app/community/actions';
import {communityCacheKey} from '@/lib/community-cache-key';
import {communityCan,type CommunitySpace} from '@/lib/community-permissions';
import {localTestingAllowed} from '@/lib/auth/testing';
export async function GET(){
 const account=await getAccount();
 const spaces=(['global','intercollege','events'] as const).filter(space=>communityCan(account,'read',space));
 const rooms=(account?.test_mode||(!account&&await localTestingAllowed()))?Object.fromEntries(await Promise.all(spaces.map(async space=>[space,await readMessages(space)] as const))):await readPreloadedMessages(account?.id??null,spaces);
 return Response.json({key:communityCacheKey(account),rooms},{headers:{'Cache-Control':'private, no-store'}});
}
