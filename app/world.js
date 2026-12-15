// Coordinates are integral block minima. Air is zero. Chunks are columns of 16x16 cells.
export const names=['空气','青翠草方','杉木','松木板','花岗岩','白陶','海蓝瓦','樱花','琥珀灯','晴空玻璃','沃土','青叶','鹅卵石','溪水','金砂','赤砖','暮紫晶','薄荷砖','云杉叶','蜜糖砖','绯红瓦','黑曜岩','雪块','星纹石','青铜块'];
export const stock=[1,2,3,4,5,6,7,8,9];
import {key,coords,core,rand,SIDE,sector,isKey} from './grid.js';
import {generate,tileId,offset} from './islands.js';
export {key,coords,rand,valid} from './grid.js';
export const solid=b=>b!==0&&b!==13;

export const gems=[[2.5,34,7.5],[-14.5,37,-9.5],[13.5,43,-4.5],[43.5,41,9.5],[-39.5,32,24.5]];
function windmill(){
  const valid=(x,y,z)=>core(x,z)&&y>=0&&y<80;
  const vox=new Uint8Array(192*192*80);
  function put(x,y,z,b){if(valid(x,y,z))vox[key(x,y,z)]=b}
  function get(x,y,z){return valid(x,y,z)?vox[key(x,y,z)]:0}
  function top(x,z){for(let y=79;y>=0;y--)if(get(x,y,z))return y;return -1}
  function fill(x,y,z,X,Y,Z,b){for(let i=x;i<=X;i++)for(let j=z;j<=Z;j++)for(let h=y;h<=Y;h++)put(i,h,j,b)}
  function ball(x,y,z,r,h,b){
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(let k=-h;k<=h;k++)
      if((i*i+j*j)/(r*r)+k*k/(h*h)<.98+rand(i+x,k+y,j+z)*.38&&!get(x+i,y+k,z+j))put(x+i,y+k,z+j,b);
  }
  function tree(x,z,h,b=11){
    const y=top(x,z)+1;if(y<1||get(x,y-1,z)!==1)return;
    fill(x,y,z,x,y+h,z,2);
    if(b===18){
      for(let i=0;i<4;i++)ball(x,y+h-4+i*2,z,i===3?1:i===0?3:2,2,18);
      return;
    }
    for(let i=0;i<3;i++){
      const dx=[2,-2,0][i],dz=[0,1,-2][i],l=y+h-2+(i===2?1:0);
      put(x+dx/2,l,z+Math.sign(dz),2);put(x+dx,l,z+dz,2);
      ball(x+dx,l+1,z+dz,h>5?3:2,2,b)
    }
    ball(x,y+h+1,z,3,2,b);
  }
  function island(cx,cy,cz,rx,rz,kind){
    const main=cx===0;
    for(let x=cx-rx-3;x<=cx+rx+3;x++)for(let z=cz-rz-3;z<=cz+rz+3;z++){
      let a=x-cx,b=z-cz;
      const d=Math.hypot(a/rx,b/rz)+Math.sin(x*.48+z*.21)*.043+Math.cos(z*.71+x*.2)*.033+rand(x,z)*.054;
      if(d>1)continue;
      const rise=Math.max(0,(main? Math.max(Math.abs(a)-11,-b-10,b-18)*.39 : (1-d)*3.5)+Math.cos(x*.59)*.66+Math.sin(z*.42)*.69);
      let y=cy+Math.floor(rise);
      if(main&&Math.abs(a)<=11&&b>=-12&&b<=20)y=cy;
      const low=Math.max(1,cy-3-Math.floor((1.03-d)*rx*.72+rand(x,z,1)*4+Math.sin(x*.87)*1.8+Math.sin(z*.93)*1.8));
      for(let k=low;k<y-2;k++)put(x,k,z,rand(x,k,z)>.96?16:rand(x,k,z)<.22?12:4);
      fill(x,y-2,z,x,y-1,z,10);put(x,y,z,kind===2?22:1);
      if(main){
        const creek=Math.abs(x+6+Math.sin(z*.39)*1.35);
        if(z>=-11&&(creek<1.75||Math.hypot(x+7,z+6)<4.2)){
          fill(x,31,z,x,y+1,z,0);put(x,30,z,14);put(x,31,z,13);
          if(creek<1&&z>15)put(x,30,z,13);
        }else if(z>=0&&Math.abs(x-2-Math.sin(z*.4)*1.35)<1.38+rand(x,z,4)*.9)put(x,y,z,rand(x,z,2)<.14?12:14);
      }
    }
    if(main){
      for(let x=-10;x<=-3;x++)for(let z=15;z<29;z++)if(get(x,31,z)===13&&!get(x,31,z+1)){
        for(let k=31;k>0;k--)put(x,k,z+1,13)
        if(get(x,31,z-1)===13)for(let k=30;k>0;k--)put(x,k,z,13)
      }
      for(let z=4;z<=6;z++)for(let x=-11;x<=-2;x++)put(x,32,z,3);
      for(let z of [4,6])for(let x of [-10,-4]){fill(x,32,z,x,33,z,2);put(x,34,z,8)}
      for(const [x,z,h,b] of [[-11,0,6,11],[-14,10,5,11],[-15,-9,7,7],[12,0,7,7],[14,9,5,11],[11,16,5,7],[-11,17,5,7],[-1,-15,7,11],[8,-15,6,18],[-9,-17,7,18],[18,-10,8,11],[-19,3,5,18],[19,4,7,18]])tree(x,z,h,b);
    }else{
      const n=rx>9?5:rx>5?2:1;
      for(let i=0;i<n;i++){
        const x=cx+Math.round(Math.cos(i*6.28/n)*rx*.56),z=cz+Math.round(Math.sin(i*6.28/n)*rz*.53);
        tree(x,z,4+Math.floor(rand(z,x)*4),kind===1?7:kind===3?18:11)
      }
      if(kind===2)for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){
        const y=top(cx+i,cz+j),sz=7-Math.abs(i)-Math.abs(j);
        fill(cx+i,y,cz+j,cx+i,y+sz,cz+j,sz>2?22:4);
      }
      if(kind===1||kind===3){
        for(let x=cx-1;x<=cx;x++)for(let z=cz+2;z<cz+rz+3;z++){
          if(!get(x,cy-2,z)){fill(x,1,z,x,cy-1,z,13);break}
          fill(x,cy,z,x,cy+4,z,0);put(x,cy-1,z,13)
        }
      }
    }
  }
  island(0,32,0,24,23,0);
  for(const a of [[43,36,9,11,12,1],[-40,27,24,10,10,3],[-45,35,-20,13,11,1],[24,25,-41,11,9,3],[2,29,50,10,10,0],[-12,39,-53,12,12,2],[63,27,-26,9,10,3],[-31,33,55,7,7,1],[44,40,49,10,8,2],[-66,32,4,9,8,0],[4,28,-32,5,5,0],[-26,27,-32,5,6,1],[34,28,-14,6,6,0],[-12,34,35,5,4,0],[-65,28,39,8,8,1],[69,36,22,6,6,1],[32,30,30,6,6,0],[59,35,-58,13,12,2],[-66,31,-56,11,12,3]])island(...a);
  // Windmill, loft and adjoining workshop
  fill(-3,32,-8,8,32,-1,3);
  function walls(x,X,z,Z,y,Y){
    for(let i=x;i<=X;i++)for(let j=z;j<=Z;j++)if(i===x||i===X||j===z||j===Z){
      const beam=(i===x||i===X)&&(j===z||j===Z);
      fill(i,y,j,i,Y,j,beam?2:5);put(i,Y,j,2);
      if(!beam&&((i===6&&(j===Z||j===z))||((i===X||i===x)&&j===-4)||i===0&&j===z)){put(i,y+1,j,8);put(i,y+2,j,9)}
    }
  }
  walls(3,8,-7,-2,33,36);
  for(let z=-8;z<=-1;z++)for(let i=0;i<4;i++){
    const x=z<-4?z+5:z+4;
    if(i<=3-Math.abs(x))fill(3,36+i,z,9,36+i,z,i===3-Math.abs(x)?6:0);
    if(z>=-7&&z<=-2&&i<3-Math.abs(x))put(8,36+i,z,5)
  }
  fill(7,36,-6,7,41,-6,12);put(7,42,-6,4);
  walls(-3,3,-8,-2,33,37);fill(-3,37,-8,3,37,-2,2);
  walls(-2,2,-7,-3,38,42);fill(-2,42,-7,2,42,-3,2);
  for(let r=3;r>=0;r--)fill(-r,46-r,-5-r,r,46-r,-5+r,6);
  fill(0,40,-3,0,40,0,2);
  for(let x of [-1,1]){put(x,39,-3,8);put(x,40,-3,9)}
  for(let x of [5,7])fill(x,33,-2,x,35,-2,2);
  fill(4,36,-1,8,36,-1,6);
  fill(5,33,-1,7,33,-1,11);
  fill(0,33,-3,1,35,-2,0);fill(3,33,-5,3,35,-4,0);
  for(let i=-2;i<=3;i++)put(i,36,-1,6)
  for(let i=-1;i<=2;i++)put(i,37,-1,6)
  for(let i of [-1,2]){fill(i,33,-1,i,35,-1,2);put(i,35,0,8)}
  fill(-2,33,-4,-2,33,-3,3);put(-2,34,-4,8);
  for(let [x,z] of [[-1,11],[6,6]]){put(x,33,z,2);put(x,34,z,8)}
  fill(-2,33,-7,-1,33,-6,3);put(-2,34,-7,8);
  for(let x=0;x<3;x++)for(let z=-6;z<=-4;z++)put(x,32,z,(x+z)%2===0?17:5);
  for(let x=4;x<=7;x++){put(x,33,-6,3);put(x,34,-6,[8,16,17,8][x-4])}
  for(let g of gems){
    const x=Math.floor(g[0]),z=Math.floor(g[2]);g[1]=top(x,z)+2;
  }
  return {vox,get,put,top}
}


