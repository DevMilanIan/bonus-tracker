'use strict'
const unlock=document.querySelector('#unlock'), input=unlock.querySelector('input')
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const as64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.slice(i,i+16384));return btoa(s)}
const openBox=async(key,b)=>new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(b.iv)},key,from64(b.data)))
async function sealBox(key,data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(data)))
 return JSON.stringify({iv:as64(iv),data:as64(new Uint8Array(bytes))})
}
let deviceKey
unlock.onsubmit=async e=>{
 e.preventDefault()
 const err=unlock.querySelector('small'), button=unlock.querySelector('button')
 if(button.disabled)return
 button.disabled=true;err.textContent=''
 let problem='Connect to the internet and try again.'
 try{
  const gate=await (await fetch('./gate.json',{cache:'no-cache'})).json()
  const master=await crypto.subtle.importKey('raw',new TextEncoder().encode(input.value),'PBKDF2',false,['deriveKey'])
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:from64(gate.salt),iterations:600000},master,{name:'AES-GCM',length:256},false,['decrypt','encrypt'])
  problem='Incorrect password. Try again.'
  if(await openBox(key,gate)!=='bonus-dashboard-v1')throw Error()
  input.value='';deviceKey=key
  problem='Could not load the dashboard. Refresh and retry.'
  const script=document.createElement('script');script.src='./tracker.js'
  await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)})
  document.querySelector('#gate').remove()
  document.querySelector('main').hidden=false;document.querySelector('nav').hidden=false
  await loadState()
 }catch{input.value='';err.textContent=problem;button.disabled=false;input.focus()}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})

