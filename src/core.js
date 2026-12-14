/* ================= STATE ================= */
const KEY='cd5';
const DEF={v:6,xp:0,combo:0,best:0,streak:{last:null,n:0,freeze:1},daily:{date:null,xp:0,goal:150,games:0},goalGames:3,bank:{},seen:{},items:{},levels:{},badges:[],log:[],totals:{q:0,ok:0},sessions:0,gen:[],rubric:{},persona:'coach',theme:'light',apiKey:'',model:'claude-sonnet-5-5',updated:0,liveGrade:true};
/* v6 keeps the v5 save (key cd5, db doc data/progress): items, XP, streak, badges and recall days carry over; stage gates are dropped. */
function migrate(s){s.daily=Object.assign({date:null,xp:0,goal:150,games:0},s.daily||{});if(!s.goalGames)s.goalGames=3;s.bank=s.bank||{};s.seen=s.seen||{};s.levels=s.levels||{};s.items=s.items||{};s.badges=s.badges||[];s.log=s.log||[];s.gen=s.gen||[];s.rubric=s.rubric||{};s.streak=Object.assign({last:null,n:0,freeze:1},s.streak||{});s.totals=Object.assign({q:0,ok:0},s.totals||{});s.v=6;return s;}
let S=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.xp!==undefined)return migrate(Object.assign({},DEF,s));}catch(e){}
 // migrate v4 progress if present
 try{const o=JSON.parse(localStorage.getItem('cd4'));if(o&&o.xp!==undefined){const s=Object.assign({},DEF,{xp:o.xp,best:o.best,streak:o.streak,daily:o.daily,items:o.items,levels:o.levels,badges:o.badges,totals:o.totals,sessions:o.sessions});return migrate(s);}}catch(e){}
 return JSON.parse(JSON.stringify(DEF));}
