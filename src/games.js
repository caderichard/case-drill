/* ================= QUESTION GENERATORS ================= */
/* Formats an item rotates through in Weak spots. Tap or short typing only. */
const FMT={buckets:['build','mcq','odd','type'],clicks:['select','mcq','odd'],cut:['mcq','cloze'],trap:['mcq'],start:['mcq']};
const first=s=>norm(s)[0]||'';
const peers=t=>TYPES.filter(o=>o.id!==t.id&&(!t.std||o.std));
function otherBuckets(t,n){const mine=t.buckets.map(bname);const pool=[];peers(t).forEach(o=>{o.buckets.forEach(b=>{const x=bname(b);if(!pool.includes(x))pool.push(x);});});return pick(pool.filter(x=>!mine.includes(x)&&!mine.some(m=>first(m)===first(x))),n);}
/* Chips show the short head term; the full gold-standard wording appears after the check. If two click-downs in a framework share a head term, the full wording is used. */
const HEADS={};
function head(t,s){if(!t)return s;if(!HEADS[t.id]){const all=[];t.buckets.forEach(b=>b.subs.forEach(x=>all.push(x)));const h=x=>x.replace(/\s*\([^)]*\)/g,'').split(/\s+—\s+|:\s/)[0].replace(/\?$/,'').trim();const m={};all.forEach(x=>{const k=h(x);(m[k]=m[k]||[]).push(x);});const r={};all.forEach(x=>{const k=h(x);r[x]=(m[k].length>1||k.length<3)?x:k;});HEADS[t.id]=r;}return HEADS[t.id][s]||s;}
function homeOf(t,s){const b=t.buckets.find(b=>b.subs.includes(s));return b?bname(b):null;}
function otherSubs(t,bi,n){const pool=[];t.buckets.forEach((b,i)=>{if(i!==bi)b.subs.forEach(s=>pool.push(s));});return pick(pool,n);}
function foreignSubs(t,n){const pool=[];peers(t).forEach(o=>{o.buckets.forEach(b=>b.subs.forEach(s=>pool.push({s,o})));});return pick(pool,n);}
const pathLabel=(t,b)=>t.name+(b?' → '+bname(b):'');
const tip=(k,v)=>`<div class="tip"><b>${k}</b>${v}</div>`;
const gcard=h=>`<div class="gcard">${h}</div>`;

function genBuckets(t,fmt){const names=t.buckets.map(bname);
 if(fmt==='build')return{kind:'build',ctx:t.name,prompt:'Tap the buckets, in order.',hint:`${names.length} of these belong. Order matters.`,chips:shuffle(names.concat(otherBuckets(t,3))),answer:names,units:names.length,fix:()=>`${esc(t.name)} runs <b>${names.map(esc).join(' → ')}</b>.`};
 if(fmt==='mcq'){const i=Math.floor(Math.random()*names.length);return{kind:'mcq',ctx:t.name,prompt:`Bucket ${i+1} of ${names.length} is …`,opts:shuffle([{t:names[i],ok:true},...otherBuckets(t,3).map(x=>({t:x,ok:false}))]),after:treeHTML(t,i)};}
 if(fmt==='odd'){const x=otherBuckets(t,1)[0];return{kind:'mcq',ctx:t.name,prompt:'Which of these is NOT a bucket in this framework?',opts:shuffle([{t:x,ok:true},...pick(names,3).map(n=>({t:n,ok:false}))])};}
 return{kind:'type',ctx:t.name,prompt:`Type all ${names.length} buckets from blank.`,hint:'One per line. Key words are enough.',expect:names,units:names.length};}
function genClicks(t,bi,fmt,hard){const b=t.buckets[bi],subs=b.subs,pathL=pathLabel(t,b);
 if(fmt==='select'){const ans=subs.map(s=>({s,d:head(t,s),ok:true}));const taken=ans.map(a=>a.d.toLowerCase());const dec=[];otherSubs(t,bi,hard?4:3).forEach(s=>dec.push({s,d:head(t,s),home:homeOf(t,s)}));foreignSubs(t,3).forEach(x=>{if(dec.length<(hard?5:4))dec.push({s:x.s,d:head(x.o,x.s),home:x.o.name,foreign:true});});
  const chips=shuffle(ans.concat(dec.filter((c,i,a)=>!taken.includes(c.d.toLowerCase())&&a.findIndex(z=>z.d.toLowerCase()===c.d.toLowerCase())===i)));
  return{kind:'select',ctx:pathL,prompt:`Which ${subs.length===3?'three':subs.length===4?'four':subs.length} sit under ${esc(bname(b))}?`,hint:`Tap ${subs.length}. Bucket ${bi+1} of ${t.buckets.length}.`,chips,answer:subs,units:subs.length,reveal:true,
   fixSel:(wrong,missed)=>wrong.length?`<b>${esc(wrong[0].d)}</b> sits under ${esc(wrong[0].home||'another bucket')}${wrong[0].foreign?' (a different framework)':''}. You put it under ${esc(bname(b))}.`:`Under ${esc(bname(b))} you missed <b>${esc(head(t,missed[0]))}</b>.`,after:treeHTML(t,bi)};}
 if(fmt==='mcq'){const i=Math.floor(Math.random()*subs.length);return{kind:'mcq',ctx:pathL,prompt:`Which is a click-down under ${esc(bname(b))}?`,opts:shuffle([{t:subs[i],ok:true},...otherSubs(t,bi,2).map(x=>({t:x,ok:false})),...foreignSubs(t,1).map(x=>({t:x.s,ok:false}))]),after:treeHTML(t,bi)};}
 const x=otherSubs(t,bi,1)[0];return{kind:'mcq',ctx:pathL,prompt:`Which does NOT belong under ${esc(bname(b))}?`,opts:shuffle([{t:x,ok:true},...pick(subs,Math.min(3,subs.length)).map(s=>({t:s,ok:false}))]),after:treeHTML(t,bi)};}
function genCut(t,fmt){if(fmt!=='cloze')return{kind:'mcq',ctx:t.name,prompt:'Which is the MECE cut for this framework?',opts:shuffle([{t:t.cut,ok:true},...pick(peers(t),3).map(x=>({t:x.cut,ok:false}))]),fixLead:'The cut'};
 const parts=t.cut.split(/[—·;:,.]/).map(s=>s.trim()).filter(s=>s.length>12);const gap=parts.sort((a,b)=>b.length-a.length)[0];const others=[];peers(t).forEach(x=>{x.cut.split(/[—·;:,.]/).map(s=>s.trim()).filter(s=>s.length>12).forEach(s=>others.push(s));});return{kind:'mcq',ctx:t.name,prompt:'Fill the blank: “'+esc(t.cut.replace(gap,'______'))+'”',opts:shuffle([{t:gap,ok:true},...pick(others,3).map(x=>({t:x,ok:false}))]),fixLead:'The cut'};}
