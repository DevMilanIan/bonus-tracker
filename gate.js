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
let deviceKey,remembered=false
const rememberId='bonus-tracker:remember:v1'
function savedKey(action,key){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(rememberId,1)
  request.onupgradeneeded=()=>request.result.createObjectStore('keys')
  request.onerror=request.onblocked=()=>reject(Error('Device storage unavailable'))
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('keys',action==='read'?'readonly':'readwrite')
   const store=tx.objectStore('keys')
   tx.onabort=()=>reject(tx.error)
   try{
    const op=action==='read'?store.get('dashboard'):action==='save'?store.put(key,'dashboard'):store.delete('dashboard')
    tx.oncomplete=()=>resolve(op.result)
   }catch(e){reject(e)}finally{db.close()}
  }
 })
}
async function enter(saved){
 const err=unlock.querySelector('small'), button=unlock.querySelector('button')
 if(button.disabled)return
 button.disabled=true;err.textContent=''
 let problem='Connect to the internet and try again.'
 try{
  const gate=await (await fetch('./gate.json',{cache:'no-cache'})).json()
  let key=saved
  if(!key){
   const master=await crypto.subtle.importKey('raw',new TextEncoder().encode(input.value),'PBKDF2',false,['deriveKey'])
   key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:from64(gate.salt),iterations:600000},master,{name:'AES-GCM',length:256},false,['decrypt','encrypt'])
  }
  problem='Incorrect password. Try again.'
  if(await openBox(key,gate)!=='bonus-dashboard-v1')throw Error()
  input.value='';deviceKey=key;remembered=!!saved
  const remember=unlock.querySelector('#remember')?.checked
  if(!saved&&remember){
   try{await savedKey('save',key);localStorage.setItem(rememberId,'yes');remembered=true}catch{}
  }
  problem='Could not load the dashboard. Refresh and retry.'
  const script=document.createElement('script');script.src='./tracker.js'
  await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)})
  document.querySelector('#gate').remove()
  document.querySelector('main').hidden=false;document.querySelector('nav').hidden=false
  await loadState()
  if(remember&&!remembered)toast('Couldn’t remember this device.')
 }catch{input.value='';err.textContent=saved?'Enter your password to unlock.':problem;button.disabled=false;if(!saved)input.focus()}
}
unlock.onsubmit=e=>{e.preventDefault();enter()}
async function resume(){
 try{
  if(localStorage.getItem(rememberId)!=='yes')return
  unlock.hidden=true
  const saved=await savedKey('read')
  if(saved&&localStorage.getItem(rememberId)==='yes')await enter(saved)
 }catch{}finally{unlock.hidden=false}
}
resume()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})

