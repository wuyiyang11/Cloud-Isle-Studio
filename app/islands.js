import {SIDE as N,HEIGHT as H,rand,core} from './grid.js';
export const biomes=['风车群岛','樱霞林','霜松岭','琥珀台地','紫晶峰','碧泉谷','浮光遗迹'];
export const tileId=(i,j)=>i+','+j;
export const offset=(x,y,z)=>(x+z*N)*H+y;
const mix=(a,b,t)=>a+(b-a)*t;
const fade=t=>t*t*(3-2*t);
function noise(x,z,seed){
  const a=Math.floor(x),b=Math.floor(z),u=fade(x-a),v=fade(z-b);
  return mix(mix(rand(a,b,seed),rand(a+1,b,seed),u),mix(rand(a,b+1,seed),rand(a+1,b+1,seed),u),v)
}
// Stable coordinates determine the landscape, independent of the direction of travel.
function candidate(i,j){
  if(i>=-2&&i<2&&j>=-2&&j<2)return {i,j,kind:0,x:i*N+24,z:j*N+24,y:32};
  const hash=rand(Math.floor(i/4294967296),Math.floor(j/4294967296),857);
  const seed0=Math.floor(rand(i,j,Math.floor(hash*2147483647))*4294967296);
  const r=s=>rand(seed0,s,354791);
  const kind=1+Math.floor(6*r(0)),rx=10+Math.floor(11*r(1)),rz=10+Math.floor(11*r(2));
  const x=i*N+Math.floor(24+(r(3)*2-1)*(22-rx)),z=j*N+Math.floor(24+(r(4)*2-1)*(22-rz));
  const y=23+Math.floor(17*noise(i*.31,j*.31,55)+11*r(5));
  // Jitter the anchor independently from the storage and rendering grids.
  const shift=(q,d)=>q===2?Math.max(0,d):q===-3?Math.min(0,d):d;
  const dx=shift(i,Math.round((r(7)-.5)*29)),dz=shift(j,Math.round((r(8)-.5)*29));
  return {i,j,kind,x:x+dx,z:z+dz,y,rx,rz,dx,dz,rank:r(9),seed:Math.floor(r(6)*2147483647)}
}
export function describe(i,j){
  const a=candidate(i,j);
  if(!a.kind)return a;
  // Resolve collisions in the same order for either side of a shared edge.
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    if(u===i&&v===j)continue;
    const b=candidate(u,v);
    if(b.kind&&b.rank>a.rank&&Math.hypot(a.x-b.x,a.z-b.z)<25)return {...a,skip:true}
  }
  return a
}
export function zoneAt(x,z){
  if(core(x,z))return biomes[0];
  const i=Math.floor(x/N),j=Math.floor(z/N);
  let score=Infinity,nearest=0;
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const b=describe(u,v);
    if(!b.kind||b.skip)continue;
    const d=Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz);
    if(d<score){score=d;nearest=b.kind}
  }
  return biomes[nearest]
}
// Bounded scratch cache of pristine landforms. A single island can straddle
// multiple storage tiles without clipping a treetop or a waterfall.
const shapes=new Map();
export function generate(i,j){
  const data=new Uint8Array(N*N*H);
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const a=describe(u,v);
    if(!a.kind||a.skip)continue;
    const dx=(u-i)*N+a.dx,dz=(v-j)*N+a.dz;
    if(Math.abs(dx)>=N||Math.abs(dz)>=N)continue;
    const id=tileId(u,v);
    let src=shapes.get(id);
    if(!src){
      src=landmass(a);shapes.set(id,src);
      if(shapes.size>40)shapes.delete(shapes.keys().next().value)
    }
    for(let z=Math.max(0,-dz);z<Math.min(N,N-dz);z++){
      const x0=Math.max(0,-dx),x1=Math.min(N,N-dx);
      const start=offset(x0,0,z),end=offset(x1,0,z);
      const gap=(dz*N+dx)*H;
      // Different islands can overlap, so only transfer non-air cells.
      for(let n=start;n<end;n++)if(src[n])data[n+gap]=src[n]
    }
  }
  return data
}
function landmass(spec){
  const {i,j,kind,rx,rz,seed}=spec;
  const data=new Uint8Array(N*N*H),ox=i*N+spec.dx,oz=j*N+spec.dz;
  const cx=spec.x-ox,cz=spec.z-oz,cy=spec.y;
  const inside=(x,z)=>x>=0&&z>=0&&x<N&&z<N;
  const put=(x,y,z,t)=>{if(inside(x,z)&&y>=0&&y<H)data[offset(x,y,z)]=t};
  const col=(x,lo,hi,z,b)=>{if(inside(x,z)&&lo<=hi)data.fill(b,offset(x,Math.max(lo,0),z),offset(x,Math.min(H,hi+1),z))};
  function top(x,z){
    if(!inside(x,z))return -1;
    const n=offset(x,0,z);let y=H-1;
    while(y>=0&&!data[n+y])y--;
    return y
  }
  const r=(a,b,c=0)=>rand(a,b,seed+c);
  const dirt=[0,10,4,15,21,10,12][kind],stone=[0,4,4,15,21,12,4][kind];
  const cover=[0,1,22,14,21,1,1][kind];
  const north=r(0,1)>.5?1:-1;
  const river=z=>cx+Math.round(Math.sin((z-cz)*.42)*1.8);
  const high=kind===2||kind===4;
  for(let x=Math.max(1,cx-rx-2);x<Math.min(N-1,cx+rx+3);x++){
    for(let z=Math.max(1,cz-rz-2);z<Math.min(N-1,cz+rz+3);z++){
      const a=x-cx,b=z-cz;
      const ridge=noise(x*.15,z*.15,seed),fine=noise(x*.38,z*.38,seed+4);
      const d=Math.hypot((a+Math.sin(b*.29)*1.25)/rx,b/rz)+(ridge-.5)*.26+(fine-.5)*.1;
      if(d>=1)continue;
      const height=Math.max(0,1-d);
      let delta=Math.floor(height*(high?12:4)+(ridge-.5)*(high?8:4)+fine);
      if(kind===3)delta=2*Math.floor((height*9+ridge*3)/2);
      if(kind===6&&d<.56)delta=3;
      if(kind===5)delta=Math.min(delta,2);
      if(d>.86)delta=Math.max(-1,delta);
      let y=cy+delta;
      const bottom=Math.max(1,cy-3-Math.floor(height*rx*.81+fine*3+3*r(x,z)+2*Math.cos(a*1.25)));
      const k=offset(x,0,z);
      for(let h=bottom;h<y-2;h++){
        const mineral=r(x,z,h+75);
        data[k+h]=kind===3?[15,15,24,19,15,14][h%6]:mineral>.965?16:mineral>.81?12:stone
      }
      col(x,y-2,y-1,z,dirt);
      put(x,y,z,kind===4&&ridge<.42?4:cover);
      if(kind===5&&((b*north>=0&&Math.abs(x-river(z))<=1)||Math.hypot(a,b)<4.6)){
        col(x,cy-1,y,z,0);put(x,cy-2,z,14);put(x,cy-1,z,13)
      }
    }
  }
  // Streams leave the island as a hanging sheet of water.
  if(kind===5){
    for(let b=0;b<21;b++){
      const z=cz+b*north,x=river(z);
      if(top(x,z+north)!==-1)continue;
      for(let dx=-1;dx<=1;dx++)col(x+dx,1,cy-1,z,13);
      break
    }
  }
  function tree(x,z,pine,bloom){
    let y=top(x,z);if(y<0||![1,22].includes(data[offset(x,y,z)])||x<4||x>N-5||z<4||z>N-5)return;
    const size=4+Math.floor(r(x,z,62)*4);
    const crown=y+size;col(x,y+1,crown,z,2);
    if(pine){
      for(let h=-3;h<=3;h++){
        const radius=[3,2,2,2,1,1,0][h+3];
        for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){
          if(Math.hypot(dx,dz)>radius+.22||(!dx&&!dz&&h<=0))continue;
          const snowy=kind===2&&(h===3||Math.hypot(dx,dz)>=radius-.62&&r(dx,dz,h)>.27);
          put(x+dx,crown+h,z+dz,snowy?22:18)
        }
      }
    }else{
      for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
        const l=dx*dx+dz*dz;if(l>9+r(dx,dz)*2)continue;
        const h=l<4?2:l<7?1:0;
        col(x+dx,crown-1+(l>7?1:0),crown+h,z+dz,bloom?7:11)
      }
    }
  }
  function spire(x,z,h,b){
    const y=top(x,z);if(y<1)return;
    col(x,y+1,y+h,z,b);put(x,y+h+1,z,b===16?23:8);
    for(let [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
      col(x+dx,y-2,y+Math.floor(h*r(x+dx,z+dz)*.8),z+dz,b)
    }
  }
  const count=Math.floor(rx*rz*.024)+3;
  for(let n=0;n<count;n++){
    const angle=6.283*(n+r(n,11)*.75)/count,l=.36+.46*r(n,12);
    const x=cx+Math.round(rx*Math.sin(angle)*l),z=cz+Math.round(rz*Math.cos(angle)*l);
    if(kind===4)spire(x,z,2+Math.floor(r(n,271)*6),16);
    else if(kind===3){
      const y=top(x,z);
      if(y>0&&data[offset(x,y,z)]===14){
        const h=2+Math.floor(r(x,z,7)*3);col(x,y+1,y+h,z,18);
        put(x+1,y+h-1,z,18);put(x+1,y+h,z,18);put(x,y+h+1,z,20)
      }
    }else if(kind!==6||l>.6)tree(x,z,kind===2||kind===5&&n%4===0,kind===1&&n%5!==1);
  }
  if(kind===6||kind===3){
    // A small waygate at the summit. All parts can be mined.
    const y=top(cx,cz),stone=kind===6?5:24;
    for(let u=-4;u<=4;u++){
      for(let v=-2;v<=2;v++)col(cx+u,y-3,y,cz+v,kind===6?(v===0?17:12):14);
      if(Math.abs(u)===3)col(cx+u,y+1,y+5,cz,stone);
      if(Math.abs(u)<=3)put(cx+u,y+6,cz,stone);
      put(cx+u,y+7,cz,kind===6?6:20)
    }
    for(let a of [-1,1]){put(cx+a*3,y+3,cz,8);put(cx+a*2,y+5,cz,stone)}
    put(cx,y+5,cz,23)
  }else if(kind===4)spire(cx,cz,6,16);
  // Small stepping islands break up the open stretches between larger masses.
  for(let n=0;n<3;n++){
    const x=5+Math.floor(r(n,32)*38),z=5+Math.floor(r(n,35)*38),h=cy-8+Math.floor(r(n,34)*22);
    if(Math.hypot((x-cx)/rx,(z-cz)/rz)<1.54)continue;
    for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
      const size=4-Math.hypot(u,v)+r(u,v);if(size<1||top(x+u,z+v)>=0)continue;
      col(x+u,h-Math.floor(size*1.8),h-1,z+v,stone);put(x+u,h,z+v,cover)
    }
    if(top(x,z)===h)put(x,h+1,z,kind===4?16:8)
  }
  return data
}
