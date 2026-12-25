// Run from the repository root with Node 22+. No API keys or paid services.
// Remove a URL's baseline from watch.json after manual review to rebaseline it.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { discover, markExisting } from './discover.mjs'

const checked = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' }).format(new Date())
const research = await discover(download,checked)
if(process.argv.includes('--discover-only')){
  // No catalog, previous results, or writes in this mode.
  console.log(JSON.stringify(research))
  process.exitCode=0
}else{
  await monitor()
}

function hash(data){return createHash('sha256').update(data).digest('hex')}
async function download(url) {
  if (new URL(url).protocol !== 'https:') throw Error('HTTPS required')
  const res = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: { 'User-Agent': 'BankBonusSourceWatch/1.0 (weekly public source checks)' }
  })
  if (!res.ok || !res.body || !res.url.startsWith('https://')) throw Error('Unavailable')
  const chunks = []
  let size = 0
  for await (const chunk of res.body) {
    size += chunk.length
    if (size > 10_000_000) throw Error('Oversized response')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

function fingerprint(bytes) {
  if (bytes.subarray(0, 5).toString() === '%PDF-') return hash(bytes)
  const text = bytes.toString().replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:p|li|br|tr|div|h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|#160);/gi, ' ').toLowerCase()
  if (/access denied|verify you are human|just a moment\.\.\.|request blocked/.test(text)) throw Error('Blocked')
  const terms = text.split('\n').map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => /\$\s*\d|\d\s*%|\b(?:bonus|deposits?|fees?|eligible|eligibility|waive\w*|qualif\w*|expir\w*|offer|balance|days?|months?|opening|promo\w*)\b/.test(s))
  if (terms.join(' ').length < 60) throw Error('No readable terms')
  return hash([...new Set(terms)].sort().join('\n'))
}

async function monitor(){
  const catalog = JSON.parse(await readFile('offers.json', 'utf8'))
  const offers = Array.isArray(catalog) ? catalog : catalog.offers ?? catalog
  const entries = Object.entries(offers).filter(([,offer])=>!offer.archiveOnly)
  if (!entries.length || entries.some(([, offer]) => !offer.source)) throw Error('Check offers.json structure')
  let previous = {}
  try {
    previous = JSON.parse(await readFile('watch.json', 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const urls = [...new Set(entries.flatMap(([, o]) => [o.source, o.feeSource]).filter(Boolean))]
  const baseline = Object.create(null)
  const results = new Map()
  for (const url of urls) {
    const prior = previous.baseline?.[url]
    try {
      const digest = fingerprint(await download(url))
      baseline[url] = prior || digest
      results.set(url, prior && prior !== digest ? 'changed' : 'readable')
    } catch (error) {
      if(error instanceof ReferenceError||error instanceof SyntaxError)throw error
      if (prior) baseline[url] = prior
      results.set(url, 'unavailable')
    }
  }

  if([...results.values()].every(v=>v==='unavailable'))throw Error('No readable sources. Retaining the previous scan.')
  const flags = Object.create(null)
  for (const [id, offer] of entries) {
    const statuses = [results.get(offer.source), results.get(offer.feeSource)]
    const notes = []
    if (statuses.includes('changed')) notes.push('Possible terms change')
    if (statuses.includes('unavailable')) notes.push('Source inaccessible')
    if (/^\d{4}-\d{2}-\d{2}$/.test(offer.ends)) {
      const days = (Date.parse(offer.ends) - Date.parse(checked)) / 86400000
      if (days <= 14) notes.push(days < 0 ? 'Listed deadline passed' : 'Listed deadline within 14 days')
    }
    if (notes.length) flags[id] = notes.join(' · ')
  }

  const {scans,attribution}=research
  const leads=markExisting(research.leads,offers)
  const feedStatus = scans.every(s=>s.status==='Unavailable')?'Unavailable':
    scans.some(s=>s.status==='Unavailable')?'Partial':'Read'
  if(feedStatus==='Unavailable'||!leads.length)throw Error('No discovery results. Retaining last successful scan.')
  await writeFile('watch.json', JSON.stringify({ checked, flags, leads, feedStatus, scans, attribution, baseline }, null, 2) + '\n')
  console.log('Checked %d sources, flagged %d offers, found %d distinct leads (%d URL matches already tracked).',urls.length,Object.keys(flags).length,leads.length,leads.filter(l=>l.listed).length)
}
