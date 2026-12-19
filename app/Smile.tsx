import {useId} from 'react'

export function Smile(){
 return <svg viewBox="0 0 64 48" aria-hidden="true"><Bars/></svg>
}
function Bars(){
 return <>
  {[0,9,15,17,15,9,0].map((y,i)=><rect key={i} x={2+i*9} y={5+y} width={6.5} height={i===0||i===6?18:20} rx="3.25" fill={['#095cb5','#027aca','#0099dc','#05b8cc','#0099dc','#027aca','#095cb5'][i]}/>)}
 </>
}

export function Mascot({happy=false,sleepy=false}:{happy?:boolean;sleepy?:boolean}){
 const id=useId()
 const paint=(name:string)=>'url(#'+id+name+')'
 return <svg className="mascot" viewBox="0 0 300 264" aria-hidden="true">
  <defs>
   <radialGradient id={id+'gel'} cx=".42" cy=".42" r=".61">
    <stop stopColor="#f0ffff"/><stop offset=".54" stopColor="#a4f1ff"/><stop offset=".82" stopColor="#4ac8ff"/><stop offset=".95" stopColor="#3296f5"/><stop offset="1" stopColor="#73d9ff"/>
   </radialGradient>
   <linearGradient id={id+'fin'} x2=".3" y2="1">
    <stop stopColor="#99f3ff"/><stop offset=".57" stopColor="#4dcaff"/><stop offset="1" stopColor="#2588ee"/>
   </linearGradient>
   <linearGradient id={id+'gleam'} x2=".4" y2="1">
    <stop stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
   </linearGradient>
   <radialGradient id={id+'pink'}><stop stopColor="#ff8893"/><stop offset=".57" stopColor="#ffa1a6"/><stop offset="1" stopColor="#ffa3ac" stopOpacity="0"/></radialGradient>
  </defs>
  <ellipse cx="149" cy="243" rx="78" ry="8" fill="#2e89ce" opacity=".18"/>
  <g className={happy?'buddy cheer':'buddy'}>
   <g fill={paint('fin')} stroke="#258de7" strokeWidth="2.5">
    <path d="M108 201Q85 221 89 232C93 246 125 239 127 214Z"/>
    <path d="M175 215Q186 245 210 237C225 232 210 211 197 201Z"/>
    <path d="M63 146C47 142 18 168 31 180C41 189 58 173 67 160Z"/>
    <g className="wave"><path d="M237 138C253 135 254 99 270 106C294 116 257 171 235 160Z"/>
     <path d="M263 117Q266 110 270 113" fill="none" stroke="white" strokeLinecap="round" strokeWidth="4"/>
    </g>
   </g>
   <path d="M152 13C167 5 174 23 187 38C211 66 249 95 249 142C249 197 203 226 150 226C93 226 51 198 51 146C51 86 122 62 152 13Z" fill={paint('gel')} stroke="#238ee9" strokeWidth="3"/>
   <path d="M70 117Q80 86 130 53Q94 89 85 119C82 131 66 130 70 117Z" fill="white" opacity=".92"/>
   <ellipse cx="71" cy="139" rx="5" ry="7" fill="white"/>
   <path d="M139 45Q151 19 160 20Q169 20 192 56Q173 40 139 45Z" fill={paint('gleam')}/>
   <path d="M78 185Q150 235 227 181C208 231 106 236 78 185Z" fill="#e4ffff" opacity=".42"/>
   {[91,209].map(x=><g key={x}><ellipse cx={x} cy="159" opacity=".55" rx="17" ry="10" fill={paint('pink')}/><path d={'M'+(x-4)+' 157l-2 4m8-4-2 4'} stroke="#fff5f5" strokeWidth="2" strokeLinecap="round"/></g>)}
   {sleepy?<path d="M93 130q11 16 22 0m70 0q11 16 22 0" fill="none" stroke="#103358" strokeWidth="6" strokeLinecap="round"/>:happy?<path d="M93 138q11-21 22 0m70 0q11-21 22 0" fill="none" stroke="#103358" strokeWidth="7" strokeLinecap="round"/>:
   <g className="blink">{[105,195].map(x=><g key={x}><ellipse cx={x} cy="134" rx="10" ry="14" fill="#102d58"/><circle cx={x-3} cy="129" r="3.5" fill="white"/><circle cx={x+3} cy="140" r="1.8" fill="#7fdfff"/></g>)}</g>}
   <g transform="translate(122 144) scale(.88)"><Bars/></g>
  </g>
 </svg>
}

export function Sky(){
 return <div className="sky" aria-hidden="true">
  <svg className="horizon" viewBox="0 0 400 140" preserveAspectRatio="none">
   <circle cx="76" cy="40" r="29" fill="#ffda88"/>
   <path fill="#fff" opacity=".88" d="M0 30Q25 12 41 38Q70 25 84 54H0ZM293 64Q305 36 332 40Q347 12 375 29Q397 22 400 40V64Z"/>
   <path fill="#a2d6f3" d="M0 72Q72 44 170 93T400 60V140H0Z"/>
   <path fill="#71b6e9" d="M0 78Q101 130 257 88T400 85V140H0Z"/>
   <path fill="#fff" d="M0 92C140 136 235 64 400 104V140H0Z"/>
  </svg>
  <div className="scene">
   <svg className="orbit" viewBox="0 0 400 300">
    <g stroke="#fff" strokeWidth="2" fill="#fff" fillOpacity=".3">
     {[[104,72,8],[313,103,14],[337,73,5]].map(([x,y,r])=>
     <g key={x} className="bubble"><circle cx={x} cy={y} r={r}/><circle cx={x-r*.3} cy={y-r*.36} r={r*.14} fill="#fff"/></g>)}
    </g>
    {[[74,114,.72],[277,66,.65]].map(([x,y,r])=>
     <g key={x} transform={'translate('+x+' '+y+') scale('+r+')'}>
      <path className="glint" d="M0-17Q2-2 14 0Q2 2 0 17Q-2 2-14 0Q-2-2 0-17Z" fill={r>=1?'#ffbc35':'white'} stroke="white" strokeWidth="2.5" strokeLinejoin="round"/>
     </g>)}
    <path d="M309 110l8-13m2 22 14-4" fill="none" stroke="#167ede" strokeWidth="4" strokeLinecap="round"/>
   </svg>
   <Mascot/>
  </div>
 </div>
}
