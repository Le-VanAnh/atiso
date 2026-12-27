// Loaded exclusively by the isolated integration test.
global.fetch=async(url,opts)=>{
 if(url.includes('api.openai.com'))return Response.json({choices:[{message:{content:'Xin chào'}}]})
 if(!url.startsWith('https://dev-online-gateway.ghn.vn/'))throw Error('Unexpected network request')
 if(opts.method==='POST'&&JSON.parse(opts.body).cod_amount!==0)throw Error('Wrong COD')
 return Response.json({code:200,data:{order_code:'GHNTEST',status:'delivering'}})
}
