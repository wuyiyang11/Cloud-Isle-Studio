import * as T from 'three';
import {rand,coords} from './world.js';
// One padded 16px atlas, also used for inventory and first-person block previews.
const colors=['#ffffff','#8ac841','#8b5130','#dd9c52','#918e94','#fff3d6','#128599','#ff9bb1','#ffbf43','#8addf0','#aa6642','#5bb530','#a29a95','#2ac5e9','#efd08a','#d3593a','#9768dc','#5cddbd','#247960','#e79036','#af433f','#373448','#f6fbff','#30547e','#bc7352','#a36a43','#e5a362'];
const tex=(b,f)=>b===1?(f===2?1:f===3?10:25):b===2&&[2,3].includes(f)?26:b;
function atlas(){
 const c=document.createElement('canvas'); c.width=c.height=256;
 const ctx=c.getContext('2d');
 const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 for(let t=0;t<32;t++){
  ctx.save();ctx.translate(t%8*32+8,Math.floor(t/8)*32+8);
  if(t<27){
   fill(0,0,16,16,colors[t]);
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    if(t===25&&y<4+Math.floor(rand(x,24)*4))fill(x,y,1,1,y<4?'#88c643':'#71b532');
    if(t===26)fill(x,y,1,1,['#f0bf74','#c17b41','#ecac62'][Math.floor(Math.max(Math.abs(x-7.5),Math.abs(y-7.5)))%3]);
    const k=rand(x,y,t),a=rand(x>>1,y>>1,t);
    if(t===2)fill(x,y,1,1,rand(x,Math.floor(y/7),223)>.5?'#975d35':'#75462b');
    if(t===3||t===6||t===15||t===17||t===20){
      if(y%4===0||(x+((y>>2)%2)*4)%8===0)fill(x,y,1,1,'#291d324d');
      else if(y%4===1)fill(x,y,1,1,'#ffffdd38')
    }
    if(t===12&&(x%8===0||y%8===0||((x%8===1||x%8===7)&&y%7===0)))fill(x,y,1,1,'#49434380');
    let amount=[7,11,18,16,1].includes(t)?.44:t===5?.09:.25;
    const m=((k-.48)*.8+(a-.5))*amount;
    fill(x,y,1,1,(m>0?'rgba(255,255,206,':'rgba(45,24,47,')+Math.abs(m)+')')
   }
   if(t===8){
    fill(1,1,14,14,'#ffda65');fill(3,3,10,10,'#fff9ac');
    for(let j of [0,14]){fill(0,j,16,2,'#774126');fill(j,0,2,16,'#774126');fill(7,j,2,16,'#e99931')}
   }
   if(t===9){ctx.clearRect(1,1,14,14);fill(1,1,14,14,'#b6f5ff40');for(let i=2;i<7;i++){fill(i,8-i,1,1,'#eeffff');fill(i+5,18-i,1,1,'#eeffff')}}
   if(t===23)for(let n=0;n<13;n++){fill(7,n+2,2,1,'#ffd641');fill(n+2,7,1,2,'#ffdb3c');if(n>=4&&n<=8)fill(n+2,6,1,4,'#fffaad')}
   if(t===13)for(let i=0;i<9;i++)fill(rand(i,2)*13|0,rand(i,1)*16|0,3,1,'#b3f6ff72');
   for(let j=1;j<4;j++){
    const u=t%8*32+8,v=Math.floor(t/8)*32+8;ctx.drawImage(c,u,v,1,16,-j,0,1,16);ctx.drawImage(c,u+15,v,1,16,15+j,0,1,16);ctx.drawImage(c,u-3,v,22,1,-3,-j,22,1);ctx.drawImage(c,u-3,v+15,22,1,-3,15+j,22,1);
   }
  }else{
    for(let i=0;i<6;i++){
      const x=1+Math.floor(rand(i,t)*14),h=4+Math.floor(rand(i,12,t)*7);
      fill(x,16-h,2,h,['#519429','#8dc936','#679c26'][i%3]);fill(x+(i%2?1:-1),15-h,2,3,'#a8d644')
    }
    if(t>27)for(let i=0;i<2;i++){
      const x=i?11:5,y=i?4:7;
      fill(x,y,1,16-y,'#508632');
      const col=['#ffffff','#ffbd1f','#ff597a','#c190ff'][t-28];
      fill(x-1,y-2,3,5,col);fill(x-2,y-1,5,3,col);fill(x-1,y-1,2,2,t===29?'#9f5018':'#ffbd26');
    }
  }
  ctx.restore();
 }
 function icon(b){
   const icon=document.createElement('canvas');icon.width=icon.height=64;
   const g=icon.getContext('2d');g.imageSmoothingEnabled=false;
   function face(f,mat,dark){
     let t=tex(b,f);g.setTransform(...mat);
     g.drawImage(c,t%8*32+8,Math.floor(t/8)*32+8,16,16,0,0,16,16);
     g.fillStyle='rgba(23,24,45,'+dark+')';g.fillRect(0,0,16,16)
   }
   face(2,[1.75,.875,-1.75,.875,32,2],0);
   face(0,[1.75,.875,0,1.94,4,16],.15);face(1,[1.75,-.875,0,1.94,32,30],.36);
   return icon.toDataURL()
 }
 const map=new T.CanvasTexture(c);
 map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapLinearFilter;map.colorSpace=T.SRGBColorSpace;
 return {map,icon}
}
// Face, local right, local up. Outward winding permits backface culling.
const axes=[[1,0,0,0,0,-1,0,1,0],[-1,0,0,0,0,1,0,1,0],[0,1,0,1,0,0,0,0,-1],[0,-1,0,1,0,0,0,0,1],[0,0,1,1,0,0,0,1,0],[0,0,-1,-1,0,0,0,1,0]];
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
export function terrain(scene,w,texture=atlas()){
 const {map,icon}=texture,icons=colors.slice(0,25).map((_,i)=>icon(i));
 const basic={map,vertexColors:true};
 const mats=[new T.MeshLambertMaterial({...basic,alphaTest:.45}),new T.MeshLambertMaterial({...basic,transparent:true,opacity:.71,side:T.DoubleSide,depthWrite:false}),new T.MeshBasicMaterial({...basic,side:T.DoubleSide}),new T.MeshLambertMaterial({...basic,side:T.DoubleSide,alphaTest:.56})];
 // Animate water in world space so the ripples continue across chunk boundaries.
 const waterClock={value:0};
 mats[1].onBeforeCompile=shader=>{
   shader.uniforms.uFlow=waterClock;
   shader.vertexShader='varying vec4 vRiver;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRiver=vec4(position,normal.y);');
   shader.fragmentShader='uniform float uFlow; varying vec4 vRiver;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     if(vMapUv.x>.62){
       vec3 p=floor(vRiver.xyz*14.)/14.;
       float glint=sin(4.*p.x+uFlow+sin(3.*p.z)) + sin(p.z*14.-uFlow*2.3+sin(p.x*2.));
       if(abs(vRiver.w)<.5)glint=sin((p.x+p.z)*18.)+sin(2.8*p.y+uFlow*7.+sin(p.x*13.+p.z*15.));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,1.,1.),smoothstep(1.48,1.94,glint)*.81);
     }`);
 };
 const chunks=new Map();
 function buffers(){return {p:[],n:[],uv:[],c:[],idx:[]}}
 function bake(a){
   const g=new T.BufferGeometry();
   for(let [k,data,n] of [['position',a.p,3],['normal',a.n,3],['uv',a.uv,2],['color',a.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(data,n));
   g.setIndex(a.idx);g.computeBoundingSphere();return g
 }
 const {get}=w;
 let baseX=0,baseZ=0;
 const occ=(x,y,z)=>{const t=get(x,y,z);return t&&t!==9&&t!==13?1:0};
 function box(buf,x,y,z,b,free=false){
   const v=b===13?.9:1, tint=free?1:.85+rand(x,y,z)*.25;
   for(let f=0;f<6;f++){
     const [nx,ny,nz,ux,uy,uz,vx,vy,vz]=axes[f];
     const X=x+nx,Y=y+ny,Z=z+nz;
     const other=free?0:get(X,Y,Z);
     if(other&&(other===b||other!==13&&other!==9))continue;
     const t=tex(b,f),a=buf,idx=a.p.length/3;
     for(let [i,j] of corners){
       const dx=i*ux,dy=i*uy,dz=i*uz,ex=j*vx,ey=j*vy,ez=j*vz;
       const side=free?0:occ(X+dx,Y+dy,Z+dz)+occ(X+ex,Y+ey,Z+ez);
       const ao=free||b===8||b===23?1:(1-.195*(side===2?3:side+occ(X+dx+ex,Y+dy+ey,Z+dz+ez)))*tint;
       a.c.push(ao,ao,ao);
       const h=b===13&&!free&&get(x,y+1,z)===13?1:v;
       a.p.push(x+.5+.5*(nx+dx+ex)-(free?0:baseX),y+.5*h*(1+ny+dy+ey),z+.5+.5*(nz+dz+ez)-(free?0:baseZ));
       a.n.push(nx,ny,nz);
       a.uv.push(((t%8)*32+16+i*7.98)/256,1-(((t>>3)*32+16-j*7.98)/256))
     }
     a.idx.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
   }
 }
 function flower(a,x,y,z,t){
   const h=t===27?.65:.84;
   for(let d of [-1,1]){
     const n=a.p.length/3;
     for(let [i,j] of corners){
       a.p.push(x-baseX+.5+i*h*.6,y+(j+1)*h*.5,z-baseZ+.5+d*i*h*.6);
       a.c.push(1,1,1);a.n.push(0,1,0);
       a.uv.push(((t%8)*32+16+i*7.98)/256,1-((t>>3)*32+16-j*7.98)/256)
     }
     a.idx.push(n,n+1,n+2,n,n+2,n+3)
   }
 }
 function release(id){
   for(const m of chunks.get(id)||[]){scene.remove(m);m.geometry.dispose()}
   chunks.delete(id)
 }
 function rebuild(cx,cz){
   baseX=cx*16;baseZ=cz*16;
   const id=cx+','+cz;
   release(id);
   const list=[];chunks.set(id,list);
   const arr=mats.map(buffers);
   for(let x=baseX;x<baseX+16;x++)for(let z=baseZ;z<baseZ+16;z++)for(let y=w.top(x,z);y>=0;y--){
     const b=get(x,y,z);
     if(!b)continue;
     box(arr[b===8||b===23?2:b===9||b===13?1:0],x,y,z,b);
     if(b===1&&!get(x,y+1,z)&&rand(x,z,85)<.42){
       const r=rand(z,9,x);
       flower(arr[3],x,y+1,z,r<.55?27:28+Math.floor(rand(z,x,1)*4))
     }
   }
   arr.forEach((a,i)=>{
     if(!a.p.length)return;
     const m=new T.Mesh(bake(a),mats[i]);
     m.castShadow=i===0;m.receiveShadow=i!==2;
     m.position.set(baseX,0,baseZ);scene.add(m);list.push(m)
   })
 }
 // Rebuild only the visible ring. Neighbours come from the same world getter
 // even before their own mesh exists, so chunk edges never grow duplicate faces.
 let centerX,centerZ,distance,queue=[];
 function stream(x,z,low=false){
   const i=Math.floor(x/16),j=Math.floor(z/16),r=low?5:8;
   let nearChanged=false;
   if(i!==centerX||j!==centerZ||distance!==r){
     const visible=new Set();queue=[];centerX=i;centerZ=j;distance=r;
     const cx=i*16+8,cz=j*16+8;
     scene.fog.density=low?.024:.015;
     for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){
       const d=u*u+v*v;
       if(d>(r+.32)**2)continue;
       const id=(u+i)+','+(v+j);visible.add(id);
       if(!chunks.has(id))queue.push([u+i,v+j,d])
     }
     for(const id of chunks.keys())if(!visible.has(id))release(id);
     queue.sort((a,b)=>b[2]-a[2]);
     w.prune(cx,cz,(r+1)*16)
   }
   // On arrival, draw the immediate neighbourhood before the first frame.
   // Stream everything else in small batches with a per-frame time budget.
   const deadline=performance.now()+(low?2.5:4);
   let n=0;
   while(queue.length){
     const [u,v,d]=queue.at(-1);
     if(d>5&&n>0&&(n>=10||performance.now()>=deadline))break;
     queue.pop();rebuild(u,v);n++;
     if(d<=9&&chunks.get(u+','+v).length)nearChanged=true
   }
   return nearChanged
 }
 function update(changes){
   const dirty=new Set();
   for(const [k,b] of changes){
     if(!w.set(k,b))continue;
     const [x,,z]=coords(k);
     for(let a of [-1,1])for(let d of [-1,1])dirty.add(Math.floor((x+a)/16)+','+Math.floor((z+d)/16));
   }
   for(const id of dirty)if(chunks.has(id))rebuild(...id.split(',').map(Number));
   return dirty.size>0
 }
 const held=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({...basic,alphaTest:.1}));
 function select(b){
   const a=buffers();box(a,-.5,-.5,-.5,b,true);
   for(let i=0;i<a.c.length;i++)a.c[i]=[.58,.68,1,.4,.81,.55][Math.floor(i/12)];
   held.geometry.dispose();held.geometry=bake(a);
 }
 return {icons,select,held,update,mats,waterClock,stream,chunks}
}
