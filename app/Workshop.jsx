import React,{useEffect,useState} from 'react';
import {BookOpen,ArrowRight,Plus,Minus,Check,LockKeyhole,Hand,RotateCcw,Backpack,ChevronRight} from 'lucide-react';
import {Berry} from './Survival';
import {recipes,itemNames,ingredientName,matchGrid,plan,preview,layoutSize,findRecipe} from './crafting.js';

export function Icon({id,icons}){
 if(id===25)return <Berry/>;
 if(id===26)return <Hand color="#765134" strokeWidth={2.25}/>;
 if(id>=27)return <svg viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
  {id===27?<g>
    <path fill="#482f23" d="M1 3h22v10h-2v9h-6v-6H9v6H3v-9H1z"/>
    <path fill="#ad5c30" d="M3 5h18v6H3zM5 12h2v8H5zm12 0h2v8h-2z"/>
    <path fill="#ecaa50" d="M3 5h5v2H3zm7 0h4v2h-4zm6 0h5v2h-5zM3 8h5v2H3zm7 0h4v2h-4zm6 0h5v2h-5zM7 12h10v2H7z"/>
    <path fill="#ffdf8c" d="M3 4h18v1H3zM5 14h2v2H5zm12 0h2v2h-2z"/>
  </g>:id===28?<g>
   <path fill="#164844" d="M7 2h10v2h3v5h-1v4h2v4h2v4h-6v2H7v-2H1v-4h2v-4h2V9H4V4h3z"/>
   <path fill="#378560" d="M7 5h10v6h1v6h2v2h-5v2H9v-2H4v-2h2v-6h1z"/>
   <path fill="#89c76c" d="M7 4h10v4h-2v2H9V8H7zm1 8h2v5H8zm7 1h2v5h-2z"/>
   <path fill="#f5c159" d="M10 9h4v4h-4z"/>
  </g>:id===29?<g>
   <path fill="#4c322c" d="M2 2h9v13h2V2h9v10h2v10H12v-2h-1v2H0V12h2z"/>
   <path fill="#b86742" d="M4 4h5v13H2v-4h2zm11 0h5v9h2v4h-7z"/>
   <path fill="#87ca9b" d="M3 4h7v4H3zm11 0h7v4h-7z"/>
   <path fill="#ffda78" d="M5 10h3v2H5zm11 0h3v2h-3zM2 18h7v2H2zm13 0h7v2h-7z"/>
  </g>:<g>
   <path fill="#203d52" d="M1 6h22v11h-3v2h-6v-2h-4v2H4v-2H1zM18 0h5v7h-3V3h-2z"/>
   <path fill="#e99441" d="M3 8h18v7h-2v2h-4v-2H9v2H5v-2H3z"/>
   <path fill="#54bcde" d="M4 9h7v5H8v2H5v-2H4zm9 0h7v5h-1v2h-3v-2h-3z"/>
   <path fill="#dcffff" d="M5 10h3v2H5zm9 0h3v2h-3z"/>
  </g>}
 </svg>;
 return id?<img src={icons[id]} alt="" draggable="false"/>:null
}

