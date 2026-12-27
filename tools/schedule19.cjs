const {snapshot}=require('./snapshot19.cjs'),fs=require('node:fs')
async function start(){
 const root=process.env.BACKUP_ROOT||'/backups'
 fs.mkdirSync(root,{recursive:true,mode:0o700})
 for(;;){
 try{
 await snapshot(root+'/ha-'+Date.now())
 for(const x of fs.readdirSync(root).filter(x=>/^ha-\d{13}$/.test(x)&&fs.existsSync(root+'/'+x+'/manifest.json')).sort().slice(0,-14))fs.rmSync(root+'/'+x,{recursive:true})
 fs.writeFileSync(root+'/last-success',String(Date.now()))
 }catch(e){
 console.error('Backup failed',e.message)
 if(process.env.ALERT_URL?.startsWith('https://'))await fetch(process.env.ALERT_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"kind":"backup-failed"}',redirect:'error',signal:AbortSignal.timeout(5000)}).catch(()=>{})
 }
 await new Promise(r=>setTimeout(r,86400000))
 }
}
start()
