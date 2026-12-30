import http from 'node:http';
import {ownerMessage,validSecret} from './config.mjs';
import {command} from './commands.mjs';
import {checkOfficial} from './campaigns.mjs';
async function readJson(req){
  const buffers=[];let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>65536)throw Error('body_limit');
    buffers.push(chunk);
  }
  return JSON.parse(Buffer.concat(buffers).toString('utf8'));
}
export function makeServer({cfg,store,bot,check=checkOfficial,isReady=()=>true}){
  return http.createServer(async(req,res)=>{
    const send=(code,body)=>{res.writeHead(code,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(body));};
    if(req.method==='GET'&&(req.url==='/'||req.url==='/health'))return send(isReady()?200:503,{ok:isReady(),mode:'read-only-semi-automatic',webhook:isReady()?'ready':'initializing'});
    if(req.method!=='POST'||req.url!=='/telegram/webhook')return send(404,{ok:false});
    if(!validSecret(req.headers['x-telegram-bot-api-secret-token'],cfg.secret))return send(403,{ok:false});
    if(!isReady())return send(503,{ok:false});
    let u;
    try{u=await readJson(req);}catch{return send(400,{ok:false});}
    const m=ownerMessage(u,cfg.owner);
    if(!m)return send(200,{ok:true});
    try{
      await store.handle(u.update_id,async state=>{
        const wantsCheck=/^\/check(?:@\w+)?\s*$/i.test(m.text.trim());
        const reports=wantsCheck?await check():null;
        await bot.send(command(state,m.text,{reports}));
      });
      return send(200,{ok:true});
    }catch{console.warn('Xử lý update thất bại; Telegram có thể thử lại.');return send(503,{ok:false});}
  });
}
