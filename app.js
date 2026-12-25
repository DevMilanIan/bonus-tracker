const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),form=$('dialog form')
const day=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Detroit'}).format(d)
let today=day(new Date)
const dt=s=>new Date(s+'T12:00:00Z'),plus=(s,n)=> day(new Date(+dt(s)+86400000*n)),fmt=(s,opts={month:'short',day:'numeric'})=>s?dt(s).toLocaleDateString('en-US',{timeZone:'UTC',...opts}):'Date unknown'
const money=n=>(+n||0).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(+n)?0:2}),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const titles={today:'Today',tracker:'Tracker',money:'Money',calendar:'Calendar',offers:'Offers'},statusNames={prospect:'Available to review',saved:'Saved',applied:'Applied',open:'In progress',deferred:'Deferred',waiting:'Awaiting payout',paid:'Paid',declined:'Declined',pass:'Passed'}
let state,version,tab=titles[location.hash.slice(1)]?location.hash.slice(1):'today',view='active',filter='top',busy=false,timer
const rec=id=>state.items[id]||{status:'prospect'},st=id=>rec(id).status,tier=(id,i=rec(id).tier||0)=>offers[id].tiers[i],prize=id=>st(id)==='paid'?(rec(id).reward??tier(id).bonus):tier(id).bonus
const sum=xs=>Math.round(xs.reduce((n,x)=>n+x,0)*100)/100,group=(...ss)=>ids.filter(id=>ss.includes(st(id))),total=(...ss)=>sum(group(...ss).map(prize))
const expired=id=>offers[id].ends&&offers[id].ends<today
const payroll=()=>group('open').filter(id=>canRoute(id))
function focus(){const a=payroll();return a.includes(state.route)?state.route:a.includes('chase')?'chase':a[0]}
const colors={key:'#ff626a',hunt:'#7ed552',wells:'#f8bf45',schwab:'#49c6f7',chase:'#649fff',affinity:'#f09e68',gw:'#85dab6',community:'#59c8ec',citizens:'#60dbb8',fourleaf:'#93d88a'}
function mark(id){let bank=offers[id].bank;return '<span class="brand" style="--ink:'+(colors[id]||'#b2a1ff')+'">'+esc(({key:'K',hunt:'H',wells:'WF',schwab:'S',chase:'C',affinity:'A'})[id]||bank[0])+'</span>'}
const btn=(act,label,cls='button')=>'<button type="button" class="'+cls+'" data-act="'+act+'">'+label+'</button>'
const field=(label,name,value='',type='text',extra='')=>'<label>'+label+'<input type="'+type+'" name="'+name+'" value="'+esc(value)+'" '+extra+'></label>'
const dollars=(label,name,value='',extra='')=>field(label,name,value,'number','min="0" step=".01" inputmode="decimal" max="1000000" '+extra)
const heading=(t,extra='')=>'<div class="heading"><h2>'+t+'</h2>'+extra+'</div>'
const box=html=>'<section class="box">'+html+'</section>'
const empty=t=>'<p class="empty">'+t+'</p>'
function line(id,sub='',end='',name=offers[id].bank){return btn('account:'+id,mark(id)+'<span class="info"><b>'+esc(name)+'</b><small>'+esc(sub||offers[id].product)+'</small></span><strong>'+esc(end||money(prize(id)))+'</strong>','row')}
function progress(id){let g=tier(id).deposit;if(tier(id).depositKind==='count')return '<small>'+(tier(id).depositCount-payProgress(id).count)+' of '+tier(id).depositCount+' qualifying deposits</small>';if(!g)return '';let n=paidIn(id);let remaining=payProgress(id).count;return (tier(id).depositCount>1?'<small>'+remaining+' more qualifying deposits</small>':'')+'<div class="balance"><b>'+money(n)+' <span>of '+money(g)+'</span></b><b>'+Math.min(100,Math.floor(n/g*100))+'%</b></div><div class="bar"><i style="width:'+Math.min(100,n/g*100)+'%"></i></div>'}
function stats(){return '<div class="stats">'+[['done','Paid',total('paid')],['waiting','Pending',total('waiting')],['active','In progress',total('open')]].map(([key,label,n])=>btn('track:'+key,'<small>'+label+'</small><b>'+money(n)+'</b>','stat')).join('')+'</div>'}
function next(id){if(st(id)==='declined')return rec(id).note||'Declined'
 if(id==='key'&&st(id)==='open'&&gap(id))return money(paidIn(id))+' posted · '+money(gap(id))+' left'
 if(id==='hunt'&&st(id)==='waiting')return rec(id).date?'Deposits met · Check by '+fmt(plus(rec(id).date,104)):'Deposits met · Awaiting payout'
 if(id==='schwab'&&st(id)==='waiting')return 'Confirm the separate $50 reward'
 if(st(id)==='open'&&due(id)&&due(id)<today)return 'Window ended · Review qualification'
 if(st(id)==='open'&&usesPayroll(tier(id)))return needsPay(id)||payProgress(id).missed?payLeft(id)+(due(id)?' · '+fmt(due(id)):''):'Verify deposits and other terms'
 if(st(id)==='waiting'&&id==='cuone')return 'Check for points and redeem to cash'
 if(st(id)==='waiting'&&id==='sofifriend')return 'Confirm both credits and cancel renewal'
 if(st(id)==='open'&&tier(id).summary)return tier(id).summary+(due(id)?' · '+fmt(due(id)):'')
 if(st(id)==='open')return obligations(offers[id],tier(id))
 if(st(id)==='waiting'&&payoutDate(id))return 'Check payout · '+fmt(payoutDate(id))
 if(st(id)==='waiting'&&!rec(id).met&&schedule(offers[id],tier(id)).delay!=null)return 'Confirm completion date for payout'
 if(st(id)==='paid')return 'Paid'+(rec(id).received?' · '+fmt(rec(id).received):'')
 return statusNames[st(id)]}
