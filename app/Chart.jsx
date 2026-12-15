import React,{useEffect,useRef,useState} from 'react';
import {Flag,Plus,Minus,LocateFixed,House,Feather,MapPin} from 'lucide-react';
import {SIDE} from './grid';
import {zoneAt} from './islands';

const palette=['','#87c85d','#926236','#ce975c','#a3a4ad','#fff0c6','#2699ac','#ff9eb5','#ffd146','#a4e1ee','#a96438','#4daa55','#9e939b','#3bdaec','#ffda82','#c56040','#c789ef','#60d6be','#327c70','#eca735','#c95042','#515072','#f1fcff','#ffe38a','#cd7c43'];
const rgb=palette.map(hex=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)));
const name=(x,z)=>zoneAt(x,z);
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const unit=SIDE;

function raster(pixels){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=unit;
 const g=canvas.getContext('2d'),img=g.createImageData(unit,unit);
 for(let k=0;k<pixels.length;k++){
   const val=pixels[k];if(!val)continue;
   const h=val%128,b=Math.floor(val/128);
   const north=k<unit?h:pixels[k-unit]%128,west=k%unit===0?h:pixels[k-1]%128;
   const relief=Math.min(1.22,Math.max(.68,.96+(h-34)*.005+(h-north)*.058+(h-west)*.042));
   for(let c=0;c<3;c++)img.data[k*4+c]=rgb[b][c]*relief;
   img.data[k*4+3]=255
 }
 g.putImageData(img,0,0);return canvas
}
function chartView(canvas,snapshot,cache,center,zoom,player,focus,pins,yaw){
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(!width||!height)return;
 const dpr=Math.min(devicePixelRatio,2);
 canvas.width=width*dpr;canvas.height=height*dpr;
 const g=canvas.getContext('2d');g.scale(dpr,dpr);g.imageSmoothingEnabled=false;
 const [x,z]=center,scale=width/zoom;
 const px=u=>Math.round((u-x)*scale+width/2),py=v=>Math.round((v-z)*scale+height/2);
 const sea=g.createLinearGradient(0,0,0,height);sea.addColorStop(0,'#428faa');sea.addColorStop(1,'#79c4cb');g.fillStyle=sea;g.fillRect(0,0,width,height);
 const x0=Math.floor((x-width/2/scale)/unit),z0=Math.floor((z-height/2/scale)/unit);
 const x1=Math.floor((x+width/2/scale)/unit),z1=Math.floor((z+height/2/scale)/unit);
 const tiles=[];
 for(let i=x0;i<=x1;i++){
   for(let j=z0;j<=z1;j++){
     const k=i+','+j;
     let bmp=cache.get(k);
     if(!bmp){
       bmp=raster(snapshot(i,j));cache.set(k,bmp);
       if(cache.size>320)cache.delete(cache.keys().next().value)
     }
     const a=px(i*unit),b=py(j*unit),w=px((i+1)*unit)-a,h=py((j+1)*unit)-b;
     tiles.push([bmp,a,b,w,h]);
     g.strokeStyle='#d6ffff29';g.lineWidth=.75;g.strokeRect(a,b,w,h);
     g.fillStyle='#d8f9fd88';
     g.fillRect(a-2,b,5,1);g.fillRect(a,b-2,1,5)
   }
 }
 for(const [t,a,b,w,h] of tiles){
    g.globalAlpha=.39;g.drawImage(t,a+2,b+5,w,h)
 }
 g.globalAlpha=1;g.fillStyle='#10485b38';g.fillRect(0,0,width,height);
 for(const t of tiles)g.drawImage(...t);
 function flag([x,z],home){
   const u=px(x+.5),v=py(z+.5);
   g.save();g.translate(u,v);g.strokeStyle='#173348';g.lineWidth=2.5;g.fillStyle=home?'#fff4c0':'#ffbb29';
   g.fillRect(-1,-19,2,19);g.strokeRect(-1,-19,2,19);
   g.beginPath();g.moveTo(0,-20);g.lineTo(17,-20);g.lineTo(13,-14);g.lineTo(17,-9);g.lineTo(0,-9);g.closePath();g.fill();g.stroke();
   if(home){g.font='bold 13px sans-serif';g.textAlign='center';g.strokeStyle='#164054';g.lineWidth=3;g.strokeText('风车',0,-25);g.fillText('风车',0,-25)}
   g.restore()
 }
 flag([4,17],true);pins.forEach(p=>flag(p,false));
 const u=px(player[0]+.5),v=py(player[1]+.5);
 g.save();g.translate(u,v);g.rotate(-yaw);
 g.beginPath();g.moveTo(0,-11);g.lineTo(8,8);g.lineTo(0,5);g.lineTo(-8,8);g.closePath();g.strokeStyle='#182f42';g.lineWidth=4;g.stroke();g.fillStyle='#fff';g.fill();g.restore();
 const a=px(focus[0]+.5),b=py(focus[1]+.5);
 for(let [stroke,w] of [['#223544',5],['#ffe56f',2.5]]){
   g.strokeStyle=stroke;g.lineWidth=w;g.beginPath();g.arc(a,b,13,0,Math.PI*2);g.stroke();
   for(let n=0;n<4;n++){
     g.save();g.translate(a,b);g.rotate(n*Math.PI/2);g.beginPath();g.moveTo(0,10);g.lineTo(0,19);g.stroke();g.restore()
   }
 }
}

