import {world,gems,key,coords,stock} from '../app/world.js';
import {raycast,targetEdit,collides,overlaps} from '../app/physics.js';
import assert from 'node:assert/strict';
const w=world();
assert.equal(w.top(4,17),32);
assert.equal(collides(w,4.5,33.01,17.5),false);
assert.equal(collides(w,4.5,32.99,17.5),true);
assert.equal(collides(w,.5,33.01,-1.5),false);
const p={x:4.5,y:33.01,z:17.5};
assert.equal(targetEdit(w,p,{x:4,y:32,z:17,a:0,b:1,c:0},2,new Map()),null);
for (let [x,y,z] of gems){
  assert(y>32&&y<80||y===32);assert.equal(collides(w,x,y-.8,z),false);
}
for(let i=0;i<192*192*80;i+=4351)assert.equal(key(...coords(i)),i);
const cast=()=>raycast(w,{x:4.5,y:34.65,z:17.5},{x:0,y:-.6,z:-.8});
const hit=cast();
assert.equal(hit.y,32);
assert.equal(hit.b,1);
const op=targetEdit(w,p,hit,17,new Map());assert(op);
w.vox[op[0]]=op[1];assert.equal(cast().type,17);
const erase=targetEdit(w,p,cast(),0,new Map());assert(erase);
w.vox[erase[0]]=0;assert.deepEqual(cast(),hit);
console.log('PASS: scene, entrance, five collectible positions, collision, ray casting, building, removal, coordinate encoding');
if(!process.argv[2])process.exit(0);
async function send(data,expected=200){
 const res=await fetch(new URL('/api/room',process.argv[2]),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
 let json=await res.json();assert.equal(res.status,expected,JSON.stringify(json));return json
}
const {code}=await send({action:'create'}),{code:other}=await send({action:'create'});
const A={code,uid:'a'.repeat(24),state:['阿云',4.5,33,17.5,.2,.1]};
const B={code,uid:'b'.repeat(24),state:['小岛',1.5,33,17.5,.2,.1]};
const C={...B,code:other};
let a=await send({...A,ops:[op]}),b=await send(B);
assert.equal(a.born,b.born);assert(a.born>0);assert.deepEqual(b.ops,[op]);assert.deepEqual(b.people,[[A.uid,...A.state]]);
const [r1,r2]=await Promise.all([send({...A,ops:[[op[0],15]]}),send({...B,ops:[[op[0],6]]})]);
let read=await send({...B,since:a.rev});
assert.equal(read.ops.length,1);assert.equal(read.ops[0][1],r1.rev>r2.rev?15:6);
assert.deepEqual((await send(C)).ops,[]);assert.deepEqual((await send(C)).people,[]);
await send({...B,ops:[erase]});
let newer=await send({...A,since:read.rev});assert.deepEqual(newer.ops,[erase]);
await send({...A,action:'leave'});assert.equal((await send(B)).people.length,0);
assert.deepEqual((await send(A)).ops,[erase]);
await send({...A,ops:[[op[0],25]]},400);
await send({...A,ops:[[-1,4]]},400);
await send({...A,code:'X'},400);
console.log('PASS: create, join, clocks, avatar sync, concurrent edits, isolation, resume, validation');