function home(){
 const id=focus(),o=offers[id],ready=group('open').filter(k=>usesPayroll(tier(k))&&!needsPay(k)&&!payProgress(k).missed)
 const hero=id?'<div class="hero"><div class="art"></div><div class="kicker">'+icon('bolt',17)+' NEXT PAYCHECK · 100%</div><h2>'+esc(o.bank)+'</h2><div class="reward">'+money(prize(id))+' <span>bonus</span></div><p>'+esc(payLeft(id))+(due(id)?' · '+fmt(due(id)):' in deposits')+'</p>'+progress(id)+'<div class="actions">'+btn('pay:'+id,icon('plus',19)+' Log deposit','primary')+btn('account:'+id,'Details')+'</div></div>':'<div class="hero"><div class="art"></div><div class="kicker">NEXT STEP</div><h2>'+(ready.length?'Check your progress':'No payroll due')+'</h2><p>'+(ready.length?'Review the remaining terms.':'Choose your next offer when ready.')+'</p>'+btn(ready.length?'account:'+ready[0]:'tab:offers',ready.length?'Review '+esc(offers[ready[0]].bank):'View offers','primary')+'</div>'
 let todo=ready.map(k=>line(k,next(k)))
 for(const k of group('open','waiting','paid')){
  const r=reserve(k),balance=amountAt(k,entries()),left=room(balance,r)
  if(r.needsBalance)todo.push(btn('balance:'+k,mark(k)+'<span class="info"><b>'+esc(accountName(k))+'</b><small>Update balance after payout</small></span>','row'))
  else if(['open','waiting'].includes(st(k))&&left!==null&&left<0)todo.push(btn('bank:'+k,mark(k)+'<span class="info"><b>'+esc(accountName(k))+'</b><small>'+cash(-left)+' below reserve · Check fees</small></span>','row'))
 }
 if(id==='chase'&&!rec('chase').date)todo.push(line('chase','Add enrollment date for deadline','Edit'))
 if(['saved','applied'].includes(st('chase'))&&!expired('chase'))todo.push(line('chase',st('chase')==='saved'?'Confirm application status · Jan 27':'Awaiting a decision'))
 for(let k of group('applied','waiting','open'))if(k!==id&&!ready.includes(k)&&!(k==='chase'&&st(k)==='applied'))todo.push(line(k,next(k)))
 return '<div class="grid"><div>'+hero+stats()+'</div><div>'+heading('Next steps',btn('tab:tracker','Tracker','link'))+box(todo.join('')||empty('All caught up.'))+heading('Weekly pay',btn('config','Edit','link'))+box(btn('config',icon('calendar',25)+'<span class="info"><b>'+(state.avg?money(state.avg)+' average':'Confirm your new pay')+'</b><small>Use your normal take-home pay</small></span>'+icon('edit',19),'row'))+'</div></div>'
}
function tabs(values,now,act){return '<div class="segments">'+Object.entries(values).map(([v,t])=>btn(act+':'+v,t,now===v?'selected':'')).join('')+'</div>'}
function tracker(){let groups={active:['open','applied','deferred'],waiting:['waiting'],done:['paid'],history:['declined','pass']},list=group(...groups[view])
 return stats()+tabs({active:'Active',waiting:'Waiting',done:'Done',history:'History'},view,'track')+box(list.map(id=>line(id,next(id),id==='merchants'?'Declined':'')).join('')||empty('No accounts here.'))+btn('tab:money',icon('wallet',23)+'<span class="info"><b>Money by account</b><small>Paychecks, balances and transfers</small></span>','row moneyjump')}
