import {readConfig} from './config.mjs';
import {createStore} from './store.mjs';
import {telegram} from './telegram.mjs';
import {makeServer} from './app.mjs';
async function main(){
  let cfg;
  try{cfg=readConfig();}catch(e){console.error(e.message);process.exitCode=1;return;}
  let store;
  try{store=await createStore(cfg);}catch{console.error('Không kết nối/khởi tạo được PostgreSQL; kiểm tra DATABASE_URL.');process.exitCode=1;return;}
  const bot=telegram(cfg);
  let ready=false;
  const server=makeServer({cfg,store,bot,isReady:()=>ready});
  server.listen(cfg.port,'0.0.0.0',()=>console.log('AI Airdrop Agent V2 listening.'));
  async function register(){
    for(let i=0;i<4;i++){
      try{await bot.register();ready=true;console.log('Telegram webhook ready.');return;}
      catch{console.warn('Chưa đăng ký được webhook; thử lại.');await new Promise(r=>setTimeout(r,3000));}
    }
    console.error('Đăng ký webhook thất bại. Kiểm tra token & URL.');
    server.close();await store.close();process.exit(1);
  }
  void register();
  let stopping=false;
  async function stop(){if(stopping)return;stopping=true;ready=false;server.close(async()=>{await store.close();process.exit(0);});setTimeout(()=>process.exit(1),20000).unref();}
  process.on('SIGTERM',stop);process.on('SIGINT',stop);
}
await main();
