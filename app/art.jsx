import React from 'react';
// Hand drawn grid lettering with stepped bevels
const letters=[
  "M2 1H18V4H2ZM0 7H20V10H10V12H9V14H8V15H7V16H14V14H13V12H16V13H17V15H18V17H19V20H16V19H1V16H3V15H4V14H5V12H6V10H0Z",
  "M3 2H6V15H7V6H9V19H7V18H0V6H2V15H3ZM11 0H14V2H20V5H14V7H13V8H20V18H19V20H14V17H17V11H10V6H11ZM9 13H16V16H9Z",
  "M1 2H19V5H12V16H20V19H0V16H8V5H1Z",
  "M3 2H6V6H8V9H6V15H8V18H5V19H2V20H0V16H3V9H0V6H3ZM12 0H15V2H16V3H20V6H13V8H20V19H19V20H14V17H17V11H13V14H12V17H11V19H10V20H7V18H8V16H9V13H10V6H8V3H13V2H12Z"
];
const glyphs={
 S:['11111','10000','10000','11111','00001','00001','11111'],
 K:['10001','10010','10100','11000','10100','10010','10001'],
 Y:['10001','10001','01010','00100','00100','00100','00100'],
 L:['10000','10000','10000','10000','10000','10000','11111'],
 O:['01110','10001','10001','10001','10001','10001','01110'],
 M:['10001','11011','10101','10101','10001','10001','10001']
};
export function Logo(){
 return <h1 aria-label="云屿工坊 SKYLOOM"><svg viewBox="-5 -6 99 44" aria-hidden="true">
 <defs>
   <linearGradient id="ice" x2="0%" y2="100%"><stop offset="0" stopColor="#fff"/><stop offset=".57" stopColor="#fffdeb"/><stop offset=".58" stopColor="#fff5cc"/><stop offset="1" stopColor="#ffe29a"/></linearGradient>
   <g id="title">{letters.map((d,i)=><path d={d} key={i} transform={'translate('+i*23+' 0)'}/>)}</g>
   <g id="small">{[...'SKYLOOM'].map((l,i)=><path key={i} d={glyphs[l].map((r,y)=>[...r].map((v,x)=>v==='1'?'M'+(x+i*8)+' '+y+'h1v1h-1Z':'').join('')).join('')}/>)}</g>
 </defs>
 <g strokeLinejoin="miter" stroke="#17334c" strokeWidth="2.4" fill="#17334c">
  {[3.6,2.4,1.2,0].map(y=><use key={y} href="#title" y={y}/>)}
 </g>
 <use href="#title" fill="#37607a" y="2.9"/><use href="#title" fill="#6790a0" y="1.9"/>
 <use href="#title" fill="#18354a" y="1" stroke="#18354a" strokeWidth=".65"/>
 <use href="#title" fill="url(#ice)"/>
 <g transform="translate(23.3 28.4) scale(.8)">
 <use href="#small" fill="#1b384d" stroke="#1b384d" strokeWidth="2.5" y=".95"/>
 <use href="#small" fill="#1b384d" stroke="#1b384d" strokeWidth="2.5"/>
 <use href="#small" fill="#fffaf0"/></g>
 {[15,74].map(x=><g key={x} transform={'translate('+x+' 31)'}><path stroke="#243e54" strokeWidth="1.3" fill="#ffca40" d="M-1 -3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z"/><path fill="white" d="M-1 -2H0V0H-1Z"/></g>)}
 <g transform="translate(52 -4)"><path stroke="#20425a" fill="#78bf3e" strokeWidth=".9" d="M0 5V3H-3V2H-4V0H-1V1H1V2H2V0H3V-1H7V1H6V2H5V3H2V5Z"/><path fill="#cbf55b" d="M-3 .4H-1V1.5H-3ZM3 0H6V1H3Z"/></g>
 </svg></h1>
}
export function Pixel({id}){
 const icon={
  grass:<><path fill="#213847" d="M1 5h3V4h3V3h3V2h4v1h3v1h3v1h3v14h-3v1h-3v1h-3v1h-4v-1H7v-1H4v-1H1Z"/><path fill="#b4ed4b" d="M3 6h3V5h3V4h6v1h3v1h3v1h-3v1h-3v1H9V8H6V7H3Z"/><path fill="#c88842" d="M3 8h4v1h3v1h2v10h-2v-1H7v-1H3Z"/><path fill="#8a4a28" d="M12 10h3V9h3V8h3v10h-4v1h-3v1h-2Z"/><path fill="#72bf2d" d="M3 7h3v1h3v1h3v5h-2v-2H7v2H5v-3H3Z"/><path fill="#348637" d="M12 9h3V8h3V7h3v4h-2v2h-3v-1h-2v3h-2Z"/><path fill="#83452b" d="M4 15h2v2H4ZM8 14h2v2H8Z"/><path fill="#eca956" d="M15 16h2v2h-2ZM18 14h2v1h-2Z"/><path fill="#fff9a3" d="M7 6h3v1H7ZM13 5h3v1h-3Z"/></>,
  friends:<>{[[10,5,'#ff9c3e'],[1,3,'#4cc6fc']].map(([x,y,c])=><g key={x} transform={'translate('+x+' '+y+')'}><path fill="#203649" d="M3 0h7v2h2v7h-2v1h2v2h2v6H0v-6h2v-2h1V9H1V2h2Z"/><path fill="#ffd29a" d="M3 4h7v4H8v1H5V8H3Z"/><path fill={c} d="M3 2h7v2h-5v1H3ZM2 13h2v-2h5v1h2v1h1v3H2Z"/><path fill="#223847" d="M5 5h1v2H5ZM8 5h1v2H8Z"/></g>)}</>,
  gear:<><path fill="#1f354e" d="M9 1h6v3h3V3h2v2h2v3h-2v2h3v5h-3v2h2v3h-2v2h-3v-2h-2v3H9v-3H7v2H4v-2H2v-3h2v-2H1v-5h3V8H2V5h2V3h2v1h3Z"/><path fill="#97b2c5" d="M11 3h2v3h4V5h2v2h-1v5h3v1h-3v5h1v2h-2v-2h-4v3h-2v-3H7v2H5v-2h1v-5H3v-1h3V7H5V5h2v1h4Z"/><path fill="#ddebfa" d="M8 7h8v2H8Z"/><path fill="#22364b" d="M10 8h4v1h2v2h1v3h-1v2h-2v1h-4v-1H8v-2H7v-3h1V9h2Z"/><path fill="#fff" d="M10 11h4v3h-4Z"/></>,
  star:<><path fill="#f6a02e" stroke="#55391e" strokeWidth="1.8" d="M10 1h4v4h2v3h3v2h4v4h-4v2h-3v3h-2v4h-4v-4H8v-3H5v-2H1v-4h4V8h3V5h2Z"/><path fill="#fff590" d="M11 5h2v4h2v2h4v2h-4v2h-2v4h-2v-4H9v-2H5v-2h4V9h2Z"/></>,
  face:<><path fill="#1c354d" d="M4 2h16v2h2v16h-2v2H4v-2H2V4h2Z"/><path fill="#ffa742" d="M4 4h16v15H4Z"/><path fill="#324963" d="M5 9h14v9H5Z"/><path fill="#afffff" d="M8 11h2v4H8ZM14 11h2v4h-2Z"/><path fill="#ffe184" d="M5 5h11v2H5Z"/></>
 };
 return <svg className="pixel" viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">{icon[id]}</svg>
}
