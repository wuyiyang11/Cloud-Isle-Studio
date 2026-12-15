import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {world,key,coords} from '../app/world.js';
import {terrain} from '../app/terrain.js';
import {describe,generate,zoneAt} from '../app/islands.js';
import {collides,raycast,targetEdit} from '../app/physics.js';
import {core,isKey,sectors} from '../app/grid.js';

const hash=b=>createHash('sha256').update(b).digest('hex');
const legacy=key(4,33,15);
let old=world({[legacy]:17});
assert.equal(old.get(4,33,15),17);
const disk=new Map(),storage={read:id=>JSON.parse(disk.get(id)||'{}'),write:(id,obj)=>{disk.set(id,JSON.stringify(obj));return true}};
const w=world({},storage),keys=new Set();
for(const x of [-10000000001,-81927,-97,-96,-1,0,95,96,97,777,4294967297]){
 for(const z of [-3100000000,-240,-97,-96,0,95,96,240,10000000001]){
   for(let y of [0,36,79]){
     const id=key(x,y,z);
     assert(isKey(id));assert.deepEqual(coords(id),[x,y,z]);
     assert(!keys.has(id));keys.add(id);
     assert.equal(typeof id==='number',core(x,z))
   }
   assert(!collides(w,x+.5,81,z+.5))
 }
}
for(let bad of [-1,192*192*80,2.1,'1:1:1','096:5:1','-0:0:123','97:80:0','97:-1:0','01:4:101','1234:12:5.5',null])assert(!isKey(bad));
console.log('PASS unique, canonical v1 and extended keys:',keys.size);
const expected=new Map(),kinds=new Set();
for(let i=90;i<210;i++){
 const j=-i*16;
 const spec=describe(i,j);
 if(spec.skip)continue;
 kinds.add(spec.kind);
 const {x,z}=spec;
 const h=w.top(x,z);
 assert(h>0&&h<80,'summit exists');
 expected.set(i,hash(generate(i,j)));
 w.prune(x,z,150)
}
assert.equal(kinds.size,6);
for(const [i,h] of [...expected].reverse())assert.equal(hash(generate(i,-i*16)),h);
assert.equal(disk.size,0,'exploring alone does not write terrain');
console.log('PASS reproducible terrain across generation order, all six biomes');
const marks=[];
for(let x of [-10000000001,-81927,-97,96,482371,10000000001]){
 const z=-x+156;
 const floor=w.top(x,z),y=Math.max(floor+1,63);
 const id=key(x,y,z);w.set(id,17);
 const hit=raycast(w,{x:x+.5,y:y+3,z:z+.5},{x:0,y:-1,z:0});
 assert.equal(hit.type,17);assert.equal(hit.y,y);
 assert(collides(w,x+.5,y,z+.5));
 const add=targetEdit(w,{x:x+.5,y:y+3,z:z+.5},hit,8,new Map());
 assert.equal(add[0],key(x,y+1,z));w.set(...add);
 w.set(id,0);
 marks.push([x,y,z]);
 w.prune(4200,2700,144);assert.equal(w.tiles.size,0);
 assert.equal(w.get(x,y,z),0);assert.equal(w.get(x,y+1,z),8)
}
const fresh=world({},storage);
for(const [x,y,z] of marks){
 assert.equal(fresh.get(x,y,z),0);assert.equal(fresh.get(x,y+1,z),8);
 const i=Math.floor(x/48),j=Math.floor(z/48);
 const px=fresh.snapshot(i,j)[(x-i*48)+(z-j*48)*48];
 assert.equal(px,8*128+y+1)
}
console.log('PASS block placement, selection, removal, save/reload and chart pixels at distant coordinates');

const scene=new T.Scene();scene.fog=new T.FogExp2();
const land=terrain(scene,fresh,{map:null,icon:()=>''});
let maxTiles=0,maxChunks=0,disposed=0;
function visit(x,z,low=false){
 const cx=Math.floor(x/16),cz=Math.floor(z/16);
 const r=low?5:8;
 for(let f=0;f<500;f++){
   const n=land.chunks.size;
   land.stream(x,z,low);
   if(f>0&&n===land.chunks.size)break
 }
 assert(land.chunks.has(cx+','+cz));
 for(let id of land.chunks.keys()){
   const [i,j]=id.split(',').map(Number);
   assert(Math.hypot(i-cx,j-cz)<=r+.32)
 }
 maxChunks=Math.max(maxChunks,land.chunks.size);maxTiles=Math.max(maxTiles,fresh.tiles.size);
 for(const m of scene.children){
   assert(m.geometry.boundingSphere.radius<90);
   for(let i=0;i<m.geometry.attributes.position.array.length;i+=3){
     let x=m.geometry.attributes.position.array[i],z=m.geometry.attributes.position.array[i+2];
     assert(x>=-1&&x<=17&&z>=-1&&z<=17,'local precision')
   }
   m.geometry.addEventListener('dispose',()=>disposed++)
 }
}
visit(0,0);
for(let i=0;i<7;i++)visit(96+i*16,-97-i*16);
for(const [x,,z] of marks)visit(x,z,true);
visit(-48,16);visit(1000000,1000000);
assert(disposed>0);assert(maxTiles<=64&&maxChunks<=225);
const retained=fresh.tiles.size;
for(let i=1000;i<1050;i++)fresh.snapshot(i,-i);
assert.equal(fresh.tiles.size,retained);
console.log('PASS bounded streaming:',{maxTiles,maxChunks,disposed});
if(!process.argv[2])process.exit(0);
const url=new URL('/api/room',process.argv[2]);
async function post(body,status=200){
 const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const value=await r.json();assert.equal(r.status,status,JSON.stringify(value));return value
}
const {code}=await post({action:'create'}),{code:other}=await post({action:'create'});
const x=-10000000001,z=1205402351,far=key(x,49,z),pos=['海风',x+.5,53,z+.5,.15,-.21];
const A={code,state:pos,uid:'1'.repeat(24),beyond:0};
const B={code,state:['松果',x,55,z,-.2,0],uid:'2'.repeat(24),beyond:0};
const near={...B,state:['松果',0,37,0,.1,0]};
let first=await post({...A,ops:[[far,7],[legacy,1]]});
assert.equal(first.ops.length,2);
const scout=await post({...near,since:first.rev});
assert.deepEqual(scout.ops,[]);assert.deepEqual(scout.people[0].slice(1),pos);
const arrival=await post({...B,since:first.rev});
assert.deepEqual(arrival.ops,[[far,7]]);
const ghost=world(Object.fromEntries(arrival.ops));
assert.equal(ghost.get(x,49,z),7);
ghost.prune(0,0,144);ghost.retain(new Set(sectors(0,0)));
assert.equal(ghost.edits.size,0);
const update=await post({...A,ops:[[far,0]],since:first.rev,beyond:first.beyond});
assert(update.beyond>first.beyond);
let sync=await post({...B,since:first.rev,beyond:arrival.beyond});
assert.deepEqual(sync.ops,[[far,0]]);
assert.deepEqual((await post({...A,code:other})).ops,[]);
const legacyClient={...A};delete legacyClient.beyond;
assert.deepEqual((await post(legacyClient)).ops,[[legacy,1]]);
await post({...B,ops:[['-10000000001:80:0',5]]},400);
await post({...B,ops:[['0:1:3',5]]},400);
console.log('PASS distant multiplayer, location filtering, re-entry, block removal, room isolation, v1 client, validation');