// Lead research runs before the catalog is read. Nothing here enrolls the user
// or writes offers. Publisher estimates and page matches always need review.
import https from 'node:https'
import { lookup } from 'node:dns/promises'

const board = 'https://getbonusboard.com/'
const doc = 'https://www.doctorofcredit.com/'
const sources = [
  ...Object.entries({
    'low-deposit-sign-up-bonuses':'Small deposits',
    'free-stock-sign-up-bonuses':'Free stock',
    'best-brokerage-account-bonuses':'Brokerage',
    'no-direct-deposit-bonuses':'No payroll',
    'bank-checking-bonuses':'Checking',
    'savings-account-bonuses':'Savings'
  }).map(([path, channel])=>[channel,board+path+'/',directory]),
  ['Brokerage','https://bonusfolio.com/guides/best-brokerage-bonuses/',directory],
  ['Small deposits','https://bonusfolio.com/guides/low-minimum-deposit-bonuses/',directory],
  ['Brokerage','https://savingsandbonuses.com/guides/best-brokerage-sign-up-bonuses',directory],
  ['Bank deposits','https://referralfacts.com/data/bank-account-bonuses.json',bankList],
  ['Bank news',doc+'category/bank-account-bonuses/feed/',news],
  ['Bank news',doc+'tag/bank-bonus/feed/',news],
  ...['fintech','sofi','cash-app','venmo','paypal'].map(tag=>['Fintech',doc+'tag/'+tag+'/feed/',news]),
  ['Fintech','https://www.sofi.com/terms-of-use/',programs],
  ['Fintech','https://www.moneylion.com/legal/referrals-terms-and-conditions',programs]
]
const clean = html => html.replace(/<!--[\s\S]*?-->/g,' ')
  .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
  .replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ')
  .replace(/&#(?:36|x24);/gi,'$').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const dollars = str => [...String(str).matchAll(/\$\s*(\d[\d,]*(?:\.\d+)?)([kKmM])?\b/g)]
  .map(m=>Number(m[1].replaceAll(',',''))*({k:1000,m:1e6}[m[2]?.toLowerCase()]||1)).filter(Number.isFinite)
const amount = n => Number.isFinite(n)&&n>=0&&n<=1e8 ? n : undefined
function canonical(raw){
  try{
    const u = new URL(raw)
    if(u.protocol!=='https:'||u.port||u.username||u.password||u.href.length>640||
      !/^(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,18}$/.test(u.hostname)||
      !/^\/[A-Za-z0-9/_.~%-]*$/.test(u.pathname))return
    // Discard affiliate ids, referral codes, fragments and tracking parameters.
    return u.origin+u.pathname.replace(/\/$/,'')
  }catch{return}
}
const risk = s=>[
  [/random|lottery|sweepstakes|drawing|chance to|spin (?:the |a )?wheel/i,'variable'],
  [/referr|invite|friend|targeted|ymmv/i,'restricted'],
  [/rollover|ira\b|\bmatch\b|crypto|trading coupon|retirement|premium|subscription|revenue|miles|hold \d+/i,'conditions'],
  [/tiered|up to|\$\d[\d,]*\s*[-–]/i,'check tiers']
].filter(([re])=>re.test(s)).map(([,label])=>label)
function directory(html,source){
  const rows=[]
  for(const [row] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)){
    const cells=[...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>clean(m[1]))
    const link=[...row.matchAll(/<a\b[^>]*href=["'](https:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
      .find(m=>/^(?:view offer|official terms|terms)\b/i.test(clean(m[2])))
    if(!link||cells.length<3)continue
    const td=label=>clean(row.match(new RegExp('<td[^>]*data-label=["\\x27]'+label+'["\\x27][^>]*>([\\s\\S]*?)</td>','i'))?.[1]||'')
    const onBoard=source.startsWith(board)
    const rewardCell=row.match(/<td[^>]*data-label="(?:Max bonus|Bonus)"[^>]*>([\s\S]*?)<\/td>/i)?.[1]||''
    const maxCell=clean(rewardCell.match(/<b class="pb-amt">([^<]+)<\/b>/i)?.[1]||'')
    const reward=onBoard?maxCell||clean(rewardCell).split(/Top tier|\(|\btiered\b/i)[0]:cells[1].split('(')[0]
    const atMinimum=dollars(clean(rewardCell).match(/At the [^:]{1,32} minimum:\s*(\$[\d,]+)/i)?.[1])[0]
    const min=row.match(/data-min="(-?\d+)"/)?.[1]
    const funding=amount(min!=null?Number(min):dollars(onBoard?td('Min deposit'):source.includes('bonusfolio.com')?cells[2]:'')[0])
    const ends=td('(?:Ends|Expires)')||cells.find(s=>/^20\d\d-\d\d-\d\d$/.test(s))
    // A sentence can mention a large qualifying deposit alongside a small reward.
    // Only use multiple prices when the field itself is a range or tier list.
    const prices=dollars(reward)
    const number=amount(/^\s*(?:up to )?[\d.,\s$–—/+-]+$/i.test(reward)?Math.max(...prices):prices[0])
    const text=clean(row)
    if(/business checking|business savings|crypto exchange|bitcoin|casino/i.test(text)||/data-type="crypto"/i.test(row))continue
    const flags=risk(text+' '+link[1])
    if(/\b(?:qualifying|receive|payroll|recurring) direct deposits?\b/i.test(text))flags.push('payroll')
    rows.push({url:link[1],listedMax:number,listedFunding:funding||undefined,atMinimum,flags,
      deadline:ends&&/^(?:\w+ \d+, 20\d\d|20\d\d-\d\d-\d\d)$/.test(ends)?ends:undefined})
  }
  return rows
}
function bankList(text){
  const rows=JSON.parse(text).offers
  if(!Array.isArray(rows))throw Error('No offers')
  return rows.filter(o=>o.offer_status==='active'&&(o.isNationwide===true||o.states?.includes('MI'))&&
    !/business|commercial|credit card|\bmiles\b/i.test([o.bank,o.title,o.category,o.requirementSummary].join(' ')))
    .map(o=>({url:o.directOfferUrl,listedMax:amount(o.bonusAmount),
      flags:risk(o.title+' '+o.requirementSummary).concat(o.directDepositRequired==='Yes'?['payroll']:[]),
      deadline:o.expiration,listedFunding:amount(o.minDepositOrDD)||undefined}))
}
function news(xml,source,day){
  const items=[...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
  if(!items.length)throw Error('No feed items')
  const rows=[]
  for(const [,item] of items){
    const url=item.match(/<link>\s*(https:\/\/www\.doctorofcredit\.com\/[a-z0-9-]+\/)\s*<\/link>/i)?.[1]
    const date=Date.parse(item.match(/<pubDate>([^<]+)<\/pubDate>/i)?.[1])
    const title=clean((item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/<!\[CDATA\[|\]\]>/g,''))
    if(!url||!Number.isFinite(date)||date>Date.now()||date<Date.parse(day)-90*86400000)continue
    if(/expired|business|credit-card|casino|gambling|mortgage|revenue/i.test(title+' '+url)||
       !/bonus|offer|promotion|free.stock|sign.up|new.user|deposit|cash.back|reward/i.test(title+' '+url))continue
    const prices=dollars(title)
    if(prices.length&&Math.max(...prices)<50)continue
    rows.push({url,published:new Date(date).toISOString().slice(0,10),flags:risk(title)})
  }
  return rows
}
// Broad official program pages can describe several offers at once. Never
// attribute a referrer's or an older campaign's dollar amount to the recipient.
function programs(html,source){
  const text=clean(html)
  if(!/referral program|refer a friend|referral bonus/i.test(text)||!/\$[0-9]/.test(text))throw Error('Missing program terms')
  return [{url:source,flags:['restricted','check recipient terms']}]
}

// Only public editorial table links can trigger a follow-up request. No login,
// URL parameters, cookies, redirects, private IPs or unbounded response sizes.
async function publicPage(url){
  const u=new URL(url)
  if(!/\.(com|org|net|bank|investments|finance|us|co)$/.test(u.hostname)||u.pathname==='/')return
  const {address}=await lookup(u.hostname,{family:4})
  const [a,b]=address.split('.').map(Number)
  if([0,10,127].includes(a)||a>=224||a===100&&b>=64&&b<=127||a===169&&b===254||
    a===172&&b>=16&&b<=31||a===192&&[0,88,168].includes(b)||a===198&&[18,19,51].includes(b)||a===203&&b===0)return
  return new Promise((resolve,reject)=>{
    const request=https.get(u,{agent:false,family:4,lookup:(_host,_opts,cb)=>cb(null,address,4),
      signal:AbortSignal.timeout(9000),headers:{'User-Agent':'BankBonusSourceWatch/2.0'}},res=>{
      if(res.statusCode!==200||!res.headers['content-type']?.includes('text/html')){res.destroy();return resolve()}
      const data=[]
      let size=0
      res.on('error',reject)
      res.on('data',part=>{size+=part.length;if(size>3500000)res.destroy(Error('Too large'));else data.push(part)})
      res.on('end',()=>resolve(clean(Buffer.concat(data).toString())))
    })
    request.on('error',reject)
  })
}
function signals(text){
  if(!text||text.length<350||/verify you are human|access denied|just a moment\.\.\./i.test(text))return
  const funding=text.match(/\b(?:fund (?:your|the|a new) account|make (?:an? )?(?:initial |qualifying )?deposit|deposit (?:at least|a minimum of))[^.$]{0,42}\$([\d,]+)\b[^.$]{0,35}within (\d{1,3}) (?:calendar )?days\b/i)
  const cash=text.match(/\$([\d,]+)\s+(?:cash (?:bonus|reward)|in (?:bonus cash|fractional shares|free stock))\b/i)
  return {page:'Read',...funding&&{fundingHint:amount(Number(funding[1].replaceAll(',',''))),daysHint:Number(funding[2])},
    ...cash&&{rewardHint:amount(Number(cash[1].replaceAll(',','')))}}
}

async function pool(list,count,fn){
  let i=0
  await Promise.all(Array.from({length:count},async()=>{while(i<list.length){const n=i++;await fn(list[n],n)}}))
}
export async function discover(download,day){
  const scans=[],found=new Map(),targets=new Set()
  // Limit each publisher to one concurrent request.
  const hosts=Map.groupBy(sources,s=>new URL(s[1]).host)
  await pool([...hosts.values()],4,async group=>{
    for(const [channel,source,parse] of group){
      let rows
      try{rows=parse((await download(source)).toString(),source,day)}catch{}
      scans.push({channel,source,status:!rows?'Unavailable':rows.length?'Read':'No matches',rows:rows?.length||0})
      for(const row of rows||[]){
        const url=canonical(row.url)
        if(!url||row.listedMax<50||Date.parse(row.deadline)<Date.parse(day))continue
        if(parse===directory&&!url.startsWith(board)&&!url.startsWith(doc))targets.add(url)
        const lead=found.get(url)||{url,channels:[],sources:[],flags:[],status:'Unverified'}
        for(const [field,values] of [['channels',[channel]],['sources',[source]],['flags',row.flags]]){
          lead[field]=[...new Set([...lead[field],...values])].sort()
        }
        if(row.published)lead.published=row.published
        if(row.atMinimum!=null)lead.atMinimum=row.atMinimum
        if(row.listedFunding!=null)lead.listedFunding=Math.min(lead.listedFunding??Infinity,row.listedFunding)
        if(row.listedMax!=null)lead.listedMax=Math.max(lead.listedMax||0,row.listedMax)
        found.set(url,lead)
      }
    }
  })
  const leads=[...found.values()].sort((a,b)=>a.url.localeCompare(b.url))
  const shortlist=leads.filter(l=>targets.has(l.url)&&(l.listedFunding<=500||
    (!l.listedFunding&&(l.channels.includes('No payroll')||l.channels.includes('Free stock')))))
    .sort((a,b)=>(a.listedFunding??501)-(b.listedFunding??501)).slice(0,20)
  await pool(shortlist,3,async lead=>{
    try{Object.assign(lead,signals(await publicPage(lead.url)))}catch{}
    lead.page??='Needs review'
  })
  for(const l of leads){
    const funding=l.fundingHint??l.listedFunding
    const risk=l.atMinimum<50||l.flags.some(f=>['variable','conditions','restricted','payroll'].includes(f))
    l.priority=risk?'Conditional':l.rewardHint>=50&&l.fundingHint<=500&&l.rewardHint===l.listedMax?'Review first':
      funding<=500?'Small deposit':funding>500?'Higher funding':'Review terms'
  }
  const order=['Review first','Small deposit','Review terms','Conditional','Higher funding']
  leads.sort((a,b)=>order.indexOf(a.priority)-order.indexOf(b.priority))
  scans.sort((a,b)=>a.source.localeCompare(b.source))
  return {scans,leads,attribution:'Bank data from ReferralFacts.com (https://referralfacts.com/bank-account-churning-bonuses/). See source URLs for other publishers.'}
}

export function markExisting(leads,offers){
  const known=new Set(Object.values(offers).map(o=>canonical(o.source)).filter(Boolean))
  return leads.map(l=>known.has(l.url)?{...l,listed:true}:l)
}
