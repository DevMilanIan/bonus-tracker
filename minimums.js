// A reserve never changes posted money. Treat deposit milestones separately from balances.
function reserve(id,{index,status=st(id),custom=books().reserves?.[id],skip=-1}={}){
 const o=offers[id],t=o?tier(id,index):null,paid=status==='paid'
 const outgoing=sum(books().moves.filter((m,i)=>m.id===id&&m.pending&&i!==skip).map(m=>m.amount))
 const plan=o?schedule(o,t):{}
 const unknown=!o||o.feeMonthly==null||!!(state.additions?.[id]&&(t.hold==null||t.hold&&!t.holdDays||o.feeMonthly&&!plan.window&&!plan.retain))
 const fee=o?.feeMonthly??0
 const holdPending=!!(plan.holdEnd&&(!rec(id).date||today<=plus(rec(id).date,plan.holdEnd)))
 const floor=paid?(holdPending?t.hold:0):Math.max(o?.positive?0.01:0,o?.initialReserve||0,t?.holdDays>0?t.hold:0)
 const baseline=o?.cushion??((unknown||floor>1)?0:10)
 const longWindow=!!((fee&&!o.waived&&plan.horizon)||plan.holdEnd),a=rec(id),anchor=books().anchors[id]
 const reconciled=paid&&anchor&&(a.received?anchor.date>a.received||(anchor.date===a.received&&anchor.seq>(a.rewardSeq||0)):anchor.seq>(a.rewardSeq||0))
 const needsBalance=!!(longWindow&&paid&&!reconciled)
 const guarding=longWindow&&!reconciled
 // Include a possible short first period. Never release a reserve simply as time passes.
 const count=!fee||o.waived?0:guarding?Math.max(0,Math.ceil(plan.horizon/30)+1-(o.feeFreeMonths||0)):1
 const suggested=sum([floor,baseline,fee*count])
 const cushion=custom?.cushion??baseline,periods=fee?(custom?.periods??count):0
 const fees=Math.round(periods*fee*100)/100,keep=sum([floor,cushion,fees])
 return {keep,suggested,guarding,needsBalance,known:!!custom||!unknown,unknown,share:o?.share||0,fee,periods,cushion,fees,floor,outgoing,paid,custom}
}
function room(balance,r){
 return balance===null||!r.known?null:sum([balance,-r.keep,-r.outgoing])
}
function feeLabel(id,r){
 if(id==='cuone')return '$6/mo · Waived under 25'
 if(id==='sofifriend')return 'Plus · $10/month until canceled'
 if(offers[id]?.feeMonthly==null)return 'Fee unverified'
 if(id==='wells')return money(r.fee)+' · Age waiver'
 if(id==='chase')return money(r.fee)+' · First 2 free'
 if(id==='citizens')return '$0 under 25'
 if(id==='affinity')return '$2 paper fee'
 if(id==='corner')return '$5 membership fee'
 return r.fee?money(r.fee)+' / month':'No monthly fee'
}
function feeRules(id,r){
 if(r.unknown)return [offers[id]?.feeNote,'Check fee, hold and payout terms before moving money. No reliable reserve estimate.'].filter(Boolean)
 switch(id){
 case 'hunt':return [
 'Charged at statement end or closing. A short first period and a partial final period can both count.',
 'To waive, deposit $1,000 per statement in eligible funds. Transfers from your other Huntington accounts don’t count.',
 'Other waivers include $5,000 in qualifying relationship balances (Perks uses its daily average) or Huntington Honors.',
 r.paid?'Recheck the current period before closing.':'Keep open 90 days and through payout, which can take 14 more days.']
 case 'chase':return [
 'At least the first two statement periods are free. After that, avoid each fee with one of the following.',
 '$500 in qualifying electronic deposits, $1,500 at the start of every day, a $5,000 average beginning balance including eligible linked balances, or a link to qualifying primary checking.',
 'Cash, checks, Zelle and wires don’t count toward the $500. The $1,000 bonus goal uses separate rules.']
 case 'wells':return [
 'Waived at ages 17–24 if you’re the primary owner. The age waiver ends at 25. Periods ending within 64 days of opening are also free.',
 'Other options per fee period include $500 in qualifying electronic deposits, a $1,500 minimum daily balance, $5,000 in eligible balances on the last business day, or qualifying military direct deposit through the military banking program.',
 'Fee periods run 25–35 days. Any charge posts on the last business day. The $25 opening deposit is your optional cushion now.']
 case 'key':return [
 'No minimum balance. The $10 opening deposit can serve as a cushion. Standard paper statements are free. Check images on paper cost $3 per statement.',
 r.paid?'Confirm closing terms with Key before withdrawing the last dollar.':'The $2,000 is a deposit target. Keep open through payout.',
 'An older schedule listed $25 for closing within 180 days. The newer summary omits it. Check your own disclosure before closing early.']
 case 'schwab':return [
 'No ongoing balance minimum. MoneyLink bank transfers cost $0. A full transfer of brokerage assets to another firm costs $50. Partial transfers are free.',
 r.paid?'Only count settled cash available for withdrawal.':'Allow $50 for the Starter Kit until the credit and order status are confirmed.']
 case 'citizens':return [offers[id].feeNote,r.paid?'Review pricing at 25.':'Keep both accounts active and positive through payment. The checking estimate excludes the separate savings balance.']
 default:return [offers[id].feeFreeMonths?'First '+offers[id].feeFreeMonths+' statement periods waived.':'',offers[id].feeNote||'Check your account disclosure for applicable fees.',id==='assoc'&&!r.paid?'Meet the selected average on days 31–90. The estimate keeps the target here through payout. Keep open for 12 months.':''].filter(Boolean)
 }
}
function ruleLabel(id,r){
 if(r.unknown)return 'Reserve needs review'
 if(id==='hunt'&&!r.paid)return 'No $500 balance hold'
 if(id==='assoc'&&r.floor)return money(r.floor)+' average · days 31–90'
 if(id==='citizens'&&!r.paid)return 'Positive checking and savings balances'
 if(id==='old'&&!r.paid)return 'Checking must stay above $0'
 if(id==='schwab'&&!r.paid)return '$50 initial funding'
 return r.floor?money(r.floor)+' balance target':'No ongoing bonus hold listed'
}
function sourceLinks(id){
 const o=offers[id];if(!o)return ''
 const link=(href,title)=>href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+title+icon('external',15)+'</a>':''
 return '<div class="rulelinks">'+link(o.feeSource,'Bank fees')+link(o.feeGuide,({hunt:'Billing rules',wells:'Fee periods',chase:'Waivers',schwab:'MoneyLink',key:'2020 schedule'})[id]||'Disclosure')+link(o.source,'Offer terms')+'</div>'
}
function reserveInfo(id,r){
 return '<div class="feeterms"><b>'+esc(ruleLabel(id,r))+'</b>'+(r.share?'<p>'+money(r.share)+' membership share in separate savings. Excluded from checking.</p>':'')+
 feeRules(id,r).map(line=>'<p>'+esc(line)+'</p>').join('')+'</div>'
}
function breakdown(id,r){
 if(!r.known)return ''
 const parts=[r.floor?money(r.floor)+' target':'',r.cushion?money(r.cushion)+' optional cushion':'',r.fees?r.periods+' × '+money(r.fee)+(r.periods===1?' possible fee':' possible fees'):''].filter(Boolean)
 const reason=r.custom?'Your estimate · Suggested '+money(r.suggested):id==='wells'?'Assumes primary owner under 25':r.guarding?(id==='chase'?'Through payout · After two free periods':'Through payout · Includes partial periods'):r.fees?'One potential charge':''
 return '<div class="feerule">'+(reason?'<small>'+esc(reason)+'</small>':'')+'<p>'+esc(parts.join(' + ')||'No extra cash reserved.')+'</p>'+(r.needsBalance?'<p class="caution">Refresh the balance after payout to account for any fees.</p>':r.guarding&&r.keep<r.suggested?'<p class="caution">Below the suggested reserve. Verify waived fees.</p>':'')+'</div>'
}
function feeSheet(){
 const accounts=knownAccounts().sort((a,b)=>reserve(b).fees-reserve(a).fees)
 sheet('Fee schedule','<p class="feesintro">Monthly rates and suggested reserves. Tap for waiver rules.</p>'+
 accounts.map(id=>{
 const r=reserve(id)
 return '<details class="feesitem"><summary>'+(offers[id]?mark(id):'')+'<span><b>'+esc(accountName(id))+'</b><small>'+esc(feeLabel(id,r))+'</small></span><strong>'+(r.known?'Keep '+money(r.keep):'Set amount')+'</strong></summary>'+
 '<div class="feebody">'+(offers[id]?'<small>'+esc(offers[id].product)+'</small>':'')+breakdown(id,r)+reserveInfo(id,r)+sourceLinks(id)+btn('reserve:'+id,'Adjust estimate','button full')+'</div></details>'
 }).join('')+'<p class="muted">Keep amounts are estimates. Actual statement dates and waivers come from your bank. Fees are not deducted automatically.</p>')
}
function reserveCard(id,balance){
 const r=reserve(id),extra=r.needsBalance?null:room(balance,r)
 return '<section class="reserve"><div class="reshead"><b>Balance guide</b>'+btn('reserve:'+id,'Adjust','link')+'</div>'+
 '<div class="resvalues"><div><small>Keep · estimate</small><b>'+(r.known?cash(r.keep):'Set amount')+'</b></div><div><small>'+(extra<0?'Short by':'Above reserve')+'</small><b class="'+(extra<0?'short':'')+'">'+(extra===null?'—':cash(Math.abs(extra)))+'</b></div></div>'+
 (r.outgoing?'<p>'+cash(r.outgoing)+' pending out, already excluded.</p>':'')+breakdown(id,r)+
 '<details><summary>'+esc(feeLabel(id,r))+' · Fee schedule</summary>'+reserveInfo(id,r)+sourceLinks(id)+'</details></section>'
}
function reserveSheet(id){
 const r=reserve(id),b=amountAt(id,entries())
 sheet(accountName(id)+' · Balance guide','<b>'+esc(feeLabel(id,r))+'</b>'+reserveInfo(id,r)+dollars('Personal cushion','cushion',r.cushion,'required')+
 (r.fee?field('Expected fees at '+cash(r.fee)+' each','periods',r.periods,'number','inputmode="numeric" min="0" max="24" step="1" required'):'')+
 '<div id="keepPreview" class="reserve"></div><p>'+(r.fee?'Count only future charges you expect to pay. Enter 0 if waived. ':'')+'Allow for any unlogged bills before moving cash.</p>'+
 (r.custom?btn('autoReserve:'+id,'Use suggested amounts','link'):'')+sourceLinks(id),v=>change(s=>{
 s.books.reserves??={}
 s.books.reserves[id]={cushion:+v.cushion,periods:+v.periods||0}
 }),'Save estimate')
 function update(){
 const v=Object.fromEntries(new FormData(form)),preview=reserve(id,{custom:{cushion:+v.cushion||0,periods:+v.periods||0}})
 const extra=room(b,preview)
 $('#keepPreview').textContent='Keep '+cash(preview.keep)+(extra===null?'':extra<0?' · Short '+cash(-extra):' · '+cash(extra)+' above reserve')+(preview.guarding&&preview.keep<preview.suggested?' · Below '+money(preview.suggested)+' suggested':'')
 }
 form.oninput=update;update()
}
function reserveRow(id,b){
 const r=reserve(id),extra=room(b,r)
 if(!r.known)return 'Set a reserve'
 if(r.needsBalance)return 'Paid · Refresh balance to check fees'
 if(extra<0)return 'Short '+cash(-extra)+' of reserve'
 if(r.guarding&&r.keep<r.suggested)return 'Custom '+money(r.keep)+' · Suggested '+money(r.suggested)
 if(extra===null)return 'Keep '+money(r.keep)+' est.'
 if(!extra&&r.outgoing)return cash(r.outgoing)+' pending out'
 return 'Keep '+money(r.keep)+' est. · '+cash(extra)+' above'
}
function termsPreview(id,index,status){
 const r=reserve(id,{index,status})
 if(!r.known)return '<details class="offerfloor"><summary>Review minimums and fees</summary>'+reserveInfo(id,r)+sourceLinks(id)+'</details>'
 return '<details class="offerfloor"><summary>'+esc(feeLabel(id,r))+' · Keep '+money(r.keep)+' est.'+(r.share?' + '+money(r.share)+' share':'')+'</summary>'+reserveInfo(id,r)+
 '<p>'+money(r.cushion)+' cushion · '+money(r.fees)+' estimated bank fees. Adjust in Money after opening.</p>'+sourceLinks(id)+'</details>'
}
function movementEstimate(id,amount,skip){
 const b=amountAt(id,entries()),r=reserve(id,{skip}),above=room(b,r)
 if(above===null)return 'Confirm your balance and any holds before moving money.'
 if(r.needsBalance)return 'Update the balance after payout before moving cash.'
 const after=sum([above,-Number(amount||0)])
 return after<0?'Below estimated reserve by '+cash(-after)+'.':cash(after)+' above the '+money(r.keep)+' reserve after this transfer.'
}
