global.fetch=async(url,options)=>{
 if(url.includes('resend.com'))return Response.json({id:'test'})
 if(url.includes('momo.vn'))return Response.json({payUrl:'https://momo.example.org/'})
 if(url.includes('zalopay.vn'))return Response.json({order_url:'https://zalo.example.org/'})
 throw Error('unexpected network')
}