const zooms=[120,216,384,576];
export default function Chart({game,resume}){
 const canvas=useRef(null),drag=useRef(null),cache=useRef(new Map());
 const [me]=useState(()=>game.position()),player=[Math.floor(me[0]),Math.floor(me[2])];
 const [center,setCenter]=useState(player),[focus,setFocus]=useState(player),[zoom,setZoom]=useState(2);
 const [pins,setPins]=useState(game.getPins);
 const pinned=pins.some(p=>eq(p,focus)),distance=Math.round(Math.hypot(player[0]-focus[0],player[1]-focus[1]));
 const inView=canvas.current?Math.abs(focus[0]-center[0])<=zooms[zoom]/2&&Math.abs(focus[1]-center[1])<=zooms[zoom]*canvas.current.clientHeight/(canvas.current.clientWidth*2):true;
 useEffect(()=>{
   const el=canvas.current;
   const draw=()=>chartView(el,game.snapshot,cache.current,center,zooms[zoom],player,focus,pins,me[3]);
   const f=requestAnimationFrame(draw);window.addEventListener('resize',draw);
   return ()=>{cancelAnimationFrame(f);window.removeEventListener('resize',draw)}
 },[center,focus,zoom,pins]);
 function down(e){
   if(drag.current)return;
   e.currentTarget.setPointerCapture(e.pointerId);
   drag.current={id:e.pointerId,x:e.clientX,z:e.clientY,center,moved:false}
 }
 function move(e){
   const s=drag.current;if(!s||s.id!==e.pointerId)return;
   const dx=e.clientX-s.x,dz=e.clientY-s.z;
   if(Math.hypot(dx,dz)<4&&!s.moved)return;
   s.moved=true;
   const scale=zooms[zoom]/canvas.current.clientWidth;
   setCenter([s.center[0]-dx*scale,s.center[1]-dz*scale])
 }
 function up(e){
   const s=drag.current;if(!s||s.id!==e.pointerId)return;
   drag.current=null;
   if(s.moved)return;
   const b=canvas.current.getBoundingClientRect(),scale=zooms[zoom]/b.width;
   setFocus([Math.floor(center[0]+(e.clientX-b.left-b.width/2)*scale),Math.floor(center[1]+(e.clientY-b.top-b.height/2)*scale)])
 }
 function select(p){setCenter(p);setFocus(p)}
 function toggle(){
   const next=pinned?pins.filter(p=>!eq(p,focus)):[...pins,focus];
   game.savePins(next);setPins(next)
 }
 const icons=(label,click,icon,disabled=false)=><button title={label} aria-label={label} onClick={click} disabled={disabled}>{icon}</button>;
 return <>
 <div className="atlas">
   <canvas ref={canvas} aria-label="俯瞰群岛，拖动查看远方，点击选择目的地" onPointerDown={down} onPointerMove={move} onPointerUp={up} onLostPointerCapture={()=>drag.current=null}/>
   <div className="north"><b>北</b><span/></div>
   <div className="zoom">
   {icons('定位自己',()=>select(player),<LocateFixed/>)}
   {icons('放大地图',()=>setZoom(zoom-1),<Plus/>,zoom===0)}
   {icons('缩小地图',()=>setZoom(zoom+1),<Minus/>,zoom===zooms.length-1)}
   </div>
   <div className="scale">{Math.round(zooms[zoom]/6)} 格</div>
 </div>
 <div className="destination"><button onClick={()=>select(focus)} title="居中显示目的地"><MapPin/>{name(...focus)}</button><span>X {focus[0]}　Z {focus[1]}</span><b>{distance?distance+' 格':'当前位置'}</b></div>
 <div className="markers">
   {game.survival?<button onClick={()=>select([1,17])}><House/>风车营地</button>:<button onClick={()=>{game.home();resume()}}><House/>返回风车</button>}
   {pins.map((p,i)=><button key={p.join(',')} onClick={()=>select(p)} className={eq(p,focus)?'current':''} title={p.join(', ')}><Flag/>{name(...p)} {i+1}</button>)}
 </div>
 <div className="pair"><button className="block" onClick={toggle}><Flag/>{pinned?'取消标记':'标记此处'}</button>
 {game.survival?<button className="block gold" onClick={resume}>继续探索</button>:<button className="block gold" onClick={()=>{if(!inView){select(focus);return}game.visit(...focus);resume()}}><Feather/>{inView?'飞往此处':'查看目标'}</button>}</div>
 <p className="note">{game.survival?'拖动查看群岛，点击可标记营地。生存模式需要自己搭桥。':'拖动地图探索，点选地点后可飞到上空。标记会保存在本机。'}</p>
 </>
}
