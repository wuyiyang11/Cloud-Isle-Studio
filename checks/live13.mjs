import fs from 'node:fs';
import jsqr from 'jsqr';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const root='./outputs/Skyloom-LAN/';
const {url,campURL}=JSON.parse(fs.readFileSync(root+'存档/running.json'));
const base=new URL(url).origin;
const post=async b=>{
 const res=await fetch(base+'/api/room',{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify(b)});
 assert.equal(res.status,200);
 return await res.json()
};
for(const [file,target,mode] of [['生存邀请.png',campURL,'survival'],['邀请好友.png',url,'creative']]){
 const png=PNG.sync.read(fs.readFileSync(root+file));
 assert.equal(jsqr(new Uint8ClampedArray(png.data),png.width,png.height).data,target);
 const code=new URL(target).searchParams.get('room');
 assert.equal((await post({code,action:'describe'})).mode,mode);
 const html=await (await fetch(target)).text();assert.equal(html===fs.readFileSync('release/system/index.html','utf8'),true);const page=html.replace(/\\u([0-9a-f]{4})/gi,(_,code)=>String.fromCharCode(parseInt(code,16)));
 assert(page.includes('生存营地')&&page.includes('松木板')&&page.includes('v1.4.0'));
 console.log('PASS',mode,target, 'QR and page')
}
const code=new URL(campURL).searchParams.get('room');
const player=(n)=>({code,actor:randomBytes(20).toString('hex'),uid:randomBytes(12).toString('hex'),state:['体验'+n,4.5+n*2,33,17.5,0,.2],beyond:0,enter:true});
const a=player(1),b=player(2);
try{
 const r=await post(a);
 assert.deepEqual([r.pack.bag[3],r.pack.bag[8],r.pack.bag[25]],[6,1,3]);
 assert.equal(r.mode,'survival');assert((await post(b)).people.some(p=>p[0]===a.uid));
 assert((await post(a)).people.some(p=>p[0]===b.uid));
}finally{for(const p of [a,b])await post({...p,action:'leave'})}
console.log('PASS active LAN, two-way joins + packs')