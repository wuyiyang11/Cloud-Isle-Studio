import assert from 'node:assert/strict';
import {recipes,preview,findRecipe,matchGrid,plan,craft,craftAction,bagOf,layoutSize,alternatives} from '../app/crafting.js';
import {starter,transact,progress,newLife,fallDamage} from '../app/survival.js';
import {worlds} from '../release/system/worlds.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync} from 'node:fs';
const command=(recipe,times=1,grid=null)=>({kind:'craft',recipe,times,grid});
const inputFor=r=>{
 const b=bagOf();
 if(r.size===3)b[27]=1;
 for(const [token,n] of r.parts)b[alternatives(token)[0]]+=n;
 return b
}
assert.equal(recipes.length,16);
for(const r of recipes){
 const b=inputFor(r),size=layoutSize(b),original=b.slice();
 const {grid,missing}=preview(b,r,size);
 assert.equal(missing.length,0,r.id);
 assert.equal(matchGrid(grid,size),r,r.id);
 const flipped=grid.map((_,i)=>grid[i+size-1-2*(i%size)]);
 assert.equal(matchGrid(flipped,size),r,r.id+' mirror');
 assert.equal(plan(b,r).max,1,r.id);
 const result=transact(b,command(r.id));
 assert.equal(result.crafted,r.item);
 assert.equal(result.amount,r.count);
 assert.equal(result.bag[r.item],r.count);
 assert.equal(result.bag.reduce((sum,n)=>sum+n,0),r.count+(size===3?1:0),r.id);
 assert.deepEqual(b,original);
 assert.deepEqual(transact(b,command(r.id,1,grid)),result);
 assert.deepEqual(transact(b,command(r.id,1,flipped)),result);
 assert(transact(b,command(r.id,2)).error);
 if(r.size===3){b[27]=0;assert(transact(b,command(r.id)).error);b[27]=1}
 if(r.unique){b[r.item]=1;assert(transact(b,command(r.id)).error)}
}
console.log('PASS all 16 recipe shapes, output counts, ingredient consumption, mirror, locked and unique items');
const old=starter().slice(0,27);
assert.equal(old.length,27);
let table=craftAction(old,command('bench',1,[3,3,3,3])).bag;
assert.equal(table[27],1);assert.equal(table[3],2);assert.equal(layoutSize(table),3);
assert.equal(old[3],6);
assert.equal(matchGrid([0,0,0,0,0,0,0,0,2],3).id,'wood');
assert.equal(matchGrid([0,0,0,0,2,0,0,2,2],3),null);
assert.equal(matchGrid([0,0,0,0,0,0,0,4,12],3).id,'brick');
table[2]=120;
for(const n of [-2,0,NaN,Infinity,2.1,65,'5',null])assert(craftAction(table,command('wood',n)).error);
assert.equal(craftAction(table,command('wood',64)).bag[3],258);
for(const bad of [[2,0,0,0],['2',0,0,0,0,0,0,0,0],[2,7,0,0,0,0,0,0,0],{},[],[2,0,0,0,0,0,0,0,31]])assert(craftAction(table,command('wood',1,bad)).error);
assert(craftAction(table,command('xxxx')).error);
table[7]=1;table[11]=3;table[18]=4;
const berry=craft(table,findRecipe('fruit'),4);assert.equal(berry[25],15);assert.equal(berry[11]+berry[7]+berry[18],0);
assert.equal(craft(table,findRecipe('fruit'),2,[7,11,0,0,0,0,0,0,0]),null);
assert.equal(craft(table,findRecipe('fruit'),2,[11,18,0,0,0,0,0,0,0])[7],1);
assert.equal(craft(table,findRecipe('cloak'))[28],1);
table[7]=0;table[11]=8;assert.equal(craft(table,findRecipe('cloak')),null);
console.log('PASS migration of old inventory, mixed ingredients, manual grid debit, translated recipes, invalid batch rejection');
let life=newLife();for(let i=0;i<70;i++)progress(life,1,{night:true,cloak:true});
assert.equal(life.hp,20);assert.equal(life.cold,35);
life=newLife();for(let i=0;i<15;i++)progress(life,1,{underwater:true,mask:true});
assert.equal(life.air,4.5);assert.equal(life.hp,20);
assert.equal(fallDamage(7,true),0);assert.equal(fallDamage(8,true),1);assert.equal(fallDamage(7,false),4);
console.log('PASS survival effects for cloak, boots and mask');
let file=mkdtempSync('checks/craft-')+'/store.sqlite',db=worlds(file);
const player={code:db.camp,actor:'1'.repeat(40),uid:'a'.repeat(24),state:['海风',4.5,33,17.5,0,.2],beyond:0};
db.close();
const seed=new DatabaseSync(file);
old[2]=5;old[11]=2;
seed.prepare('INSERT INTO packs VALUES (?,?,?,?,?,?)').run(player.code,player.actor,2,JSON.stringify(old),'','{}');
seed.close();
db=worlds(file);
const submit=body=>{let data;db.sync(body,false,(v,s=200)=>{assert.equal(s,200);data=v});return data};
const run=(id,version,recipe,n,g)=>submit({...player,cmd:{...command(recipe,n,g),id:id.repeat(24),version}});
assert(run('a',2,'boots').result.error);
const first=run('b',2,'bench',1,[3,3,3,3]);
assert.equal(first.pack.version,3);
assert.deepEqual(run('b',2,'bench',1,[3,3,3,3]).pack,first.pack);
assert(run('c',2,'wood',4).result.error);
assert.equal(run('d',3,'wood',4).pack.bag[3],18);
assert(run('e',4,'boots',1,[0,0,0,0,0,0,0,0,0]).result.error);
const boots=run('f',4,'boots',1,[3,0,3,11,0,11,3,0,3]);
assert.equal(boots.pack.bag[29],1);assert.equal(boots.pack.bag[3],14);
assert.equal(submit({...player,enter:true,actor:'2'.repeat(40)}).pack.bag[27],0);
db.close();db=worlds(file);
assert.deepEqual(submit({...player,enter:true}).pack,boots.pack);db.close();
console.log('PASS LAN saved-pack compatibility, authoritative craft, retry, stale request rejection, two actors, restart')