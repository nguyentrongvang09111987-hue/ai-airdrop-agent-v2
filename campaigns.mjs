export const BUILTIN = [{
  id: 'orb',
  name: 'Orbinum — Season 1',
  url: 'https://docs.orbinum.network/community/seasons/1',
  source: 'https://docs.orbinum.network/community/orb-credits',
  info: 'Chương trình cộng đồng; dự án nêu tối đa 20 triệu ORB cho cả Season 1, không phải tiền thưởng mỗi người. Ngưỡng 150 credits trong cả mùa; cần tài khoản đủ xác minh và đạt điều kiện. Tài liệu liệt kê Phantom; chưa thử trên iPhone. Testnet ORB không có giá trị. TGE/phần thưởng không bảo đảm.',
  checked: '30/12/2026',
  deadline: '2026-12-31T23:59:00Z',
  deadlineName: 'Mốc xác minh Genesis (không phải kết thúc cả mùa)',
  tasks: [
    'Đọc quy tắc, điều kiện quốc gia và nguồn chính thức; xác minh tên miền.',
    'Tự đăng ký và kiểm tra liên kết Google, ví, Discord, Telegram, X nếu phù hợp.',
    'Tự làm nhiệm vụ miễn phí hợp lệ trong dashboard; không spam hay dùng nhiều tài khoản.',
    'Tự kiểm tra số credits, điều kiện xác minh và các mốc thời gian.',
    'Kiểm tra thông báo TGE/claim chính thức; không nộp phí để nhận airdrop.'
  ]
}];
export const GENERIC_TASKS = [
  'Xác minh dự án, website và quy tắc chính thức.',
  'Đọc điều kiện tham gia, chi phí và rủi ro; bỏ qua nếu yêu cầu nạp tiền.',
  'Tự thực hiện nhiệm vụ miễn phí được phép.',
  'Tự kiểm tra điểm và trạng thái đủ điều kiện trên website chính thức.',
  'Theo dõi thời hạn và thông báo claim chính thức.'
];
export function allCampaigns(state) {return [...BUILTIN, ...(state.custom || [])];}
export function findCampaign(state, id) {return allCampaigns(state).find(c=>c.id===id);}
export function safePublicLink(raw) {
  try {
    const u=new URL(raw);
    if (u.protocol!=='https:' || u.username || u.password || u.port || !u.hostname.includes('.') || u.href.length>400) return null;
    return u.href;
  } catch {return null;}
}
export async function checkOfficial(fetcher=fetch) {
  const urls=[...new Set(BUILTIN.flatMap(c=>[c.url,c.source]))];
  const reports=await Promise.all(urls.map(async url=>{
    try {
      const opts={method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(5500)};
      let r=await fetcher(url,opts);
      if(r.status===405 || r.status===501) {
        r=await fetcher(url,{...opts,method:'GET'});
        await r.body?.cancel();
      }
      return {url,status:r.status,reachable:r.ok};
    } catch {return {url,status:null,reachable:false};}
  }));
  return reports;
}
