import {getAccount} from '@/lib/auth/server';
import {pool} from '@/lib/neon/database';
export async function GET(){
 const account=await getAccount();const headers={'Cache-Control':'private, no-store'};
 if(!account)return Response.json({error:'Sign in to view your profile.'},{status:401,headers});
 if(account.test_mode)return Response.json({name:account.display_name,role:account.role,kind:account.account_kind,college:account.college_id,email:'Preview account',verified:true,photo:null,local:true},{headers});
 const {rows:[profile]}=await pool.query(`SELECT p.display_name AS name,p.role,p.account_kind AS kind,CASE WHEN p.account_kind IN ('student','faculty','alumni') THEN coalesce(c.name,p.requested_college) ELSE NULL END AS college,u.email,u.email_confirmed_at IS NOT NULL AS verified,p.profile_photo AS photo FROM public.profiles p JOIN auth.users u ON u.id=p.id LEFT JOIN public.colleges c ON c.id=p.college_id WHERE p.id=$1`,[account.id]);
 return Response.json(profile,{headers});
}
