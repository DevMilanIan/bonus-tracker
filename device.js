const recordKey='my-bonuses:'+location.pathname.replace(/index\.html$/,'')+':v1'
const blank=()=>({v:2,items:{},avg:0,route:'',log:[],books:{other:{},moves:[],seq:0,anchors:{}}})
async function decodeRecord(raw){
 const value=JSON.parse(await openBox(deviceKey,JSON.parse(raw)))
 if(!accountStateValid(value)||!value.books||!Object.entries(value.items).every(([id,item])=>Object.hasOwn({...catalog,...value.additions},id)&&Object.hasOwn(statusNames,item.status)&&({...catalog,...value.enrolled,...value.additions})[id].tiers[item.tier||0]))throw Error()
 return value
}
async function loadState(){
 try{
  const raw=localStorage.getItem(recordKey)
  const value=raw?await decodeRecord(raw):blank()
  if(busy)return
  state=value;version=raw;today=day(new Date);render()
 }catch{
  main.innerHTML=heading('Couldn’t load your records')+'<p>Allow browser storage and reopen the app. No data was replaced.</p>'+btn('retry','Retry')
 }
}
async function change(update){
 if(busy)return
 busy=true
 try{
  const next=structuredClone(state);update(next)
  if(!accountStateValid(next))throw Error()
  next.enrolled??={}
  for(const [id,item] of Object.entries(next.items)){
   if(!Object.hasOwn(catalog,id))continue
   if(['open','waiting','deferred','paid','applied','declined'].includes(item.status))next.enrolled[id]??=catalog[id]
   else delete next.enrolled[id]
  }
  const raw=await sealBox(deviceKey,next)
  const save=()=>{
   if(localStorage.getItem(recordKey)!==version)return false
   localStorage.setItem(recordKey,raw);return true
  }
  if(!(navigator.locks?await navigator.locks.request(recordKey,save):save())){
   modal.close();busy=false;await loadState();toast('Another tab made changes. Review and retry.');return
  }
  version=raw;state=next;modal.close();render();toast('Saved on this device')
 }catch{toast('Couldn’t save. Check storage and try again.')}
 finally{busy=false}
}
function devicePanel(){
 return heading('On this device',btn('lock','Lock','link'))+box('<p class="muted">Browser data can be cleared. Save a private backup before switching devices.</p><div class="actions">'+btn('restore','Restore backup')+btn('backup','Save backup')+'</div>')
}
async function backup(){
 const a=document.createElement('a')
 a.download='My-Bonuses-'+today+'.bonus'
 a.href=URL.createObjectURL(new Blob([await sealBox(deviceKey,state)],{type:'application/octet-stream'}))
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function restore(){
 sheet('Restore backup','<label class="filepick">Select your private .bonus file<input type="file" name="restoreFile"></label><p>Review the balances before making changes. The file stays on this device.</p>')
 const input=form.elements.restoreFile
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  try{
   if(file.size>2000000)throw Error()
   const saved=await decodeRecord(await file.text())
   if(!input.isConnected||!modal.open)return
   const current=Object.keys(state.items).length||state.log.length||Object.keys(books().anchors).length||books().moves.length||Object.keys(books().other).length||state.avg||Object.keys(state.additions||{}).length
   const snaps=Object.entries(saved.books.anchors)
   const labels={...catalog,...saved.enrolled,...saved.additions}
   const pending=saved.books.moves.filter(m=>m.pending)
   const details=snaps.map(([id,a])=>'<p>'+esc(labels[id]?.bank||saved.books.other[id]||'Account')+' · '+fmt(a.date)+' · <b>'+cash(a.amount)+'</b></p>').join('')
   const warning=current?'<p class="caution">This replaces the records on this device. Save a backup first if you have newer entries.</p>':'<p>Your current offer list stays up to date.</p>'
   sheet('Review backup','<p>'+Object.keys(saved.items).length+' account records · '+saved.log.length+' deposits</p>'+(details?'<h3>Balance snapshots</h3>'+details:'')+(pending.length?'<p>'+cash(sum(pending.map(m=>m.amount)))+' in pending transfers</p>':'')+warning,()=>change(s=>{for(const k of Object.keys(s))delete s[k];Object.assign(s,saved)}),current?'Replace device records':'Load records')
  }catch{input.value='';toast('Choose a valid backup for this dashboard.')}
 }
}
async function lockNow(){
 document.body.replaceChildren()
 try{localStorage.removeItem(rememberId)}catch{}
 try{await savedKey('forget')}catch{}
 location.reload()
}
window.addEventListener('storage',e=>{if(e.key===rememberId&&!e.newValue)location.reload()})
let hiddenAt
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();return}
 if(Date.now()-hiddenAt>300000&&!remembered)return location.reload()
 if(state&&!busy&&!modal.open)loadState()
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

