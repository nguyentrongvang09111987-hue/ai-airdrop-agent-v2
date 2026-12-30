export function telegram(cfg,fetcher=fetch){
  async function call(method,body){
    let r;
    try{
      r=await fetcher('https://api.telegram.org/bot'+cfg.token+'/'+method,{
        method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(9500)
      });
      const data=await r.json();
      if(!r.ok||!data.ok)throw Error();
      return data.result;
    }catch{throw Error('Telegram API lỗi: '+method);}
  }
  return {
    register:()=>call('setWebhook',{url:cfg.webhook,secret_token:cfg.secret,max_connections:1,allowed_updates:['message'],drop_pending_updates:false}),
    send:async(text)=>{
      // Plain text; avoid HTML/Markdown injection. Chunk long campaign lists.
      const lines=String(text).split('\n');let part='';
      for(const line of lines){
        if(part.length+line.length+1>3500 && part){await call('sendMessage',{chat_id:cfg.owner,text:part,link_preview_options:{is_disabled:true}});part='';}
        part+=(part?'\n':'')+line;
      }
      if(part)await call('sendMessage',{chat_id:cfg.owner,text:part,link_preview_options:{is_disabled:true}});
    }
  };
}
