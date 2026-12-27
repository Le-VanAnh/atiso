import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
process.chdir(import.meta.dirname);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'atiso-'));
fs.cpSync('public',temp+'/public',{recursive:true});
const server=spawn(process.execPath,[path.resolve('server.js'),'--fixture-v24'],{cwd:temp,env:{...process.env,PORT:'39581',ADMIN_PASSWORD:'test-only-123'},stdio:['ignore','pipe','inherit']});
let token='',n=0;
async function call(url,b,code=200,t=token){
 const res=await fetch('http://127.0.0.1:39581/api/'+url,{headers:{authorization:t},method:b?'POST':'GET',body:b?JSON.stringify(b):undefined});
 const d=await res.json();assert.ok([code].flat().includes(res.status),url+' '+(d.error||''));n++;return d
}
try{
 await once(server.stdout,'data');
 for(const url of ['/','/admin','/admin/']){
 const r=await fetch('http://127.0.0.1:39581'+url);assert.equal(r.status,200);
 new Function((await r.text()).split('<script>')[1].split('</script>')[0])}
 await call('admin',null,401);
 token=(await call('login',{username:'admin',password:'test-only-123'})).token;
 const admin=()=>call('admin'),prod=async()=> (await admin()).products[0];
 const update=async(p,change,status)=>call('admin/product',{...p,originalStock:p.stock,originalPrice:p.price,...change},status);
 await update(await prod(),{stock:-1},400);
 await update(await prod(),{stock:12,price:'100.000'});
 const p=await prod();assert.equal(p.price,100000);
 const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0];
 const b={province,ward:dv[province][0],address:'Test',name:'Khách thử',phone:'0900000000',payment:'cod',items:[{id:p.id,qty:1}],requestId:randomUUID(),expectedTotal:125000,voucher:'TEST'};
 for(const qty of [10,11])assert.equal((await call('quote',{items:[{id:p.id,qty}]})).ship,qty===10?35000:0);
 await call('admin/voucher',{code:'TEST',value:10,qty:1,type:'percent',active:true});
 assert.equal((await call('quote',b)).total,b.expectedTotal);
 for(const diff of [{ward:''},{expectedTotal:1},{voucher:'NONE'},{items:b.items.concat(b.items)}])await call('orders',{...b,...diff},400);
 assert.equal((await prod()).stock,12);
 const orders=await Promise.all([call('orders',b,201),call('orders',b,201)]);
 assert.deepEqual(orders[0],orders[1]);assert.equal((await prod()).stock,11);
 await update(p,{price:999},400);
 let a=await admin();assert.equal(a.orders.length,1);assert.equal(a.vouchers[0].qty,0);
 await call('admin/voucher',{code:'TEST',value:10,qty:1,type:'percent',active:true,originalQty:1},400);
 const change=(id,status,c)=>call('admin/status',{id,status},c);
 await change(1,'Đã hủy');await change(1,'Đã hủy',400);
 a=await admin();assert.equal(a.vouchers[0].qty,1);assert.equal(a.products[0].stock,12);
 await update(await prod(),{stock:1});
 const buy=()=>call('orders',{...b,voucher:'',expectedTotal:135000,requestId:randomUUID(),payment:'bank'},[201,400]);
 const race=await Promise.all([buy(),buy()]);assert.equal(race.filter(x=>x.code).length,1);
 assert.equal((await prod()).stock,0);
 await change(2,'Đã xác nhận',400);await call('v7/manage',{action:'paid',id:2});await change(2,'Đã xác nhận');await change(2,'Mới',400);await change(2,'Đang giao');await change(2,'Hoàn thành');await change(2,'Đã hủy',400);
 await call('admin/delete',{id:1});assert.equal((await call('products')).length,1);await call('admin/restore',{id:1});assert.equal((await admin()).products.length,2);
 await call('admin/user',{username:'staff',role:'staff',active:true,password:'test-only-345'});
 // Exercise inline UI logic with a minimal DOM and real HTTP. No layout engine.
 const {runInNewContext}=await import('node:vm');
 const ui=file=>{
  const els={},get=k=>els[k]??={value:'',dataset:{},addEventListener(){},add(){},reset(){},insertAdjacentHTML(){},remove(){},scrollIntoView(){},classList:{add(){},remove(){}}};
  const ctx={MutationObserver:class{observe(){}},window:{},document:{querySelector:get,querySelectorAll:()=>[],addEventListener(){}},Option:class{},IntersectionObserver:class{observe(){}},localStorage:{},location:{hash:''},fetch:(u,b)=>fetch('http://127.0.0.1:39581'+u,b),crypto:globalThis.crypto,addEventListener(){},scrollTo(){},setTimeout,clearTimeout,console};
  const run=src=>runInNewContext(src,ctx);
  if(file==='admin'){for(const name of ['sections251','edit251']){run(fs.readFileSync('public/'+name+'.js','utf8'));Object.assign(ctx,ctx.window)}}
  if(file==='index'){ctx.confirm=text=>{assert.match(text,/135.000/);return true};ctx.window.addEventListener=()=>{};ctx.document.getElementById=()=>null;ctx.setInterval=()=>{};run(fs.readFileSync('public/live24.js','utf8'))}
  run(fs.readFileSync('public/'+file+'.html','utf8').split('<script>')[1].split('</script>')[0]);
  return {run,get,ctx}
 };
 const panel=ui('admin');
 await panel.run('T='+JSON.stringify(token)+';load()');
 for(const t of ['products','orders','account','logs','voucher','content','deleted','chart'])panel.run('tab="'+t+'";show()');
 assert.match(panel.get('#app').innerHTML,/Doanh thu/);
 await update(await prod(),{visible:true,stock:12});
 const shop=ui('index');
 await shop.run('load()');
 shop.get('#q').value='khong duong';
 shop.run('draw()');assert.match(shop.get('#list').innerHTML,/không đường/);
 shop.run("location.hash='#/sp/1';route()");assert.match(shop.get('#detail').innerHTML,/Mua ngay/);
 shop.run('C={1:1};draw()');await shop.run('quote()');assert.equal(shop.run('amount'),135000);
 shop.ctx.FormData=class{constructor(){return Object.entries({name:b.name,address:b.address,phone:b.phone,province,ward:b.ward,payment:'cod'})}};
 await shop.run("$('#f').onsubmit({preventDefault(){},target:$('#f')})");
 assert.match(shop.get('#msg').textContent,/Đã đặt hàng/);
 assert.equal((await prod()).stock,11);
 console.log('PASS storefront + 8 admin tabs (simulated DOM)');
 const staff=(await call('login',{username:'staff',password:'test-only-345'})).token;
 await call('admin/settings',{},403,staff);
 await call('logout',{});await call('admin',null,401);
 console.log('PASS',n,'API responses + 3 pages');
}finally{server.kill();if(server.exitCode===null&&server.signalCode===null)await once(server,'exit');fs.rmSync(temp,{recursive:true,force:true})}
