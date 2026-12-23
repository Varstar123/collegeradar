import curated from './college-photos.json';
import type {CollegePhoto} from './geck-profile';

export type CampusPhoto=CollegePhoto&{thumbnail?:string;width?:number;height?:number;reviewedOn?:string;rights?:string;original?:string;originalAsset?:string};
const photos:Record<string,CampusPhoto[]>=curated;

/** Hand-reviewed photographs keyed by the directory's stable campus identity. */
export function collegePhotos(id:string,fallback:CollegePhoto[]=[]):CampusPhoto[]{
 const selected:CampusPhoto[]=[];
 const seen=new Set<string>();
 const combined:CampusPhoto[]=[...(photos[id]??[]),...fallback];
 for(const photo of combined){
  if(seen.has(photo.src))continue;
  selected.push(photo);seen.add(photo.src);
  if(photo.originalAsset)seen.add(photo.originalAsset);
 }
 return selected;
}
