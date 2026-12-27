// Chỉ lưu trong RAM của một tiến trình. Người dùng không điều khiển vai trò khóa.
module.exports=function reports23(load,clock=Date.now){
 const entries=new Map(),active=new Map()
 let epoch=0
 function invalidate(){entries.clear();active.clear();epoch++}
 async function get(input,owner){
 const key=JSON.stringify([owner,input.from,input.to]),now=clock(),old=entries.get(key)
 if(!input.refresh&&old&&now-old.ts<60000)return {...old.value,cached:true,asOf:old.ts}
 if(active.has(key))return active.get(key)
 const start=epoch
 const job=Promise.resolve().then(()=>load(input,owner)).then(value=>{
 if(epoch===start&&Buffer.byteLength(JSON.stringify(value))<1500000){
 if(entries.size>=12)entries.delete(entries.keys().next().value)
 entries.set(key,{value,ts:now})
 }
 return {...value,cached:false,asOf:now}
 }).finally(()=>{if(active.get(key)===job)active.delete(key)})
 active.set(key,job);return job
 }
 return {get,invalidate}
}