function genTrap(t){return{kind:'mcq',ctx:t.name,prompt:'Which is the trap in this case type?',opts:shuffle([{t:t.trap,ok:true},...pick(peers(t),3).map(x=>({t:x.trap,ok:false}))]),fixLead:'The trap'};}
function genStart(t){const names=t.buckets.map(bname);return{kind:'mcq',ctx:t.name,prompt:'Which bucket do you start with?',opts:shuffle(names.map(n=>({t:n,ok:n===bname({name:t.start})}))),after:t.startWhy?tip('Why',esc(t.startWhy)):'',fixLead:'Start with'};}
function genRisks(t){const yes=t.risks==='bucket';return{kind:'mcq',ctx:t.name,prompt:'Does this framework carry a risks bucket?',opts:[{t:'Yes. It is a decision case, so risks get a bucket.',ok:yes},{t:'No. It is a diagnosis case, so risks go in the close.',ok:!yes}],fixLead:'Risks',after:tip('Rule','Decision cases (launch, entry, M&A, investment, pricing, cost programs) carry a risks or execution bucket. Diagnosis cases cover risks in the close.')};}
function genFor(id,fmtOverride){const {t,kind,bi}=parse(id);const it=item(id);const fmts=FMT[kind];const fmt=fmtOverride||fmts[it.fmt%fmts.length];let q;if(kind==='buckets')q=genBuckets(t,fmt);else if(kind==='clicks')q=genClicks(t,bi,fmt);else if(kind==='cut')q=genCut(t,fmt);else if(kind==='trap')q=genTrap(t);else q=genStart(t);q.id=id;q.t=t;return q;}
const Q=(q,t,id)=>{q.t=t;if(id)q.id=id;return q;};

/* ----- bank helpers: authored banks in D.bank, plus items Claude writes when live (S.bank) ----- */
function bankPool(k){return (D.bank[k]||[]).concat((S.bank&&S.bank[k])||[]);}
function pickFresh(k,pool,n,idf){idf=idf||(x=>x.id);S.seen=S.seen||{};let seen=S.seen[k]||[];let fresh=pool.filter(x=>!seen.includes(idf(x)));if(fresh.length<n){seen=[];fresh=pool.slice();}const out=pick(fresh,Math.min(n,fresh.length));S.seen[k]=seen.concat(out.map(idf)).slice(-200);return out;}
function calcExpr(s){s=String(s||'');if(!/^[0-9+\-*/(). ]+$/.test(s))return NaN;let i=0;const ws=()=>{while(s[i]===' ')i++;};
 function num(){ws();if(s[i]==='('){i++;const v=add();ws();if(s[i]===')')i++;return v;}if(s[i]==='-'){i++;return -num();}const j=i;while(i<s.length&&/[0-9.]/.test(s[i]))i++;return parseFloat(s.slice(j,i));}
 function mul(){let v=num();for(;;){ws();if(s[i]==='*'){i++;v*=num();}else if(s[i]==='/'){i++;v/=num();}else return v;}}
 function add(){let v=mul();for(;;){ws();if(s[i]==='+'){i++;v+=mul();}else if(s[i]==='-'){i++;v-=mul();}else return v;}}
 return add();}
