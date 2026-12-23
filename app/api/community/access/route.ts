import {getAccount} from '@/lib/auth/server';
export async function GET(){return Response.json({account:await getAccount()},{headers:{'Cache-Control':'private, no-store'}});}