function calendar(){
 const events=[],put=(d,t,s,a)=>events.push([d,t,s,a])
 for(let id of group('open','deferred','saved','applied','waiting')){
 let a=rec(id),o=offers[id]
 if(['open','deferred'].includes(st(id))&&due(id))put(due(id),o.bank,'Estimated qualification deadline','account:'+id)
 if(st(id)==='saved'&&!o.archiveOnly&&o.ends&&o.ends>=today)put(o.ends,o.bank,o.fromFirst?'First deposit due · Saved':'Last day to open · Saved','account:'+id)
 }
 for(const k of ids)timeline(k,put)
 if(['open','waiting'].includes(st('chase'))&&today<='2027-02-01')put('2027-02-01','Chase','Check statement waiver · Planning reminder','bank:chase')
 if(st('key')==='open'&&gap('key')&&today<='2027-03-05')put('2027-03-05','KeyBank','Personal target · '+money(gap('key'))+' remaining','account:key')
 let routed=0;let fri=plus(today,(5-dt(today).getUTCDay()+7)%7),first=focus(),queue=payroll().sort((a,b)=>a===first?-1:b===first?1:(due(a)||'9999').localeCompare(due(b)||'9999')),left=Object.fromEntries(queue.map(k=>[k,gap(k)])),checks=Object.fromEntries(queue.map(k=>[k,payProgress(k).count]))
 for(let n=0;n<8;n++){
  let f=plus(fri,7*n),holiday={'2026-12-25':'2026-12-24','2027-01-01':'2026-12-31'}[f],d=holiday||f
  if(d<today||state.log.some(l=>l.date>=plus(f,-3)&&l.date<=plus(f,3)))continue
  let id=(!routed||state.avg)?queue.find(k=>(left[k]>0||checks[k]>0)&&canRoute(k,d)):null,amt=holiday?0:state.avg;routed++
  const sub=holiday?'Holiday timing unconfirmed':amt?money(amt)+' estimated':'Net pay unknown'
  put(d,id?'Payday · '+offers[id].bank:'Payday · Unassigned',sub,id?'pay:'+id:'config')
  if(id&&amt){const t=tier(id),min=t.depositKind==='single'?t.deposit:t.depositKind==='each'?t.deposit/t.depositCount:0
   if(amt>=min){left[id]=sum([left[id],-(min||amt)]);checks[id]--}
   if(amt<min||t.monthly){left[id]=0;checks[id]=0}
  }
 }
 return heading('Upcoming',btn('config','Pay estimate','link'))+box(events.sort(([a],[b])=>a.localeCompare(b)).map(([d,t,s,a])=>btn(a,'<span class="date">'+fmt(d,{month:'short'})+'<b>'+Number(d.slice(-2))+'</b></span><span class="info"><b>'+esc(t)+'</b><small>'+esc(s)+'</small></span>','row')).join(''))+'<p class="muted">Paydays are estimates. Enter average weekly pay to project beyond the next check. Holiday pay is excluded from projections. Only deposits you log change your progress.</p>'
}
function render(){
 syncCatalog()
 main.innerHTML='<header><div><small>'+fmt(today,{weekday:'long',month:'long',day:'numeric'})+'</small><h1>'+titles[tab]+'</h1></div>'+(tab==='offers'?btn('import',icon('plus',19)+' Add offers','control'):btn('config',icon('sliders',21)+'<span>Pay</span>','control'))+'</header>'+({today:home,money:cashView,calendar,tracker,offers:browse})[tab]()
 if(tab==='money'||!Object.keys(state.items).length&&tab==='today')main.insertAdjacentHTML('beforeend',devicePanel())
 $('nav').innerHTML=Object.entries(titles).map(([k,v],i)=>btn('tab:'+k,icon(['bolt','plan','walletLine','calendar','discover'][i],22)+v,k===tab?'current':'')).join('')
}
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',3600)}
const select=(label,name,choices,val)=>'<label>'+label+'<select name="'+name+'">'+Object.entries(choices).map(([k,v])=>'<option value="'+k+'" '+(String(val)===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'
function sheet(title,html,submit,label='Save changes'){
 form.onchange=null;form.onclick=null;form.oninput=null;form.innerHTML='<div class="heading"><h2>'+esc(title)+'</h2><button type="button" aria-label="Close" data-act="close">'+icon('x')+'</button></div>'+html+'<div class="error" role="alert"></div>'+(submit?'<button class="primary full">'+label+'</button>':'')
 form.onsubmit=e=>{e.preventDefault();if(!busy&&submit)submit(Object.fromEntries(new FormData(form)))}
 modal.setAttribute('aria-label',title);if(!modal.open)modal.showModal();modal.scrollTop=0
}
function config(){
 let route=Object.fromEntries(payroll().map(k=>[k,offers[k].bank]))
 sheet('Weekly pay','<p>Use one estimate for a full paycheck.</p>'+dollars('Average weekly take-home', 'avg',state.avg||'','placeholder="Unknown"')+(payroll().length?select('Next paycheck', 'route',route,focus()):'')+'<p>Leave the average blank until you know it. Enter the actual deposit once.</p><p>This updates your plan only. Payroll changes happen through your employer.</p>',v=>change(s=>{s.avg=+v.avg||0;s.route=v.route||''}))
}
function account(id){
 const o=offers[id],a=rec(id),selected=a.tier||0,old=st(id),available=['saved','prospect','pass'].includes(old),choices={...statusNames}
 if((expired(id)||o.archiveOnly)&&available)delete choices.applied
 const conflict=otherRoute(id)
 if(conflict&&available)for(const k of ['applied','open','waiting','deferred','paid'])delete choices[k]
 sheet(o.bank,'<p class="sub">'+esc(o.product)+(o.ends&&available?' · '+(expired(id)?'Expired ':o.fromFirst?'First deposit by ':'Open by ')+fmt(o.ends):'')+'</p>'+
 (o.tiers.length>1?select(id==='cap'?'Qualify with':'Reward tier','tier',Object.fromEntries(o.tiers.map((t,i)=>[i,t.label||money(t.bonus)+' bonus'])),id==='cap'&&available&&tab==='offers'&&filter==='free'?1:selected):'')+
 '<div id="details"></div>'+select('Status','status',choices,old)+
 '<div id="dates">'+field(o.dateLabel||'Opened on','date',a.date||'','date','max="'+today+'"')+'</div>'+
 '<div id="met">'+field(id==='hunt'?'Deposit requirement met on':'Requirements met on','met',a.met||'','date','max="'+today+'"')+'</div>'+
 '<div id="paid">'+dollars('Reward received','reward',prize(id))+field('Paid on','received',a.received||'','date','max="'+today+'"')+'</div>'+
 '<label>Notes<textarea name="note" rows="2" placeholder="Optional">'+esc(a.note)+'</textarea></label>'+
 '<details><summary>Eligibility and closing rules</summary>'+[o.enroll,...(o.eligibility||[]),o.closeNote,o.payoutNote].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>'+
 '<a target="_blank" rel="noopener noreferrer" href="'+esc(o.source)+'">Official terms '+icon('external',16)+'</a>',v=>{
 let status=v.status,err=form.querySelector('.error'),date=v.date||''
 if(status==='open'&&!date&&old!=='open')return err.textContent='Add the actual opening or enrollment date.'
 if(date&&o.ends&&date>o.ends&&status==='open'&&old!=='open')return err.textContent='This date is after the published offer ended.'
 if(status==='paid'&&old!=='paid'&&!v.received)return err.textContent='Enter the day you received the reward.'
 if(status==='paid'&&!(+v.reward>0))return err.textContent='Enter the actual reward.'
 if(status==='paid'&&date&&v.received&&v.received<date)return err.textContent='Payment precedes the opening date.'
 if(status==='waiting'&&date&&v.met&&v.met<date)return err.textContent='Completion precedes the opening date.'
 change(s=>{s.items[id]={...a,status,date,rewardSeq:status==='paid'?(old==='paid'?(a.rewardSeq||0):++s.books.seq):0,tier:+v.tier||0,note:v.note,met:v.met,received:status==='paid'?(v.received||(old==='paid'?'':today)):'',reward:+v.reward}
 if(status==='open'&&id==='chase'&&old!=='open')s.route='chase'
 })
 })
 function update(){
 let status=form.elements.status.value,idx=Number(form.elements.tier?.value||0),t=tier(id,idx)
 if(status==='waiting'&&old==='open'&&idx===selected&&!form.elements.met.value&&t.deposit&&!needsPay(id)&&!payProgress(id).missed&&!t.holdDays&&!t.transactions&&!t.spend&&!t.transfer){
  const posted=rawPay(id).filter(l=>!due(id)||l.date<=due(id))
  if(posted.length)form.elements.met.value=posted[posted.length-1].date
 }
 if(status==='paid'&&old!=='paid'&&!form.elements.received.value)form.elements.received.value=today;$('#paid').hidden=status!=='paid';$('#dates').hidden=!['open','waiting','deferred','paid'].includes(status);$('#met').hidden=status!=='waiting'
 const added=!!state.additions?.[id],fit=available?assessment(id,idx):null
 $('#details').innerHTML=(fit?'<div class="fitlabel">'+fitNames[fit.rank]+(added?'':' · '+esc(fit.rule))+'</div><p>'+esc(fit.reason)+'</p>':'')+'<h3>'+money(t.bonus)+' bonus</h3>'+netNote(t)+(added?importedInfo(o,t):'')+(added?'':id==='hunt'&&status==='waiting'?'<b>Deposits met · Awaiting payout</b><p>Keep open for 90 days and through payment. Add the opening date for a payout estimate.</p>':t.deposit?'<b>'+money(t.deposit)+' in deposits'+(t.days?' · '+t.days+' days':'')+'</b>':'')+(idx===selected&&old==='open'&&usesPayroll(t)?progress(id):'')+(added?(t.requirements.length?'<details><summary>Imported terms</summary><p>'+esc(t.requirements.join('\n'))+'</p></details>':''):(id==='hunt'&&status==='waiting'?[]:[t.requirements].flat()).map(r=>'<p>'+esc(r)+'</p>').join(''))+

 termsPreview(id,idx,status)+(o.alternative&&validOriginLink(o.alternative)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(o.alternative)+'">'+esc(o.alternativeLabel)+' '+icon('external',16)+'</a>':'')+(id==='chase'&&available?'<p class="caution">Approval and screening are unconfirmed. Verify the $400 offer before applying.</p>':'')+(o.code?'<p>Code · '+esc(o.code)+'</p>':'')
 }
 form.onchange=e=>{if(e.target.name==='tier'&&old==='open')form.elements.met.value='';if(e.target.name==='tier')form.elements.reward.value=old==='paid'&&form.elements.status.value==='paid'?prize(id):tier(id,+e.target.value).bonus;update()};update()
}
function act(action){
 if(busy)return
 let [a,id]=action.split(':')
 if(a==='tab'||a==='track'){if(id==='money'){activity='all';ledgerOpen=false}tab=a==='track'?'tracker':id;if(a==='track')view=id;history.replaceState(null,'','#'+tab);window.scrollTo(0,0);render();return}
 if(a==='import')return intake()
 if(a==='filter'){filter=id;render();return}
 if(a==='backup')return backup()
 if(a==='restore')return restore()
 if(a==='lock')return lockNow()
 moneyAction(a,id)
 if(a==='close')modal.close()
 if(a==='account')account(id)
 if(a==='config')config()
 if(a==='pay')logPay(id)
 if(a==='log')logPay(state.log[id].id,+id)
 if(a==='remove')sheet('Remove this paycheck?', '<p>'+money(state.log[id].amount)+' · '+fmt(state.log[id].date)+' · '+esc(offers[state.log[id].id].bank)+'</p>',()=>change(s=>s.log.splice(+id,1)),'Confirm removal')
 if(a==='retry')loadState()
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-act]');if(b)act(b.dataset.act)})
