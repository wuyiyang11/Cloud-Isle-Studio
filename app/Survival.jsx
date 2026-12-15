import React from 'react';
import {House,Sunrise,Moon,Flame,Wind,Leaf,Box,Pickaxe,Hand,Heart,Wheat} from 'lucide-react';
import {craft,quick,itemNames} from './crafting.js';
import {names} from './world.js';

export function Berry(){
 return <svg viewBox="0 0 20 20" className="berry" aria-hidden="true" shapeRendering="crispEdges">
  <path fill="#1c3f41" d="M5 1h6v3h2V2h4v5h-3v2h3v2h2v5h-2v2h-6v-2H9v2H4v-2H2v-6h2V8h4V6H5z"/>
  <path fill="#7acb65" d="M6 2h4v2h1v2H8V5H6zM13 4h3v2h-3v2h-2V6h2z"/>
  <path fill="#c53968" d="M5 9h3v1h2v5H8v2H5v-2H3v-4h2zM12 10h4v2h2v3h-2v2h-4v-2h-1v-3h1z"/>
  <path fill="#ff6888" d="M5 9h3v1h1v3H4v-2h1zM12 10h4v2h1v2h-5z"/><path fill="#ffe8b2" d="M5 10h2v2H5zm8 1h2v2h-2z"/>
 </svg>
}
export function ModeSelect({start,hasCamp,hasSolo,create}){
 return <div className="pickMode">
   <button onClick={()=>start('survival')}><span><Leaf/></span><div><b>生存模式</b><small>采集、合成、搭桥，守着灯火度过寒夜。</small></div><em>{create?'新建':hasCamp?'继续':'开始'}</em></button>
   <button onClick={()=>start('creative')}><span><Box/></span><div><b>创造模式</b><small>材料无限，可以飞行和地图传送。</small></div><em>{create?'新建':hasSolo?'继续':'开始'}</em></button>
   <p className="note">{create?'新房间使用独立房间码，邀请好友后一起出发。':'两个模式分开存档，随时可以继续。'}</p>
 </div>
}
function Hearts({value}){
 return <div className="health" aria-label={'生命值 '+value+' / 20'}>{Array.from({length:10},(_,i)=>{
   const n=value-i*2;
   return <svg key={i} viewBox="0 0 13 12" shapeRendering="crispEdges">
     <path fill="#101b2d" d="M0 2h2V0h4v2h1V0h4v2h2v5h-2v2H9v2H8v1H5v-1H4V9H2V7H0z"/>
     <path fill={n>=2?'#fa5363':'#626577'} d="M1 3h2V1h2v2h3V1h2v2h2v3h-2v2H8v2H7v1H6v-1H5V8H3V6H1z"/>
     {n===1&&<path fill="#fa5363" d="M1 3h2V1h2v2h2v8H6v-1H5V8H3V6H1z"/>}
     {n>0&&<path fill="#ffd6ca" d="M3 2h2v2H3z"/>}
    </svg>
 })}</div>
}
export function VitalBar({life,items,eat}){
 if(!life)return null;
 const air=life.air<11.95,freezing=life.night&&!life.protected,food=Math.ceil(life.food);
 return <>
   <div className={'weather'+(freezing?' chilly':'')}>
    {air?<><Wind/>氧气 {Math.ceil(life.air*(items[30]?2:1))} 秒</>:freezing?<><Moon/>{life.cold<45?'夜寒 '+Math.ceil((45-life.cold)*(items[28]?2:1))+' 秒':'正在失温'} · 寻找灯火或屋顶</>:life.night?<><Flame/>{life.warm?'灯火温暖':'屋顶避寒'}</>:food<5?<><Wheat/>饥饿 · 吃些云莓</>:<><Sunrise/>生存 · 已度过 {life.days} 夜</>}
   </div>
   <div className="vitals">
     <div className={life.hp<=6?'danger':''} title={'生命 '+life.hp+' / 20'}><Hearts value={life.hp}/></div>
     <button className="eatFruit" title="吃云莓 (G)" aria-label={'吃云莓，剩余 '+items[25]+' 颗'} onClick={eat}><Berry/>{items[25]}<span className="desktop">G</span></button>
     <div className="hunger" aria-label={'饱食度 '+food+' / 20'}><Wheat/><div><i style={{width:life.food*5+'%',background:food<=4?'#ff895a':''}}/></div><b>{food}</b></div>
   </div>
 </>
}
export function SurvivalBag({game,bar,open}){
 const items=bar.items,v=game.stats();
 return <>
  <div className="campSummary">
   <span><Heart fill="#f55c65" color="#a03a47"/>{v.hp}/20</span>
   <span><Wheat color="#b18125"/>{Math.ceil(v.food)}/20</span>

   <button onClick={game.eat}><Berry/>吃云莓 ×{items[25]}</button>
  </div>
  <button className="benchAccess" onClick={open}><span>打开合成台 <kbd className="desktop">C</kbd></span><span>{items[27]?'3×3 工作台':'2×2 随身'} · 配方书 ›</span></button>
  {items.slice(26).some(Boolean)&&<div className="gearList">{items.slice(26).map((n,i)=>n>0&&<span key={i}>{itemNames[i+26]}</span>)}</div>}
  <h3>背包 <small>选中快捷栏格子，再点材料装入</small></h3>
  <div className="library stockList">{names.slice(1).map((label,i)=>items[i+1]>0&&<button className={bar.slots[bar.slot]===i+1?'active':''} key={label} onClick={()=>game.bind(i+1)}><img src={bar.icons[i+1]} alt=""/>{label} ×{items[i+1]}</button>)}
    {!items.slice(1,25).some(Boolean)&&<small>背包空了，瞄准方块按住采集。</small>}
  </div>
  <h3>快捷合成 <small>云莓恢复 6 点饱食，手套加快采集</small></h3>
  <div className="recipes">{quick.map(r=>{
    const ready=!!craft(items,r),equipped=r.item===26&&items[26]>0;
    return <button key={r.id} disabled={!ready} onClick={()=>game.craft(r.id)}>
     {r.item===25?<Berry/>:r.item===26?<Hand/>:<img src={bar.icons[r.item]} alt=""/>}
     <span>{r.label} {r.count>1?'×'+r.count:''}<small>{r.cost}</small></span>
     <em>{equipped?'已装备':ready?'制作':'缺材料'}</em>
    </button>
  })}</div>
 </>
}
export function SurvivalHelp(){
 return <div className="surviveHelp">
  <p><Pickaxe/><b>从一棵树开始</b>瞄准杉木，按住左键采集。右键放置会消耗材料。按 E 打开背包，按 C 或点「打开合成台」。摆满四格松木板可解锁便携工作台。选择配方自动摆放，也可点击材料后点格子。</p>
  <p><Berry/><b>准备食物</b>两格青叶、云杉叶或樱花可做三颗云莓。按 G 或点云莓进食。饱食达 15 时会慢慢回血，低于 4 时无法冲刺。</p>
  <p><Moon/><b>点亮营地</b>每晚 19 点至次日 6 点，在五格内放一盏琥珀灯，或在头顶七格内搭屋顶。露天 45 秒后会冻伤，绒叶披风可延长至 90 秒。</p>
  <p><Heart/><b>小心岛屿边缘</b>普通落差超过三格会摔伤，缓落靴可保护到七格。潜水面罩让氧气耐用一倍。生命耗尽后可回营重生，保留背包。生存中无法飞行或传送。</p>
  <p className="note">WASD 移动，空格跳跃或上浮，Ctrl 冲刺，M 地图，P 暂停。手机用左侧摇杆移动，右侧滑动视角，按住「采集」开采。</p>
 </div>
}