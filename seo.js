const fs=require('node:fs')
const safe=x=>String(x||'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
module.exports=(db,u,res,catalog)=>{
 const base=(process.env.SITE_URL||'http://localhost:3000').replace(/\/$/,'')
 const send=(type,body,status=200)=>{res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(body);return true}
 if(u==='/robots.txt')return send('text/plain','User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+base+'/sitemap.xml')
 const items=catalog
 if(u==='/sitemap.xml')return send('application/xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...items().map(x=>'/san-pham/'+x.id)].map(a=>'<url><loc>'+safe(base+a)+'</loc></url>').join('')+'</urlset>')
 if(u!=='/'&&!u.startsWith('/san-pham/'))return false
 let html=fs.readFileSync('public/index.html','utf8')
 const p=items().find(x=>u==='/san-pham/'+x.id)
 if(!p&&u!=='/')return send('text/html','<meta charset="utf-8"><a href="/">Sản phẩm không còn hiển thị. Về cửa hàng</a>',404)
 const title=(p?p.name+' · ':'')+'Atiso Hoàng An Đà Lạt',desc=p?p.description||p.spec:'Khám phá cao atiso dạng hũ và dạng ống của Hoàng An Đà Lạt. Xem quy cách, chọn sản phẩm và tra cứu đơn hàng.'
 const img=p?.image||'/img/hu.png',url=base+u,image=img.startsWith('/')?base+img:img
 html=html.replace(/<title>.*?<\/title>/,()=>'<title>'+safe(title)+'</title><meta name="description" content="'+safe(desc)+'"><link rel="canonical" href="'+safe(url)+'"><meta property="og:title" content="'+safe(title)+'"><meta property="og:image" content="'+safe(image)+'"><meta property="og:url" content="'+safe(url)+'">')
 if(p){
 const schema={'@context':'https://schema.org','@type':'Product',name:p.name,description:desc,image,url}
 if(p.price)schema.offers={'@type':'Offer',price:p.price,priceCurrency:'VND',availability:'https://schema.org/'+(p.stock?'InStock':'OutOfStock'),url}
 html=html.replace('<main id="home">','<main id="home" hidden>').replace('<section id="detail" hidden></section>',()=>'<section id="detail"><h1>'+safe(p.name)+'</h1><p>'+safe(desc)+'</p></section><script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>')
 }
 return send('text/html',html)
}
