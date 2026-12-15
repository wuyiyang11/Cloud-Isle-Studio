let ctx,vol,enabled=true,music=true,level=.45,timer;
function tone(freq,d=.15,g=.13,kind='sine',delay=0,end=freq){
 if(!ctx||!enabled)return;
 let a=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay;
 a.type=kind;a.frequency.setValueAtTime(freq,t);a.frequency.exponentialRampToValueAtTime(end,t+d);
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.01);v.gain.exponentialRampToValueAtTime(.0001,t+d);
 a.connect(v);v.connect(vol);a.start(t);a.stop(t+d+.02);
 a.onended=()=>{v.disconnect();a.disconnect()}
}
export function audio(s){
 enabled=s.sound;music=s.music;level=s.volume/100;if(vol)vol.gain.value=enabled?level:0;
}
export function wake(){
 if(!window.AudioContext)return;
 if(!ctx){
   ctx=new AudioContext();vol=ctx.createGain();vol.gain.value=enabled?level:0;vol.connect(ctx.destination);
   let n=0;const melody=[76,79,83,0,81,79,74,0,71,74,79,0,78,74,0,0,72,76,79,83,86,0,83,79,76,74,71,0,69,0,0,0],bass=[48,43,45,41];
   timer=setInterval(()=>{
     if(!music||!enabled||document.hidden)return;
     if(n%8===0)for(let j of [0,7,14])tone(440*2**((bass[n/8]+j-69)/12),3.8,.078,'sine',j*.04);
     if(melody[n]){
       const f=440*2**((melody[n]-69)/12);tone(f,1.5,.055);tone(f*2,.41,.017,'triangle');
     }
     n=(n+1)%32;
   },510)
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
export function sfx(kind){
 switch(kind){
  case 'hurt':tone(176,.25,.16,'triangle',0,50);tone(106,.18,.1,'square',.04,42);break;
  case 'eat':tone(510,.12,.13,'triangle',0,280);tone(675,.16,.11,'triangle',.1,490);break;
  case 'make':[392,523,784].forEach((f,i)=>tone(f,.35,.19,'sine',.065*i));break;
  case 'step':tone(100+Math.random()*54,.105,.14,'triangle',0,41);break;
  case 'jump':tone(289,.15,.1,'sine',0,498);break;
  case 'mine':tone(170,.13,.21,'triangle',0,37);tone(98,.05,.085,'square',.03,68);break;
  case 'place':tone(195,.12,.24,'triangle',0,78);tone(492,.06,.08,'triangle');break;
  case 'gem':[659,830,988,1318].forEach((f,i)=>tone(f,.76,.18,'sine',i*.085));break;
  default:tone(554,.09,.086,'triangle');tone(831,.115,.067,'sine',.055)
 }
}
