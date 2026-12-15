import * as T from 'three';
import {world,stock,names,coords,gems} from './world.js';
import {zoneAt} from './islands.js';
import {terrain} from './terrain.js';
import {scenery} from './scenery.js';
import {raycast,clamp,collides,targetEdit} from './physics.js';
import {newLife,fallDamage,damage,progress,nourish,shelter,starter,starterSlots,duration,transact,recipes} from './survival.js';
import {bagOf} from './crafting.js';
import {key} from './grid.js';
import {sfx} from './audio.js';
const V=T.Vector3;
export function start(host,options,playerData,room,ui){
 const survival=ui.survival;
 const life={...newLife(),...playerData.life};
 let items=survival?bagOf(room?.bag||playerData.items||starter()):null;
 let mining=null,peak=0,signalAt=0,nextClimate=0,climate={},night=false,hitFlash=0;
 const renderer=new T.WebGLRenderer({antialias:!options.low,powerPreference:'high-performance',alpha:false});
 const canvas=renderer.domElement;
 canvas.tabIndex=0;host.append(canvas);
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(71,1,.035,300);
 cam.rotation.order='YXZ';
 const changes=room?{}:playerData.changes||{};
 const w=world(room?room.saved:changes,room?null:ui.storage);
 if(room)room.saved=null;
 let pins=playerData.pins||[];
 const found=playerData.found||[],slots=playerData.slots||[...(survival?starterSlots:stock)];
 const land=terrain(scene,w),env=scenery(scene,w,found);
 const warmth=survival?new T.PointLight('#ffb54d',0,7,1.6):null;
 if(warmth)scene.add(warmth);
 const handScene=new T.Scene(),handCam=new T.PerspectiveCamera(58,1,.01,10);
 const hand=land.held;handScene.add(hand);hand.scale.setScalar(.29);hand.rotation.set(.18,-.57,-.09);
 const highlight=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.009,1.009,1.009)),new T.LineBasicMaterial({color:0xfff9cd,transparent:true,opacity:.92}));
 const wash=new T.Mesh(new T.BoxGeometry(1.005,1.005,1.005),new T.MeshBasicMaterial({transparent:true,opacity:.095,depthWrite:false}));
 highlight.add(wash);scene.add(highlight);
 const particles=[],bitGeo=new T.BoxGeometry(.084,.084,.084);
 const hues=[0x87bd39,0xffda63,0xff966b,0xfff0af,0xff9abe,0x86ffed,0x87c5ff,0xff6e4c];
 const bitMat=hues.map(color=>new T.MeshBasicMaterial({color}));
 function spray(x,y,z,fest=false){
   for(let i=0;i<(fest?70:12);i++){
    const m=new T.Mesh(bitGeo,bitMat[fest?i%8:i%4]);
    m.position.set(x,y,z);m.rotation.set(i,i*3,i*7);scene.add(m);
    particles.push({m,vel:new V(Math.random()-.5,Math.random()-.12,Math.random()-.5).multiplyScalar(fest?10:4),life:fest?1.7:.43})
   }
 }
 let prefs=options,slot=playerData.slot||0,paused=false,done=false,fly=!survival&&!!playerData.fly,ground=false;
 const p=new V(),look=new V(),vel=new V();
 let yaw=0,pitch=0,hit,t=0,prev=performance.now(),frame,walk=0,step=0,time=playerData.time??9.15;
 let attackTime=0,next=0,repeat=-1,drag=null,shadow=0,persist=0,lastJump=-2,joy=[0,0],ready=false;
 const keys=new Set(),signal=new AbortController();
 const on=(el,event,fn,extra={})=>el.addEventListener(event,fn,{...extra,signal:signal.signal});
 function spawn(pos){
   const others=ready?[...env.avatars.values()].map(a=>a.to.x):room?.peers.map(a=>a[2])||[];
   const choices=[4.5,1.5,-1.5,6.5].filter(q=>!survival||!collides(w,q,33.02,17.5)&&collides(w,q,32.9,17.5));
   const spawnX=choices.find(q=>!others.some(x=>Math.abs(x-q)<1.9))??choices[0]??1.5;
   const [x,y,z,a,b]=pos||[spawnX,33.02,17.5,Math.atan2(spawnX-.5,17.5),.159];
   p.set(x,y,z);yaw=a;pitch=b;vel.set(0,0,0);
   while(p.y<81&&collides(w,p.x,p.y,p.z))p.y=Math.floor(p.y)+1;
   peak=p.y;ground=false;nextClimate=0;
   if(!pos){fly=false;if(!survival&&!collides(w,p.x,p.y-.13,p.z))fly=true}
 }
 spawn(survival&&!life.hp?null:playerData.pos);
 const position=()=>[p.x,p.y,p.z,yaw,pitch].map(x=>Math.round(x*1000)/1000);
 function save(){
   ui.save({slots,found,slot,pins,...room?{}:{changes,time,fly,pos:position()},...survival?{life,pos:position(),...room?{}:{items}}:{}})
 }
 function refresh(){
   hand.visible=!survival||!!items[slots[slot]];
   ui.bar({slot,slots:[...slots],icons:land.icons,items:items?.slice()});persist=0
 }
 function select(i,sound=true){
   slot=(i+slots.length)%slots.length;
   land.select(slots[slot]);if(sound)sfx('tap');
   refresh()
 }
 function bind(b){
   if(survival&&!items[b])return;
   const other=slots.indexOf(b);if(survival&&other>=0)slots[other]=slots[slot];
   slots[slot]=b;select(slot);save()
 }
 select(slot,false);
 function resize(){
   const a=host.clientWidth||innerWidth,b=host.clientHeight||innerHeight;
   renderer.setPixelRatio(Math.min(devicePixelRatio,prefs.low?.78:1.5,Math.sqrt((prefs.low?950000:2500000)/(a*b))));
   renderer.setSize(a,b,false);
   cam.aspect=handCam.aspect=a/b;cam.fov=a/b<1?80:71;
   cam.updateProjectionMatrix();handCam.updateProjectionMatrix();
   renderer.shadowMap.enabled=prefs.shadows;renderer.shadowMap.needsUpdate=true;
   env.sun.shadow.needsUpdate=true
 }
 resize();on(window,'resize',resize);
 function rotate(dx,dy){
   const scale=.000039*prefs.sensitivity;
   yaw=(yaw-dx*scale)%(Math.PI*2);pitch=clamp(pitch-dy*scale,-1.56,1.56)
 }
 function toggleFly(){
   if(survival){ui.tip('生存模式下需要搭桥前往其他岛屿');return}
   fly=!fly;vel.y=0;sfx('jump');ui.tip(fly?'已开启飞行 · 空格上升，Shift 下降':'已切换为步行')
 }
 function locate(){
   const stone=env.jewels.filter(s=>s.visible).sort((a,b)=>a.position.distanceToSquared(p)-b.position.distanceToSquared(p))[0];
   if(!stone){ui.tip('风之星已经全部点亮');return}
   const dest=stone.position,dir=dest.clone().sub(cam.position);
   yaw=Math.atan2(-dir.x,-dir.z);pitch=clamp(Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),-1.55,1.55);
   ui.tip('已朝向最近的星 · 距离 '+Math.round(dir.length())+' 格',2600)
 }
 function home(){if(survival)return;spawn();hit=null;persist=shadow=0;save();ui.tip('已回到风车前');sfx('gem')}
 function visit(x,z){
   if(survival)return;
   x=Math.floor(x);z=Math.floor(z);
   const top=w.top(x,z);
   // Hover safely above the selected block, even when a saved tower replaced a tree.
   const y=top<0?45:Math.min(82,top+6);
   spawn([x+.5,y,z+.5,yaw,-.61]);fly=true;ground=false;hit=null;
   persist=shadow=0;save();sfx('gem');
   ui.tip('已抵达'+zoneAt(x,z)+' · 飞行中')
 }
 function jump(){
   if(!fly&&ground){vel.y=9.45;ground=false;sfx('jump')}
   if(survival)return;
   if(t-lastJump<.31){toggleFly();lastJump=-2}else lastJump=t
 }
 function choose(){
   if(!hit||survival&&!items[hit.type])return;
   const i=slots.indexOf(hit.type);
   if(i===-1)bind(hit.type);else select(i)
 }
 function apply(ops){
   if(!ops.length)return;
   if(!land.update(ops))return;
   renderer.shadowMap.needsUpdate=true;
   if(collides(w,p.x,p.y,p.z)){
     for(let i=0;i<7&&collides(w,p.x,p.y,p.z);i++)p.y=Math.floor(p.y)+1;
     if(collides(w,p.x,p.y,p.z))spawn()
   }
 }
 function receive(bag,res){
   if(done)return;
   if(bag)items=bagOf(bag);
   if(res?.error){ui.tip(res.error);refresh();return}
   if(res?.food&&life.hp>0){nourish(life);sfx('eat');ui.tip('吃下云莓  ·  饱食 '+Math.ceil(life.food)+' / 20',1300)}
   if(res?.picked||res?.crafted){
     const b=res.picked||res.crafted;
     if(b<=24&&!slots.includes(b)){
       const i=slots.findIndex((n,i)=>!items[n]&&i!==slot);
       if(i>=0)slots[i]=b
     }
     if(res.picked){life.food=Math.max(0,life.food-.065);sfx('mine')}
     else sfx('make');
     if(res.crafted){
       const label=recipes.find(r=>r.item===b)?.label;
       ui.tip(b===27?'工作台已解锁 · 3×3 合成格':b>=26?'已装备 '+label:'已合成 '+label+' ×'+(res.amount||1),1550)
     }
     else if(t>=signalAt){ui.tip(names[b]+' +1',800);signalAt=t+.6}
   }
   if(res?.op){
     const [addr,b]=res.op;
     if(!room&&typeof addr==='number')changes[addr]=b;
     if(!room)apply([res.op]);
     const [x,y,z]=coords(addr);
     if(!b)spray(x+.5,y+.5,z+.5);else sfx('place');
     nextClimate=0
   }
   refresh();save()
 }
 function intent(cmd){
   if(!life.hp||done||!survival)return;
   if(room){if(!room.perform(cmd))ui.tip('正在同步背包…',800);return}
   const result=transact(items,cmd,(_,x,y,z)=>w.get(x,y,z),position());
   receive(result.bag,result)
 }
 function eat(){
   if(!survival)return;
   if(life.food>19.5){ui.tip('已经吃饱了');return}
   intent({kind:'eat'})
 }
 function resetLife(){
   if(!survival||life.hp>0)return;
   const days=life.days;
   Object.assign(life,newLife(),{days,food:14});
   spawn();hit=null;mining=null;persist=shadow=hitFlash=0;
   save();refresh();sfx('gem');ui.tip('已回到风车前 · 背包已保留')
 }
 function injury(previous){
   if(life.hp>=previous)return;
   hitFlash=.5;persist=0;sfx('hurt');save();
   if(!life.hp){ui.tip('');ui.menu('dead')}
 }
 function needs(dt,hour){
   if(t>=nextClimate){
     climate=shelter(w,p.x,p.y,p.z);
     nextClimate=t+.32;
     if(climate.lamp)warmth.position.set(...climate.lamp)
   }
   night=hour>=19||hour<6;
   warmth.intensity=climate.lamp?(night?9:2)*(.97+.03*Math.sin(t*6)):0;
   const submerged=w.get(Math.floor(p.x),Math.floor(p.y+1.62),Math.floor(p.z))===13;
   const before=life.hp,days=life.days;
   progress(life,dt,{mask:!!items[30],cloak:!!items[28],underwater:submerged,night,safe:climate.safe,moving:Math.hypot(vel.x,vel.z)>1,sprint:Math.hypot(vel.x,vel.z)>5.5});
   if(days!==life.days){ui.tip('天亮了！已度过 '+life.days+' 夜');sfx('make');save()}
   injury(before)
 }
 function gather(dt){
   if(!mining)return;
   if(!hit||hit.type!==mining.block||key(hit.x,hit.y,hit.z)!==mining.key){
     mining=null;persist=0;return
   }
   mining.elapsed+=dt;
   if(attackTime<=0)attackTime=.22;
   if(mining.elapsed>=mining.time){
     const {block,key:k}=mining;
     mining=null;next=t+.1;persist=0;
     intent({kind:'mine',key:k,block})
   }
 }
 function action(btn){
   if(paused)return;
   if(btn===1){choose();return}
   next=t+.22;attackTime=.22;
   const op=targetEdit(w,p,hit,btn===2?slots[slot]:0,env.avatars);
   if(!op){if(!hit)ui.tip('靠近方块，用准星瞄准');return}
   if(survival){
     if(!life.hp||room?.hasPending())return;
     if(btn===0){
       if(hit.type===13){ui.tip('溪水无法采集');return}
       if(!mining||mining.key!==op[0])mining={key:op[0],block:hit.type,time:duration(hit.type,items[26]),elapsed:0};
       return
     }
     if(btn!==2)return;
     mining=null;
     if(!items[op[1]]){ui.tip('材料不足，按 E 查看背包');return}
     intent({kind:'place',key:op[0],block:op[1]});return
   }
   if(room)room.queue(op);else if(typeof op[0]==='number')changes[op[0]]=op[1];
   apply([op]);
   const [x,y,z]=coords(op[0]);
   if(btn===0)spray(x+.5,y+.5,z+.5);
   sfx(btn===2?'place':'mine');save();
 }
 function clear(){keys.clear();joy=[0,0];repeat=-1;drag=null;mining=null}
 function lock(){
   if(done||paused||matchMedia('(pointer: coarse)').matches||document.pointerLockElement===canvas)return;
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 function pause(val){
   paused=val;clear();
   if(val){if(document.pointerLockElement===canvas)document.exitPointerLock();save()}
   else {canvas.focus();lock();prev=performance.now()}
 }
 on(document,'pointerlockchange',()=>{if(!document.pointerLockElement&&!paused&&!done&&!drag&&ready)ui.menu('pause')});
 on(canvas,'contextmenu',e=>e.preventDefault());
 on(canvas,'pointerdown',e=>{
   if(paused)return;
   if(e.pointerType==='touch'){drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,t};canvas.setPointerCapture(e.pointerId);return}
   if(document.pointerLockElement!==canvas){
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,t,btn:e.button};canvas.setPointerCapture(e.pointerId);
     lock();return
   }
   repeat=e.button===1?-1:e.button;action(e.button);next=t+.38
 });
 on(document,'pointermove',e=>{
   if(paused)return;
   if(document.pointerLockElement===canvas){
     if(Math.abs(e.movementX)+Math.abs(e.movementY)<650)rotate(e.movementX,e.movementY);
     if(drag)drag.d+=Math.abs(e.movementX)+Math.abs(e.movementY)
   }else if(drag?.id===e.pointerId){
     const x=e.clientX-drag.x,y=e.clientY-drag.y;
     drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(x)+Math.abs(y);rotate(x*1.9,y*1.9)
   }
 });
 on(document,'pointerup',e=>{
   if(drag?.id===e.pointerId){
     if(drag.d<6&&t-drag.t<.49)action(drag.btn||0);
     drag=null
   }
   if(e.pointerType!=='touch')repeat=-1
 });on(document,'pointercancel',clear);
 on(canvas,'wheel',e=>{if(!paused){e.preventDefault();select(slot+Math.sign(e.deltaY))}},{passive:false});
 const jumpKeys=['Space'];
 function keydown(code){
   if(paused)return;
   keys.add(code);
   if(/^Digit[1-9]$/.test(code))select(+code.slice(-1)-1);
   if(jumpKeys.includes(code))jump();
   if(code==='KeyF')toggleFly();
   if(code==='KeyR')home();
   if(code==='KeyG')eat();
   if(code==='KeyE'||code==='KeyB')ui.menu('bag');
   if(survival&&code==='KeyC')ui.menu('workshop');
   if(code==='KeyH')ui.menu('help');
   if(code==='KeyM')ui.menu('map');
   if(code==='KeyQ')locate();
   if(code==='Escape'||code==='KeyP')ui.menu('pause')
 }
 on(window,'keydown',e=>{
  if(paused||e.metaKey||e.ctrlKey||e.altKey)return;
  if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Tab'].includes(e.code))e.preventDefault();
  if(!e.repeat)keydown(e.code)
 });
 on(window,'keyup',e=>keys.delete(e.code));
 on(window,'blur',()=>{clear();if(!paused&&ready)ui.menu('pause')});
 on(window,'pagehide',save);
 on(window,'beforeunload',e=>{if(room?.hasPending()){e.preventDefault();e.returnValue=true}});
 function move(dt){
   const k=c=>keys.has(c)?1:0;
   const f=k('KeyW')-k('KeyS')-joy[1],r=k('KeyD')-k('KeyA')+joy[0];
   rotate((k('ArrowRight')-k('ArrowLeft'))*dt*860,(k('ArrowDown')-k('ArrowUp'))*dt*860);
   const fast=(!survival||life.food>=4)&&(k('ControlLeft')||k('ControlRight'));
   const wet=w.get(Math.floor(p.x),Math.floor(p.y+.43),Math.floor(p.z))===13;
   const speed=(fly?fast?15:8:wet?3:fast?7.9:4.9)/Math.max(1,Math.hypot(f,r));
   const u=1-Math.exp(-dt*(ground?22:10));
   vel.x+=((Math.cos(yaw)*r-Math.sin(yaw)*f)*speed-vel.x)*u;
   vel.z+=((-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed-vel.z)*u;
   if(fly)vel.y=((k('Space')?1:0)-(k('ShiftLeft')||k('ShiftRight')))*7.5;
   else if(wet)vel.y=k('Space')?5:Math.max(-1.25,vel.y-dt*6);
   else vel.y=Math.max(-32,vel.y-25*dt);
   let landed=false;
   for(let axis of ['x','z','y']){
     const d=vel[axis]*dt;if(!d)continue;
     const start=p[axis];p[axis]+=d;
     if(collides(w,p.x,p.y,p.z)){
       if(axis==='y'&&d<0)landed=true;
       p[axis]=start;
       for(let j=1;j<9;j++){
         let dist=d/2**j;p[axis]+=dist;
         if(collides(w,p.x,p.y,p.z))p[axis]-=dist
       }
       vel[axis]=0;
     }
   }
   if(survival){
     if(wet)peak=p.y;
     peak=Math.max(peak,p.y);
     if(landed||p.y<-4){
       const was=life.hp;
       if(p.y<-4)damage(life,20,'坠入云海');
       else if(!wet)damage(life,fallDamage(peak-p.y,items[29]),'高处摔落');
       peak=p.y;injury(was);
       if(!life.hp)return
     }
   }
   ground=landed;
   if(ground&&k('Space')&&!fly)vel.y=9.45;
   if(!survival&&p.y<-4){spawn();ui.tip('云朵接住了你，已回到风车前')}
   if(ground&&(r||f)){walk+=dt*speed*2.25;step+=dt*speed;if(step>1.72){step=0;sfx('step')}}
 }
 let celebrate=0;
 function collect(){
   for(let i=0;i<gems.length;i++){
     const g=env.jewels[i];if(!g.visible)continue;
     const d=Math.hypot(p.x-g.position.x,p.y+1-g.position.y,p.z-g.position.z);
     if(d<1.75){
       found.push(i);g.visible=false;sfx('gem');save();spray(...gems[i],true);
       if(found.length===5){celebrate=5;ui.tip('集齐全部风之星！云海烟花为你绽放',4800)}
       else ui.tip('找到了风之星  ·  '+found.length+' / 5')
     }
   }
 }
 function render(now){
   if(done)return;
   frame=requestAnimationFrame(render);
   let dt=clamp((now-prev)*.001,0,.085);prev=now;
   if(paused&&ready)return;
   t+=dt;
   if(survival||prefs.cycle)time=(time+dt/40)%24;
   const hour=survival||prefs.cycle?(room?(9.15+(Date.now()-room.startTime)/40000)%24:time):10;
   const count=Math.ceil(dt*90);
   for(let i=0;i<count&&(!survival||life.hp>0);i++)move(dt/count);
   if(survival){
     if(life.hp>0)needs(dt,hour);
     if(!life.hp&&ready)return;
     hitFlash=Math.max(0,hitFlash-dt)
   }
   if(land.stream(p.x,p.z,prefs.low))shadow=0;
   cam.position.copy(p);cam.position.y+=1.62+(ground?Math.sin(walk)*.042:0);
   cam.rotation.set(pitch,yaw,0,'YXZ');cam.getWorldDirection(look);
   hit=raycast(w,cam.position,look);
   highlight.visible=!!hit;
   if(hit)highlight.position.set(hit.x+.5,hit.y+.5,hit.z+.5);
   if(survival){
     if(drag&&drag.d<6&&drag.btn===0&&t-drag.t>.28){repeat=0;drag.d=6}
     gather(dt);wash.material.opacity=mining?.12+.29*mining.elapsed/mining.time:.095
   }
   if(repeat>=0&&t>next&&!mining)action(repeat);
   collect();
   if(celebrate>0){if(Math.floor(celebrate*3)!==Math.floor((celebrate-dt)*3)){
      const dist=7+Math.random()*6;spray(p.x+look.x*dist+Math.random()*8-4,p.y+3+look.y*dist+Math.random()*3,p.z+look.z*dist+Math.random()*8-4,true)}
      celebrate-=dt
   }
   for(let i=particles.length-1;i>=0;i--){
     const v=particles[i];v.life-=dt;
     if(v.life<0){scene.remove(v.m);particles.splice(i,1);continue}
     v.vel.y-=dt*9;v.m.position.addScaledVector(v.vel,dt);v.m.rotation.x+=dt*6;v.m.scale.setScalar(Math.min(1,v.life*4))
   }
   if((shadow-=dt)<=0){renderer.shadowMap.needsUpdate=true;shadow=prefs.cycle?2.3:6}
   land.waterClock.value=t;env.animate(t,dt,hour,cam.position);
   if(t>=persist){
      const facing=['北','西','南','东'][(Math.round(yaw/(Math.PI/2))+8)%4];
      ui.hud({vitals:survival?{...life,night,protected:climate.safe,warm:!!climate.lamp,flash:hitFlash,mine:mining?mining.elapsed/mining.time:0}:null,count:found.length,fly,facing,area:zoneAt(p.x,p.z),xyz:p.toArray().map(Math.floor).join('  '),hour,target:hit?names[hit.type]:'',locked:document.pointerLockElement===canvas});
      persist=t+(mining||hitFlash?.045:.15)
   }
   attackTime=Math.max(0,attackTime-dt);
   const a=Math.sin(Math.PI*attackTime/.22);
   hand.position.set(.475*cam.aspect-.12-a*.18,-.422+.009*Math.cos(2*t)+a*.075+(ground?Math.sin(walk)*.014:0),-1);
   hand.rotation.x=.23+a*.59;hand.rotation.y=-.57+a*.31;
   // Keep shader and shadow coordinates close to zero. Physics and saves stay global.
   const sx=Math.floor(p.x/256)*256,sz=Math.floor(p.z/256)*256;
   scene.position.set(-sx,0,-sz);cam.position.x-=sx;cam.position.z-=sz;
   renderer.autoClear=true;renderer.render(scene,cam);
   cam.position.x+=sx;cam.position.z+=sz;
   renderer.autoClear=false;renderer.clearDepth();renderer.render(handScene,handCam);
   ready=true;
 }
 const interval=setInterval(()=>{if(!paused)save()},6000);
 render(prev);
 const game={survival,stats:()=>({...life}),receive,eat,craft:(recipe,times=1,grid=null)=>intent({kind:'craft',recipe,times,grid}),resetLife,dead:()=>!life.hp,reason:()=>life.reason,position,people:env.people,apply,select,bind,home,locate,lock,pause,save,
  retain:w.retain,snapshot:w.snapshot,visit,getPins:()=>pins,savePins(next){pins=next;save()},
  config(s){prefs=s;resize()},move:(x,y)=>{joy=[x,y]},press:keydown,release:k=>keys.delete(k),
  use(btn){repeat=btn;action(btn);next=t+.35},stop:()=>repeat=-1,
  destroy(){
   done=true;clearInterval(interval);cancelAnimationFrame(frame);signal.abort();save();
   renderer.setAnimationLoop(null);canvas.remove();
   for(let obj of [scene,handScene])obj.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
   env.sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
  }
 };
 return game
}
