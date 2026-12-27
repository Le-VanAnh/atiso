const fs=require('node:fs')
const safe=x=>String(x||'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
module.exports=(db,u,res,catalog)=>{
 const base=(process.env.SITE_URL||'http://localhost:3000').replace(/\/$/,'')
 const send=(type,body,status=200)=>{res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(body);return true}
 if(u==='/robots.txt')return send('text/plain','User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+base+'/sitemap.xml')
 const items=catalog
 if(u==='/sitemap.xml')return send('application/xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...db.prepare('SELECT id FROM posts WHERE visible=1').all().map(x=>'/tin/'+x.id),...db.prepare("SELECT slug FROM landing18 JOIN products ON products.id=pid WHERE active=1 AND visible=1 AND deleted=0").all().map(x=>'/go/'+x.slug),...items().map(x=>'/san-pham/'+x.id)].map(a=>'<url><loc>'+safe(base+a)+'</loc></url>').join('')+'</urlset>')
 if(u.startsWith('/go/')){
 const x=db.prepare('SELECT l.*,p.image,p.name FROM landing18 l JOIN products p ON p.id=l.pid WHERE slug=? AND active=1 AND p.visible=1 AND p.deleted=0').get(u.slice(4))
 if(!x)return send('text/html','<a href="/">Về cửa hàng</a>',404)
 return send('text/html',`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(x.a)} · Hoàng An</title><meta name="description" content="${safe(x.body.slice(0,160))}"><link rel="canonical" href="${safe(base+u)}"><meta property="og:title" content="${safe(x.a)}"><meta property="og:image" content="${safe(x.image.startsWith('/')?base+x.image:x.image)}"><link rel="stylesheet" href="/s.css"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/v16.css"><link rel="stylesheet" href="/v251.css"><body class="landing18"><header><a class="brand" href="/"><b>Hoàng An</b><small>ATISO · ĐÀ LẠT</small></a></header><main><div><h1>${safe(x.a)}</h1><p>${safe(x.body)}</p><a class="btn" id="offer18" href="/san-pham/${x.pid}">${safe(x.cta)} <svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-right"></use></svg></a></div><img src="${safe(x.image)}" alt="${safe(x.name)}"></main><div id="choice18"></div><script src="/landing18.js"></script>`)
 }
 if(/^\/tin\/\d+$/.test(u)){
 const x=db.prepare('SELECT * FROM posts WHERE id=? AND visible=1').get(Number(u.slice(5)))
 if(!x)return send('text/html','<a href="/">Về cửa hàng</a>',404)
 const parts=JSON.parse(x.blocks251||'[]')
 const rich=parts.map(p=>p.type==='image'?`<figure><img src="${safe(p.src)}" alt="${safe(p.alt)}"><figcaption>${safe(p.alt)}</figcaption></figure>`:`<p class="pre">${safe(p.text)}</p>`).join('')
 const ocop=x.title.includes('OCOP')
 return send('text/html',`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(x.title)} · Hoàng An</title><link rel="canonical" href="${safe(base+u)}"><meta name="description" content="${safe(x.body.slice(0,155))}"><link rel="stylesheet" href="/s.css"><link rel="stylesheet" href="/fonts.css"><link rel="stylesheet" href="/v25.css"><link rel="stylesheet" href="/v251.css"><main class="article25"><a href="/#blog"><svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-left"></use></svg> Chuyện nhà Hoàng An</a><h1>${safe(x.title)}</h1>${rich||`<img alt="Sản phẩm Hoàng An" src="/ha/${ocop?9:x.title.includes('quà')?10:18}.webp"><p class="pre">${safe(x.body)}</p>`}${ocop?'<a href="https://chuyendoiso.lamdong.gov.vn/lam-dong-nang-tam-nong-san-dac-trung-thong-qua-danh-gia-phan-hang-san-pham-ocop-N854.aspx">Xem bản tin của tỉnh <svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-up-right"></use></svg></a>':''}<hr><a class="btn" href="/#sp">Khám phá sản phẩm</a></main></html>`)
 }
 if(u!=='/'&&!u.startsWith('/san-pham/'))return false
 let html=fs.readFileSync('public/index.html','utf8')
 const p=items().find(x=>u==='/san-pham/'+x.id)
 if(!p&&u!=='/')return send('text/html','<meta charset="utf-8"><a href="/">Sản phẩm không còn hiển thị. Về cửa hàng</a>',404)
 const title=(p?p.name+' · ':'')+'Atiso Hoàng An Đà Lạt',desc=p?p.description||p.spec:'Khám phá cao atiso dạng hũ và dạng ống của Hoàng An Đà Lạt. Xem quy cách, chọn sản phẩm và tra cứu đơn hàng.'
 const img=p?.image||'/ha/17.webp',url=base+u,image=img.startsWith('/')?base+img:img
 html=html.replace(/<title>.*?<\/title>/,()=>'<title>'+safe(title)+'</title><meta name="description" content="'+safe(desc)+'"><link rel="canonical" href="'+safe(url)+'"><meta property="og:title" content="'+safe(title)+'"><meta property="og:image" content="'+safe(image)+'"><meta property="og:url" content="'+safe(url)+'">')
 if(p){
 const schema={'@context':'https://schema.org','@type':'Product',name:p.name,description:desc,image,url}
 if(p.price)schema.offers={'@type':'Offer',price:p.price,priceCurrency:'VND',availability:'https://schema.org/'+(p.stock?'InStock':'OutOfStock'),url}
 html=html.replace('<main id="home">','<main id="home" hidden>').replace('<section id="detail" hidden></section>',()=>'<section id="detail"><h1>'+safe(p.name)+'</h1><p>'+safe(desc)+'</p></section><script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>')
 }
 return send('text/html',html)
}
