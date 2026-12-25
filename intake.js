// Paste bank terms locally, or import normalized offers in a single batch.
const pickFacts=(obj,keys)=>Object.fromEntries(keys.split(' ').filter(k=>obj[k]!=null&&obj[k]!=='').map(k=>[k,obj[k]]))
function normalizeOffer(x){
 const o=pickFacts(x,'bank product source feeSource feeMonthly feeFreeMonths ends feeNote payoutNote closeNote code enroll dateLabel share positive fromFirst monthEnd cushion holdStart waitDays retainDays payoutDays payAt reviewDay initialReserve')
 o.tiers=(x.tiers??[x]).map(raw=>{
  const t=pickFacts(raw,'bonus deposit depositCount depositKind days transfer transactions spend hold holdDays holdStart payoutDays payAt waitDays retainDays requirements')
  t.deposit??=0;t.depositCount??=t.deposit?1:0
  t.depositKind??=t.deposit?'total':'review'
  t.requirements??=[]
  return t
 })
 const err=offerIssue(o);if(err)throw Error(err)
 return o
}
function extractTerms(raw){
 const lines=raw.trim().split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 const text=lines.join(' ').replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/\s+/g,' ')
 const val=(r,s=text)=>{const m=s.match(r);return m?Number(m[1]):undefined}
 const source=text.match(/https:\/\/[^\s<>"']+/i)?.[0].replace(/[.,;)]+$/,'')
 const facts=raw.replace(/(\d),(?=\d{3}\b)/g,'$1').split(/\n+|(?<=[.!?])\s+/).map(x=>x.trim())
 const bonus=val(/(?:earn|get|bonus(?: of)?|reward(?: of)?)\s*:?\s*\$([\d.]+)\b/i)??val(/\$(\d+(?:\.\d+)?)\s+(?:cash |checking |welcome |bank )?(?:bonus|reward)/i)??val(/receive (?:a )?\$(\d+(?:\.\d+)?) (?:cash |checking )?bonus/i)
 const payroll=facts.find(l=>/direct deposits?|payroll/i.test(l)&&!/waiv|monthly fee|avoid|not required|no direct deposit/i.test(l))||''
 const deposit=val(/(?:direct deposits?|payroll)[^$]{0,42}\$(\d+(?:\.\d+)?)/i,payroll)??val(/\$(\d+(?:\.\d+)?)\s*(?:in |qualifying |of |or more in )*(?:direct deposits?|payroll)/i,payroll)
 const count=val(/(?<![\d$])(\d+) (?:qualifying |recurring )*direct deposits?/i,payroll)??(/\btwo\b/i.test(payroll)?2:/\bthree\b/i.test(payroll)?3:1)
 const each=count>1&&/\beach\b/i.test(payroll)
 const noPay=/no (?:qualifying )?(?:payroll|direct deposit)s? (?:is |are )?(?:required|needed)|direct deposit is not required/i.test(text)
 const days=val(/(?:within|first|in)\s+(\d+)\s+(?:calendar )?days/i,payroll)||val(/within (\d+) (?:calendar )?days (?:of|after) (?:account )?opening/i)
 const holdLine=facts.find(l=>/\b(?:maintain|keep|hold)\b.*(?:balance|\$)/i.test(l)&&!/waiv|fee|avoid/i.test(l))||''
 const hold=val(/\$(\d+(?:\.\d+)?)/,holdLine)??(/no (?:minimum )?balance (?:hold|requirement|required)|no minimum balance\b|no hold required/i.test(text)?0:undefined)
 const feeNote=facts.filter(l=>/monthly (?:maintenance |service )?fee|waive the fee|avoid the fee/i.test(l)).join(' ')||undefined
 const feeMonthly=val(/\$(\d+(?:\.\d+)?) monthly (?:maintenance |service )?fee/i)??val(/monthly (?:maintenance |service )?fee (?:of |is )?\$(\d+(?:\.\d+)?)/i)??(/\bno monthly (?:maintenance |service )?fee/i.test(text)?0:undefined)
 const payoutLine=facts.find(l=>/(?:paid|credited|pay |issued|receive your bonus).*within \d+ (?:calendar )?days/i.test(l))||''
 const when=val(/within (\d+) (?:calendar )?days/i,payoutLine)
 const afterOpening=/(?:of|after) (?:account )?opening/i.test(payoutLine)
 const ends=text.match(/(?:open by|expires(?: on)?|ends(?: on)?|apply by|through)[: ]+(20\d\d-\d\d-\d\d|\d{1,2}\/\d{1,2}\/20\d\d|[A-Za-z]{3,9} \d{1,2},? 20\d\d)/i)?.[1]
 const bank=lines[0]?.replace(/^(?:bank|institution):\s*/i,'').split(/ [·|—] /)[0]||''
 const product=lines[0]?.split(/ [·|—] /)[1]||lines[1]?.replace(/^(?:product|account):\s*/i,'')
 return {bank:bank.length<81&&!/[$/]/.test(bank)?bank:'',product:product&&product.length<=110&&!/[$/]/.test(product)?product:'',source,
 ends:ends&&Number.isFinite(Date.parse(ends))?new Date(ends).toISOString().slice(0,10):null,
 feeMonthly,feeNote:feeNote?.slice(0,950),feeFreeMonths:val(/first (\d+) statement periods (?:are )?(?:free|waived)/i),
 waitDays:val(/(?:keep|remain|stay)[^.!?]{0,35}\bopen (?:for )?(?:at least )?(\d+) days/i),
 payoutDays:afterOpening?undefined:when,payAt:afterOpening?when:undefined,
 bonus,deposit:deposit?deposit*(each?count:1):0,depositCount:deposit?count:0,
 depositKind:deposit?(each?'each':/\b(?:one|single|a single)\b/i.test(payroll)?'single':'total'):noPay?'none':'review',
 days,hold,holdDays:val(/for (?:at least )?(\d+) days/i,holdLine),transactions:val(/(\d+) (?:qualifying )?debit (?:card )?purchases/i),requirements:[raw.trim()]}
}
function timingText(o,t){
 const s=schedule(o,t)
 return [s.wait?'Keep open '+s.wait+' days':'',s.at!=null?'Payout review on day '+s.at:s.delay!=null?'Payout within '+s.delay+' days of meeting terms':'Payout timing unconfirmed',s.retain?'Retain '+s.retain+' days':''].filter(Boolean).join(' · ')
}
function importedInfo(o,t){
 return '<div class="importfact"><b>'+esc(obligations(o,t))+'</b><p>'+esc(timingText(o,t))+'</p>'+(historyFor(o)?'<p class="caution">Prior bank activity. Check repeat bonus eligibility.</p>':'')+'</div>'
}
function intake(value=''){
 sheet('Add offers','<p>Paste public terms with the bank, account and official link. Put each reward tier on its own line.</p>'+
 '<label>Offer terms<textarea required maxlength="160000" rows="6" name="raw" placeholder="Bank name · Checking account&#10;https://…&#10;Paste the public terms here.">'+esc(value)+'</textarea></label>'+
 '<label class="filepick">Or load a text or JSON file<input type="file" accept=".txt,.json,text/plain,application/json" name="upload"></label>'+
 '<p class="muted">Leave out private codes and account numbers. A link alone won’t load the terms.</p><details><summary>Import a batch</summary><p>Paste a JSON list or choose a file. Each offer needs a bank, product, source link and bonus. Use a tiers list for multiple rewards. Unknown fees or holds stay flagged.</p></details>',v=>{
 const raw=v.raw.trim()
 try{
 if(/^[\[{]/.test(raw)){
  const block=JSON.parse(raw),rows=Array.isArray(block)?block:block.offers??(block.bank?[block]:Object.values(block))
  if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error('Load 1–100 offers at once.')
  confirmIntake(rows.map((x,i)=>{try{return normalizeOffer(x)}catch(e){throw Error('Offer '+(i+1)+' · '+e.message)}}),raw)
 }else{
  if(!raw||raw.length>8000)throw Error('Use up to 8,000 characters of public terms for one offer.')
  if(/^[^\s]+:\/\/\S+$/.test(raw))throw Error('Include the offer text with the link.')
  const tierLine=/^(?:earn|get|receive)\s+\$[\d,.]+\b.*(?:payroll|direct deposit)/i
  const lines=raw.split(/\r?\n/).map(x=>x.trim()),tierLines=lines.filter(x=>tierLine.test(x))
  if(tierLines.length>1){
   const shared=lines.filter(x=>!tierLine.test(x)).join('\n')
   const tiers=tierLines.map(line=>extractTerms(shared+'\n'+line))
   if(tiers.every(t=>t.bonus&&t.deposit)&&new Set(tiers.map(t=>t.bonus)).size===tiers.length){
    confirmIntake([normalizeOffer({...extractTerms(shared),tiers:tiers.sort((a,b)=>a.bonus-b.bonus)})],raw)
    return
   }
  }
  const draft=extractTerms(raw)
  let offer
  try{offer=normalizeOffer(draft)}catch{return reviewText(draft,raw)}
  confirmIntake([offer],raw,draft)
 }
 }catch(err){form.querySelector('.error').textContent=err instanceof SyntaxError?'Check the JSON format. No offers were added.':err.message}
 },'Review offers')
 const area=form.elements.raw
 form.elements.upload.onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  area.value=''
  try{if(f.size>160000)throw Error();area.value=await f.text();form.querySelector('.error').textContent=''}
  catch{form.querySelector('.error').textContent='Use a readable file under 160 KB.'}
 }
}
function reviewText(o,raw){
 const num=(label,k)=>field(label,k,o[k]??'','number','min="0" max="3660" step="1"')
 const amt=(label,k)=>dollars(label,k,o[k]??'')
 sheet('Check the terms','<p>These are suggestions. Blank means unknown. Enter 0 only when the terms confirm it.</p>'+
 field('Bank','bank',o.bank,'text','maxlength="80" required')+field('Account','product',o.product,'text','maxlength="110" required')+
 field('Official link','source',o.source||'','url','required')+
 '<div class="factgrid">'+amt('Bonus','bonus')+field('Open by','ends',o.ends||'','date')+'</div>'+
 select('Payroll rule','depositKind',{review:'Needs review',none:'No payroll required',total:'Combined deposits',single:'One deposit',each:'Equal minimum per deposit'},o.depositKind)+
 '<div class="factgrid">'+amt('Payroll total','deposit')+num('Deposit count','depositCount')+num('Qualify in days','days')+num('Debit purchases','transactions')+amt('Monthly fee','feeMonthly')+num('Free statements','feeFreeMonths')+amt('Balance hold','hold')+num('Hold days','holdDays')+num('Keep open days','waitDays')+num('Payout days',o.payAt!=null?'payAt':'payoutDays')+'</div>'+
 '<p>'+(o.payAt!=null?'Payout measured from opening.':'Payout measured from completing the terms.')+'</p><details><summary>Original text</summary><p>'+esc(raw)+'</p></details>'+
 btn('backtext','Back to text','link'),v=>{
  const values=Object.fromEntries(Object.entries(v).filter(([k,x])=>x!=='').map(([k,x])=>[k,['bank','product','ends','source','depositKind'].includes(k)?x.trim():+x]))
  if(!['each','total','single'].includes(values.depositKind)){values.deposit=0;values.depositCount=0}
  else if(!values.depositCount)values.depositCount=1
  try{confirmIntake([normalizeOffer({...values,feeNote:o.feeNote,requirements:[raw]})],raw,values)}
  catch(e){form.querySelector('.error').textContent=e.message}
 },'Preview')
 form.querySelector('[data-act="backtext"]').onclick=()=>intake(raw)
}
function confirmIntake(batch,raw,draft=null){
 const key=o=>JSON.stringify([o.bank.trim().toLowerCase(),o.product.trim().toLowerCase(),o.ends||'',o.tiers.map(t=>t.bonus).sort()])
 const seen=new Set(Object.values(offers).map(key)),fresh=[]
 for(const o of batch){
  if(seen.has(key(o)))continue
  seen.add(key(o))
  fresh.push(o)
 }
 const skipped=batch.length-fresh.length
 const cards=fresh.map(o=>'<section class="importfact"><b>'+esc(o.bank)+' · '+esc(o.product)+'</b><p>'+esc(o.ends?(o.ends<today?'Expired ':'Ends ')+fmt(o.ends,{month:'short',day:'numeric',year:'numeric'}):'Deadline unknown')+' · '+(o.feeMonthly==null?'Fee unverified':money(o.feeMonthly)+' monthly')+'</p>'+
 o.tiers.map(t=>'<strong>'+money(t.bonus)+'</strong> · '+esc(obligations(o,t))+'<p>'+esc(timingText(o,t))+'</p>'+(t.hold==null?'<small>Balance hold unconfirmed</small>':'')+(t.depositKind==='review'?'<small>Payroll rule unconfirmed</small>':'')+(t.requirements.length?'<details><summary>Source text</summary><p>'+esc(t.requirements.join(' '))+'</p></details>':'')).join('')+
 (o.feeFreeMonths?'<p>'+o.feeFreeMonths+' free statement periods</p>':'')+
 (historyFor(o)?'<p class="caution">Existing bank history · Check eligibility.</p>':'')+
 '<a target="_blank" rel="noopener noreferrer" href="'+esc(o.source)+'">'+esc(new URL(o.source).hostname)+'</a></section>').join('')
 sheet('Review offers','<p>'+fresh.length+' new'+(skipped?' · '+skipped+(skipped===1?' duplicate skipped':' duplicates skipped'):'')+'. Check the details against the source before adding.</p>'+cards+(draft?btn('correctimport','Check fields','link'):'')+btn('editimport','Back to import','link'),fresh.length?()=>{
 const additions={...state.additions}
 for(const o of fresh)additions['usr'+crypto.randomUUID().replaceAll('-','')]=o
 if(!validAdditions({...state,additions}))return form.querySelector('.error').textContent='Offer library full. Try a smaller batch.'
 filter=fresh.every(o=>o.ends&&o.ends<today)?'expired':'top'
 change(s=>{s.additions=additions})
 }:null,'Add '+fresh.length+(fresh.length===1?' offer':' offers'))
 if(draft)form.querySelector('[data-act="correctimport"]').onclick=()=>reviewText(draft,raw)
 form.querySelector('[data-act="editimport"]').onclick=()=>intake(raw)
}
