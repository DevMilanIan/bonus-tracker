let offers={},ids=[]
function syncCatalog(){
 offers={...catalog,...state.enrolled,...state.additions}
 ids=[...new Set([...['key','chase','hunt','schwab','wells'],...Object.keys(offers)])].filter(id=>offers[id])
}
function schedule(o,t){
 const wait=t.waitDays??o.waitDays??0,delay=t.payoutDays??(t.payAt==null?o.payoutDays:null),at=t.payAt??(t.payoutDays==null?o.payAt:null)
 const start=t.holdStart??o.holdStart??1,holdEnd=t.holdDays?start-1+t.holdDays:0
 const retain=t.retainDays??o.retainDays??0
 const qualify=Math.max(t.days||0,wait,holdEnd)
 const window=at??(delay!=null&&qualify?qualify+delay:0)
 return {wait,delay,at,start,holdEnd,retain,window,horizon:Math.max(window,retain,qualify)}
}
function rawPay(id){
 const a=rec(id)
 return state.log.filter(l=>l.qualifies!==false&&l.id===id&&(!a.date||l.date>=a.date)&&l.date<=today).sort((x,y)=>x.date.localeCompare(y.date))
}
const monthEnd=(d,n)=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)+n,0,12)).toISOString().slice(0,10)
function due(id){
 const a=rec(id),t=tier(id),o=offers[id]
 if(o.fromFirst){
  const first=rawPay(id).find(l=>l.amount>=1)
  return first&&(!o.ends||first.date<=o.ends)?plus(first.date,t.days-1):o.ends||''
 }
 if(a.date&&o.monthEnd)return monthEnd(a.date,o.monthEnd)
 if(t.monthly&&a.date){
  const first=rawPay(id).find(l=>l.amount>=t.deposit/t.depositCount&&l.date<=plus(a.date,t.days))
  if(first)return monthEnd(first.date,t.depositCount-1)
 }
 return a.date&&t.days?plus(a.date,t.days):''
}
function payProgress(id){
 const t=tier(id),goal=t.deposit||0,end=due(id),min=goal/(t.depositCount||1)
 let logs=rawPay(id).filter(l=>!end||l.date<=end)
 let amount=0,nextMonth='',missed=false
 if(t.depositKind==='single')amount=Math.max(0,...logs.map(l=>l.amount))
 else if(t.depositKind==='each'){
  logs=logs.filter(l=>l.amount>=min)
  if(t.monthly&&logs.length){
   const first=logs[0].date,months=new Set(logs.map(l=>l.date.slice(0,7)))
   let n=1
   while(n<t.depositCount&&months.has(monthEnd(first,n).slice(0,7)))n++
   logs=logs.slice(0,n)
   if(n<t.depositCount){nextMonth=monthEnd(first,n);missed=nextMonth<today}
  }
  amount=sum(logs.map(()=>min))
 }else amount=sum(logs.map(l=>l.amount))
 const count=Math.max(0,(t.depositCount||0)-logs.length)
 return {amount,count,nextMonth,missed,remaining:Math.max(0,sum([goal,-amount]))}
}
const paidIn=id=>payProgress(id).amount,gap=id=>payProgress(id).remaining
const usesPayroll=t=>t.deposit>0||t.depositKind==='count'
function needsPay(id){
 const p=payProgress(id)
 return usesPayroll(tier(id))&&(p.remaining>0||p.count>0)&&!p.missed
}
function canRoute(id,date=today){
 const p=payProgress(id)
 return needsPay(id)&&(!due(id)||date<=due(id))&&(!p.nextMonth||date.slice(0,7)===p.nextMonth.slice(0,7))
}
function payLeft(id){
 const p=payProgress(id),t=tier(id)
 if(p.missed)return 'Missed a monthly deposit · Review tier'
 if(!p.remaining&&p.count)return p.count+' more qualifying '+(p.count===1?'deposit':'deposits')
 if(t.depositKind==='single')return 'One '+money(t.deposit)+' paycheck needed'
 if(p.nextMonth)return 'Next deposit in '+fmt(p.nextMonth,{month:'long'})
 return money(p.remaining)+' left'
}
function payoutDate(id){
 const a=rec(id),o=offers[id],s=schedule(o,tier(id))
 if(s.at!=null)return a.date?plus(a.date,s.at):''
 if(s.delay==null||!a.met)return ''
 const days=Math.max(s.wait,s.holdEnd)
 if(days&&!a.date)return ''
 const waitEnd=days?plus(a.date,days):''
 return plus(waitEnd>a.met?waitEnd:a.met,s.delay)
}
function timeline(id,put){
 const a=rec(id),o=offers[id],t=tier(id),s=schedule(o,t),status=st(id)
 if(!['waiting','deferred','open','paid'].includes(status))return
 const add=(d,what,bank=false)=>{if(d)put(d,o.bank,what,(bank?'bank:':'account:')+id)}
 if(a.date){
  if(t.cycles&&status!=='paid'){
   for(let m=0;m<t.cycles;m++){
    const end=monthEnd(a.date,m)
    if(end>=today&&status==='open')add(end,'Month '+(m+1)+' of '+t.cycles+' · '+money(t.transfer)+' in deposits and '+t.transactions+' purchases settled by 7 p.m. ET')
   }
   add(plus(monthEnd(a.date,t.cycles-1),1),'Check reward on the first business day · Confirm qualifying months')
  }
  if(id==='sofifriend'&&plus(a.date,21)>=today)add(plus(a.date,21),'Check Plus renewal · Cancel before the next bill')
  if(t.depositKind==='count'&&s.wait&&status!=='paid')add(plus(a.date,s.wait),'Review reward window and redemption')
  if(t.holdDays&&(status!=='paid'||plus(a.date,s.holdEnd)>=today)){
   const start=plus(a.date,s.start-1)
   if(start>=today)add(start,'Start balance target · '+money(t.hold))
   add(plus(a.date,s.holdEnd),'Check hold and release terms · '+money(t.hold))
  }
  if(s.retain&&plus(a.date,s.retain)>=today)add(plus(a.date,s.retain),'Review retention terms · Wait for payment')
  if(o.reviewDay&&plus(a.date,o.reviewDay)>=today)add(plus(a.date,o.reviewDay),'Day '+o.reviewDay+' · Review closing terms after payout',true)
 }
 if(status==='open'&&s.at!=null&&a.date)add(plus(a.date,s.at),'Payout review if qualified')
 if(status==='waiting'){
  if(s.wait&&!a.date&&a.met)add(plus(a.met,s.wait+(s.delay||0)),'Review payout · Opening date unconfirmed')
  else add(payoutDate(id),'Check payout and reconcile fees')
 }
 if(status==='open'&&t.monthly&&payProgress(id).nextMonth)add(payProgress(id).nextMonth,'Monthly qualifying deposit due')
}
function obligations(o,t){
 const a=[]
 if(t.depositKind==='count')a.push(t.depositCount+' qualifying direct deposit'+(t.depositCount===1?'':'s'))
 if(t.deposit)a.push(t.depositKind==='each'?t.depositCount+' deposits of '+money(t.deposit/t.depositCount)+' each':t.depositKind==='single'?'One '+money(t.deposit)+' direct deposit':money(t.deposit)+' payroll'+(t.depositCount>1?' over at least '+t.depositCount+' deposits':''))
 if(t.depositKind==='review')a.push('Confirm payroll rule')
 if(t.transfer)a.push(money(t.transfer)+' funding')
 if(t.transactions)a.push(t.transactions+' purchases')
 if(t.spend)a.push(money(t.spend)+' spend')
 if(t.hold)a.push(money(t.hold)+' balance'+(t.holdDays?' for '+t.holdDays+' days':' · Confirm duration'))
 return (a.join(' · ')||'Review requirements')+(t.days&&(!t.hold||t.days!==t.holdDays||t.deposit)?' · '+t.days+' days':'')
}
function historyFor(o){
 const clean=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'')
 return ids.some(id=>offers[id]!==o&&clean(offers[id].bank)===clean(o.bank)&&!['prospect','saved','pass'].includes(st(id)))
}
