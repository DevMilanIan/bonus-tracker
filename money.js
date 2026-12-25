// Account balances are snapshots plus subsequent posted entries. Income is counted at source.
const books=()=>state.books
const accountName=id=>state.additions?.[id]&&ids.some(k=>k!==id&&offers[k].bank===offers[id].bank)?offers[id].bank+' · '+offers[id].product:offers[id]?.bank||books().other[id]||'Other'
const cash=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'})
const knownAccounts=()=>[...new Set([...group('open','waiting','paid','deferred'),...Object.keys(books().other),...Object.keys(books().anchors),...state.log.map(x=>x.id),...books().moves.flatMap(x=>[x.id,x.to]).filter(Boolean)])]
const byName=ids=>Object.fromEntries(ids.map(id=>[id,accountName(id)]))
const kinds={transfer:'Transfer',out:'Spending or fee',in:'Other deposit'}
let activity='all',ledgerOpen=false
function entries(){
 return [...state.log.map((x,i)=>({...x,kind:'pay',action:'log:'+i})),...group('paid').map(id=>({kind:'bonus',id,amount:prize(id),date:rec(id).received||'',seq:rec(id).rewardSeq||0,action:'account:'+id})),...books().moves.map((x,i)=>({...x,action:'movement:'+i})).filter(x=>!x.pending)].sort((a,b)=>b.date.localeCompare(a.date)||(b.seq||0)-(a.seq||0))
}
const delta=(x,id)=>x.to===id?x.amount:x.id!==id?0:['transfer','out'].includes(x.kind)?-x.amount:x.amount
function amountAt(id,rows){
 const a=books().anchors[id]
 if(!a&&id!=='key')return null
 return sum([a?.amount||0,...rows.filter(x=>!a||x.date>a.date||(x.date===a.date&&(x.seq||0)>a.seq)).map(x=>delta(x,id))])
}
function income(rows,kind,id){return sum(rows.filter(x=>x.kind===kind&&(!id||id===x.id)).map(x=>x.amount))}
function incomeView(rows,id){
 return '<div class="income">'+[['pay','Logged pay','bank'],['bonus','Paid bonuses','gift']].map(([k,title,art])=>'<div><small>'+icon(art,18)+title+'</small><b>'+(k==='pay'&&!rows.some(x=>x.kind==='pay'&&(!id||x.id===id))?'—':cash(income(rows,k,id)))+'</b></div>').join('')+'</div>'
}
function historyList(rows,id){
 return rows.map(x=>{
 let path=accountName(x.id)+(x.to?' to '+accountName(x.to):'')
 let title=({pay:'Paycheck',bonus:'Bonus paid',...kinds})[x.kind]
 let balance=id?delta(x,id):x.kind==='out'?-x.amount:x.amount
 let type=x.kind==='transfer'&&!id?'neutral':balance<0?'out':x.kind
 const date=x.date?fmt(x.date):'Date unknown'
 return btn(x.action,'<span class="txn '+type+'">'+icon(({pay:'plan',bonus:'gift',transfer:'refresh',in:'plus',out:'minus'})[x.kind],18)+'</span><span class="info"><b>'+esc(x.note||title)+'</b><small>'+esc(date+' · '+path)+'</small></span><strong class="'+type+'">'+(type==='neutral'||balance<0?'':'+')+cash(balance)+'</strong>','row entry')
 }).join('')||empty('No entries yet.')
}
function pendingTransfers(id){
 return books().moves.map((m,i)=>{
  if(!m.pending||id&&m.id!==id&&m.to!==id)return ''
  const route=esc(accountName(m.id)+' to '+accountName(m.to))
  return '<div class="intransit">'+btn('movement:'+i,'<small>'+icon('clock',16)+' Pending transfer</small><b>'+cash(m.amount)+'</b><span>'+route+'</span>','routeinfo')+btn('received:'+i,'Received','settle')+'</div>'
 }).join('')
}
function cashView(){
 const rows=entries(),accounts=knownAccounts(),tracked=accounts.filter(id=>amountAt(id,rows)!==null),amount=sum(tracked.map(id=>amountAt(id,rows)))
 const sorted=[...tracked,...accounts.filter(id=>!tracked.includes(id))].sort((a,b)=>income(rows,'pay',b)-income(rows,'pay',a))
 const subset=rows.filter(x=>activity==='all'||x.kind===activity||activity==='other'&&['in','out'].includes(x.kind))
 return '<div class="funds"><div><section class="moneyhero"><div class="kicker">'+icon('wallet',22)+' TRACKED BALANCES</div><div class="big">'+(tracked.length?cash(amount):'—')+'</div><p>'+tracked.length+' of '+accounts.length+' balances tracked manually</p>'+
 '<div class="quick">'+btn('pay',icon('plus',18)+' Paycheck','primary')+btn('move:transfer',icon('refresh',16)+' Transfer','button')+btn('move:out','Other','button')+'</div></section>'+pendingTransfers()+
 heading('Income received',btn('showpay','All paychecks','link'))+incomeView(rows)+
 heading('Accounts','<div class="feeactions">'+btn('fees','Fee schedule','link')+btn('addbank',icon('plus',17)+' Add','link')+'</div>')+box(sorted.map(id=>{
 const b=amountAt(id,rows),a=books().anchors[id],checks=rows.filter(x=>x.id===id&&x.kind==='pay').length
 return btn('bank:'+id,(offers[id]?mark(id):'<span class="brand" style="--ink:#b996ff">'+esc(accountName(id)[0])+'</span>')+'<span class="info"><b>'+esc(accountName(id))+'</b><small>'+esc(checks?cash(income(rows,'pay',id))+' pay · '+checks+(checks===1?' check':' checks'):a?'Updated '+fmt(a.date):'No checks logged')+'</small><small class="keepnote">'+esc(reserveRow(id,b))+'</small></span>'+(b===null?'<span class="link">Set balance</span>':'<strong>'+cash(b)+'</strong>'),'row bankrow')
 }).join(''))+'</div><div>'+heading('Activity')+tabs({all:'All',pay:'Pay',bonus:'Bonus',transfer:'Transfers',other:'Other'},activity,'activity')+box(historyList(ledgerOpen?subset:subset.slice(0,10)))+(subset.length>10?btn('morecash',ledgerOpen?'Show less':'Show all entries','link'):'')+'<p class="muted">Income shows logged pay and paid rewards, even after you spend or move them. Unset balances stay out of the total.</p></div></div>'
}
function bankSheet(id){
 const rows=entries().filter(x=>x.id===id||x.to===id),balance=amountAt(id,rows),a=books().anchors[id]
 const info=balance===null?'Enter the current balance from your bank to include this account.':(a?'Balance entered '+fmt(a.date)+' plus later activity.':'Based on the opening transfer and logged activity.')
 sheet(accountName(id),'<div class="bankamount">'+(balance===null?'Balance unknown':cash(balance))+'</div><p>'+info+'</p>'+btn('balance:'+id,balance===null?'Set balance':'Update balance','primary full')+pendingTransfers(id)+reserveCard(id,balance)+incomeView(rows,id)+'<div class="quick">'+btn('pay:'+id,'Paycheck','button')+btn('from:'+id,'Transfer','button')+btn('spend:'+id,'Other','button')+'</div>'+heading('Activity')+historyList(rows,id)+(offers[id]?btn('account:'+id,'Bonus details','link'):btn('rename:'+id,'Edit account','link')))
}
function addBank(id){
 const existing=!!id,used=existing&&(books().moves.some(t=>t.pending&&(t.id===id||t.to===id))||entries().some(x=>x.id===id||x.to===id)||books().anchors[id])
 sheet(existing?'Edit account':'Add account',field('Account nickname','name',books().other[id]||'','text','required maxlength="40" placeholder="My checking"')+(existing?'':field('Current balance (optional)','amount','','number','step=".01" inputmode="decimal" min="-1000000" max="100000000"'))+'<p>Use a nickname only. No account numbers needed.</p>'+(existing&&!used?btn('dropbank:'+id,'Remove empty account','danger'):''),v=>{
 const name=v.name.trim()
 if(!name||knownAccounts().some(k=>k!==id&&accountName(k).toLowerCase()===name.toLowerCase()))return form.querySelector('.error').textContent='Choose a unique nickname.'
 change(s=>{let b=s.books,k=id||'extra'+(++b.seq);b.other[k]=name;if(!existing&&v.amount!=='')b.anchors[k]={amount:+v.amount,date:today,seq:++b.seq}})
 })
}
function balanceSheet(id){
 const a=books().anchors[id]
 sheet(accountName(id),(books().moves.some(m=>m.pending&&(m.id===id||m.to===id))?'<p class="caution">Pending transfer. If it has arrived, mark it received before updating either balance.</p>':'')+field('Current balance','amount',reserve(id).needsBalance?'':amountAt(id,entries())??'','number','step=".01" inputmode="decimal" min="-1000000" max="100000000" required')+'<p>Use today’s bank balance after logging recent activity. This replaces the current estimate and includes everything entered so far. Later entries update it automatically.</p><p>Pay and bonus totals stay the same.</p>'+(a?btn('clearbalance:'+id,'Remove balance entry','danger'):''),v=>change(s=>{s.books.anchors[id]={date:today,amount:+v.amount,seq:++s.books.seq}}),'Confirm balance')
}
function moveSheet(kind,id,i){
 const old=books().moves[i],accounts=knownAccounts(),from=old?.id||id||accounts[0],list=byName(accounts)
 sheet(old?'Edit activity':'Log activity',select('Type','kind',kinds,old?.kind||kind)+select('Account','id',list,from)+'<div id="destination">'+select('To account','to',list,old?.to||accounts.find(k=>k!==from))+'</div>'+dollars('Amount','amount',old?.amount??'','required placeholder="0.00"')+'<label class="qualify" id="pendingChoice"><input type="checkbox" name="pending" '+(old?.pending?'checked':'')+'> Pending transfer</label><div id="postedDate">'+field('Posted on','date',old&&!old.pending?old.date:today,'date','max="'+today+'" '+(old&&!old.date&&!old.pending?'':'required'))+'</div>'+field('Note (optional)','note',old?.note||'','text','maxlength="70"')+'<p id="movehint"></p><p class="caution" id="moveguide"></p>'+(old?btn('dropmove:'+i,'Remove entry','danger'):''),v=>{
 const err=form.querySelector('.error'),to=v.kind==='transfer'?v.to:''
 if(to===v.id||v.kind==='transfer'&&!to)return err.textContent='Choose two different accounts.'
 if(+v.amount<=0)return err.textContent='Enter a positive amount.'
 const pending=!!(to&&v.pending),date=pending?'':v.date
 if(books().moves.some((x,j)=>j!==i&&x.id===v.id&&x.date===date&&x.kind===v.kind&&x.amount===+v.amount&&(x.to||'')===to&&(x.note||'')===v.note.trim()))return err.textContent='Already logged. Add a distinct note for a separate transaction.'
 change(s=>{s.books.moves[old?i:s.books.moves.length]={kind:v.kind,id:v.id,to,amount:+v.amount,date,pending,note:v.note.trim(),seq:old&&!old.pending?(old.seq||0):++s.books.seq}})
 },old?'Save changes':'Log activity')
 function update(){
 const moving=form.elements.kind.value==='transfer'
 $('#destination').hidden=!moving
 $('#pendingChoice').hidden=!moving
 const pending=moving&&form.elements.pending.checked
 $('#postedDate').hidden=pending
 form.elements.date.disabled=pending
 if(moving&&form.elements.id.value===form.elements.to.value)form.elements.to.value=accounts.find(k=>k!==form.elements.id.value)||''
 $('#movehint').textContent=pending?'Balances stay unchanged until you mark it received.':moving?'Record once for both accounts. Unset balances stay out of the total. Income is unchanged.':'For paychecks use Paycheck. Record paid rewards in Tracker.'
 }
 function guide(){
  $('#moveguide').textContent=form.elements.kind.value==='transfer'&&(!old||old.pending)?movementEstimate(form.elements.id.value,form.elements.amount.value,i):''
 }
 form.oninput=guide;form.onchange=e=>{if(e.target.name!=='to')update();guide()};update();guide()
}
function moneyAction(a,id){
 if(a==='fees')feeSheet()
 if(a==='reserve')reserveSheet(id)
 if(a==='autoReserve')change(s=>delete s.books.reserves[id])
 if(a==='received'&&books().moves[id]?.pending){
  change(s=>{const entry=s.books.moves[id];entry.pending=false;entry.date=day(new Date);entry.seq=++s.books.seq})
  return
 }
 if(a==='showpay'){activity='pay';ledgerOpen=true;render();document.querySelector('.funds .segments').scrollIntoView({block:'start'})}
 if(a==='activity'){activity=id;ledgerOpen=false;render()}
 if(a==='morecash'){ledgerOpen=!ledgerOpen;render()}
 if(a==='move')moveSheet(id)
 if(a==='movement')moveSheet(null,null,+id)
 if(a==='from'||a==='spend')moveSheet(a==='from'?'transfer':'out',id)
 if(a==='addbank'||a==='rename')addBank(id)
 if(a==='bank')bankSheet(id)
 if(a==='balance')balanceSheet(id)
 if(a==='dropbank')change(s=>delete s.books.other[id])
 if(a==='clearbalance')sheet('Remove balance?', '<p>Keep all logged activity and remove this manual balance.</p>',()=>change(s=>delete s.books.anchors[id]),'Remove balance')
 if(a==='dropmove')sheet('Remove activity?', '<p>This removes the entry from all affected accounts. Confirmed balance snapshots stay unchanged.</p>',()=>change(s=>s.books.moves.splice(+id,1)),'Remove entry')
}
function logPay(id,i){
 const log=state.log[i],options=knownAccounts()
 if(!options.includes(id))id=focus()||options[0]
 sheet(log?'Edit paycheck':'Log paycheck',select('Bank that received the check','id',byName(options),id)+
 dollars('Full take-home pay','amount',log?.amount??'','required placeholder="0.00"')+
 field('Posted on','date',log?.date||today,'date','required max="'+today+'"')+
 '<label class="qualify"><input type="checkbox" name="eligible" '+(log?.qualifies===false?'':'checked')+'> Counts toward payroll requirement</label><p id="payhint"></p>'+
 (log?btn('remove:'+i,'Remove paycheck','danger'):''),v=>{
 const err=form.querySelector('.error'),amount=+v.amount
 if(amount<=0)return err.textContent='Enter a positive amount.'
 if(state.log.some((l,j)=>j!==i&&l.id===v.id&&l.amount===amount&&l.date===v.date))return err.textContent='This paycheck is already logged.'
 change(s=>{s.log[log?i:s.log.length]={id:v.id,date:v.date,amount,qualifies:qualifies()&&!!v.eligible,seq:log?(log.seq||0):++s.books.seq}})
 },log?'Save paycheck':'Log paycheck')
 function qualifies(){const k=form.elements.id.value,d=form.elements.date.value
 return !!offers[k]&&usesPayroll(tier(k))&&(!rec(k).date||d>=rec(k).date)&&(!due(k)||d<=due(k))}
 function refresh(){
 const k=form.elements.id.value,ok=qualifies()
 form.querySelector('.qualify').hidden=!ok
 const a=books().anchors[k]
 const included=a&&(a.date>form.elements.date.value||a.date===form.elements.date.value&&log&&(log.seq||0)<=a.seq)
 $('#payhint').textContent=(ok&&form.elements.eligible.checked?'One entry updates your pay history and bonus progress.':'Pay history only. This check won’t count toward the bonus.')+(included?' Your later balance already covers this date.':'')
 }
 form.onchange=refresh;refresh()
}
