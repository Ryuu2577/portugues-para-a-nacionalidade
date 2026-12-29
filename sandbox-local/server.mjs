// Local-only development server. Never deploy this as a production payment backend.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const host='127.0.0.1', port=8787, origin='http://127.0.0.1:8787';
const client=process.env.PAYPAL_SANDBOX_CLIENT_ID, secret=process.env.PAYPAL_SANDBOX_CLIENT_SECRET;
const enabled=Boolean(client&&secret), api='https://api-m.sandbox.paypal.com';
const orders=new Map();
const pages=new Set(['index','lingua','historia','geografia','cidadania','cultura','compreensao','personalizado','teste','resultados','progresso','premium','conta'].map(x=>x+'.html'));
const assets=new Set(['style.css','app.js','theme.js','paypal.js','background.png','account.js']);
async function paypal(method, route, payload, token, requestId) {
  const res=await fetch(api+route,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(requestId?{'PayPal-Request-Id':requestId}:{})},body:payload===undefined?undefined:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
  if(!res.ok) throw new Error('Resposta do PayPal Sandbox: '+res.status);
  return res.json();
}
async function accessToken(){
  const res=await fetch(api+'/v1/oauth2/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(client+':'+secret).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(20000)});
  if(!res.ok) throw new Error('Credenciais Sandbox inválidas ou indisponíveis.');
  return (await res.json()).access_token;
}
function json(res,code,body){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(body))}
const server=http.createServer(async(req,res)=>{
  try{
    if(req.headers.host!==host+':'+port){json(res,403,{error:'Acesso local apenas.'});return}
    const url=new URL(req.url,origin), route=url.pathname;
    if(route==='/api/sandbox/config'&&req.method==='GET'){json(res,200,{enabled});return}
    if(route.startsWith('/api/')){
      if(req.method!=='POST'||req.headers.origin!==origin||!String(req.headers['content-type']).startsWith('application/json')){json(res,403,{error:'Pedido inválido.'});return}
      if(!enabled){json(res,503,{error:'Configura as credenciais Sandbox primeiro.'});return}
      let body=''; for await(const chunk of req){body+=chunk;if(body.length>2048){json(res,413,{error:'Pedido demasiado grande.'});return}}
      const data=JSON.parse(body||'{}');
      for(const [id,o] of orders)if(Date.now()-o.created>3600000)orders.delete(id);
      if(route==='/api/sandbox/create'){
        if(orders.size>=100){json(res,429,{error:'Limite de testes atingido.'});return}
        const order=await paypal('POST','/v2/checkout/orders',{intent:'CAPTURE',purchase_units:[{amount:{currency_code:'EUR',value:'19.99'},description:'Premium vitalício — TESTE'}],payment_source:{paypal:{experience_context:{shipping_preference:'NO_SHIPPING',user_action:'PAY_NOW',return_url:origin+'/premium.html?sandbox=return',cancel_url:origin+'/premium.html?sandbox=cancel'}}}},await accessToken(),randomUUID());
        const approval=order.links?.find(x=>['payer-action','approve'].includes(x.rel))?.href;
        if(!order.id||!approval||new URL(approval).hostname!=='www.sandbox.paypal.com')throw new Error('Ligação Sandbox inválida.');
        orders.set(order.id,{created:Date.now(),captureKey:randomUUID(),busy:false});json(res,200,{id:order.id,approval});return;
      }
      if(route==='/api/sandbox/capture'){
        const order=orders.get(data.id);
        if(!order||order.busy){json(res,400,{error:'Encomenda de teste desconhecida ou em processamento.'});return}
        if(order.completed){json(res,200,{completed:true});return}
        order.busy=true;
        try{
          const capture=await paypal('POST','/v2/checkout/orders/'+encodeURIComponent(data.id)+'/capture',{},await accessToken(),order.captureKey);
          const payments=capture.purchase_units?.flatMap(u=>u.payments?.captures||[])||[];
          order.completed=capture.status==='COMPLETED'&&payments.length===1&&payments[0].status==='COMPLETED'&&payments[0].amount?.currency_code==='EUR'&&payments[0].amount?.value==='19.99';
          json(res,200,{completed:order.completed});
        }finally{order.busy=false}
        return;
      }
      json(res,404,{error:'Rota desconhecida.'});return;
    }
    const filename=route==='/'?'index.html':route.slice(1);
    if(req.method!=='GET'||(!pages.has(filename)&&!(filename.startsWith('assets/')&&assets.has(filename.slice(7))))){res.writeHead(404);res.end('Not found');return}
    const contents=await fs.readFile(path.join(root,filename));
    const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
    res.writeHead(200,{'Content-Type':types[path.extname(filename)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(contents);
  }catch(e){if(!res.headersSent)json(res,500,{error:'Falha no ambiente Sandbox. Verifica as credenciais e a ligação.'});else res.end()}
});
server.listen(port,host,()=>console.log('Teste local: '+origin+'/premium.html — Sandbox '+(enabled?'configurado':'desativado')));
