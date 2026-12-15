import {connect} from '../app/online.js';
import {worlds} from '../release/system/worlds.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import {world,key} from '../app/world.js';
import assert from 'node:assert/strict';
const db=worlds(':memory:');
const map=new Map();let retry=true;
globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
globalThis.document={hidden:false};
globalThis.fetch=async(url,opts)=>{
 const body=JSON.parse(opts.body);let r;
 db.sync(body,true,(data,status=200)=>{r={ok:status===200,json:async()=>data}});
 if(body.cmd&&retry){retry=false;throw Error('simulated lost packet')}
 return r
};
async function player(name){
 const s=await connect(db.camp,name,'survival',()=>({}));
 const w=world(s.saved),p={bag:s.bag,session:s,w};
 s.sync({people:list=>p.others=list,position:()=>[name==='a'?4.5:6.5,33,17.5,0,0],retain(){},apply:ops=>ops.forEach(([k,v])=>w.set(k,v)),receive:bag=>p.bag=bag},status=>p.status=status);
 return p
}
const a=await player('a'),b=await player('b');
const k=key(4,32,17);
async function finish(p,cmd){
 assert(p.session.perform(cmd));for(let i=0;i<140&&p.session.hasPending();i++)await wait(20);
 assert.equal(p.session.hasPending(),false)
}
await finish(a,{kind:'mine',key:k,block:12});await wait(170);
assert.equal(a.bag[12],1);assert.equal(b.bag[12],0);
assert.equal(b.w.get(4,32,17),0);assert.equal(b.status.count,2);
await finish(b,{kind:'place',key:k,block:3});await wait(170);
assert.equal(a.w.get(4,32,17),3);assert.equal(b.bag[3],5);
await finish(b,{kind:'eat'});assert.equal(b.bag[25],2);
await a.session.flush();a.session.leave();b.session.leave();
const c=await player('b');assert.equal(c.bag[3],5);assert.equal(c.bag[25],2);c.session.leave();db.close();
console.log('PASS client synchronization, lost packet retry, building, independent bags, nickname resume');