module.exports=(db,tx,me,log,b,post)=>{
 const rows=()=>Object.fromEntries(db.prepare("SELECT k,v FROM brand25 WHERE k LIKE 'price:%'").all().map(x=>[x.k.slice(6),JSON.parse(x.v)]))
 if(!post)return rows()
 return tx(()=>{
 if(!Number.isSafeInteger(b.id)||!db.prepare('SELECT id FROM products WHERE id=? AND deleted=0').get(b.id))throw Error('Sản phẩm không tồn tại')
 const gtin=String(b.gtin||'').trim(),v={gtin,source:String(b.source||'').slice(0,300)}
 if(gtin&&(!/^\d{13}$/.test(gtin)||[...gtin].reduce((s,n,i)=>s+n*(i%2?3:1),0)%10))throw Error('GTIN-13 sai số kiểm tra')
 if(gtin&&Object.entries(rows()).some(([id,x])=>Number(id)!==b.id&&x.gtin===gtin))throw Error('GTIN đã gán cho sản phẩm khác')
 for(const k of ['Shopee','TikTok','Green24H']){
 v[k]=String(b[k]??'').trim()
 if(!/^\d{0,12}$/.test(v[k]))throw Error('Giá kênh phải là số nguyên không âm')
 }
 db.prepare('INSERT OR REPLACE INTO brand25(k,v)VALUES(?,?)').run('price:'+b.id,JSON.stringify(v))
 log(me,'Cập nhật GTIN và giá kênh #'+b.id);return {ok:1}
 })
}
