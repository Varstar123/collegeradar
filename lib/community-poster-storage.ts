import 'server-only';
import {Files} from 'files-sdk';
import {neon} from 'files-sdk/neon';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,unlink} from 'node:fs/promises';
import path from 'node:path';
let client:Files|undefined;
function files(){return client??=new Files({adapter:neon({bucket:'community-posters'})});}
function localPath(id:string){
 if(!/^[a-f0-9-]{36}$/i.test(id))throw Error('Invalid poster identifier.');
 const scope=createHash('sha256').update(process.env.COLLEGERADAR_LOCAL_STORE??'admin-state.json').digest('hex').slice(0,20);
 return path.join(process.cwd(),'.local','posters',scope,`${id}.webp`);
}
export async function writePoster(id:string,key:string,bytes:Buffer,local:boolean){if(local){const file=localPath(id);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,bytes,{mode:0o600});}else await files().upload(key,bytes,{contentType:'image/webp',cacheControl:'private, no-store'});}
export async function readPoster(id:string,key:string,local:boolean){if(local)return readFile(localPath(id));const file=await files().download(key);return Buffer.from(await file.arrayBuffer());}
export async function removePoster(id:string,key:string,local:boolean){if(local){try{await unlink(localPath(id));}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}}else await files().delete(key);}