const showNum=(a,u)=>{const n=Math.abs(a)>=100?Math.round(a).toLocaleString():(+a.toFixed(2)).toString();return u==='$'?'$'+n:n+(u||'');};
function tableHTML(e){return `<div class="xs mute b" style="margin-bottom:2px">${esc(e.client)} · ${esc(e.title)}</div><table class="ex"><tr>${e.cols.map((c,i)=>`<th class="${i?'num':''}">${esc(c)}</th>`).join('')}</tr>${e.rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i?'num':''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;}

/* ----- case-skill games ----- */
function genClarify(c){const model=pick(c.questions,3);const weak=pickFresh('weakq',D.bank.weakq,3,x=>x.q).map(w=>({s:w.q.replace(/\{c\}/g,c.client),why:w.why}));const chips=shuffle(model.map(m=>({s:m.q,ok:true})).concat(weak));chips.forEach(x=>x.d=x.s);
 return{kind:'select',long:true,tag:'Clarifying · '+c.client,pre:gcard(esc(c.prompt)),prompt:'Which three would you ask first?',hint:'Tap three.',chips,answer:model.map(m=>m.q),units:3,t:T(c.type),
  fixSel:(wrong,missed)=>wrong.length?`<b>“${esc(wrong[0].s)}”</b> ${esc(wrong[0].why||'')}.`:`You passed over a question worth asking: <b>“${esc(missed[0])}”</b>`,
  afterSel:wrong=>wrong.map(w=>`<div class="sm" style="margin-top:6px"><b>“${esc(w.s)}”</b><br><span class="mute">${esc(w.why||'')}</span></div>`).join('')};}
function genHyp(it){const t=T(it.type);const pre=gcard(esc(it.prompt));const tag='Hypothesis · '+it.client;const names=t.buckets.map(bname);
 return[Q({kind:'mcq',tag,pre,prompt:'Which opening is strongest?',opts:shuffle(it.opts.map(o=>({t:o.t,ok:!!o.ok,why:o.why}))),fix:o=>`${esc(it.client)}: the opening you picked was <b>${esc((o.why||'weaker').replace(/^./,c=>c.toLowerCase()))}</b>. Name the type, size the gap, make a bet.`,after:tip('What a strong opening does','Names the case type, sizes the gap in one line, makes a bet, and says where it starts.')},t),
  Q({kind:'mcq',tag,pre,prompt:'Which bucket do you start in?',opts:shuffle(names.map(n=>({t:n,ok:n===bname({name:t.start})}))),after:t.startWhy?tip('Why',esc(t.startWhy)):'',fixLead:t.name+': start with'},t)];}
function genGap(t,missing){const names=t.buckets.map(bname);const tag=t.name+' · Spot the gap';
 if(missing){const i=Math.floor(Math.random()*names.length);const list=names.map((n,k)=>k===i?'<li class="q">?</li>':`<li>${esc(n)}</li>`).join('');return Q({kind:'mcq',tag,pre:gcard(`<ol class="blist">${list}</ol>`),prompt:'Which bucket is missing?',opts:shuffle([{t:names[i],ok:true},...otherBuckets(t,3).map(x=>({t:x,ok:false}))]),after:tip('The cut',esc(t.cut)),fix:()=>`${esc(t.name)} was missing <b>${esc(names[i])}</b>.`},t);}
 const pool=D.bank.overlap.filter(o=>o.type===t.id);const off=rnd(pool);const list=names.slice();list.splice(Math.floor(Math.random()*(names.length+1)),0,off.name);
 return Q({kind:'mcq',tag,prompt:'One bucket breaks the structure. Which?',opts:list.map(n=>({t:n,ok:n===off.name})),after:tip('Why',esc(off.why)),fix:()=>`<b>${esc(off.name)}</b> is not a ${esc(t.name)} bucket. ${esc(off.why)}`},t);}
function genExhibit(e){const a=calcExpr(e.calc.expr);const tag='Exhibit · '+e.client;const pre=gcard(tableHTML(e));const okT=(e.opts.find(o=>o.ok)||{}).t;
 return[{kind:'mcq',tag,pre,prompt:'What is the headline?',opts:shuffle(e.opts.map(o=>({t:o.t,ok:!!o.ok}))),fix:()=>`${esc(e.client)}: the headline was <b>${esc(okT)}</b>.`},
  {kind:'num',tag,pre,prompt:esc(e.calc.q),a,u:e.calc.u||'',base:15,after:tip('So what',esc(e.so||'')),fix:()=>`${esc(e.calc.q)} Answer: <b>${showNum(a,e.calc.u)}</b>.`}];}
const untag=x=>{const y=String(x).replace(/^(Risks?|Next steps?)\s*:\s*/i,'');return y.charAt(0).toUpperCase()+y.slice(1);};
function genRec(r0){const r=Object.assign({},r0,{tiles:r0.tiles.map(untag)});return{kind:'build',long:true,tag:'Recommendation · '+r.client,pre:gcard(`<div class="xs mute b">What the analysis found</div>${esc(r.sit)}`),prompt:'Put the close in order.',hint:'Tap the lines in the order you would say them.',chips:shuffle(r.tiles),answer:r.tiles,units:4,after:tip('The order','Answer first, then why, then risks, then next steps.'),fix:()=>'A close runs <b>answer → why → risks → next steps</b>. You led with something else.'};}
function genBrain(b){return{kind:'lens',tag:'Brainstorm',pre:gcard(`${b.ctx?`<p>${esc(b.ctx)}</p>`:''}<p class="bq">${esc(b.ask)}</p>`),prompt:'Name your lenses',hint:'Two or three, a couple of words each.',b,units:Math.min(3,b.model.length)};}

/* ----- mental math ----- */
function mmGen(){const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1));const kinds=['pct','mult','growth','be','margin','df','ann','size','chg','div'];const k=rnd(kinds);let q,a,u='';
 if(k==='pct'){const p=rnd([5,8,12,15,18,22,25,30,35,40,45,60,65,75]);const n=rnd([120,240,360,480,640,750,840,960,1200,1800,2400,3600]);q=`${p}% of ${n.toLocaleString()}`;a=p*n/100;}
 else if(k==='mult'){const x=r(12,98),y=rnd([15,25,35,45,120,150,250,350,450,1200,1500,2500]);q=`${x} × ${y.toLocaleString()}`;a=x*y;}
 else if(k==='growth'){const n=rnd([3,4,5,6,8,10]);const m=rnd([2,2,3]);q=`Approx. annual growth rate to ${m===2?'double':'triple'} in ${n} years (%)`;a=(m===2?72:114)/n;u='%';}
 else if(k==='be'){const f=rnd([120,200,300,450,600,800])*1000;const p=rnd([20,25,40,50,60,80]);const vc=Math.round(p*rnd([.4,.5,.6]));q=`Breakeven units: fixed cost $${(f/1000).toLocaleString()}K, price $${p}, variable cost $${vc}`;a=f/(p-vc);}
 else if(k==='margin'){const rev=rnd([2.4,3.6,4.8,6,7.5,9,12,15,18,24]);const m=rnd([8,12,15,20,25,30,35,40]);q=`Operating profit at ${m}% margin on $${rev}M revenue ($M)`;a=rev*m/100;}
 else if(k==='df'){const y=rnd([1,2,3,5]);const table={1:.91,2:.83,3:.75,5:.62};const cf=rnd([10,20,30,40,50,80,100]);q=`PV of $${cf}M received in year ${y} at 10% ($M, use 0.91/0.83/0.75/0.62)`;a=cf*table[y];}
 else if(k==='ann'){const cf=rnd([10,15,20,25,30,40,50]);const n=rnd([3,5,10]);const af={3:2.49,5:3.79,10:6.14};q=`PV of $${cf}M a year for ${n} years at 10% ($M, annuity factor ${af[n]})`;a=cf*af[n];}
 else if(k==='size'){const pop=rnd([130,340,50,20,8]);const unit=pop===130?'M households':'M people';const pen=rnd([5,10,15,20,25,40,60]);const freq=rnd([1,2,4,6,12]);const price=rnd([5,10,20,25,40,50,100]);q=`Market: ${pop}${unit} × ${pen}% penetration × ${freq}/yr × $${price} ($M)`;a=pop*pen/100*freq*price;}
 else if(k==='chg'){const x=rnd([80,120,150,200,240,320,400,450,600]);const y=Math.round(x*rnd([.85,.9,.92,.95,1.05,1.08,1.12,1.15,1.2,1.25,1.3]));q=y<x?`% drop from ${x} to ${y}`:`% rise from ${x} to ${y}`;a=Math.abs(y-x)/x*100;u='%';}
 else{const n=rnd([1800,2400,3600,4200,5400,7200,8400,9600,12000]);const d=rnd([12,15,16,18,24,25,30,32,36,40,45,48]);q=`${n.toLocaleString()} ÷ ${d}`;a=n/d;}
 return{kind:'num',sprint:true,tag:'Mental math · within 3% counts',prompt:esc(q),a,u,base:8,fix:()=>`${esc(q)} = <b>${showNum(a,u)}</b>.`};}

/* ================= GAME ENGINE (v6: every game ends in two minutes) ================= */
const CAP=120;
const GAMES={
 buckets:{name:'Buckets',unit:'buckets right',fw:1,sub:'Tap them in order, then type them'},
 clicks:{name:'Click-downs',unit:'click-downs placed right',fw:1,sub:'Sort them under each bucket'},
 cut:{name:'Cut and trap',unit:'right',fw:1,sub:'The cut, the trap, where to start'},
 recall:{name:'Blank recall',unit:'lines recalled',fw:1,sub:'The whole tree, cold'},
 weak:{name:'Weak spots',unit:'right',fam:'bad'},
 clarify:{name:'Clarifying questions',unit:'good questions found',fam:'eval',sub:'Tap the three worth asking'},
 hyp:{name:'Hypothesis',unit:'right',fam:'eval',sub:'Pick the strongest opening'},
 gap:{name:'Spot the gap',unit:'right',fam:'eval',sub:'Find the missing or extra bucket'},
 exhibit:{name:'Exhibit read',unit:'right',fam:'eval',sub:'Headline first, then one number'},
 rec:{name:'Recommendation',unit:'lines in order',fam:'eval',sub:'Put the close in order'},
 brain:{name:'Brainstorm',unit:'lenses that hold',fam:'live'},
 math:{name:'Mental math',unit:'right in 60 seconds',fam:'ops',cap:60}
};
const STD10=()=>TYPES.filter(t=>t.std);
function weakItems(n){const seen=[];TYPES.forEach(t=>itemsFor(t).forEach(x=>{const it=S.items[x.id];if(it&&it.reps)seen.push({x,it});}));const rate=o=>o.it.lapses/o.it.reps;
 const due=seen.filter(o=>o.it.due<=now()).sort((a,b)=>rate(b)-rate(a));const missed=seen.filter(o=>o.it.due>now()&&o.it.lapses>0).sort((a,b)=>rate(b)-rate(a));
 let out=due.concat(missed).slice(0,n).map(o=>o.x);
 if(out.length<n){const started=TYPES.filter(t=>itemsFor(t).some(x=>S.items[x.id]&&S.items[x.id].reps));const pool=[];(started.length?started:[TYPES[0]]).forEach(t=>itemsFor(t).forEach(x=>{if(!out.some(y=>y.id===x.id))pool.push(x);}));out=out.concat(pick(pool,n-out.length));}
 return shuffle(out);}
function weakCount(){let n=0;TYPES.forEach(t=>itemsFor(t).forEach(x=>{const it=S.items[x.id];if(it&&it.reps&&(it.due<=now()||it.lapses>0))n++;}));return n;}
function weakestType(){const a=STD10().map(t=>{let reps=0,ok=0;itemsFor(t).forEach(x=>{const it=S.items[x.id];if(it){reps+=it.reps;ok+=it.ok;}});return{t,reps,acc:reps?ok/reps:0};});const min=Math.min(...a.map(x=>x.reps));const low=a.filter(x=>x.reps<=min+2).sort((x,y)=>x.acc-y.acc);return rnd(low.slice(0,3)).t;}
function buildGame(gid,t){
 if(gid==='buckets')return[Q(genBuckets(t,'build'),t,t.id+':b'),Q(genBuckets(t,'type'),t,t.id+':b')];
 if(gid==='clicks')return t.buckets.map((b,i)=>Q(genClicks(t,i,'select'),t,t.id+':c:'+i));
 if(gid==='cut')return[Q(genCut(t,'mcq'),t,t.id+':cut'),Q(genTrap(t),t,t.id+':trap'),Q(genStart(t),t,t.id+':start'),Q(genRisks(t),t)];
 if(gid==='recall'){const f=genBuckets(t,'type');f.prompt='Type the buckets cold, in order.';return[Q(f,t,t.id+':b')].concat(t.buckets.map((b,i)=>Q(genClicks(t,i,'select',true),t,t.id+':c:'+i)));}
 if(gid==='weak')return weakItems(8).map(x=>genFor(x.id));
 if(gid==='clarify'){const pool=allCases().filter(c=>(c.questions||[]).length>=3&&c.prompt.split(/\s+/).length<=110);return pickFresh('clar',pool,2).map(genClarify);}
 if(gid==='hyp')return [].concat(...pickFresh('hyp',bankPool('hyp'),2).map(genHyp));
 if(gid==='gap')return pick(STD10(),4).map((x,i)=>genGap(x,i%2===0));
 if(gid==='exhibit')return [].concat(...pickFresh('exhibit',bankPool('exhibit'),2).map(genExhibit));
 if(gid==='rec')return pickFresh('rec',bankPool('rec'),2).map(genRec);
 if(gid==='brain')return pickFresh('brain',D.brain,2,x=>x.ask).map(genBrain);
 if(gid==='math')return[mmGen()];
 return[];}

let P=null,GO=null,GT=null;
function gElapsed(){if(!P)return 0;return (now()-P.t0-P.paused-(P.pauseAt?now()-P.pauseAt:0))/1000;}
function gLeft(){return P.cap-gElapsed();}
function gPause(){if(P&&!P.pauseAt)P.pauseAt=now();}
function gResume(){if(P&&P.pauseAt){P.paused+=now()-P.pauseAt;P.pauseAt=null;}}
function gTick(){if(!P){gStop();return;}const l=gLeft();const e=document.getElementById('gclock-t');if(e){e.textContent=fmtTime(Math.max(0,Math.ceil(l)));e.parentNode.classList.toggle('warn',l<=15);}if(P.endless){const b=document.querySelector('.prog i');if(b)b.style.width=Math.min(100,gElapsed()/P.cap*100)+'%';}if(l<=0)endGame(true);}
function gStop(){if(GT){clearInterval(GT);GT=null;}}
function startGame(gid,tid){const t=tid?T(tid):null;let qs;try{qs=buildGame(gid,t);}catch(e){qs=[];}if(!qs||!qs.length){toast('Nothing to play there yet');return;}
 P={gid,tid:tid||null,t,qs,i:0,ok:0,u:0,uok:0,xp:0,best:0,misses:[],results:[],answered:0,t0:now(),paused:0,pauseAt:null,cap:GAMES[gid].cap||CAP,endless:gid==='math',mode:'game'};S.combo=0;dailyRoll();go('play');gStop();GT=setInterval(gTick,250);}
function startMix(){const due=dueItems().length;const o=[];if(due>=4)o.push(['weak'],['weak']);o.push([rnd(['buckets','clicks','cut']),weakestType().id],['clarify'],['hyp'],['gap'],['exhibit'],['rec'],['brain'],['math']);const c=rnd(o);startGame(c[0],c[1]);}
const X_ICO='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function comboTxt(){return S.combo>=3?'Combo ×'+(S.combo>=6?2:1.5):'';}
function renderPlay(){if(!P){go('home');return;}const q=P.qs[P.i];const g=GAMES[P.gid];const t=q.t||P.t;const fam=g.fam||(t?t.fam:'eval');const tag=q.tag||(P.gid==='weak'?(q.ctx||g.name):((t?t.name+' · ':'')+g.name));
 const pct=P.endless?Math.min(100,gElapsed()/P.cap*100):P.i/P.qs.length*100;
 let h=`<div class="fam-${fam} game"><div class="playhead"><button class="xbtn" aria-label="Quit game" onclick="quit()">${X_ICO}</button><div class="prog"><i style="width:${pct}%"></i></div><div class="gclock"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span id="gclock-t">${fmtTime(Math.max(0,Math.ceil(gLeft())))}</span></div></div>
 <div class="gtag">${esc(tag)}</div>${q.pre||''}<h1 class="gq">${q.prompt}</h1>${q.hint?`<div class="ghint">${q.hint}</div>`:''}<div id="qbody">`;
 const stat=n=>`<div class="gstat"><span id="gpick">0 of ${n} picked</span><span class="gcombo">${comboTxt()}</span></div>`;
 if(q.kind==='mcq')h+=q.opts.map((o,i)=>`<button class="opt" onclick="ansMcq(${i})"><span class="key">${i+1}</span>${esc(o.t)}</button>`).join('');
 else if(q.kind==='build')h+=`<div class="slots" id="slots"></div><div class="chips" id="chips">${q.chips.map((c,i)=>`<button class="chip ${q.long?'wide':''}" data-i="${i}" onclick="chipTap(${i})"><span class="key">${i+1}</span>${esc(c)}</button>`).join('')}</div>${stat(q.answer.length)}<button class="btn" id="chk" onclick="ansBuild()" disabled>Check</button>`;
 else if(q.kind==='select')h+=`<div class="chips" id="chips">${q.chips.map((c,i)=>`<button class="chip ${q.long?'wide':''}" data-i="${i}" onclick="chipSel(${i})"><span class="key">${i+1}</span><span class="ct">${esc(c.d)}</span></button>`).join('')}</div>${stat(q.answer.length)}<button class="btn" id="chk" onclick="ansSelect()" disabled>Check</button>`;
 else if(q.kind==='type')h+=`<textarea class="ans short" id="ta" rows="${q.expect.length}" placeholder="One per line" autocapitalize="off" autocorrect="off" aria-label="Your answer"></textarea><button class="btn" id="chk" onclick="ansType()">Check</button>`;
 else if(q.kind==='num')h+=`<div class="row"><input class="in" id="num-in" inputmode="decimal" placeholder="Answer${q.u?' ('+q.u.trim()+')':''}" aria-label="Your answer" onkeydown="if(event.key==='Enter')ansNum()" autocomplete="off"><button class="btn sm" id="chk" style="margin:0" onclick="ansNum()">Go</button></div>${q.sprint?`<div class="gstat"><span>${P.ok} right so far</span><span class="gcombo">${comboTxt()}</span></div>`:''}`;
 else if(q.kind==='lens')h+=`<div class="lenses">${[1,2,3].map(n=>`<div class="lrow"><label for="lens${n}" class="ln ${n===3?'opt3':''}">${n}</label><input class="in" id="lens${n}" type="text" maxlength="40" autocapitalize="off" placeholder="${n===3?'Third lens (optional)':'Lens '+n}" onkeydown="if(event.key==='Enter'){const x=document.getElementById('lens${n+1}');if(x)x.focus();else ansLens();}"></div>`).join('')}</div><button class="btn" id="chk" onclick="ansLens()">Check structure</button>`;
 h+=`</div><div id="fb"></div></div>`;$('#view').innerHTML=h;q._t0=now();P._sel=[];P._order=[];
 const f=q.kind==='type'?'#ta':q.kind==='num'?'#num-in':q.kind==='lens'?'#lens1':null;if(f)setTimeout(()=>{const e=$(f);e&&e.focus();},50);window.scrollTo(0,0);}
function pickLabel(n,of){const e=$('#gpick');if(e)e.textContent=`${n} of ${of} picked`;}
function slotsHTML(q){return P._order.map((k,n)=>`<div class="slot"><span class="n">${n+1}</span><span class="grow1">${esc(q.chips[k])}</span><button aria-label="Remove" onclick="chipUndo(${k})" style="color:var(--mute);padding:4px 8px">×</button></div>`).join('');}
function chipTap(i){const q=P.qs[P.i];if(P._order.includes(i)||P._order.length>=q.answer.length)return;P._order.push(i);document.querySelector(`.chip[data-i="${i}"]`).classList.add('ghost');$('#slots').innerHTML=slotsHTML(q);$('#chk').disabled=P._order.length!==q.answer.length;pickLabel(P._order.length,q.answer.length);buzz(6);}
function chipUndo(k){const q=P.qs[P.i];P._order=P._order.filter(x=>x!==k);document.querySelector(`.chip[data-i="${k}"]`).classList.remove('ghost');$('#slots').innerHTML=slotsHTML(q);$('#chk').disabled=true;pickLabel(P._order.length,q.answer.length);}
function chipSel(i){const q=P.qs[P.i];const c=document.querySelector(`.chip[data-i="${i}"]`);if(P._sel.includes(i)){P._sel=P._sel.filter(x=>x!==i);c.classList.remove('pick');}else{if(P._sel.length>=q.answer.length)return;P._sel.push(i);c.classList.add('pick');}$('#chk').disabled=P._sel.length!==q.answer.length;pickLabel(P._sel.length,q.answer.length);buzz(6);}
function ansMcq(i){const q=P.qs[P.i];if(q._done)return;const o=q.opts[i];const ok=!!o.ok;const right=q.opts.find(x=>x.ok);document.querySelectorAll('.opt').forEach((b,k)=>{b.disabled=true;if(q.opts[k].ok)b.classList.add('ok');else if(k===i)b.classList.add('bad');});
 const fix=ok?null:(q.fix?q.fix(o):`${q.ctx?esc(q.ctx)+'. ':''}${esc(q.fixLead||'Answer')}: <b>${esc(right?right.t:'')}</b>`);
 finish(ok,ok?1:0,(!ok&&o.why?`<div class="sm"><b>Why not:</b> ${esc(o.why)}</div>`:'')+(q.after||''),{fix});}
function ansBuild(){const q=P.qs[P.i];if(q._done)return;$('#chk').classList.add('hide');const got=P._order.map(k=>q.chips[k]);let right=0;got.forEach((g,n)=>{if(g===q.answer[n])right++;});const ok=right===q.answer.length;document.querySelectorAll('.slot').forEach((s,n)=>s.classList.add(got[n]===q.answer[n]?'ok':'bad'));
 finish(ok,right/q.answer.length,(ok?'':`<div class="sm">${q.long?q.answer.map((a,n)=>`<div style="margin-top:4px"><b>${n+1}.</b> ${esc(a)}</div>`).join(''):'Correct order: '+q.answer.map((a,n)=>`<b>${n+1}.</b> ${esc(a)}`).join(' &nbsp; ')}</div>`)+(q.after||''),{u:q.answer.length,uok:right,fix:ok?null:(q.fix?q.fix():'')});}
function ansSelect(){const q=P.qs[P.i];if(q._done)return;$('#chk').classList.add('hide');const got=P._sel.map(k=>q.chips[k]);const wrong=got.filter(c=>!q.answer.includes(c.s));const right=got.length-wrong.length;const missed=q.answer.filter(a=>!got.some(c=>c.s===a));const ok=right===q.answer.length;
 document.querySelectorAll('.chip').forEach(c=>{const v=q.chips[+c.dataset.i];if(q.answer.includes(v.s)){c.classList.add('ok');if(q.reveal){const s=c.querySelector('.ct');if(s)s.textContent=v.s;}}else if(P._sel.includes(+c.dataset.i))c.classList.add('bad');c.disabled=true;});
 finish(ok,right/q.answer.length,(!ok&&q.afterSel?q.afterSel(wrong):'')+(!ok&&q.after&&!q.long?q.after:''),{u:q.answer.length,uok:right,fix:ok?null:(q.fixSel?q.fixSel(wrong,missed):'')});}
function ansType(){const q=P.qs[P.i];if(q._done)return;const text=$('#ta').value;if(!text.trim())return;$('#ta').disabled=true;$('#chk').classList.add('hide');const hits=q.expect.map(e=>matchText(e,text).hit);const n=hits.filter(Boolean).length;const ok=n===q.expect.length;const miss=q.expect.filter((e,i)=>!hits[i]);
 let html=`<div class="kw">`+q.expect.map((e,i)=>`<span class="${hits[i]?'ok':'bad'}">${esc(e)}</span>`).join('')+'</div>';if(!ok)html+=`<button class="btn ghost sm" onclick="override()">I said it differently. Count it.</button>`;
 finish(ok,n/q.expect.length,html,{u:q.expect.length,uok:n,fix:ok?null:`${esc(q.t?q.t.name:'')}: you left out <b>${miss.map(esc).join(', ')}</b>.`});}
function ansNum(){const q=P.qs[P.i];if(q._done)return;const raw=$('#num-in').value.replace(/[,$%]/g,'').trim();if(!raw)return;const v=parseFloat(raw);if(isNaN(v))return;const ok=Math.abs(v-q.a)<=Math.max(Math.abs(q.a)*(q.tol||0.03),0.011);if(!q.sprint){$('#num-in').disabled=true;const c=$('#chk');if(c)c.disabled=true;}
 finish(ok,ok?1:0,(ok?'':`<div class="sm">Answer: <b>${showNum(q.a,q.u)}</b></div>`)+(q.after||''),{fix:ok?null:(q.fix?q.fix():'')});}
const ALT=[['internal','external'],['short','long'],['revenue','cost'],['supply','demand'],['fixed','variable'],['financial','nonfinancial'],['price','volume'],['organic','inorganic'],['people','process','technology'],['customer','company','competitor'],['product','price','place','promotion']];
const LGEN=new Set(['costs','cost','side','drivers','driver','levers','lever','effects','factors','itself','existing']);
function lensLocal(b,ls){const L=D.lenses.find(l=>l.id===b.lens);const words=ls.map(x=>norm(x.replace(/-/g,'')));const model=b.model.map(m=>m.bucket);const dk=m=>keysOf(m.replace(/-/g,'')).filter(k=>!LGEN.has(k));
 const side=(w,set)=>set.findIndex(k=>w.some(x=>x.startsWith(k.slice(0,5))));
 const altSet=ALT.find(set=>words.every(w=>side(w,set)>=0)&&new Set(words.map(w=>side(w,set))).size===words.length);
 const used=[];const holds=words.map(w=>{const i=model.findIndex((m,k)=>!used.includes(k)&&dk(m).some(key=>hitKey(key,w)));if(i>=0){used.push(i);return true;}return false;});
 const allModel=holds.every(Boolean);if(!allModel&&altSet)return{holds:ls.map(()=>true),mece:true,missing:'',head:'A valid cut',note:`That works. The model here used ${L?L.name:'a different lens'}.`,local:true};
 const need=Math.min(3,model.length);const missing=model.filter((m,k)=>!used.includes(k));const short=allModel&&used.length<need;
 return{holds,mece:true,missing:short?(missing[0]||''):'',head:allModel?(short?'Good cut, one lens short':'Clean cut'):'Compare with the model',note:allModel?(short?'Your lenses hold. The model adds one more.':'Your lenses match the model.'):'Lenses that did not match the model are marked. If yours is a different valid cut, count it.',local:true};}
async function ansLens(){const q=P.qs[P.i];if(q._done||q._busy)return;const ls=[1,2,3].map(n=>($('#lens'+n).value||'').trim()).filter(Boolean);if(ls.length<2){toast('Name at least two lenses');return;}q._busy=true;[1,2,3].forEach(n=>$('#lens'+n).disabled=true);$('#chk').classList.add('hide');const b=q.b;const L=D.lenses.find(l=>l.id===b.lens);let r=null;
 if(Live.on){gPause();$('#fb').innerHTML=`<div class="fb neutral">${thinking('Checking your cut')}</div>`;try{const x=await Live.ask(`Brainstorm prompt in a case interview: ${b.prompt}\nModel lens: ${L?L.name:''}. Model bucket headers: ${b.model.map(m=>m.bucket).join(' | ')}.\n\nThe candidate typed only the bucket headers for their brainstorm structure:\n${ls.map((x,i)=>(i+1)+'. '+x).join('\n')}\n\nJudge the headers only. Any sensible MECE cut for this question is acceptable, not just the model's. For each header: does it hold as one bucket of a clean cut for this question? Do the headers overlap (mece false if they do)? Which one bucket, if any, is needed for coverage and missing ("" if none)?\nReturn JSON only: {"holds":[true/false per header, in order],"mece":true/false,"missing":"","head":"verdict in at most 6 words","note":"at most 22 words: the one thing to fix, or why it works"}`,{json:true,tier:'quick'});if(x&&Array.isArray(x.holds)&&x.holds.length===ls.length)r={holds:x.holds.map(Boolean),mece:x.mece!==false,missing:String(x.missing||''),head:String(x.head||''),note:String(x.note||'')};}catch(e){}if(!P||P.qs[P.i]!==q)return;gResume();}
 if(!r)r=lensLocal(b,ls);q._busy=false;const uok=r.holds.filter(Boolean).length;const u=Math.max(q.units,ls.length>q.units?ls.length:q.units);const score=Math.min(1,uok/q.units)*(r.mece?1:.7);const ok=r.holds.every(Boolean)&&r.mece&&!r.missing;q._ls=ls;q._r=r;
 const html=`<div class="sm" style="margin-top:2px">${esc(r.note)}</div><div class="sect" style="margin-top:12px">Your lenses</div><div class="kw lg">${ls.map((x,i)=>`<span class="${r.holds[i]?'ok':'bad'}">${esc(x)}</span>`).join('')}${r.missing?`<span class="miss">Missing: ${esc(r.missing)}</span>`:''}</div>${r.local&&!ok?`<button class="btn ghost sm" onclick="override()">Mine is a valid cut. Count it.</button>`:''}<div class="model"><h3>Model structure${L?' · '+esc(L.name):''}</h3>${b.model.slice(0,4).map(m=>`<div class="mb"><b>${esc(m.bucket)}</b><ul>${m.ideas.slice(0,3).map(i=>`<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>`;
 finish(ok,score,html,{u:q.units,uok:Math.min(uok,q.units),stay:true,head:r.head||(ok?'Clean cut':'Compare with the model'),fix:ok?null:(r.missing?`Brainstorm: your cut left out <b>${esc(r.missing)}</b>.`:!r.mece?'Brainstorm: your lenses overlapped. Pick one cut and name its sides.':`Brainstorm: <b>${esc(ls[r.holds.indexOf(false)]||'a lens')}</b> did not hold as a bucket.`)});}
function override(){const q=P.qs[P.i];if(!q._done||q._over)return;q._over=true;if(!P._lastOk){P.ok++;P.uok+=(q._u-q._uok);P.misses=P.misses.filter(m=>m.q!==q);S.totals.ok++;const xp=award(10,false);P.xp+=xp;if(q.id){const it=item(q.id);it.lapses=Math.max(0,it.lapses-1);it.ok++;it.iv=Math.max(1,it.iv);it.due=now()+IV[it.iv]*864e5;}save();}const f=$('#fb .fb');if(f){f.className='fb ok';const h=f.querySelector('h3');if(h)h.textContent='Counted on your word.';const b=f.querySelector('.btn.ghost');if(b)b.remove();}}
function finish(ok,score,extra,o){o=o||{};const q=P.qs[P.i];q._done=true;const dt=(now()-q._t0)/1000;const fast=dt<8;if(ok){S.combo++;if(S.combo>S.best)S.best=S.combo;if(S.combo>P.best)P.best=S.combo;}else S.combo=0;
 const base=q.base||({type:20,build:15,select:15,num:15,lens:25}[q.kind]||10);const xp=ok?award(base,fast&&q.kind!=='lens'):(score>=.5?award(Math.round(base*score*.5),false):0);P.xp+=xp;
 if(q.id)schedule(q.id,ok);S.totals.q++;if(ok)S.totals.ok++;P.results.push({ok,score,id:q.id});P._lastOk=ok;if(ok)P.ok++;P.answered++;
 const u=o.u||1,uok=o.uok!==undefined?o.uok:(ok?1:0);P.u+=u;P.uok+=uok;q._u=u;q._uok=uok;if(!ok&&o.fix)P.misses.push({html:o.fix,sched:!!q.id,q});
 const last=!P.endless&&P.i+1>=P.qs.length;const auto=!o.stay&&(ok||q.sprint);
 if(auto){$('#fb').innerHTML=`<div class="fb ${ok?'ok':'bad'} pop slim"><b>${ok?rnd(['Right.','Clean.','Yes.','Locked in.']):'Answer: '+showNum(q.a,q.u)}</b>${xp?` <span class="xp">+${xp} XP${fast&&ok?' · speed':''}</span>`:''}</div>`;P._adv=setTimeout(next,ok?(q.reveal?1300:q.sprint?450:700):1200);}
 else $('#fb').innerHTML=`<div class="fb ${ok?'ok':score>=.5?'neutral':'bad'} pop"><h3>${esc(o.head||(ok?'Right.':score>=.5?'Partly there.':'Not yet.'))}</h3>${xp?`<div class="xp">+${xp} XP</div>`:''}${extra||''}</div><button class="btn" id="nextbtn" onclick="next()">${last?'Finish':'Next'}</button>`;
 if(ok){buzz([10,30,10]);if(xp)fly('+'+xp+' XP');}else buzz(40);if(!auto){const n=$('#nextbtn');n&&n.scrollIntoView({behavior:'smooth',block:'end'});}const gc=document.querySelector('.gcombo');if(gc)gc.textContent=comboTxt();save();}
function next(){if(!P)return;clearTimeout(P._adv);if(P.endless&&P.i+1>=P.qs.length)P.qs.push(mmGen());P.i++;if(P.i>=P.qs.length){endGame(false);return;}const q=P.qs[P.i];const inp=$('#num-in');
 if(q.sprint&&inp&&$('.gq')){$('.gq').innerHTML=q.prompt;inp.value='';inp.placeholder='Answer'+(q.u?' ('+q.u.trim()+')':'');$('#fb').innerHTML='';const st=document.querySelector('.gstat span');if(st)st.textContent=P.ok+' right so far';q._t0=now();inp.focus();return;}
 renderPlay();}
function quit(){gStop();stopTimer();if(P)clearTimeout(P._adv);P=null;LC=null;go('home');}
function nextGame(gid,tid){const due=dueItems().length;if(GAMES[gid].fw){const seq=['buckets','clicks','cut','recall'];const i=seq.indexOf(gid);if(i<3)return{gid:seq[i+1],tid};return due>=4?{gid:'weak'}:{gid:'hyp'};}
 if(gid!=='weak'&&due>=6)return{gid:'weak'};const seq=['clarify','hyp','gap','exhibit','rec','brain','math'];const i=seq.indexOf(gid);return{gid:seq[(i+1)%seq.length]};}
function endGame(timeUp){if(!P)return;gStop();clearTimeout(P._adv);const g=GAMES[P.gid];const sec=Math.min(P.cap,Math.max(1,Math.round(gElapsed())));
 let total=P.u;if(!P.endless)P.qs.forEach(q=>{if(!q._done)total+=q.units||1;});const uok=P.uok;const done=P.endless||P.qs.every(q=>q._done);const perfect=!P.endless&&done&&total>0&&uok===total;
 S.sessions++;dailyRoll();S.daily.games=(S.daily.games||0)+1;const hit=S.daily.games===S.goalGames;S.combo=0;const bonus=award(20+(perfect?15:0),false);P.xp+=bonus;const nb=[];let recall=null;
 if(P.gid==='recall'&&P.t){const L=lv(P.t.id);const pass=done&&total>0&&uok/total>=.85&&P.results[0]&&P.results[0].ok;if(pass){const d=today();if(!L.recall.includes(d))L.recall.push(d);if(L.recall.length>=3){const b=badge(`${P.t.id}-master`,`Mastered ${P.t.name}`,'Blank recall on three separate days');if(b)nb.push(b);}if(STD10().every(x=>mastered(x.id))){const b=badge('all10','The Ten','All ten standard frameworks mastered');if(b)nb.push(b);}}recall={pass,days:L.recall.length};}
 if(perfect){const b=badge('perfect-'+P.gid,'Perfect: '+g.name,'A full game with no misses');if(b)nb.push(b);}
 if(P.gid==='math'&&uok>=12){const b=badge('math12','Calculator','12 right in a 60-second sprint');if(b)nb.push(b);}
 if(hit){const b=badge('goal1','Daily three','Hit the daily goal');if(b)nb.push(b);}
 logEvent({k:'game',g:P.gid,t:P.t?P.t.id:null,ok:uok,n:total,sec,timeUp:!!timeUp});
 GO={gid:P.gid,tid:P.tid,t:P.t,uok,total,sec,xp:P.xp,best:P.best,miss:P.misses[0]||null,timeUp:!!timeUp&&!P.endless,perfect,hit,nb,recall,next:nextGame(P.gid,P.tid)};
 if(['hyp','exhibit','rec'].includes(P.gid))Refill.run(P.gid);
 P=null;save();go('over');if(perfect||hit||(recall&&recall.pass&&recall.days>=3))confetti(hit?140:80);}
const NUMW=['No','One','Two','Three','Four','Five','Six','Seven','Eight'];
function goalCard(){dailyRoll();const g=S.daily.games||0,goal=S.goalGames;const C=2*Math.PI*24;const left=goal-g;const sub=left>0?`${NUMW[left]||left} more${g?'':' to go'}, about ${Math.max(2,Math.round(left*1.5))} minutes.`:`Goal met. Streak ${S.streak.n}.`;
 return `<div class="card goal"><div class="ring"><svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label="${g} of ${goal} games done today"><circle cx="28" cy="28" r="24" stroke="var(--line)" stroke-width="6" fill="none"/>${g?`<circle cx="28" cy="28" r="24" stroke="#F0B429" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="${C*Math.min(1,g/goal)} ${C}"/>`:''}</svg><div class="n">${Math.min(g,goal)}/${goal}</div></div><div class="grow1"><div class="b">${g} of ${goal} games today</div><div class="sm mute">${sub}</div></div></div>`;}
function gameLabel(n){return GAMES[n.gid].name+(n.tid?' · '+T(n.tid).name:'');}
function renderOver(){const o=GO;if(!o){go('home');return;}const g=GAMES[o.gid];const fam=g.fam||(o.t?o.t.fam:'eval');
 let h=`<div class="fam-${fam} over"><div class="otop"><div class="gtag">${esc((o.t?o.t.name+' · ':'')+g.name)}</div><h1 class="obig">${o.gid==='math'?o.uok:`${o.uok} of ${o.total}`}</h1><div class="mute">${esc(g.unit)}${o.timeUp?' · time ran out':''}</div></div>
 <div class="ostat"><div><b>${fmtTime(o.sec)}</b><small>Time</small></div><div><b class="gold">+${o.xp} XP</b><small>Earned</small></div><div><b>${o.best>=6?'×2':o.best>=3?'×1.5':'–'}</b><small>Best combo</small></div></div>`;
 if(o.recall)h+=`<div class="fb ${o.recall.pass?'ok':'neutral'}"><b>${o.recall.pass?(o.recall.days>=3?'Mastered.':'Recall day '+o.recall.days+' of 3.'):'Not a recall day yet.'}</b><div class="sm">${o.recall.pass?(o.recall.days>=3?'Three separate days of clean recall.':'Come back on another day for the next one.'):'A recall day needs the buckets right and 85% overall.'}</div></div>`;
 if(o.miss)h+=`<div class="fixcard"><div class="fl">One thing to fix</div><p>${o.miss.html}</p>${o.miss.sched?'<div class="sm mute">It comes back later today.</div>':''}</div>`;else if(o.perfect)h+=`<div class="fb ok"><b>Nothing to fix.</b><div class="sm">A clean game.</div></div>`;
 h+=o.nb.map(b=>`<div class="badge"><div class="ic">★</div><div><b>${esc(b.title)}</b><div class="xs mute">${esc(b.desc)}</div></div></div>`).join('');
 h+=goalCard()+`<div class="oact"><button class="btn nextg" onclick="startGame('${o.next.gid}'${o.next.tid?",'"+o.next.tid+"'":''})"><span class="grow1"><small>Next game</small>${esc(gameLabel(o.next))}</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><div class="row"><button class="btn sec" onclick="startGame('${o.gid}'${o.tid?",'"+o.tid+"'":''})">Play again</button><button class="btn sec" onclick="go('home')">Menu</button></div></div></div>`;
 $('#view').innerHTML=h;}

/* ----- when live, Claude writes fresh items for the authored banks (two at a time, up to 24 per game) ----- */
const Refill={busy:false,spec:{
 hyp(){const t=rnd(STD10());return{ask:`${stdText(t)}\n\nWrite TWO new "pick the strongest opening" drill items for a ${t.name} case. Each has a 2–3 sentence prompt with the numbers needed to size the gap, and exactly four opening statements of 25–35 words. Exactly one is correct ("ok":true): it names the case type first, sizes the gap with one line of arithmetic from the prompt, makes a bet (not a list), and ends by starting in the bucket "${bname({name:t.start})}". Each of the three wrong ones has exactly one flaw, named in "why" in at most 8 words (for example: a list, not a bet; not sized against the gap; wrong case type; jumps to a fix). Set "type":"${t.id}".`,fix:it=>{if(!it||!it.client||!it.prompt||!Array.isArray(it.opts)||it.opts.length!==4||it.opts.filter(o=>o.ok).length!==1||it.opts.some(o=>!o.t))return null;it.type=t.id;return it;}};},
 exhibit(){return{ask:'Write TWO new small exhibit drill items. Each has a table of 2–3 rows and 3–4 columns, four headline options (exactly one with "ok":true: the insight a strong candidate would state; the other three are plausible misreadings that the numbers contradict), one mental-math question in "calc" whose answer is given by an arithmetic expression in "expr" using only numbers and + - * / ( ), a unit in "u", and a one-line "so" (the so-what).',fix:it=>{if(!it||!it.client||!Array.isArray(it.cols)||!Array.isArray(it.rows)||!it.rows.length||it.rows.some(r=>!Array.isArray(r)||r.length!==it.cols.length)||!Array.isArray(it.opts)||it.opts.filter(o=>o.ok).length!==1||!it.calc||!isFinite(calcExpr(it.calc.expr)))return null;it.rows=it.rows.map(r=>r.map(String));return it;}};},
 rec(){return{ask:'Write TWO new closing-recommendation drill items. "sit" is one or two short sentences on what the analysis found, with numbers. "tiles" is exactly four sentences in this order: the recommendation (answer first, in the client\'s units), the reason using numbers from sit, the risks (begin with "Risks:"), and the next steps (begin with "Next steps:").',fix:it=>(!it||!it.client||!it.sit||!Array.isArray(it.tiles)||it.tiles.length!==4||it.tiles.some(x=>typeof x!=='string'))?null:it};}},
 async run(kind){if(!Live.on||this.busy||!this.spec[kind])return;S.bank=S.bank||{};if((S.bank[kind]||[]).length>=24)return;this.busy=true;try{const sp=this.spec[kind]();const used=allCases().map(c=>c.client).slice(-160).concat(['hyp','exhibit','rec'].flatMap(k=>bankPool(k).map(x=>x.client)));const ex=rnd(D.bank[kind]);
   const r=await Live.ask(`${sp.ask}\nRules: a named fictional client in a specific place and industry, never "the company"; vary industries and do not default to public sector; short plain sentences; every number internally consistent and easy for mental math. Do NOT use any of these client names: ${used.join(', ')}.\nOne example in the exact JSON shape (do not reuse it):\n${JSON.stringify(ex)}\nReturn JSON only: {"items":[two new items in that shape]}`,{system:'You write short, accurate case-interview drill items. JSON only.',json:true});
   (r.items||[]).slice(0,2).forEach((it,n)=>{it=sp.fix(it);if(it){it.id=kind[0]+'g'+Date.now()+n;it.gen=true;(S.bank[kind]=S.bank[kind]||[]).push(it);}});save();}catch(e){}finally{this.busy=false;}}};

/* keyboard (laptop) */
document.addEventListener('keydown',e=>{if(!P||V!=='play')return;const q=P.qs[P.i];const el=document.activeElement;const inField=el&&(el.tagName==='TEXTAREA'||el.tagName==='INPUT');const nb=$('#nextbtn');
 if(e.key==='Escape'){quit();return;}
 if(e.key==='Enter'){if(nb){e.preventDefault();nb.click();return;}if(inField){if(el.tagName==='TEXTAREA'&&(e.metaKey||e.ctrlKey)){e.preventDefault();ansType();}return;}const c=$('#chk');if(c&&!c.disabled&&!c.classList.contains('hide')){e.preventDefault();c.click();}return;}
 if(inField||q._done)return;if(e.key==='Backspace'&&q.kind==='build'&&P._order.length){e.preventDefault();chipUndo(P._order[P._order.length-1]);return;}const n=parseInt(e.key);if(!n)return;
 if(q.kind==='mcq'&&n<=q.opts.length)ansMcq(n-1);else if(q.kind==='build'&&n<=q.chips.length)chipTap(n-1);else if(q.kind==='select'&&n<=q.chips.length)chipSel(n-1);});
