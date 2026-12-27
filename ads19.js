// Chỉ nhập số liệu, không thay đổi chiến dịch.
module.exports=async function(source,day,e=process.env,request=fetch){
 const req=(...keys)=>keys.map(k=>{if(!e[k])throw Error('Thiếu '+k);return e[k]})
 const iso=new Date(day+'T00:00Z').toISOString().slice(0,10)
 if(day!==iso)throw Error('Sai ngày')
 const money=new Map()
 const add=(name,n)=>{if(!name||name.length>100||!Number.isFinite(n)||n<0)throw Error('Kiểm tra chi phí hoặc tên chiến dịch');money.set(name,(money.get(name)||0)+n)}
 const get=async(url,headers,body)=>{
 const r=await request(url,{method:body?'POST':'GET',headers,body:body&&JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Ads HTTP '+r.status)
 const d=await r.json();if(d.error||d.code)throw Error('Nền tảng trả lỗi')
 return d
 }
 if(source==='facebook'){
 const [version,id,token]=req('META_GRAPH_VERSION','META_AD_ACCOUNT','META_AD_TOKEN')
 if(!/^v\d+\.\d+$/.test(version)||!/^\d+$/.test(id))throw Error('Sai version hoặc ID')
 const p=new URLSearchParams({level:'campaign',fields:'campaign_name,spend,account_currency',limit:500,time_range:JSON.stringify({since:day,until:day})})
 for(let i=0;i<50;i++){
 const d=await get('https://graph.facebook.com/'+version+'/act_'+id+'/insights?'+p,{Authorization:'Bearer '+token})
 for(const r of d.data){if(r.account_currency!=='VND')throw Error('Cần tài khoản VND');add(r.campaign_name,Number(r.spend))}
 if(!d.paging?.next)break
 if(!d.paging.cursors?.after||i===49)throw Error('Chưa lấy đủ dữ liệu')
 p.set('after',d.paging.cursors.after)
 }
 }else if(source==='google'){
 const [v,id,token,key]=req('GOOGLE_ADS_VERSION','GOOGLE_CUSTOMER_ID','GOOGLE_ACCESS_TOKEN','GOOGLE_DEVELOPER_TOKEN')
 if(!/^v\d+$/.test(v)||!/^\d+$/.test(id))throw Error('Sai version hoặc ID')
 const headers={Authorization:'Bearer '+token,'developer-token':key,'Content-Type':'application/json'}
 if(e.GOOGLE_MANAGER_ID)headers['login-customer-id']=e.GOOGLE_MANAGER_ID
 const data=await get('https://googleads.googleapis.com/'+v+'/customers/'+id+'/googleAds:searchStream',headers,{query:"SELECT customer.currency_code, campaign.name, metrics.cost_micros FROM campaign WHERE segments.date = '"+day+"'"})
 for(const batch of data)for(const r of batch.results||[]){if(r.customer.currencyCode!=='VND')throw Error('Cần tài khoản VND');add(r.campaign.name,Number(r.metrics.costMicros)/1e6)}
 }else if(source==='tiktok'){
 const [id,token,currency]=req('TT_ADVERTISER_ID','TT_AD_TOKEN','TT_ACCOUNT_CURRENCY')
 if(currency!=='VND')throw Error('Cần tài khoản VND')
 for(let i=1;i<=50;i++){
 const p=new URLSearchParams({advertiser_id:id,report_type:'BASIC',data_level:'AUCTION_CAMPAIGN',dimensions:'["campaign_id"]',metrics:'["campaign_name","spend"]',start_date:day,end_date:day,page:i,page_size:500})
 const d=await get('https://business-api.tiktok.com/open_api/v1.3/report/integrated/get/?'+p,{'Access-Token':token})
 for(const r of d.data.list)add(r.metrics.campaign_name,Number(r.metrics.spend))
 if(i>=d.data.page_info.total_page)break
 if(i===50)throw Error('Chưa lấy đủ dữ liệu')
 }
 }else throw Error('Nguồn không hợp lệ')
 return [...money].map(([campaign,n])=>({source,day,campaign,amount:Math.round(n)}))
}
