"use client";
import makeQR from 'qrcode-generator';
import React,{useState,useEffect,useRef} from 'react';
import {Grid2X2,Volume2,VolumeX,Maximize,Minimize,BookOpen,X,Pause,Backpack,Copy,Sun,Moon,ChevronUp,ChevronDown,PersonStanding,Feather,Pickaxe,Box,UsersRound,Map as MapIcon} from 'lucide-react';
import {Pixel,Logo} from './art';
import {names,stock} from './world';
import Chart from './Chart';
import Workshop from './Workshop';
import {VitalBar,SurvivalBag,SurvivalHelp,ModeSelect,Berry} from './Survival';
import {connect,request} from './online';
import {sfx,audio,wake} from './audio';
const defaults={music:true,sound:true,volume:48,sensitivity:52,cycle:true,shadows:true,low:false};
const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem('skyloom-lan:'+k))??fallback}catch{return fallback}};
const put=(k,v)=>{try{localStorage.setItem('skyloom-lan:'+k,JSON.stringify(v));return true}catch{return false}};
function Control({title,children,click,cls=''}){return <button type="button" className={'icon '+cls} title={title} aria-label={title} onClick={click}>{children}</button>}
function Row({label,checked,click}){return <button className="row toggle" role="switch" aria-checked={checked} onClick={click}>{label}<i/></button>}
function Touch({game,fly,menu,survival}){
 const knob=useRef(),pad=useRef();
 function track(e){
  if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
  const b=pad.current.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const f=Math.max(b.width*.34,Math.hypot(x,y));knob.current.style.transform='translate('+x/f*33+'px,'+y/f*33+'px)';
  game.current?.move(x/f,y/f)
 }
 const reset=()=>{knob.current.style.transform='';game.current?.move(0,0)};
 return <div className="touch">
 <div ref={pad} className="joystick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);track(e)}} onPointerMove={track} onLostPointerCapture={reset}><b ref={knob}/></div>
 <div className="actions">{[survival?['KeyG',<Berry/>,'进食']:['KeyF',fly?<PersonStanding/>:<Feather/>,fly?'步行':'飞行'],['Space',<ChevronUp/>,fly?'上升':'跳跃'],...(fly?[['ShiftLeft',<ChevronDown/>,'下降']]:[]),[0,<Pickaxe/>,survival?'采集':'拆除'],[2,<Box/>,'放置']].map(([k,ic,l])=><button key={k} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);typeof k==='number'?game.current.use(k):game.current.press(k)}} onLostPointerCapture={()=>typeof k==='number'?game.current.stop():game.current.release(k)}>{ic}{l}</button>)}</div>
 </div>
}
const guide=[['M','群岛地图'],['Q','朝向风之星'],['W A S D','移动'],['空格','跳跃 / 上升'],['F','飞行或步行'],['Shift','飞行下降'],['鼠标左键','拆除方块'],['鼠标右键','放置方块'],['鼠标中键','吸取材质'],['滚轮 / 1–9','切换方块'],['E','方块背包'],['R','返回出生点'],['Ctrl','加速移动'],['Esc / P','暂停游戏']];
function Invite({code,tip,large=false}){
 const input=useRef();
 const url=location.origin+'/?room='+code;
 const src=React.useMemo(()=>{
   const q=makeQR(0,'M');q.addData(url);q.make();return q.createDataURL(8,32)
 },[url]);
 async function copy(){
   try{
     if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(url);
     else{input.current.focus();input.current.select();input.current.setSelectionRange(0,url.length);if(!document.execCommand('copy'))throw Error()}
     tip('邀请链接已复制')
   }catch{input.current.focus();input.current.select();tip('请复制选中的邀请链接',3500)}
 }
 return <div className={'lanInvite'+(large?' large':'')}>
   <img src={src} alt="加入本房间的二维码"/>
   <div>
     <div className="lanLabel"><UsersRound size={17}/>同一局域网内扫码加入</div>
     <strong>{code}</strong>
     <input aria-label="邀请链接" readOnly ref={input} value={url} onFocus={e=>e.target.select()} onClick={e=>e.target.select()}/>
     <button type="button" className="lanCopy" onClick={copy}><Copy size={15}/>复制邀请链接</button>
   </div>
 </div>
}
export default function Game(){
 const [camp,setCamp]=useState(''),[kind,setKind]=useState(''),[home,setHome]=useState(''),[editing,setEditing]=useState(false);
 const mount=useRef(),game=useRef(),online=useRef(),timeout=useRef(),from=useRef(''),busy=useRef(false);
 const [screen,setScreen]=useState(''),[playing,setPlaying]=useState(false),[loading,setLoading]=useState(''),[toast,setToast]=useState('');
 const [opts,setOpts]=useState(defaults),[name,setName]=useState(''),[code,setCode]=useState(''),[last,setLast]=useState(''),[err,setErr]=useState(''),[full,setFull]=useState(false);
 const [bar,setBar]=useState({slots:stock,slot:0,icons:[]}),[hud,setHud]=useState({count:0,hour:9}),[net,setNet]=useState({count:1}),[exists,setExists]=useState(false),[hint,setHint]=useState(false);
 const read=useRef(false);
 function tip(s,d=1900){clearTimeout(timeout.current);setToast(s);timeout.current=setTimeout(()=>setToast(''),d)}
 function config(key,v){let o={...opts,[key]:v};setOpts(o);audio(o);game.current?.config(o);put('settings',o)}
 function menu(next){
   if(busy.current)return;
   from.current=screen;setScreen(next);setErr('');
   if(game.current)game.current.pause(!!next)
 }
 function close(){
   if(screen==='dead')return;
   if(screen==='workshop'){menu(from.current==='bag'?'bag':'');return}
   if(screen==='create'){menu('room');return}
   if(!game.current){menu('');return}
   if(screen==='pause'||screen==='bag'||screen==='map'||screen==='help'&&from.current!=='pause')menu('');
   else menu('pause')
 }
 function fullscreen(){
   if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});
   else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>tip('当前窗口不支持全屏，请在浏览器中打开'));
   else tip('当前浏览器不支持全屏')
 }
 useEffect(()=>{
   const o={...defaults,...get('settings',{})};setOpts(o);audio(o);
   setExists(!!get('solo',null));setName(get('name','旅行者'+(100+Math.floor(Math.random()*900))));
   const prev=get('room','');setLast(prev);
   const invited=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
   const initial=/^[A-Z2-9]{8}$/.test(invited)?invited:prev;
   setCode(initial);if(invited)setScreen('room');
   if(location.protocol!=='file:')fetch('/api/info',{cache:'no-store'}).then(r=>r.json()).then(info=>{
     if(info.home){setHome(info.home);setCamp(info.camp);if(!initial)setCode(c=>c||info.camp)}
   }).catch(()=>{});
   const f=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',f);
   const init=()=>{wake()};document.addEventListener('pointerdown',init);
   const click=e=>{if(e.target.closest?.('button')){wake();sfx('tap')}};document.addEventListener('click',click);
   const preload=setTimeout(()=>import('./engine').catch(()=>{}),750);
   return ()=>{document.removeEventListener('fullscreenchange',f);document.removeEventListener('click',click);document.removeEventListener('pointerdown',init);clearTimeout(preload);game.current?.destroy();online.current?.leave()}
 },[]);
 useEffect(()=>{
  if(screen!=='room'||!code||code.length!==8){setKind('');return}
  let valid=true;
  setKind('');
  request({action:'describe',code}).then(r=>{if(valid)setKind(r.mode)}).catch(()=>{if(valid)setKind('unknown')});
  return ()=>{valid=false}
 },[screen,code]);
 useEffect(()=>{
  const on=e=>{
   if(e.repeat||busy.current)return;
   if(screen==='workshop'&&['KeyC','KeyE'].includes(e.code)||screen==='bag'&&game.current?.survival&&e.code==='KeyC'){
     e.preventDefault();e.stopImmediatePropagation();
     menu(e.code==='KeyE'?'bag':screen==='bag'?'workshop':'');return
   }
   if(e.code==='Escape'&&screen&&screen!=='unsaved'||e.code==='KeyM'&&screen==='map'||e.code==='KeyE'&&screen==='bag'||e.code==='KeyP'&&screen==='pause'){e.preventDefault();e.stopImmediatePropagation();close()}
   if(screen==='bag'&&/^Digit[1-9]$/.test(e.code))game.current.select(+e.code.slice(-1)-1)
  };
  window.addEventListener('keydown',on,true);return ()=>window.removeEventListener('keydown',on,true)
 },[screen]);
 async function enter(mode='solo',chosen=code,rule='creative'){
  if(busy.current)return;
  if(mode!=='solo'&&!name.trim()){setErr('请先填写昵称');return}
  if(mode==='join'&&!/^[A-Z2-9]{8}$/.test(chosen)){setErr('请输入 8 位房间码');return}
  busy.current=true;setErr('');setLoading(mode==='solo'?'正在唤醒群岛…':'正在连接房间…');
  wake();setToast('');let session;
  try{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const mod=await import('./engine');
    if(mode!=='solo'){
      session=await connect(mode==='create'?'':chosen,name.trim(),rule,get);setEditing(false);put('name',name.trim());setLast(session.code);setCode(session.code);put('room',session.code)
    }
    online.current=session;
    const isCamp=(session?.mode||rule)==='survival';
    const key=session?session.key:isCamp?'solo-survival':'solo';
    const tiles=isCamp?'camp-terrain:':'terrain:';
    setNet({count:1});setHint(true);read.current=false;
    const write=(k,v)=>{
      if(put(k,v))return true;
      if(!read.current){tip('浏览器存储空间不足，进度可能无法保存',5000);read.current=true}
      return false
    };
    let instance=mod.start(mount.current,opts,session?.profile||get(key,{}),session,{survival:isCamp,
      tip,bar:setBar,hud:setHud,menu:n=>{if(!busy.current){from.current='';setScreen(n);game.current?.pause(true)}},
      save:data=>write(key,data),
      storage:{read:id=>get(tiles+id,{}),write:(id,delta)=>write(tiles+id,delta)}
    });
    game.current=instance;
    session?.sync(instance,x=>setNet(n=>({...n,...x})));
    setPlaying(true);if(instance.dead()){setScreen('dead');instance.pause(true)}else setScreen('');setTimeout(()=>{if(game.current===instance)setHint(false)},9500);
    if(session){history.replaceState(null,'','/?room='+session.code);if(!instance.dead())tip((isCamp?'生存':'创造')+'房间  '+session.code+'  ·  暂停后邀请好友',2600)}
    instance.lock()
  }catch(e){
    console.error(e);session?.leave();online.current=null;mount.current.replaceChildren();
    const reason=/webgl|context/i.test(e.message)?'无法启动 3D 画面，请在支持 WebGL 2 的浏览器中开启硬件加速':e.message||'加载失败，请刷新后重试';
    if(mode!=='solo')setErr(reason);else tip(reason,7000)
  }finally{busy.current=false;setLoading('')}
 }
 async function exit(force=false){
    if(!game.current||busy.current)return;
    busy.current=true;
    const session=online.current;
    if(session&&!force){
      setLoading('正在保存房间…');
      try{await session.flush()}catch{setScreen('unsaved');return}
      finally{setLoading('');busy.current=false}
    }
    session?.leave();online.current=null;game.current.destroy();game.current=null;
    busy.current=false;setPlaying(false);setScreen('');setExists(!!get('solo',null));setToast('');setErr('')
 }
 const room=online.current,selected=bar.slots[bar.slot],survival=!!game.current?.survival;
 const heading={workshop:'合成台',solo:'单人世界',create:'新建局域网房间',dead:'生命耗尽',map:'群岛地图',settings:'游戏设置',room:'局域网联机',invite:'邀请好友',pause:survival?'生存模式':'游戏暂停',bag:survival?'背包与合成':'方块背包',help:'操作指南',reset:'重建单人世界',unsaved:'还有改动未同步'}[screen];
 const clock=Math.floor(hud.hour).toString().padStart(2,'0')+':'+Math.floor(hud.hour%1*60).toString().padStart(2,'0');
 return <main>
  <div className="stage" ref={mount}/>
  {!playing&&<div className="titleScreen">
    <div className="petals">{Array.from({length:19},(_,i)=><i key={i} style={{left:((53*i+47)%113)+'%',animationDuration:12+(i%7)*2+'s',animationDelay:-i*4.55+'s',width:5+i%6+'px'}}/>)}</div>
    <div className="corner">
      <Control title={opts.sound?'关闭声音':'开启声音'} click={()=>config('sound',!opts.sound)}>{opts.sound?<Volume2/>:<VolumeX/>}</Control>
      <Control title={full?'退出全屏':'全屏'} click={fullscreen}>{full?<Minimize/>:<Maximize/>}</Control>
    </div>
    <div className="mainMenu">
     <Logo/>
     <nav>
      {location.protocol==='file:'?<><button className="block gold" onClick={()=>enter('solo','','survival')}><Pixel id="grass"/>生存模式</button>
      <button className="block" onClick={()=>enter()}><Pixel id="friends"/>创造模式</button></>:<>
      <button className="block gold" onClick={()=>{setEditing(false);menu('room')}}><Pixel id="friends"/>局域网联机</button>
      <button className="block" onClick={()=>menu('solo')}><Pixel id="grass"/>单人世界</button></>}
      <button className="block" onClick={()=>menu('settings')}><Pixel id="gear"/>游戏设置</button>
     </nav>
    </div>
    <span className="version">{location.protocol==='file:'?'单人':'LAN'} · v1.4.0</span>
    <button className="how" onClick={()=>menu('help')}><BookOpen/>操作指南</button>
  </div>}
  {playing&&<div className={survival?'hud expedition':'hud'}>
   {survival&&hud.vitals?.flash>0&&<div className="redPulse" style={{opacity:hud.vitals.flash*1.55}}/>}
   <div className="topline">
    <div className="info"><button className="status" title="朝向最近的风之星 (Q)" onClick={()=>game.current.locate()}><Pixel id="star"/>{hud.count} / 5 <i/>{hud.hour>6&&hud.hour<18?<Sun color="#ffda64"/>:<Moon/>}{clock}</button>
    <button title="打开群岛地图" className="location" onClick={()=>menu('map')}><span>{hud.area}</span> {hud.facing}　{hud.xyz} {hud.fly&&'　飞行'}</button>
    {room&&<button className="roominfo" title="邀请好友" onClick={()=>menu('invite')}><UsersRound/>{net.count} · {room.code} {net.offline?'重连中 '+(net.pending?'('+net.pending+')':''):''}</button>}
    </div>
    <div className="tools">{survival&&<Control cls="craftTool" title="合成台 (C)" click={()=>menu('workshop')}><Grid2X2/></Control>}<Control title="群岛地图 (M)" click={()=>menu('map')}><MapIcon/></Control><Control title="方块背包 (E)" click={()=>menu('bag')}><Backpack/></Control><Control title="暂停 (Esc)" click={()=>menu('pause')}><Pause/></Control></div>
   </div>
   {!screen&&<>
   {hint&&survival&&<div className="hint"><span className="desktop">按住左键采集　<b>E</b> 背包　<b>C</b> 合成　<b>G</b> 吃云莓</span><span className="mobile">按住采集 · 从背包打开合成台</span></div>}
   {hint&&!survival&&<div className="hint"><span className="desktop">{hud.locked?'移动鼠标环顾':'按住拖动视角'}　<b>WASD</b> 移动　<b>F</b> 飞行　<b>E</b> 背包　<b>M</b> 群岛地图</span><span className="mobile">左侧摇杆移动，点右上角地图探索群岛</span></div>}
   <span className="cross"/>{survival&&hud.vitals?.mine>0&&<span className="mineMeter"><i style={{width:hud.vitals.mine*100+'%'}}/></span>}{hud.target&&<span className="target">{hud.target}</span>}
   <div className="inventory">{survival&&<VitalBar life={hud.vitals} items={bar.items} eat={game.current.eat}/>}<span className="material">{survival?(bar.items[selected]?names[selected]+' ×'+bar.items[selected]:'空手') :names[selected]}</span><div className="bar">{bar.slots.map((b,i)=><button className={i===bar.slot?'slot chosen':'slot'} key={i} title={names[b]} onClick={()=>game.current.select(i)}><img src={bar.icons[b]} alt={names[b]} className={survival&&!bar.items[b]?'emptySlot':''}/><b>{i+1}</b>{survival&&!!bar.items[b]&&<em>{bar.items[b]}</em>}</button>)}</div></div>
   <Touch survival={survival} game={game} fly={hud.fly} menu={menu}/></>}
  </div>}
  {screen&&!loading&&<div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget&&screen!=='unsaved')close()}}>
   <section className={'panel '+screen} role="dialog" aria-label={heading}>
    <header><h2>{heading}</h2>{screen!=='unsaved'&&screen!=='dead'&&<Control title="关闭" click={close}><X/></Control>}</header>
    {(screen==='solo'||screen==='create')&&<ModeSelect create={screen==='create'} hasSolo={exists} hasCamp={!!get('solo-survival',null)} start={mode=>enter(screen==='create'?'create':'solo','',mode)}/>}
    {screen==='dead'&&<div className="loss">
     <Pixel id="grass"/><p>{game.current?.reason()} · 背包和建筑已经保留</p>
     <button className="block gold" onClick={()=>{game.current.resetLife();menu('')}}>回到风车营地</button>
     <button className="link" onClick={()=>exit()}>保存并返回主菜单</button>
    </div>}
    {screen==='map'&&game.current&&<Chart game={game.current} resume={()=>menu('')}/>}
    {screen==='settings'&&<>
     <Row label="游戏声音" checked={opts.sound} click={()=>config('sound',!opts.sound)}/>
     <Row label="背景音乐" checked={opts.music} click={()=>config('music',!opts.music)}/>
     {[['volume','音量'],['sensitivity','视角灵敏度']].map(([k,l])=><label className="row" key={k}>{l}<input type="range" min={k==='volume'?0:10} max="100" value={opts[k]} onChange={e=>config(k,+e.target.value)}/><b>{opts[k]}</b></label>)}
     {!survival?<Row label="昼夜交替" checked={opts.cycle} click={()=>config('cycle',!opts.cycle)}/>:<p className="note">生存模式固定开启昼夜交替。</p>}
     <Row label="动态阴影" checked={opts.shadows} click={()=>config('shadows',!opts.shadows)}/>
     <button className="row" onClick={fullscreen}>{full?'退出全屏':'全屏显示'}{full?<Minimize/>:<Maximize/>}</button>
     <Row label="低分辨率模式" checked={opts.low} click={()=>config('low',!opts.low)}/>
     {exists&&!playing&&<button className="link" onClick={()=>menu('reset')}>重建单人创造世界</button>}
     <button className="block gold" onClick={close}>完成</button>
    </>}
    {screen==='reset'&&<><p>重建会清除单人创造存档。生存世界和联机房间均会保留。</p><button className="block" onClick={()=>menu('settings')}>取消</button><button className="link" onClick={()=>{for(const k of Object.keys(localStorage))if(k.startsWith('skyloom-lan:terrain:'))localStorage.removeItem(k);localStorage.removeItem('skyloom-lan:solo');setExists(false);menu('');tip('已恢复初始群岛')}}>确认清除并重建</button></>}
    {screen==='room'&&<>
     {home&&camp&&<div className="roomTabs">{[[camp,'生存营地'],[home,'创造工坊']].map(([id,label])=><button key={id} className={code===id?'current':''} onClick={()=>{setCode(id);setEditing(false);setErr('')}}>{label}</button>)}</div>}
     <form className="joinForm" onSubmit={e=>{e.preventDefault();enter('join')}}>
       {!editing&&/^[A-Z2-9]{8}$/.test(code)?<Invite code={code} tip={tip}/>:<label className="field roomField"><UsersRound/><input aria-label="房间码" autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="输入 8 位房间码" value={code} maxLength={8} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,''))}/></label>}
       <label className="field nickField"><Pixel id="face"/><input aria-label="你的昵称" placeholder="你的昵称" maxLength={12} value={name} onFocus={e=>e.target.select()} onChange={e=>setName(e.target.value)}/></label>
       {err&&<p className="err" role="alert">{err}</p>}
       <button className="block gold" type="submit">{kind==='survival'?'进入生存房间':kind==='creative'?'进入创造房间':'进入房间'}</button>
     </form>
     <div className="lanLinks">
       {!editing&&code.length===8?<button className="link" onClick={()=>{setEditing(true);setErr('');setCode('')}}>换个房间</button>:null}
       {last&&last!==code&&last!==home&&last!==camp&&<button className="link" onClick={()=>{setCode(last);setEditing(false);setErr('')}}>上次的房间</button>}
       {home&&<button className="link" onClick={()=>{if(!name.trim())setErr('请先填写昵称');else menu('create')}}>新建房间</button>}
     </div>
     <p className="note">{kind==='survival'?'采集材料，制作云莓和琥珀灯。请用同一浏览器和昵称找回背包。':'建筑自动保存在房主电脑上。请连接同一局域网。'}</p>
    </>}
    {screen==='invite'&&room&&<>
     <Invite code={room.code} tip={tip} large/>
     <p className="note">同一局域网内的朋友可用手机扫码，或在浏览器里打开邀请链接。</p>
     <button className="block gold" onClick={()=>menu('')}>继续游戏</button>
    </>}
    {screen==='pause'&&<>
     {room?<button className="code" onClick={()=>menu('invite')}><UsersRound/>邀请好友　{room.code}</button>:<p className="note">单人世界 · {read.current?'本地保存失败':'进度已保存在当前浏览器'}</p>}
     <button className="block gold" onClick={close}>继续游戏</button>
     <div className="pair"><button className="block" onClick={()=>menu('help')}>操作指南</button><button className="block" onClick={()=>menu('settings')}>游戏设置</button></div>
     <div className="pair"><button className="block" onClick={()=>menu('map')}>群岛地图</button>{survival?<button className="block" onClick={()=>menu('bag')}>背包与合成</button>:<button className="block" onClick={()=>{game.current.home();close()}}>回到出生点</button>}</div>
     <button className="link" onClick={()=>exit()}>保存并返回主菜单</button>
    </>}
    {screen==='unsaved'&&<><p>暂时无法连接房间。直接退出会丢失本次尚未上传的改动。</p><button className="block gold" onClick={()=>exit()}>重试保存</button><button className="link" onClick={()=>exit(true)}>放弃未上传的改动并退出</button></>}
    {screen==='help'&&<>
     {survival?<SurvivalHelp/>:<>
     <p className="quest"><Pixel id="star"/>寻找散落在风车前、粉色树冠和远岛上的五颗风之星，点亮云海烟花。按 Q 或点左上角的星星可朝向最近的一颗。</p>
     <div className="bindings desktop">{guide.map(([a,b])=><div key={a}><kbd>{a}</kbd>{b}</div>)}</div>
     <p className="mobile">左手拖动摇杆移动，右手划动屏幕转向。准星对准方块，按住拆除或放置可连续操作。点击羽毛开启飞行，再按上升或下降。</p>
     <p className="note">飞出风车群岛会自动生成新岛。按 M 或点右上角地图，能标记地点或飞往远方。创造模式下材料无限。打开背包，选中快捷栏位置，再点一种材料替换。<span className="desktop">鼠标未锁定时，可按住拖动视角，或用方向键转向。</span></p>
     </>}<button className="block gold" onClick={close}>知道了</button>
    </>}
    {screen==='workshop'&&survival&&<Workshop game={game.current} bar={bar} back={()=>menu('bag')} resume={()=>menu('')}/>}
    {screen==='bag'&&<>{!survival&&<p className="note">选中快捷栏位置，再点击材料装入。所有方块均可无限使用。</p>}
     <div className="bar">{bar.slots.map((b,i)=><button className={i===bar.slot?'slot chosen':'slot'} key={i} onClick={()=>game.current.select(i)}><img src={bar.icons[b]} alt={names[b]} className={survival&&!bar.items[b]?'emptySlot':''}/><b>{i+1}</b>{survival&&!!bar.items[b]&&<em>{bar.items[b]}</em>}</button>)}</div>
     {survival?<SurvivalBag game={game.current} bar={bar} open={()=>menu('workshop')}/>:<div className="library">{names.slice(1).map((label,i)=><button className={selected===i+1?'active':''} key={label} onClick={()=>game.current.bind(i+1)}><img src={bar.icons[i+1]} alt=""/>{label}</button>)}</div>}
     <button className="block gold" onClick={close}>继续建造</button></>}
   </section>
  </div>}
  {loading&&<div className="veil loading"><Pixel id="grass"/>{loading}</div>}
  {toast&&<div role="status" className="toast">{toast}</div>}
 </main>
}
