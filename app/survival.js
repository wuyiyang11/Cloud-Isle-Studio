import {coords,isKey} from './grid.js';
import {overlaps} from './physics.js';
export const starterSlots=[3,2,1,10,4,14,11,7,8];
import {bagOf,craftAction,leaves} from './crafting.js';
export {recipes,craft} from './crafting.js';
export function starter(){
 const bag=bagOf();bag[3]=6;bag[8]=1;bag[25]=3;return bag
}
export function duration(b,glove){
 const time=leaves.includes(b)?.32:[1,10,14,22].includes(b)?.48:[2,3,6,8,9,19].includes(b)?.7:1.05;
 return time*(glove?.56:1)
}
// All inventory operations use the same rules locally and on the LAN host.
// A command contains an intent, never a new inventory or a client-provided drop.
export function transact(items,cmd,read,pos,peers=[]){
 const bag=bagOf(items),fail=error=>({error});
 if(cmd?.kind==='eat'){
   if(!bag[25])return fail('没有云莓了，采集两格树叶后在背包制作');
   bag[25]--;return {bag,food:true}
 }
 if(cmd?.kind==='craft')return craftAction(bag,cmd);
 if(!cmd||!['place','mine'].includes(cmd.kind)||!isKey(cmd.key))return fail('无效操作');
 const k=cmd.key,[x,y,z]=coords(k),b=cmd.block;
 if(Math.hypot(x+.5-pos[0],y+.5-pos[1]-1.62,z+.5-pos[2])>8.5)return fail('离目标太远了');
 if(x===1&&z===17&&y>=32&&y<=34)return fail('这里是受保护的重生点');
 const old=read(k,x,y,z);
 if(cmd.kind==='mine'){
   if(!old||old!==b)return fail('方块已经改变');
   if(old===13)return fail('溪水无法采集');
   bag[old]++;return {bag,op:[k,0],picked:old}
 }
 if(!Number.isInteger(b)||b<1||b>24||!bag[b]||b===13)return fail('没有这种材料，先采集或制作');
 if(old!==0&&old!==13)return fail('这里已经有方块了');
 if([pos,...peers].some(v=>overlaps(v[0],v[1],v[2],x,y,z)))return fail('这里有人，换个位置吧');
 bag[b]--;return {bag,op:[k,b]}
}
export function newLife(){
 return {hp:20,food:20,air:12,cold:0,regen:0,hurt:0,reason:'',days:0,night:false}
}
export function damage(life,n,reason){
 if(life.hp<=0||n<=0)return 0;
 const prev=life.hp;life.hp=Math.max(0,prev-n);life.regen=0;
 if(!life.hp)life.reason=reason;
 return prev-life.hp
}
export const fallDamage=(d,boots=false)=>Math.max(0,Math.ceil(d-(boots?7.08:3.08)));
export function nourish(life){life.food=Math.min(20,life.food+6)}
export function progress(life,dt,{moving=false,sprint=false,underwater=false,night=false,safe=false,mask=false,cloak=false}={}){
 if(!life.hp)return;
 life.food=Math.max(0,life.food-dt*(.022+(moving?sprint?.085:.027:0)));
 life.air=Math.min(12,Math.max(0,life.air+dt*(underwater?(mask?-.5:-1):5)));
 if(night)life.night=true;
 if(!night&&life.night){life.days++;life.night=false}
 life.cold=Math.min(45,Math.max(0,life.cold+dt*(night&&!safe?(cloak?.5:1):-6)));
 const hazard=life.air<=0?'溺水':life.cold>=45?'夜寒':life.food<=0?'饥饿':'';
 if(hazard){
   life.regen=0;life.hurt+=dt;
   const every=hazard==='溺水'?1:hazard==='夜寒'?4:6;
   if(life.hurt>=every){life.hurt=0;damage(life,hazard==='溺水'?2:1,hazard)}
 }else{
   life.hurt=0;
   if(life.hp<20&&life.food>=15&&life.cold<1){
     life.regen+=dt;
     if(life.regen>=4){life.regen=0;life.hp++;life.food-=.45}
   }else life.regen=0
 }
}
export function shelter(w,x,y,z){
 x=Math.floor(x);y=Math.floor(y);z=Math.floor(z);
 let roof=false,lamp=null,best=26;
 for(let up=2;up<=7;up++){
   const b=w.get(x,y+up,z);
   if(b&&b!==13){roof=true;break}
 }
 for(let i=-5;i<=5;i++)for(let k=-5;k<=5;k++)for(let j=-5;j<=5;j++){
   const d=i*i+j*j+k*k;
   if(d<best&&w.get(x+i,y+1+j,z+k)===8){lamp=[x+i+.5,y+1+j+.5,z+k+.5];best=d}
 }
 return {roof,lamp,safe:roof||!!lamp}
}
