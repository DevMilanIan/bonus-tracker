// Personal priorities. Bank eligibility and screening stay independent of the score.
function otherRoute(id){
 const alt=({sofifriend:'sofi',sofi:'sofifriend'})[id]
 return alt&&['applied','open','waiting','deferred','paid'].includes(st(alt))?alt:null
}
function noPayroll(id){
 const t=tier(id)
 return id==='cap'||!usesPayroll(t)&&(t.depositKind==='none'||['community','gw'].includes(id))
}
function netNote(t){
 return t.requiredCost?'<p class="netnote">'+money(sum([t.bonus,-t.requiredCost]))+' before tax after '+money(t.requiredCost)+' in required costs</p>':''
}
function assessment(id,index=rec(id).tier||0){
 const o=offers[id],t=o.tiers[index],pay=state.avg||0,cost=t.deposit||0
 const until=o.ends?Math.round((dt(o.ends)-dt(today))/86400000):Infinity
 const checks=pay&&cost?Math.max(t.depositCount||1,Math.ceil(cost/pay)):0
 const reserved=payroll().filter(k=>k!==id)
 const busy=reserved.length>0
 const single=t.depositKind==='single'||t.depositKind==='each',min=single?cost/(t.depositCount||1):0
 const payrollSummary=single?(t.depositCount>1?t.depositCount+' checks of '+money(min)+'+':'One '+money(cost)+'+ paycheck'):money(cost)+' in payroll'+(t.days?' in '+t.days+' days':'')
 const names=reserved.map(k=>accountName(k)).join(' and ')
 const slots=pay?reserved.reduce((n,k)=>n+Math.max(payProgress(k).count,Math.ceil(gap(k)/pay)),0):0
 const outOfReach=pay&&cost&&(min>pay||checks+slots>Math.floor((Math.max(0,Number.isFinite(until)?until:0)+(id==='sofi'?25:(t.days||90)))/7))
 let rank=1,rule=payrollSummary,reason=busy?'Keep payroll at '+names+'.':pay?'About '+checks+' full '+(checks===1?'check':'checks')+' at your average.':'Wait for your new take-home pay.'
 let weight=0
 if(o.condition){
  rule=t.summary||obligations(o,t)
  rank=historyFor(o)?2:1
  reason=(rank===2?'Check prior account history. ':'')+o.condition
 }else if(id==='msgcu26'){
  rank=1;rule=['$25 checking deposit within 10 days','$25 funding + 10 debit purchases of $10+','$5 membership share'][index]
  reason='Friend referral required before joining. Stay a member for at least 60 days.'
 }else if(id==='schwab'){
  rank=1;rule='$50 in outside funds within 30 days';reason='New clients only. Stock orders are automatic. Review the cancellation window.'
 }else if(id==='aaacu'){rank=1;rule='No payroll · $5 share';reason='Reward locked for 7 months. Confirm membership and screening.'}else if(id==='fifththird'){rank=1;rule='Confirm the current offer code';reason='Previously $500 in payroll within 90 days. Verify the amount and deadline.'+(busy?' Payroll already committed.':'')}else if(state.additions?.[id]||o.checked){
  const r=reserve(id,{index}),seen=historyFor(o)
  rule=obligations(o,t)
  const risky=schedule(o,t).window===0||!r.known||t.depositKind==='review'||seen||!o.ends||!t.days
  rank=seen||outOfReach||r.fees>=t.bonus?2:risky||cost&&(busy||!pay)||r.floor?1:0
  reason=seen?'Prior activity at this bank. Verify returning customer rules.':outOfReach?'Check the deposit amount and time window.':risky?'Check missing terms before opening.':(cost&&busy?'Payroll already committed. ':'')+(r.fees?money(r.fees)+' possible fees. ':'')+'Confirm eligibility.'
 }else if(id==='community'){
  rank=0;weight=1000;rule='20 debit purchases in 60 days'
  reason='Use NEWPARTNER or a member referral for Basic Checking. Check screening first.'
 }else if(id==='gw'){
  rank=0;weight=850;rule='6 debit purchases, 5 courses and e-statements'
  reason='Verify Michigan access and screening before paying $8 in dues.'
 }else if(id==='affinity'){
  rank=2;rule=t.bonus===350?'$500 by external transfer in one month':'Open checking · $10 to fund'
  reason='ChexSystems review confirmed. Online access to the branch offer is unclear.'
 }else if(id==='cap'){
  rank=2;rule=t.summary||'One $250+ direct deposit or autopay'
  reason='Manual payments may not qualify. Confirm membership before the $20 fee.'
 }else if(id==='corner'){
  rank=1;rule='$250 in eligible deposits in 90 days'
  reason='Only if expecting a tax refund or investment deposit. Check the $5 monthly fee.'
 }else if(id==='citi'){
  rank=2;rule='At least 2 credits totaling $3,000'
  reason='Recheck eligibility and fee waiver before moving that much cash.'
 }else if(id==='assoc'){
  rank=2;rule='$500 payroll + '+money(t.hold)+' average balance'
  reason='Keep that average on days 31–90 and keep the account open a year.'
 }else if(id==='psecu'){
  rank=2;reason='Two separate $500+ checks required. Reported ChexSystems screening.'
 }else if(id==='old'){
  rank=2;rule='3+ payroll deposits totaling '+money(cost)
  reason='High payroll commitment with a limited window.'
 }else if(!cost){
  rank=2;rule=o.product;reason='Review your history and confirm eligibility.'
 }else{
  rank=busy||!pay?1:0
  if(id==='sofi'){rule=money(cost)+' in payroll over 25 days';if(busy||cost>=5000){rank=2;reason='The first deposit starts a short qualification window.'}}
  if(id==='bofa'&&busy){rank=2;reason='More payroll than the current plan can spare.'}
  if(outOfReach){rank=2;reason=min>pay?'Exceeds your '+money(pay)+' average check.':'Unlikely to fit at '+money(pay)+' per week with your current commitments.'}
  if(id==='citizens'&&busy&&!pay)reason='Needs one $500+ check. Your new rate is unknown and payroll is committed.'
  if(id==='pnc'&&!busy)reason+=' Confirm the offer for your ZIP.'
 }
 if(/inaccessible|change/i.test(monitor.flags?.[id])){rank=Math.max(rank,1);reason='Recheck official terms. '+reason}
 if(id==='sofi'&&!expired(id)){rank=Math.max(rank,1);reason='SoFi lists different deadlines. Confirm the date on your enrollment page before routing pay.'}
 if(otherRoute(id)){rank=2;reason='Already tracking '+offers[otherRoute(id)].product+'. Review that entry first to avoid counting one account twice.'}
 if(expired(id)||o.archiveOnly){rank=3;reason=o.archiveOnly?'Archived offer. Check current terms before applying.':'Opening window closed.'}
 const score=weight+(t.bonus-(t.requiredCost||0)-reserve(id,{index}).fees)/Math.max(1,checks||Math.ceil(cost/500))+(until<=7?30:0)+(st(id)==='saved'?15:0)
 return {id,rank,rule,reason,score,until}
}
const fitNames=['Worth checking','Only if it fits','Pass for now','Expired']
function offerCard(a){
 const {id,rank,rule,reason}=a,o=offers[id],date=o.ends?(rank===3?'Ended ':o.fromFirst?'First deposit by ':'Open by ')+fmt(o.ends,{month:'short',day:'numeric',...(dt(o.ends).getUTCFullYear()>dt(today).getUTCFullYear()?{year:'numeric'}:{})}):'No listed deadline'
 const t=tier(id),amount=money(prize(id)),tiers=o.tiers.length
 const alert=/inaccessible|change/i.test(monitor.flags?.[id])?'Verify terms':rank!==3&&a.until<=7?(a.until===0?'Ends today':a.until===1?'Ends tomorrow':a.until+' days left'):''
 const detail=t.requiredCost?money(sum([t.bonus,-t.requiredCost]))+' net est.':id==='cuone'?'in points':id==='cap'?'2 routes':tiers>1?tiers+' tiers':''
 return btn('account:'+id,'<span class="offerhead">'+mark(id)+'<span class="info"><b>'+esc(o.bank)+'</b>'+(state.additions?.[id]||o.condition||id==='sofi'?'<small>'+esc(o.product)+'</small>':'')+'<small>'+esc(date)+(alert?' · <span class="attention">'+esc(alert)+'</span>':'')+'</small></span><strong>'+amount+(detail?'<small>'+esc(detail)+'</small>':'')+'</strong></span><b class="need">'+esc(rule)+'</b><span class="why">'+esc(reason)+'</span>','offerrow fit'+rank)
}
function browse(){
 const list=group('saved','prospect').filter(k=>(!offers[k].archiveOnly||st(k)==='saved')&&(filter!=='free'||noPayroll(k))&&(filter==='expired'?expired(k)||offers[k].archiveOnly:!expired(k)&&!offers[k].archiveOnly&&(filter!=='saved'||st(k)==='saved'))).map(k=>assessment(k,k==='cap'&&filter==='free'?1:undefined)).sort((a,b)=>a.rank-b.rank||b.score-a.score||a.until-b.until)
 const active=payroll().sort((a,b)=>a===focus()?-1:b===focus()?1:0)
 const intro=filter==='free'?'Transfers, debit purchases and membership offers. Check costs and holds before opening.':active.length?'Payroll plan · '+active.map(k=>accountName(k)).join(', then ')+'. Prioritize offers without payroll.':'Ranked by required pay, timing, fees and screening risk.'
 const sections=fitNames.map((name,i)=>{
 const rows=list.filter(x=>x.rank===i)
 if(!rows.length)return ''
 const cards=rows.map(offerCard).join('')
 return i===2&&filter==='top'?'<details class="later"><summary>'+name+' · '+rows.length+'</summary>'+cards+'</details>':'<section class="ranked">'+heading(name,'<small>'+rows.length+'</small>')+cards+'</section>'
 }).join('')
 return '<div class="offerfilters">'+tabs({top:'For you',free:'No payroll',saved:'Saved',expired:'Expired'},filter,'filter')+'</div>'+(['top','free'].includes(filter)?'<p class="intro">'+esc(intro)+(filter==='top'&&monitor.checked?'<br><small>Last automated scan · '+fmt(monitor.checked)+'</small>':'')+'</p>':'')+(sections||empty(({free:'You’ve reviewed all offers without payroll.',saved:'Open an offer and choose Saved to keep it here.',expired:'No expired offers.'})[filter]||'No new offers to review.'))
}