function save(){S.updated=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}Sync.push();}
/* local calendar day, so the daily goal turns over at the user's midnight (v5 used UTC) */
const dayStr=off=>{const d=new Date(Date.now()-(off||0)*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const today=()=>dayStr(0);
function dailyRoll(){const d=today();if(S.daily.date!==d){S.daily.date=d;S.daily.xp=0;S.daily.games=0;}}
const now=()=>Date.now();
const TYPES=D.types.slice().sort((a,b)=>a.order-b.order);
const T=id=>TYPES.find(t=>t.id===id);
const FAMN={diag:'Diagnose',grow:'Grow',eval:'Evaluate',ops:'Operate'};
const RANKS=[[0,'Analyst'],[400,'Consultant'],[1200,'Case Leader'],[2800,'Project Leader'],[5500,'Principal'],[9500,'Partner'],[15000,'Senior Partner']];
function rank(){let r=RANKS[0],nx=null;for(let i=0;i<RANKS.length;i++){if(S.xp>=RANKS[i][0]){r=RANKS[i];nx=RANKS[i+1]||null;}}return{name:r[1],from:r[0],to:nx?nx[0]:null,next:nx?nx[1]:null};}
function lv(id){if(!S.levels[id])S.levels[id]={stage:1,passed:{},recall:[],boss:0,perfect:{}};return S.levels[id];}

function mastered(id){return lv(id).recall.length>=3;}
function allCases(){return D.cases.concat(S.gen||[]);}
function logEvent(e){e.at=now();S.log.push(e);if(S.log.length>300)S.log=S.log.slice(-300);}

/* ================= UTIL ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const pick=(a,n)=>shuffle(a).slice(0,n);
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1800);}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p||12);}catch(e){}}
function fly(txt){const e=document.createElement('div');e.className='fly';e.textContent=txt;e.style.left=(window.innerWidth/2-20)+'px';e.style.top=(window.innerHeight/2)+'px';document.body.appendChild(e);setTimeout(()=>e.remove(),1000);}
function confetti(n=120,col){const c=$('#confetti'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;const cols=col?[col,'#F0B429','#fff']:['#2457F5','#12A86A','#8A4DFF','#F2742B','#F0B429'];const P=[];for(let i=0;i<n;i++)P.push({x:innerWidth/2,y:innerHeight/2.5,vx:(Math.random()-.5)*14,vy:-Math.random()*14-3,r:Math.random()*6+3,c:rnd(cols),a:Math.random()*6});let f=0;(function step(){x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.35;p.a+=.1;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/2,p.r,p.r*1.6);x.restore();});if(++f<90)requestAnimationFrame(step);else x.clearRect(0,0,c.width,c.height);})();}
const thinking=(t)=>`<span class="thinking">${esc(t||'Thinking')} <i></i><i></i><i></i></span>`;
const STOP=new Set(['the','and','for','with','from','into','that','this','what','which','than','then','our','their','your','they','them','are','not','its','per','out','all','any','one','two','vs','new','each','who','how','why','where','when','more','less','most','also','only','both','over','under','same','other','unit','units']);
const norm=s=>String(s).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean);
function keysOf(s){const w=norm(String(s).replace(/\(.*?\)/g,' ')).filter(x=>x.length>=3&&!STOP.has(x));const u=[];w.forEach(x=>{const st=x.slice(0,5);if(!u.some(y=>y.slice(0,5)===st))u.push(x);});return u.slice(0,4);}
const SYN={price:['pricing','prices'],volume:['quantity','units','customers'],competitor:['competition','competitors','rival','rivals'],regulation:['regulatory','regulator','rules','law','laws','policy'],synerg:['synergy','synergies'],breakeven:['break','payback'],cannibal:['cannibalization','cannibalisation'],bottleneck:['bottleneck','constraint'],capab:['capabilities','capability'],channel:['channels'],geograph:['geographies','geography','geos','regions','countries','markets'],segment:['segments','segmentation'],integrat:['integration'],invest:['investment','capex','upfront'],alternat:['alternatives','alternative','options'],stakeh:['stakeholders'],timeline:['timing','time'],benchmark:['benchmarks','peers'],elastic:['elasticity','sensitivity'],switching:['switching','lock'],differenti:['differentiation','differentiate'],runrate:['run-rate','runrate','recurring'],downside:['downside','risk','risks'],productiv:['productivity','efficiency'],procure:['procurement','suppliers','negotiate','renegotiate']};
function hitKey(key,userWords){const st=key.slice(0,5);if(userWords.some(w=>w.startsWith(st)||(st.startsWith(w.slice(0,5))&&w.length>=4)))return true;for(const k in SYN){if(key.startsWith(k)||k.startsWith(key.slice(0,5))){if(SYN[k].some(s=>userWords.some(w=>w.startsWith(s.slice(0,5)))))return true;}}return false;}
function matchText(expected,text){const uw=norm(text);const ks=keysOf(expected);if(!ks.length)return{hit:false,ks:[]};const hits=ks.map(k=>hitKey(k,uw));const need=Math.max(1,Math.ceil(ks.length/2));return{hit:hits.filter(Boolean).length>=need,ks,hits};}
const bname=b=>b.name.replace(/\s*\(.*?\)\s*/g,'').trim();
function parseJSON(text){if(typeof text!=='string')return text;let s=text.trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim();const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a>=0&&b>a)s=s.slice(a,b+1);return JSON.parse(s);}
function fmtTime(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function treeHTML(t,hi){return `<div class="tree fam-${t.fam}">`+t.buckets.map((b,i)=>`<div class="bk" style="${hi===i?'background:var(--soft);border-radius:0 8px 8px 0;padding:6px 8px':''}"><b>${i+1}. ${esc(b.name)}</b><ul>${b.subs.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></div>`).join('')+'</div>';}
function treeText(t){return t.buckets.map((b,i)=>`${i+1}. ${b.name}: ${b.subs.join('; ')}`).join('\n');}

/* ================= LIVE LAYER ================= */
const Live={mode:null,sample:null,db:null,user:null,ready:false,busy:false,
 async init(){try{if(window.claude&&typeof claude.use==='function'){const [s,db,u]=await Promise.all([claude.use('sample'),claude.use('db'),claude.use('user')]);if(s){this.sample=s;this.mode='artifact';}if(db){this.db=db;this.user=u;}}}catch(e){}
  if(!this.mode&&S.apiKey)this.mode='key';this.ready=true;renderTop();if(this.db)await Sync.pull();if(V==='home')go('home');},
 get on(){return !!this.mode;},
 label(){return this.mode==='artifact'?'Live · Claude':this.mode==='key'?'Live · API key':'Offline';},
 async ask(messages,o={}){if(!this.mode)throw{code:'offline',message:'No live connection'};if(typeof messages==='string')messages=[{role:'user',content:messages}];
  let text;
  if(this.mode==='artifact'){const input=o.system?[{role:'user',content:o.system+'\n\n---\n\n'+messages[0].content},...messages.slice(1)]:messages;const opts={modelTier:o.tier||'default',cache:false};if(o.onText)opts.onText=o.onText;const r=await this.sample(input,opts);text=r&&r.text!==undefined?r.text:String(r);}
  else{const body={model:S.model||'claude-sonnet-5-5',max_tokens:o.max||2000,messages:messages.map(m=>({role:m.role,content:m.content}))};if(o.system)body.system=o.system;
   const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':S.apiKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body)});
   if(!r.ok){const t=await r.text();throw{code:r.status,message:t.slice(0,300)};}const j=await r.json();text=(j.content||[]).map(c=>c.text||'').join('');if(o.onText)o.onText({text});}
  if(o.json){try{return parseJSON(text);}catch(e){const fix=await this.ask([{role:'user',content:'Convert the following into valid JSON only, no prose, keeping all content:\n\n'+text}],{tier:'quick'});return parseJSON(fix);}}
  return text;},
 errMsg(e){if(!e)return 'Something went wrong.';if(e.code==='not_granted')return 'Live access not granted — allow it when prompted.';if(e.code==='rate_limited'||e.code===429)return 'Rate limited — give it a minute.';if(e.code===401)return 'API key rejected — check it under Coach → Settings.';if(e.code==='offline')return 'No live connection.';return (e.message||String(e)).slice(0,160);}
};
const Sync={t:null,
 async pull(){if(!Live.db)return;try{const d=await Promise.race([Live.db.doc('data/progress').get(),new Promise((_,rej)=>setTimeout(()=>rej('timeout'),10000))]);const r=d&&(typeof d.data==='function'?d.data():d.data||d);if(r&&r.xp!==undefined&&(r.updated||0)>(S.updated||0)){const keep={apiKey:S.apiKey,model:S.model,theme:S.theme};S=migrate(Object.assign({},DEF,r,keep));try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}toast('Progress synced');}}catch(e){}},
 push(){if(!Live.db)return;clearTimeout(this.t);this.t=setTimeout(async()=>{try{const o=Object.assign({},S);delete o.apiKey;await Live.db.doc('data/progress').set(o);}catch(e){}},2500);}
};

