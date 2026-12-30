import {allCampaigns,findCampaign,GENERIC_TASKS,safePublicLink} from './campaigns.mjs';
export const initialState=()=>({custom:[],progress:{},nextId:1,lastCheck:null});
const warning='🔒 Không nhập seed phrase/private key. Không nạp tiền để nhận thưởng. Không cam kết thu nhập.';
const help='🤖 AI Airdrop Agent V2 — bán tự động\n\n/campaigns — danh sách dự án\n/tasks orb — xem việc cần làm\n/done orb 1 — tự xác nhận đã làm việc số 1\n/undo orb 1 — bỏ dấu đã làm\n/status — tiến độ\n/deadline — các mốc thời gian\n/check — kiểm tra truy cập nguồn chính thức\n/track Tên dự án | https://website-chinh-thuc — thêm dự án tự kiểm chứng\n/remove ID — xóa dự án tự thêm\n/help — hướng dẫn\n\nBot không truy cập ví, không tự claim, không tự hoàn thành nhiệm vụ thật.\n'+warning;
const fmt=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false});
function count(state,c){return c.tasks.filter((_,i)=>state.progress[c.id]?.[i+1]).length;}
function deadline(c,now){
  if(!c.deadline)return '';
  const d=Date.parse(c.deadline);
  const hours=Math.ceil((d-now)/3600000);
  return '\n'+c.deadlineName+': '+fmt(d)+' VN — '+(d>now?'còn khoảng '+hours+' giờ':'đã qua; hỏi lại dự án');
}
function getCommand(text){
  const m=text.trim().match(/^(\/\w+)(?:@[a-z0-9_]+)?(?:\s+([\s\S]*))?$/i);
  return m?[m[1].toLowerCase(),(m[2]||'').trim()]:['',''];
}
export function command(state,text,{now=Date.now(),reports=null}={}){
  const [cmd,arg]=getCommand(text);
  const [id,rawNum,...rest]=arg.toLowerCase().split(/\s+/);
  const c=findCampaign(state,id);
  if(cmd==='/start'||cmd==='/help'||!cmd)return help;
  if(cmd==='/campaigns'){
    return '🎯 Dự án đang theo dõi (không xác nhận đủ điều kiện hiện tại)\n\n'+allCampaigns(state).map(p=>p.id+' · '+p.name+' — '+count(state,p)+'/'+p.tasks.length+' mục\n'+(p.checked?'Nguồn đọc ngày '+p.checked:'Do bạn tự thêm, chưa xác minh')+deadline(p,now)).join('\n\n')+'\n\nXem /tasks orb hoặc /tasks ID';
  }
  if(cmd==='/tasks'){
    if(!c)return 'Không tìm thấy ID. Xem /campaigns.';
    return '📋 '+c.name+'\n'+(c.info||'Link do bạn cung cấp, chưa kiểm chứng.')+deadline(c,now)+'\n\n'+c.tasks.map((t,i)=>(state.progress[c.id]?.[i+1]?'✅ ':'⬜ ')+(i+1)+'. '+t).join('\n')+'\n\n'+c.url+(c.source?'\n'+c.source:'')+'\n\nTự đánh dấu: /done '+c.id+' 1\n'+warning;
  }
  if(cmd==='/done'||cmd==='/undo'){
    const n=Number(rawNum);
    if(!c||!/^\d+$/.test(rawNum||'')||!Number.isInteger(n)||n<1||n>c.tasks.length||rest.length)return 'Cú pháp: /'+cmd.slice(1)+' orb 1';
    state.progress[c.id] ||= {};
    if(cmd==='/done')state.progress[c.id][n]=new Date(now).toISOString();
    else delete state.progress[c.id][n];
    return (cmd==='/done'?'✅ Đã lưu tự xác nhận':'↩️ Đã bỏ dấu')+' '+c.name+' — việc '+n+'\nTiến độ checklist: '+count(state,c)+'/'+c.tasks.length+'.\nKhông phải điểm/thưởng đã xác nhận trên dự án.';
  }
  if(cmd==='/status'){
    return '📊 Tiến độ tự ghi nhận\n'+allCampaigns(state).map(p=>p.id+' · '+p.name+': '+count(state,p)+'/'+p.tasks.length).join('\n')+'\n\nKiểm tra link lần cuối: '+(state.lastCheck?fmt(state.lastCheck.at)+' VN':'chưa có')+'\nDùng /check hoặc /tasks ID.\n'+warning;
  }
  if(cmd==='/deadline')return allCampaigns(state).filter(p=>p.deadline).map(p=>p.name+deadline(p,now)).join('\n\n')||'Chưa có mốc được lưu.';
  if(cmd==='/check'){
    if(!reports)return 'Chưa kiểm tra được nguồn. Thử lại.';
    state.lastCheck={at:new Date(now).toISOString(),reports};
    return '🔎 Trạng thái truy cập nguồn đã lưu lúc '+fmt(now)+' VN\n'+reports.map(r=>(r.reachable?'✅ ': '⚠️ ')+r.url+' — '+(r.status?'HTTP '+r.status:'không kết nối được')).join('\n')+'\n\nChỉ kiểm tra phản hồi HTTP, không xác minh nội dung còn đúng hay đủ điều kiện. Link tự thêm không được máy chủ truy cập.';
  }
  if(cmd==='/track'){
    const parts=arg.split('|').map(s=>s.trim());
    const [name,url]=parts;
    const link=safePublicLink(url);
    if(parts.length!==2||!name||name.length>60||!link)return 'Cú pháp: /track Tên dự án | https://website-chinh-thuc';
    if(state.custom.length>=10)return 'Đã đạt giới hạn 10 dự án tự thêm. Dùng /remove ID.';
    if(allCampaigns(state).some(c=>c.url===link))return 'Link này đã có trong danh sách.';
    const p={id:'p'+state.nextId++,name,url:link,tasks:[...GENERIC_TASKS]};
    state.custom.push(p);
    return 'Đã thêm '+p.id+' · '+p.name+' (chưa xác minh)\n/tasks '+p.id+' để xem checklist.\n'+warning;
  }
  if(cmd==='/remove'){
    const i=state.custom.findIndex(p=>p.id===id);
    if(i<0)return 'Chỉ xóa được ID dự án do bạn tự thêm.';
    const [p]=state.custom.splice(i,1);delete state.progress[id];
    return 'Đã xóa '+p.name+' và tiến độ của dự án đó.';
  }
  return help;
}
