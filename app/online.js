import {sector,sectors} from './grid.js';
export async function request(body,leave=false){
 const res=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),keepalive:leave,signal:AbortSignal.timeout(7000)});
 let r=await res.json().catch(()=>null);
 if(!res.ok||!r)throw Error(r?.error||'房间暂时无法连接，请稍后重试');
 return r
}
const nonce=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),n=>n.toString(16).padStart(2,'0')).join('');
export async function connect(code,name,mode,load){
 if(!code)code=(await request({action:'create',mode})).code;
 mode=(await request({action:'describe',code})).mode;
 const survival=mode==='survival';
 const key='progress:'+code+(survival?':'+name:'');
 const profile=load(key,{});
 const uid=nonce(12),base={code,uid};
 if(survival){
   const k='skyloom-lan:user:'+code+':'+name;
   let actor;
   try{
     actor=localStorage.getItem(k);
     if(!actor||!/^[a-f0-9]{40}$/.test(actor)){actor=nonce(20);localStorage.setItem(k,actor)}
   }catch{throw Error('请允许这个页面使用本机存储，以便找回生存背包')}
   base.actor=actor
 }
 const initial=survival&&profile.pos&&!profile.life?.reason?profile.pos:[4.5,33,17.5,.23,.14];
 const state=[name,...initial],saved={};
 let r,since=0,beyond=0,region=sector(state[1],state[3]),pending=[],active=true,timer,task,flushing=false,cmd=null,game,status;
 do{
   r=await request({...base,since,beyond,state,enter:true});since=r.rev;beyond=r.beyond;
   for(let [k,v] of r.ops)saved[k]=v
 }while(r.more);
 let version=r.pack?.version??0;
 function queue(op){pending.push(op);wake()}
 function perform(data){
   if(cmd||!active||flushing)return false;
   cmd={...data,version,id:nonce(12)};wake();return true
 }
 function hasPending(){return !!cmd||pending.length>0}
 function wake(){
   if(!active||flushing||task||!game)return;
   clearTimeout(timer);
   task=exchange().then(delay=>{
     task=null;
     if(active&&!flushing)timer=setTimeout(wake,delay)
   })
 }
 async function exchange(final=false){
   const ops=pending.slice(0,36),sent=cmd;
   try{
     const pos=game.position(),area=sector(pos[0],pos[2]);
     const res=await request({...base,since,beyond:region===area?beyond:0,ops,cmd:sent,state:[name,...pos]});
     if(!active)return 0;
     pending.splice(0,ops.length);since=res.rev;
     beyond=res.beyond;region=area;
     game.retain(new Set(sectors(pos[0],pos[2])));
     const ignore=new Set(pending.map(o=>o[0]));
     game.apply(res.ops.filter(([p])=>!ignore.has(p)));game.people(res.people);
     if(res.pack){
       version=res.pack.version;
       if(sent)cmd=null;
       game.receive(res.pack.bag,res.result)
     }
     status({count:res.people.length+1,offline:false,pending:pending.length+Number(!!cmd)});
     const now=game.position();
     return hasPending()||res.more||sector(now[0],now[2])!==area?10:document.hidden?2000:res.people.length?85:290
   }catch(e){
     status({offline:true,pending:pending.length+Number(!!cmd)});
     if(final)throw e;
     return 1200
   }
 }
 function sync(instance,report){game=instance;status=report;game.people(r.people);wake()}
 function leave(){active=false;clearTimeout(timer);request({...base,action:'leave'},true).catch(()=>{})}
 async function flush(){
   flushing=true;clearTimeout(timer);
   try{
     await task;
     while(hasPending())await exchange(true)
   }catch(e){flushing=false;wake();throw e}
 }
 return {code,saved,sync,queue,leave,flush,hasPending,perform,mode,key,profile,bag:r.pack?.bag,peers:r.people,startTime:r.born+(Date.now()-r.now)}
}