import {createHash,timingSafeEqual} from 'node:crypto';
export function readConfig(env=process.env){
  const token=env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const owner=env.TELEGRAM_OWNER_ID?.trim() || '';
  const dbUrl=env.DATABASE_URL?.trim() || '';
  const port=Number(env.PORT || 3000);
  if(!/^\d+:[A-Za-z0-9_-]+$/.test(token)) throw Error('Thiếu/sai TELEGRAM_BOT_TOKEN');
  if(!/^\d+$/.test(owner)) throw Error('Thiếu/sai TELEGRAM_OWNER_ID');
  if(!/^postgres(?:ql)?:\/\//.test(dbUrl)) throw Error('Thiếu/sai DATABASE_URL');
  if(!Number.isInteger(port)||port<1||port>65535) throw Error('PORT không hợp lệ');
  let url;
  try{
    url=new URL(env.PUBLIC_URL || env.RENDER_EXTERNAL_URL);
    if(url.protocol!=='https:' || url.username || url.password || url.search || url.hash || url.pathname!=='/') throw Error();
  }catch{throw Error('Cần PUBLIC_URL dạng HTTPS hoặc RENDER_EXTERNAL_URL');}
  const secret=createHash('sha256').update('airdrop-agent-v2-webhook:'+token).digest('hex');
  return {token,owner,dbUrl,port,secret,webhook:url.origin+'/telegram/webhook'};
}
export function validSecret(candidate,expected){
  if(typeof candidate!=='string')return false;
  const a=Buffer.from(candidate),b=Buffer.from(expected);
  return a.length===b.length && timingSafeEqual(a,b);
}
export function ownerMessage(update, owner){
  const m=update?.message;
  if(!Number.isSafeInteger(update?.update_id)||update.update_id<0||!m||m.chat?.type!=='private'||String(m.from?.id)!==owner||String(m.chat.id)!==owner||typeof m.text!=='string'||m.text.length>1200)return null;
  return m;
}
