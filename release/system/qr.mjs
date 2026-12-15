import {deflateSync,crc32} from 'node:zlib';
import makeQR from './qrcode.cjs';
function n32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(type,bytes){
  const content=Buffer.concat([Buffer.from(type),bytes]);
  return Buffer.concat([n32(bytes.length),content,n32(crc32(content))])
}
export function invitePng(url){
 const qr=makeQR(0,'M');qr.addData(url);qr.make();
 const scale=10,count=qr.getModuleCount(),side=(count+8)*scale;
 const raw=Buffer.alloc(side*(side+1),255);
 for(let y=0;y<side;y++){
   const start=y*(side+1);raw[start]=0;
   const row=Math.floor(y/scale)-4;
   if(row<0||row>=count)continue;
   for(let col=0;col<count;col++)if(qr.isDark(row,col)){
     const offset=start+1+(col+4)*scale;raw.fill(24,offset,offset+scale)
   }
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([n32(side),n32(side),Buffer.from([8,0,0,0,0])])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}