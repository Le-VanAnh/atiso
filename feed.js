const escape=value=>String(value||'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';')
module.exports=(res,list)=>{
 const base=(process.env.SITE_URL||'http://localhost:3000').replace(/\/$/,'')
 const items=list.filter(p=>p.price&&p.image).map(p=>{
 const data={id:p.id,title:[p.name,p.variant].filter(Boolean).join(' · '),description:p.description||p.spec||p.name,brand:'Atiso Hoàng An Đà Lạt',link:base+'/san-pham/'+p.id,image_link:p.image.startsWith('/')?base+p.image:p.image,availability:p.stock?'in_stock':'out_of_stock',condition:'new',price:p.basePrice+' VND'}
 if(p.basePrice>p.price)data.sale_price=p.price+' VND'
 return '<item>'+Object.entries(data).map(([k,v])=>`<g:${k}>${escape(v)}</g:${k}>`).join('')+'</item>'
 })
 res.writeHead(200,{'Content-Type':'application/xml; charset=utf-8'})
 res.end(`<?xml version="1.0" encoding="UTF-8"?><rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>Atiso Hoàng An Đà Lạt</title><link>${escape(base)}</link><description>Danh mục Hoàng An</description>${items.join('')}</channel></rss>`)
}
