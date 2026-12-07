/* RichBound v0.7.6: preserve original media; generate a separate first-frame PNG. */
(()=>{'use strict';
 const bucket='rb-profile-items',max=5*1024*1024;
 const specs={icons:{w:128,h:128,bytes:500*1024},frames:{w:256,h:256,bytes:1024*1024},cards:{w:640,h:240,bytes:2*1024*1024}};
 const ascii=(b,start,n)=>String.fromCharCode(...b.subarray(start,start+n));
 function format(bytes){const b=new Uint8Array(bytes);if(b.length<12)throw Error('이미지 파일이 올바르지 않습니다.');
  if(b[0]===137&&ascii(b,1,3)==='PNG'&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10){const view=new DataView(bytes);let offset=8,animated=false;while(offset+12<=b.length){const n=view.getUint32(offset);if(n>b.length-offset-12)throw Error('PNG 파일이 손상되었습니다.');const tag=ascii(b,offset+4,4);if(tag==='acTL')animated=true;if(tag==='IEND')break;offset+=12+n;}return animated?{ext:'apng',mime:'image/apng'}:{ext:'png',mime:'image/png'};}
  if(['GIF87a','GIF89a'].includes(ascii(b,0,6)))return {ext:'gif',mime:'image/gif'};
  if(b[0]===255&&b[1]===216&&b[2]===255)return {ext:'jpg',mime:'image/jpeg'};
  if(ascii(b,0,4)==='RIFF'&&ascii(b,8,4)==='WEBP')return {ext:'webp',mime:'image/webp'};
  throw Error('PNG, JPG/JPEG, GIF, WebP, APNG만 등록할 수 있습니다.');
 }
 async function prepare(file,kind){const spec=specs[kind];if(!spec||!file||file.size<12||file.size>max)throw Error('이미지는 5MB 이하로 선택하세요.');const bytes=await file.arrayBuffer(),type=format(bytes),original=new Blob([bytes],{type:type.mime});const bitmap=await createImageBitmap(original);let still,w=bitmap.width,h=bitmap.height;
  try{if(!w||!h||w>4096||h>4096||w*h>16777216)throw Error('이미지 해상도는 4096px 이하로 준비하세요.');const scale=Math.min(1,spec.w/w,spec.h/h),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);still=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('정지 이미지 생성 실패')),'image/png'));}finally{bitmap.close();}
  const key=await crypto.subtle.digest('SHA-256',await new Blob([bytes,kind,still]).arrayBuffer());const hash=Array.from(new Uint8Array(key),n=>n.toString(16).padStart(2,'0')).join('');return {kind,original,still,hash,ext:type.ext,mime:type.mime,width:w,height:h,recommended:w===spec.w&&h===spec.h&&original.size<=spec.bytes};
 }
 async function upload(sb,id,media){if(!/^[a-z0-9-]{1,48}$/.test(id)||!media||!specs[media.kind])throw Error('등록 정보를 확인하세요.');const base=id+'/'+media.hash,path=base+'.'+media.ext,store=sb.storage.from(bucket);for(const [name,blob] of [[path,media.original],[base+'.still.png',media.still]]){const {error}=await store.upload(name,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});if(error){const status=String(error.statusCode||error.status||'');if(status!=='409'&&!/already exists|duplicate/i.test(error.message||''))throw error;}}return path;}
 window.RichBoundMedia076=Object.freeze({specs,format,prepare,upload});
})();