// Only the hand-authored home area stays resident. Frontier tiles are generated
// on first access and can be discarded independently of the sparse edits.
export function world(changes={},storage=null){
  const home=windmill();
  const tiles=new Map(),edits=new Map();
  let last;
  function load(i,j){
    if(last?.i===i&&last.j===j)return last;
    const id=tileId(i,j);
    let tile=tiles.get(id);
    if(!tile){
      const data=generate(i,j);
      const delta=storage?storage.read(id):edits.get(id)||{};
      for(const n in delta)data[n]=delta[n];
      tile={id,i,j,data,delta};tiles.set(id,tile)
    }
    last=tile;return tile
  }
  function get(x,y,z){
    if(y<0||y>=80)return 0;
    if(core(x,z))return home.vox[key(x,y,z)];
    const i=Math.floor(x/SIDE),j=Math.floor(z/SIDE);
    return load(i,j).data[offset(x-i*SIDE,y,z-j*SIDE)]
  }
  function top(x,z){
    if(core(x,z))return home.top(x,z);
    const i=Math.floor(x/SIDE),j=Math.floor(z/SIDE);
    const {data}=load(i,j),base=offset(x-i*SIDE,0,z-j*SIDE);
    let h=79;while(h>=0&&!data[base+h])h--;return h
  }
  function set(k,b){
    if(typeof k==='number'){
      if(home.vox[k]===b)return false;
      home.vox[k]=b;return true
    }
    const [x,y,z]=coords(k);
    const i=Math.floor(x/SIDE),j=Math.floor(z/SIDE),id=tileId(i,j);
    const n=offset(x-i*SIDE,y,z-j*SIDE);
    const tile=storage?load(i,j):tiles.get(id);
    const delta=tile?.delta||edits.get(id)||{};
    delta[n]=b;
    if(storage){
      if(!storage.write(id,delta))tile.dirty=true;
      else tile.dirty=false
    }else edits.set(id,delta);
    if(!tile||tile.data[n]===b)return false;
    tile.data[n]=b;return true
  }
  function prune(x,z,radius){
    for(const [id,tile] of tiles){
      const dx=Math.abs((tile.i+.5)*SIDE-x),dz=Math.abs((tile.j+.5)*SIDE-z);
      if(!tile.dirty&&Math.max(dx,dz)>radius+SIDE*.5+2){
        tiles.delete(id);if(tile===last)last=null
      }
    }
  }
  // Multiplayer deltas are re-fetched on re-entry. Never evict an in-view tile.
  function retain(sectors){
    for(const id of edits.keys()){
      const [i,j]=id.split(',').map(Number);
      if(!sectors.has(sector(i*SIDE,j*SIDE))&&!tiles.has(id))edits.delete(id)
    }
  }
  for(const [k,b] of Object.entries(changes)){
    const address=k.includes(':')?k:Number(k);
    if(isKey(address)&&Number.isInteger(b)&&b>=0&&b<=24)set(address,b)
  }
  // Independent snapshots for map browsing. Panning never expands the 3D cache.
  function snapshot(i,j){
    const id=tileId(i,j),ox=i*SIDE,oz=j*SIDE;
    let data=tiles.get(id)?.data;
    if(!core(ox,oz)&&!data){
      data=generate(i,j);
      const delta=storage?storage.read(id):edits.get(id)||{};
      for(const n in delta)data[n]=delta[n]
    }
    const pixels=new Uint16Array(SIDE*SIDE);
    for(let z=0;z<SIDE;z++)for(let x=0;x<SIDE;x++){
      let b=0,h=79;
      if(data){
        const base=offset(x,0,z);
        while(h>=0&&!data[base+h])h--;
        if(h>=0)b=data[base+h]
      }else{
        h=home.top(x+ox,z+oz);if(h>=0)b=home.get(x+ox,h,z+oz)
      }
      if(b)pixels[z*SIDE+x]=b*128+h
    }
    return pixels
  }
  return {get,top,set,prune,retain,snapshot,tiles,edits,vox:home.vox}
}