export default function Workshop({bar,game,back,resume}){
 const bag=bar.items,size=layoutSize(bag),icons=bar.icons;
 const [pick,setPick]=useState(size===2?'bench':'wood');
 const [filter,setFilter]=useState('全部');
 const [manual,setManual]=useState(null),[brush,setBrush]=useState(0),[amount,setAmount]=useState(1);
 const [oldSize,setOldSize]=useState(size);
 const materials=bag.map((count,id)=>({count,id})).filter(o=>o.count>0&&o.id>0&&o.id<=24&&o.id!==13);
 const grid=manual?.length===size*size?manual:null;
 const recipe=grid?matchGrid(grid,size):findRecipe(pick);
 const locked=!!recipe&&recipe.size>size;
 const displaySize=locked?3:size;
 const info=plan(bag,recipe,grid);
 const qty=Math.min(amount,info.max||1);
 const output=recipe?recipe.count*qty:0;
 const sample=preview(bag,recipe,displaySize,qty);
 const cells=grid||sample.grid;
 const available=bag.slice();
 const short=grid?cells.map((b,i)=>b&&(available[b]-=qty)<0?i:-1):sample.missing;
 const all=recipes.map(r=>({r,info:plan(bag,r)}));
 const ready=all.filter(entry=>entry.info.max>0).length;
 const listings=all.filter(({r,info})=>filter==='全部'||(filter==='可做'?info.max>0:r.category===filter));

 const active=bag[brush]?brush:materials[0]?.id||0;
 useEffect(()=>{
   if(size!==oldSize){
     setOldSize(size);setManual(null);setPick('bench');setFilter('全部');setAmount(1);setBrush(0)
   }
 },[size,oldSize]);
 function choose(r){setPick(r.id);setManual(null);setBrush(0);setAmount(1)}
 function clear(){setManual(Array(size*size).fill(0));setBrush(active);setAmount(1)}
 function select(id){
   if(!grid)setManual(Array(size*size).fill(0));
   setBrush(id);setAmount(1)
 }
 function fill(i,id,drop=false){
   if(locked)return;
   const next=cells.slice();
   if(!drop&&next[i])next[i]=0;
   else if(id&&id<=24&&bag[id])next[i]=id;
   setManual(next);setBrush(id||active);setAmount(1)
 }
 const btnTitle=!recipe?'等待配方':locked?'查看工作台配方':info.error||'合成 '+recipe.label+' ×'+output;
 return <>
 <div className="craftSpace">
  <aside className="cookbook">
   <div className="bookTitle"><BookOpen size={19}/>配方书 <small>{ready} / {recipes.length} 可做</small></div>
   <div className="recipeFilters">{['全部','可做','随身','建筑','装备'].map(f=><button key={f} aria-pressed={f===filter} onClick={()=>setFilter(f)}>{f}</button>)}</div>
   <div className="patternList">
    {listings.map(({r,info})=>{
      const has=r.unique&&!!bag[r.item];
      return <button key={r.id} aria-pressed={recipe===r} onClick={()=>choose(r)} title={r.cost}>
        <span className="itemArt"><Icon id={r.item} icons={icons}/></span>
        <span className="patternLabel">{r.label}<small>{has?(r.item===27?'已解锁':'已装备'):r.size>size?'需要工作台':info.max?'可合成 '+r.count*info.max+' 件':'材料不足'}</small></span>
        {has?<Check className="made"/>:r.size>size?<LockKeyhole/>:info.max?<span className="possible"/>:<ChevronRight/>}
      </button>
    })}
    {!listings.length&&<p className="note">暂时没有可做的配方。采集杉木、树叶或石头试试。</p>}
   </div>
  </aside>
  <div className="station">
   <div className="stationTitle"><b>{locked?'工作台预览':size===3?'便携工作台':'随身合成'} · {displaySize}×{displaySize}</b>
    <button onClick={clear}><RotateCcw size={14}/>清空摆放</button>
   </div>
   <div className="workSurface">
    <div className={'craftGrid n'+displaySize}>
     {cells.map((id,i)=><button type="button" key={i} title={id?itemNames[id]+' · 点击取下':'放入'+(itemNames[active]||'材料')}
       aria-label={'第 '+(i+1)+' 格，'+(id?itemNames[id]:'空格')} className={short.includes(i)?'insufficient':''}
       disabled={locked} onClick={()=>fill(i,active)}
       onDragOver={e=>{e.preventDefault()}} onDrop={e=>{e.preventDefault();fill(i,Number(e.dataTransfer.getData('text/plain')),true)}}
       onContextMenu={e=>{e.preventDefault();if(id)fill(i,0)}}>
        {id?<Icon id={id} icons={icons}/>:<Plus size={14}/>}
      </button>)}
    </div>
    <ArrowRight className="craftArrow"/>
    <div className="product">
     <div className={info.max?'result readyResult':'result'}>{recipe?<Icon id={recipe.item} icons={icons}/>:<span>?</span>}{output>1&&<strong>×{output}</strong>}</div>
     <b>{recipe?.label||'未匹配'}</b>
    </div>
   </div>
   <div className="recipeDetail" aria-live="polite">
    <div className="ingredients">{info.needs.map(n=><span className={n.have<n.cost*qty?'miss':''} key={n.token}>{ingredientName(n.token)} <b>{n.have}/{n.cost*qty}</b></span>)}
      {!recipe&&<span>先选下方材料，再点空格放入</span>}</div>
    <p>{recipe?.description||'点已放入的材料可取下。也可以从配方书选择配方，自动摆放。'}</p>
   </div>
   <div className="makeRow">
    <div className="stepCount">
     <button title="少做一组" disabled={qty<=1} onClick={()=>setAmount(qty-1)}><Minus/></button>
     <b>{qty} 组</b>
     <button title="多做一组" disabled={qty>=info.max} onClick={()=>setAmount(qty+1)}><Plus/></button>
     <button disabled={info.max<=1} onClick={()=>setAmount(info.max)}>最大</button>
    </div>
    <button className="block gold buildNow" disabled={!locked&&!info.max} onClick={()=>{
      if(locked){setFilter('全部');choose(recipes[0]);return}
      game.craft(recipe.id,qty,grid);setAmount(1)
    }}>{btnTitle}</button>
   </div>
   <div className="materialTitle"><b>背包材料</b><small>{grid&&active?'已选 '+itemNames[active]+' · 点格子放入':'点选材料手动摆放，合成时才会扣除'}</small></div>
   <div className="ingredientShelf">{materials.map(({id,count})=><button key={id} title={itemNames[id]+' ×'+count} aria-label={'选用'+itemNames[id]} aria-pressed={!!grid&&active===id} onClick={()=>select(id)} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',String(id))}>
     <Icon id={id} icons={icons}/><strong>{count}</strong>
   </button>)}{!materials.length&&<small>还没有材料，先去采集吧。</small>}</div>
  </div>
 </div>
 <footer className="craftFooter">
   <button onClick={back}><Backpack size={17}/>返回背包</button>
   <small className="desktop">C 关闭合成台　·　E 查看背包</small>
   <button onClick={resume}>继续探索 <ChevronRight size={17}/></button>
 </footer>
 </>
}
