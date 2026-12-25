import fs from 'node:fs'
import {createHash} from 'node:crypto'
const read=f=>fs.readFileSync(f,'utf8')
const watch=JSON.parse(read('watch.json'))
const catalog=JSON.parse(read('offers.json'))
const validate=new Function(read('schema.js')+'; return offerIssue')()
for(const [id,o] of Object.entries(catalog)){
 if(!/^[a-z][a-z0-9]*$/i.test(id)||!o.tiers.length||!o.source.startsWith('https://'))throw Error('Invalid entry '+id)
 if(o.checked&&validate(o))throw Error(id+' '+validate(o))
}
const files=['index.html','gate.js','gate.json','manifest.webmanifest','180.png','192.png','512.png','Inter.woff2','Inter-LICENSE.txt','app.css','money.css']
const js="'use strict';\nconst catalog="+JSON.stringify(catalog)+', monitor='+JSON.stringify({flags:watch.flags,checked:watch.checked})+';\n'+['icons','schema','rules','intake','minimums','money','ranking','app','device'].map(n=>read(n+'.js')).join(';\n')
new Function(js)
fs.mkdirSync('dist',{recursive:true})
for(const f of files)fs.copyFileSync(f,'dist/'+f)
fs.writeFileSync('dist/tracker.js',js)
const hash=createHash('sha256').update(js).update(read('sw.js'))
for(const f of files)hash.update(fs.readFileSync(f))
fs.writeFileSync('dist/sw.js',read('sw.js').replace('CACHE_VERSION',hash.digest('hex').slice(0,16)).replace('SHELL_FILES',JSON.stringify(['./',...files,'tracker.js'])))
console.log(Object.keys(catalog).length+' catalog entries built')

