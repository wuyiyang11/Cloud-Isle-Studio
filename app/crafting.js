import {names} from './world.js';
export const leaves=[7,11,18];
const choices={L:leaves,R:[4,12]};
const groupNames={L:'树叶或樱花',R:'花岗岩或鹅卵石'};
export const itemNames=[...names,'云莓','采集手套','便携工作台','绒叶披风','缓落靴','潜水面罩'];
export const bagOf=items=>Array.from({length:itemNames.length},(_,i)=>items?.[i]??0);
export const ingredientName=n=>groupNames[n]||itemNames[n];
export const alternatives=n=>choices[n]||[n];
const enter=(id,item,count,category,pattern,description)=>{
 const counts=new Map();
 for(const cell of pattern.flat())if(cell)counts.set(cell,(counts.get(cell)||0)+1);
 const parts=[...counts];
 return {id,item,count,category,pattern,parts,label:itemNames[item],description,
   cost:parts.map(([n,k])=>ingredientName(n)+' ×'+k).join('  '),
   size:category==='随身'?2:3,unique:item>=26}
};
export const recipes=[
 enter('bench',27,1,'随身',[[3,3],[3,3]],'随身携带，永久解锁 3×3 合成格。'),
 enter('wood',3,4,'随身',[[2]],'把杉木加工成木板，用来搭桥或做工作台。'),
 enter('fruit',25,3,'随身',[['L','L']],'青叶、云杉叶和樱花可以混用。每颗恢复 6 点饱食。'),
 enter('lamp',8,1,'随身',[[14],[2]],'放在身边五格以内，为营地照明和取暖。'),
 enter('brick',15,4,'随身',[['R','R']],'花岗岩和鹅卵石可以混用，适合加固桥面。'),
 enter('glove',26,1,'随身',[[4,4],[3,3]],'自动装备，采集用时缩短 44%。'),
 enter('glass',9,6,'建筑',[[14,14,14],[0,3,0]],'用金砂熔制透亮的玻璃，用作窗户或天窗。'),
 enter('ceramic',5,6,'建筑',[[10,'R',10],[0,3,0]],'用沃土和碎石烧制釉面白陶。'),
 enter('mint',17,8,'建筑',[[0,'L',0],[5,5,5],[0,'L',0]],'用叶片为白陶染色，制成浅绿色装饰砖。'),
 enter('rose',20,8,'建筑',[[7,7,7],[15,15,15]],'在赤砖上铺樱花，做成一组绯红屋瓦。'),
 enter('sea',6,8,'建筑',[[9,16,9],[15,15,15]],'用暮紫晶调釉，制成风车同款的蓝瓦。'),
 enter('bronze',24,4,'建筑',[['R',14,'R'],[14,8,14],['R',14,'R']],'把金砂压进石料，制成青铜色的装饰块。'),
 enter('star',23,6,'建筑',[[0,9,0],[24,16,24],[0,9,0]],'把暮紫晶嵌入青铜与玻璃之间，制成星纹石。'),
 enter('cloak',28,1,'装备',[['L',0,'L'],['L',7,'L'],['L','L','L']],'自动装备，夜寒开始造成伤害前的时间延长至 90 秒。'),
 enter('boots',29,1,'装备',[[3,0,3],['L',0,'L'],[3,0,3]],'自动装备，可安全落下的高度从 3 格增加到 7 格。'),
 enter('mask',30,1,'装备',[[0,3,0],[9,'L',9],[0,3,0]],'自动装备，满氧潜水时长从 12 秒延长至 24 秒。')
];
export const quick=recipes.filter(r=>r.size===2&&r.item!==27);
export const findRecipe=id=>recipes.find(r=>r.id===id);
export const layoutSize=bag=>bag[27]?3:2;
function compress(values){
 const count=new Map();
 for(const v of values)if(v)count.set(v,(count.get(v)||0)+1);
 return [...count]
}
export function validGrid(grid,size){
 return Array.isArray(grid)&&grid.length===size*size&&grid.every(n=>Number.isInteger(n)&&n>=0&&n<=24&&n!==13)
}
// Translate shapes inside the board and accept their horizontal reflections.
export function matchGrid(grid,size){
 if(!validGrid(grid,size))return null;
 let left=size,right=-1,top=size,bottom=-1;
 grid.forEach((b,i)=>{if(b){const x=i%size,y=Math.floor(i/size);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}});
 if(right<0)return null;
 for(const r of recipes){
   const p=r.pattern;
   if(size<r.size||p.length!==bottom-top+1||p[0].length!==right-left+1)continue;
   for(const mirror of [false,true]){
     const fits=p.every((row,y)=>row.every((token,x)=>{
       const b=grid[(top+y)*size+(mirror?right-x:left+x)];
       return token?alternatives(token).includes(b):b===0
     }));
     if(fits)return r
   }
 }
 return null
}
// A preview reserves nothing. When a category and a specific material coexist,
// allocate the exact material first so the preview and the debit agree.
export function preview(bag,r,size,times=1){
 const grid=Array(size*size).fill(0),missing=[],available=bagOf(bag);
 if(!r)return {grid,missing};
 const cells=[];
 r.pattern.forEach((row,y)=>row.forEach((v,x)=>{if(v)cells.push({v,i:y*size+x})}));
 cells.sort((a,b)=>alternatives(a.v).length-alternatives(b.v).length);
 for(const {v,i} of cells){
   let needed=times,selected;
   for(const id of alternatives(v)){
     const units=Math.min(available[id],needed);
     if(units&&!selected)selected=id;
     available[id]-=units;needed-=units
   }
   grid[i]=selected||alternatives(v)[0];
   if(needed)missing.push(i)
 }
 return {grid,missing}
}
export function plan(bag,r,grid=null){
 if(!r)return {max:0,needs:[],error:'请摆放材料'};
 const size=layoutSize(bag);
 const manual=grid!==null;
 if(manual&&matchGrid(grid,size)!==r)return {max:0,needs:[],error:'摆放与配方不符'};
 const needs=(manual?compress(grid):r.parts).map(([token,cost])=>({token,cost,have:alternatives(token).reduce((sum,b)=>sum+bag[b],0)}));
 // A cloak requires a blossom in its centre. It cannot count toward both requirements.
 if(!manual&&r.id==='cloak')needs.find(n=>n.token==='L').have=Math.max(0,needs.find(n=>n.token==='L').have-Math.min(1,bag[7]||0));
 const limit=Math.min(r.unique?1:64,...needs.map(n=>Math.floor(n.have/n.cost)));
 const error=r.size>size?'需要便携工作台':r.unique&&bag[r.item]?(r.item===27?'工作台已解锁':'已装备'):!limit?'材料不足':'';
 return {max:error?0:limit,error,needs}
}
export function craft(bag,r,times=1,grid=null){
 if(!Number.isInteger(times)||times<1||times>64||!r||times>plan(bag,r,grid).max)return null;
 const result=bagOf(bag);
 const parts=grid?compress(grid):r.parts.slice();
 parts.sort(([a],[b])=>alternatives(a).length-alternatives(b).length);
 for(const [token,n] of parts){
   let need=n*times;
   for(const id of alternatives(token)){
     const take=Math.min(need,result[id]);result[id]-=take;need-=take
   }
   if(need)return null
 }
 result[r.item]+=r.count*times;return result
}
export function craftAction(bag,cmd){
 const r=findRecipe(cmd.recipe),times=cmd.times===undefined?1:cmd.times;
 const grid=cmd.grid===undefined?null:cmd.grid;
 if(!r||!Number.isSafeInteger(times)||times<1||times>64||grid!==null&&!validGrid(grid,layoutSize(bag)))return {error:'合成数据无效'};
 const next=craft(bag,r,times,grid);
 if(!next)return {error:plan(bag,r,grid).error||'这批合成所需的材料不足'};
 return {bag:next,crafted:r.item,amount:r.count*times}
}