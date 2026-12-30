import {test} from 'node:test';
import assert from 'node:assert/strict';
import {command,initialState} from './commands.mjs';
import {readConfig,validSecret,ownerMessage} from './config.mjs';
import {checkOfficial} from './campaigns.mjs';
import {makeServer} from './app.mjs';
import {telegram} from './telegram.mjs';
const cfg=readConfig({TELEGRAM_BOT_TOKEN:'123:fake-token',TELEGRAM_OWNER_ID:'456',DATABASE_URL:'postgresql://example/db',RENDER_EXTERNAL_URL:'https://example.onrender.com'});
const update=(id=1,text='/status',owner=456)=>({update_id:id,message:{from:{id:owner},chat:{id:owner,type:'private'},text}});
test('Config and derived webhook secret',()=>{
  assert.equal(cfg.webhook,'https://example.onrender.com/telegram/webhook');
  assert.match(cfg.secret,/^[a-f0-9]{64}$/);
  assert.equal(validSecret(cfg.secret,cfg.secret),true);
  assert.equal(validSecret('incorrect',cfg.secret),false);
  assert.throws(()=>readConfig({}));
});
test('Only private owner commands accepted',()=>{
  assert.ok(ownerMessage(update(),cfg.owner));
  assert.equal(ownerMessage(update(2,'/start',999),cfg.owner),null);
  const u=update();u.message.chat.type='group';
  assert.equal(ownerMessage(u,cfg.owner),null);
});
test('Manual progress, undo, validation, deadline',()=>{
  const state=initialState();
  assert.match(command(state,'/tasks orb'),/Phantom/);
  assert.match(command(state,'/done orb 1'),/1\/5/);
  assert.match(command(state,'/done orb 1'),/1\/5/);
  assert.match(command(state,'/status'),/1\/5/);
  assert.match(command(state,'/undo orb 1'),/0\/5/);
  assert.match(command(state,'/done orb 99'),/Cú pháp/);
  assert.match(command(state,'/deadline',{now:Date.parse('2027-01-02T00:00Z')}),/đã qua/);
});
test('Track and remove user campaign',()=>{
  const s=initialState();
  assert.match(command(s,'/track Demo | http://example.com'),/Cú pháp/);
  assert.match(command(s,'/track Demo | https://example.com/'),/Đã thêm p1/);
  assert.match(command(s,'/tasks p1'),/chưa kiểm chứng/);
  assert.match(command(s,'/done p1 2'),/1\/5/);
  assert.match(command(s,'/remove p1'),/Đã xóa/);
  assert.equal(s.custom.length,0);
  assert.equal(s.progress.p1,undefined);
});
test('Official check uses only static sources, reports HTTP separately from eligibility',async()=>{
  const called=[];
  const reports=await checkOfficial(async (url,options)=>{called.push({url,options});return new Response(null,{status:200});});
  assert.equal(called.length,2);
  assert.ok(called.every(r=>r.url.startsWith('https://docs.orbinum.network/')&&r.options.redirect==='manual'));
  assert.ok(reports.every(r=>r.reachable));
  const s=initialState();assert.match(command(s,'/check',{reports}),/không xác minh nội dung/);
});
test('Webhook HTTP auth, private owner, dedup in mocked store, health without secrets',async()=>{
  const sent=[];const seen=new Set();const state=initialState();
  const store={async handle(id,fn){if(seen.has(id))return;await fn(state);seen.add(id);}};
  const server=makeServer({cfg,store,bot:{async send(t){sent.push(t);}}});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  async function post(u,secret=cfg.secret){return fetch(url+'/telegram/webhook',{method:'POST',headers:{'x-telegram-bot-api-secret-token':secret,'content-type':'application/json'},body:JSON.stringify(u)});}
  try{
    const health=await fetch(url+'/health');assert.equal(health.status,200);assert.equal((await health.text()).includes(cfg.token),false);
    assert.equal((await post(update(1), 'wrong')).status,403);
    assert.equal((await post(update(2,'/done orb 1',999))).status,200);assert.equal(sent.length,0);
    assert.equal((await post(update(3,'/done orb 1'))).status,200);
    assert.equal((await post(update(3,'/done orb 1'))).status,200);
    assert.equal(sent.length,1);assert.match(sent[0],/1\/5/);
  }finally{await new Promise(r=>server.close(r));}
});
test('Telegram registration and text without markup in mocked API',async()=>{
  const reqs=[];
  const bot=telegram(cfg,async(url,opt)=>{reqs.push({url,body:JSON.parse(opt.body)});return {ok:true,json:async()=>({ok:true,result:true})};});
  await bot.register();await bot.send('Hello');
  assert.equal(reqs[0].body.url,cfg.webhook);
  assert.equal(reqs[0].body.secret_token,cfg.secret);
  assert.equal(reqs[0].body.drop_pending_updates,false);
  assert.equal(reqs[1].body.chat_id,cfg.owner);
  assert.equal(reqs[1].body.text,'Hello');
});
