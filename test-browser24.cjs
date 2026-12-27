const {chromium}=require('playwright'),{once}=require('events'),{spawn}=require('child_process'),fs=require('fs'),os=require('os'),assert=require('assert/strict')
process.chdir(__dirname)
const tmp=fs.mkdtempSync(os.tmpdir()+'/browser24-'),base='http://127.0.0.1:39224'
fs.cpSync('public',tmp+'/public',{recursive:true})
const web=spawn(process.execPath,[__dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{STRICT_QUOTE24:'yes',PORT:'39224',ADMIN_PASSWORD:'qa-automation19'},stdio:['ignore','pipe','inherit']})
let browser
async function test(){
 await once(web.stdout,'data')
 const api=async(path,b,authorization='')=>{
 const r=await fetch(base+'/api/'+path,{method:'POST',body:JSON.stringify(b),headers:{authorization}})
 const d=await r.json();assert(r.ok,d.error);return d}
 const a=(await api('login',{username:'admin',password:'qa-automation19'})).token
 await api('admin/product',{id:1,originalStock:0,originalPrice:0,price:100000,stock:20,name:'Atiso QA',visible:true},a)
 await api('admin/voucher',{code:'SALE',value:10000,type:'fixed',qty:6,active:true},a)
 for(const role of ['partner','staff'])await api('admin/user',{username:role,role,name:role,password:'qa-automation19',active:true},a)
 browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,headless:true,args:['--disable-dev-shm-usage']})
 const p=await browser.newPage();p.setDefaultTimeout(18000)
 await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 let confirmations=[],unloads=0,posts=0
 p.on('dialog',async d=>{
  if(d.type()==='beforeunload'){unloads++;return d.dismiss()}
  confirmations.push(d.message());await d.dismiss()
 })
 p.on('request',r=>{if(r.url().endsWith('/api/orders'))posts++})
 let price=100000,stock=20
 async function edit(next,count,visible=true){
  await api('admin/product',{id:1,originalStock:stock,originalPrice:price,price:next,stock:count,name:'Atiso QA',visible},a)
  price=next;stock=count
 }
 const focus=()=>p.evaluate(()=>window.dispatchEvent(new Event('focus')))
 for(const width of [390,1440]){
  await p.setViewportSize({width,height:890})
  await p.goto(base)
  await p.locator('#consent.ask button').last().click({timeout:1200}).catch(()=>{})
  await p.fill('#q','Atiso QA')
  await p.locator('#list [data-add]').first().click()
  await p.locator('#list [data-add]').first().click()
  await p.fill('#f [name=name]','QA')
  await p.fill('#f [name=phone]','0900000001')
  await p.selectOption('#prov',{index:1});await p.selectOption('#ward',{index:1})
  await p.fill('#f [name=address]','QA')
  await edit(800,1)
  if(width===1440)await focus()
  await p.waitForFunction(()=>document.querySelector('#changes24')?.textContent.includes('800')&&document.querySelector('#sum').textContent.includes('35.800'))
  assert.equal(await p.inputValue('#f [name=name]'),'QA')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.cart)[1]),1)
  await p.click('#place')
  await p.waitForFunction(()=>!document.querySelector('#place').disabled)
  assert.match(confirmations.at(-1),/35.800/)
  assert.equal(posts,0)
  await p.evaluate(()=>location.reload())
  await p.waitForTimeout(400)
  assert(unloads>0)
  assert.equal(await p.inputValue('#f [name=address]'),'QA')
  await edit(800,1,false);await focus()
  await p.waitForFunction(()=>document.querySelector('#changes24')?.textContent.includes('ngừng bán'))
  assert.equal(await p.evaluate(()=>Object.keys(JSON.parse(localStorage.cart)).length),0)
  console.log('PASS',width,'price, stock clamp, total review declined, unload warning, hidden item removed')
  await edit(100000,20)
  await p.evaluate(()=>live24.clear())
  for(const user of ['admin','partner']){
   await p.goto(base+'/admin')
   await p.fill('#un',user);await p.fill('#pw','qa-automation19');await p.click('#login button')
   if(user==='admin'){
    const tab=key=>p.locator('[data-tab='+key+']').evaluate(x=>x.click())
    await p.waitForSelector('#panel')
    await tab('products')
    await p.locator('.productadmin').first().click()
    await p.waitForSelector('.preview24')
    await p.fill('form.p:visible [name=image]','/img/missing24.png')
    await p.waitForSelector('.preview24 >> text=Không tải được ảnh')
    await p.fill('form.p:visible [name=image]','/img/hu.png')
    await p.waitForSelector('.preview24 >> text=Ảnh chính')
    assert(await p.evaluate(()=>[...document.querySelectorAll('.productadmin img')].some(x=>x.src.includes('empty24.svg')&&x.naturalWidth>0)))
    await tab('cases')
    await p.click('[data-op=case] button')
    assert.equal(await p.locator('.err24').count(),2)
    assert.equal(confirmations.length,width===390?1:2)
    console.log('PASS',width,'admin preview, missing image fallback, return validation no alert')
   }else{
    await p.waitForSelector('#lines [data-product="1"]')
    await p.fill('[data-product="1"]','5')
    await edit(1000,3);await focus()
    await p.waitForFunction(()=>document.querySelector('#sum').textContent.includes('38.000'))
    assert.equal(await p.inputValue('[data-product="1"]'),'3')
    await p.waitForSelector('#history20 >> text=Chỉ ghi nhận')
    await p.waitForSelector('#docs >> text=Chưa phát hành')
    await edit(100000,20)
    console.log('PASS',width,'CTV price/stock, docs and commission status')
   }
   await p.evaluate(()=>sessionStorage.clear())
  }
 }
 assert.deepEqual(errors,[])
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();web.kill();fs.rmSync(tmp,{recursive:true,force:true})})
