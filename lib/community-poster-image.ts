import 'server-only';
import sharp from 'sharp';
export const posterLimit=2*1024*1024;
export async function sanitizePoster(bytes:Buffer){
 if(!bytes.length||bytes.length>posterLimit)throw Error('Use an image smaller than 2 MB.');
 const image=sharp(bytes,{limitInputPixels:25000000,failOn:'error'}),metadata=await image.metadata();
 if(!['jpeg','png','webp'].includes(metadata.format??'')||(metadata.pages??1)>1)throw Error('Use a still JPEG, PNG or WebP image.');
 const {data,info}=await image.rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});
 if(data.length>posterLimit)throw Error('The poster is too large after processing. Choose a smaller image.');
 return {bytes:data,width:info.width,height:info.height};
}
