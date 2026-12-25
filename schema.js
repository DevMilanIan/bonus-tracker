// Same checks at the preview and persistence boundaries. Only offer facts are imported.
function validOriginLink(v){
 try{const u=new URL(v);return typeof v==='string'&&v.length<1500&&u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.')&&!/[<>"\s]/.test(v)}catch{return false}
}
function offerIssue(o){
 const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
 const str=(x,n=1000)=>typeof x==='string'&&x.trim().length&&x.length<=n
 const amount=x=>Number.isFinite(x)&&x>=0&&x<=1000000&&Math.abs(Math.round(100*x)-100*x)<.00001
 const days=x=>Number.isInteger(x)&&x>=0&&x<=3660
 const date=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
 if(!record(o)||!str(o.bank,80)||!str(o.product,110))return 'Include a bank and product name.'
 if(!validOriginLink(o.source)||o.feeSource!=null&&!validOriginLink(o.feeSource))return 'Use an HTTPS link to the official terms.'
 if(o.alternative!=null&&(!validOriginLink(o.alternative)||!str(o.alternativeLabel,70)))return 'Check the alternative offer link and label.'
 if(o.ends!=null&&!date(o.ends))return 'Use a valid end date, YYYY-MM-DD.'
 if(!['feeMonthly','cushion','share','initialReserve'].every(k=>o[k]==null||amount(o[k])))return 'Check fee and balance amounts.'
 if(!['payoutDays','payAt','retainDays','waitDays','feeFreeMonths','reviewDay','holdStart','monthEnd'].every(k=>o[k]==null||days(o[k])))return 'Check the payout or retention period.'
 if(o.payoutDays!=null&&o.payAt!=null)return 'Choose one payout timing rule.'
 if(!['fromFirst','positive','waived'].every(k=>o[k]==null||typeof o[k]==='boolean'))return 'Check the waiver or balance rule.'
 if(!['feeNote','payoutNote','closeNote','enroll','code','dateLabel'].every(k=>o[k]==null||str(o[k])))return 'Keep each note under 1,000 characters.'
 if(!Array.isArray(o.tiers)||!o.tiers.length||o.tiers.length>12)return 'Include 1–12 reward tiers.'
 for(const t of o.tiers){
  if(!record(t)||!amount(t.bonus)||t.bonus<50)return 'Each bonus must be at least $50.'
  if(!['deposit','hold','transfer','spend'].every(k=>t[k]==null||amount(t[k]))||!['days','depositCount','transactions','holdDays','holdStart','payoutDays','payAt','waitDays','retainDays'].every(k=>t[k]==null||days(t[k])))return 'Check tier amounts and time limits.'
  if(!['total','single','each','count','none','review'].includes(t.depositKind)||!!t.deposit!==['total','single','each'].includes(t.depositKind)||t.depositKind==='count'&&!t.depositCount)return 'Check the deposit type and total.'
  if(t.requiredCost!=null&&(!amount(t.requiredCost)||t.bonus-t.requiredCost<50))return 'Check the reward after required costs.'
  if(t.cycles!=null&&(!Number.isInteger(t.cycles)||t.cycles<1||t.cycles>12||!t.transactions||!t.transfer))return 'Check monthly funding and activity.'
  if(t.deposit&&(!t.depositCount||t.depositKind==='single'&&t.depositCount!==1||t.depositKind==='each'&&Math.round(100*t.deposit)%t.depositCount!==0))return 'Check the number and size of deposits.'
  if(t.payAt!=null&&t.payoutDays!=null)return 'Choose one payout timing rule per tier.'
  if(t.holdDays&&!t.hold)return 'Add the balance required for this hold.'
  if(!Array.isArray(t.requirements)||t.requirements.length>20||!t.requirements.every(l=>str(l,8000)))return 'Include short text for each requirement.'
 }
 return ''
}
function validAdditions(s){
 if(s.additions===undefined)return true
 const all=s.additions
 return !!all&&typeof all==='object'&&!Array.isArray(all)&&Object.keys(all).length<=250&&JSON.stringify(all).length<=180000&&Object.entries(all).every(([key,o])=>{
 const i=s.items?.[key]?.tier??0
 return /^usr[a-f0-9]{32}$/.test(key)&&!offerIssue(o)&&Number.isInteger(i)&&i>=0&&i<o.tiers.length
 })
}

function validBooks(b){
 if(b===undefined)return true
 const ref=x=>typeof x==='string'&&/^[a-z][a-z0-9]*$/i.test(x)
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))
 const cents=x=>Number.isFinite(x)&&Math.abs(x)<=1e8&&Math.abs(x*100-Math.round(x*100))<0.00001
 const seq=x=>Number.isSafeInteger(x)&&x>=0&&x<=b.seq
 return b&&Number.isSafeInteger(b.seq)&&b.seq>=0&&b.anchors&&b.other&&Array.isArray(b.moves)
 && (b.reserves===undefined||(b.reserves&&!Array.isArray(b.reserves)&&typeof b.reserves==='object'&&Object.entries(b.reserves).every(([k,v])=>ref(k)&&v&&cents(v.cushion)&&v.cushion>=0&&Number.isInteger(v.periods)&&v.periods>=0&&v.periods<=24)))
 && Object.entries(b.other).every(([k,v])=>/^extra[0-9]+$/.test(k)&&typeof v==='string'&&v.length<=40)
 && Object.entries(b.anchors).every(([k,v])=>ref(k)&&v&&date(v.date)&&cents(v.amount)&&seq(v.seq))
 && b.moves.every(m=>m&&['transfer','in','out'].includes(m.kind)&&ref(m.id)&&cents(m.amount)&&m.amount>0
 && (m.pending==null||m.pending===false||(m.pending===true&&m.kind==='transfer'&&m.date===''))
 && (m.date===''||date(m.date))&&seq(m.seq??0)&&typeof m.note==='string'&&m.note.length<=70
 && (m.kind==='transfer'?ref(m.to)&&m.id!==m.to:!m.to))
}
function accountStateValid(s){
 return s?.v===2 && validAdditions(s) && validBooks(s.books) && s.items && typeof s.items==='object' && !Array.isArray(s.items) && Array.isArray(s.log) &&
 s.log.every(x=>Number.isFinite(x.amount)&&x.amount>0&&typeof x.id==='string'&&typeof x.date==='string') &&
 Object.values(s.items).every(x=>typeof x?.status==='string') && !/"(?:__proto__|prototype|constructor)"\s*:/.test(JSON.stringify(s))
}