/* ================= XP ================= */
function award(base,fast){let m=1;if(S.combo>=6)m=2;else if(S.combo>=3)m=1.5;let xp=Math.round(base*m)+(fast?5:0);S.xp+=xp;dailyRoll();S.daily.xp+=xp;touchStreak();save();return xp;}
function touchStreak(){const d=today();if(S.streak.last===d)return;const y=dayStr(1);if(S.streak.last===y||!S.streak.last)S.streak.n+=1;else{const y2=dayStr(2);if(S.streak.last===y2&&S.streak.freeze>0){S.streak.freeze--;S.streak.n+=1;toast('Streak freeze used');}else S.streak.n=1;}S.streak.last=d;}
function badge(id,title,desc){if(S.badges.some(b=>b.id===id))return null;const b={id,title,desc,at:now()};S.badges.push(b);save();return b;}
function rubricMark(k,ok){if(!S.rubric[k])S.rubric[k]={ok:0,bad:0};S.rubric[k][ok?'ok':'bad']++;}

/* ================= ITEMS / SRS ================= */
const IV=[0,1,3,7,14,30];
function item(id){if(!S.items[id])S.items[id]={iv:0,due:0,fmt:0,reps:0,lapses:0,ok:0};return S.items[id];}
function itemsFor(t){const a=[{id:t.id+':b',kind:'buckets'},{id:t.id+':cut',kind:'cut'}];t.buckets.forEach((b,i)=>a.push({id:t.id+':c:'+i,kind:'clicks',bi:i}));a.push({id:t.id+':trap',kind:'trap'},{id:t.id+':start',kind:'start'});return a;}
function parse(id){const [tid,kind,bi]=id.split(':');return{t:T(tid),kind:kind==='b'?'buckets':kind==='c'?'clicks':kind,bi:bi!==undefined?+bi:undefined};}
function schedule(id,ok){const it=item(id);it.reps++;if(ok){it.ok++;it.iv=Math.min(it.iv+1,IV.length-1);}else{it.lapses++;it.iv=0;}const days=IV[it.iv];it.due=ok?(days===0?now()+10*60e3:now()+days*864e5):now()+10*60e3;it.fmt=(it.fmt+1)%4;}
function dueItems(){const out=[];TYPES.forEach(t=>{itemsFor(t).forEach(x=>{const it=S.items[x.id];if(!it||!it.reps)return;if(it.due<=now())out.push(x);});});return out;}

