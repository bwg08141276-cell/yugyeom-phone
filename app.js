const $=s=>document.querySelector(s);
const W=283,H=978;
// 열린 폰 이미지 기준 버튼 위치 [이름, 중심x, 중심y, 너비, 높이]
const K=[["sl",59,556,46,34],["msg",227,556,46,34],["sr",59,605,46,34],["cam",227,605,46,34],["ok",143,583,46,44],["u",143,545,34,22],["d",143,621,34,22],["l",102,583,22,34],["r",183,583,22,34],["call",65,651,60,34],["c",143,661,56,30],["end",221,651,60,34],
["1",67,709,66,36],["2",143,709,66,36],["3",218,709,66,36],["4",67,757,66,36],["5",143,757,66,36],["6",218,757,66,36],["7",67,805,66,36],["8",143,805,66,36],["9",218,805,66,36],["*",67,853,66,36],["0",143,853,66,36],["#",218,853,66,36]];
$("#hs").innerHTML=K.map(k=>`<div class="hs" data-k="${k[0]}" style="left:${(k[1]-k[3]/2)/W*100}%;top:${(k[2]-k[4]/2)/H*100}%;width:${k[3]/W*100}%;height:${k[4]/H*100}%"></div>`).join("");
document.querySelectorAll(".hs").forEach(e=>{const on=()=>{e.classList.add("dn");key(e.dataset.k)},off=()=>e.classList.remove("dn");e.onpointerdown=on;e.onpointerup=off;e.onpointerleave=off;e.onpointercancel=off});
addEventListener("keydown",e=>{if(open&&tgt()&&physKey(e)){e.preventDefault();return}const m={ArrowUp:"u",ArrowDown:"d",ArrowLeft:"l",ArrowRight:"r",Enter:"ok",Backspace:"c",Escape:"end",F1:"sl",F2:"sr"}[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:(e.key==="Delete"?"call":""));if(m){e.preventDefault();key(m)}});

// ---- 저장 ----
let st={};try{st=JSON.parse(localStorage.getItem("yg1")||"{}")}catch(e){}
// 저장 데이터 형식 맞추기: 버전 3·4 데이터는 지우지 않고 옮김 (연락처·통화기록 번호만 새 번호로)
// 콘텐츠가 들어가기 전의 아주 옛 데이터(버전 3 미만)만 새 data.js 내용으로 바꿈
function migrate(){
 if(st.v===DATA_VERSION)return;
 if(st.v===3||st.v===4){const OLD=/^010-(\*{4}|1000)-000\d$/;const tn=n=>(CONTACTS.find(c=>c.n===n)||{}).tel;
  (st.contacts||[]).forEach(c=>{if(OLD.test(c.tel)&&tn(c.n))c.tel=tn(c.n)});
  (st.calls||[]).forEach(c=>{if(OLD.test(c.num)&&tn(c.name))c.num=tn(c.name);delete c.script})}
 else if(st.v===7){  // 버전 7 → 8: 가상 번호의 가운데 자리만 1000 → 0000으로 (연락처·메모·보낸 문자는 그대로 둠)
  const nn=v=>typeof v==="string"?v.replace(/^(n:)?(010)(-?)1000(-?)(000[1-9])$/,(m,a,b,c,d,e)=>(a||"")+b+c+"0000"+d+e).replace(/^(n:)?(02)(-?)1000(-?)(001[01])$/,(m,a,b,c,d,e)=>(a||"")+b+c+"0000"+d+e):v;
  (st.contacts||[]).forEach(c=>{c.tel=nn(c.tel)});(st.calls||[]).forEach(c=>{c.num=nn(c.num)});
  (st.sent||[]).forEach(m=>{m.num=nn(m.num);m.room=nn(m.room)});(st.drafts||[]).forEach(d=>{d.num=nn(d.num);d.rk=nn(d.rk)});
  ["rd","once"].forEach(f=>{if(st[f])st[f]=Object.fromEntries(Object.entries(st[f]).map(([k,v])=>[nn(k),v]))})}
 else ["contacts","calls","memos","mdraft","rd"].forEach(k=>delete st[k]);
 st.v=DATA_VERSION;try{localStorage.setItem("yg1",JSON.stringify(st))}catch(e){}}
migrate();
// 통화기록: data.js 형식(날짜, 시간, 구분, "분:초")을 화면용으로 바꿈. 번호는 연락처에서 연결
const CTYPE={"수신":"in","발신":"out","부재중":"miss",in:"in",out:"out",miss:"miss"};
const toSec=d=>{if(typeof d==="number")return d;const m=/^(\d+):(\d{2})$/.exec(String(d||"").trim());return m?(+m[1])*60+(+m[2]):0};
const telOf=n=>(CONTACTS.find(c=>c.n===n)||{}).tel||"";
const baseCalls=()=>CALLS.map(c=>({type:CTYPE[c.type]||c.type,name:c.name,num:c.num||telOf(c.name),at:c.at||(String(c.date).slice(5)+" "+c.time),dur:toSec(c.dur)}));
st.contacts=st.contacts||CONTACTS.map(c=>({...c}));st.calls=st.calls||baseCalls();st.rd=st.rd||{};if(st.vol==null)st.vol=3;st.mute=!!st.mute;
const save=()=>{try{localStorage.setItem("yg1",JSON.stringify(st))}catch(e){}};
// 메모: 직접 수정하기 전까지는 data.js의 MEMOS를 그대로 보여줌 (data.js를 고치면 바로 반영)
// 메모 목록은 작성일 기준 날짜순(오래된 것 → 최신) (같은 날이면 원래 순서)
const memos=()=>(st.memos||MEMOS.map((m,i)=>({id:m.id||"m"+i,...m}))).map((m,i)=>({m,i})).sort((a,b)=>String(a.m.created||"").localeCompare(String(b.m.created||""))||a.i-b.i).map(x=>x.m);
const ownMemos=()=>{if(!st.memos)st.memos=MEMOS.map((m,i)=>({id:m.id||"m"+i,...m}));return st.memos};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nowStamp=()=>pdate()+" "+hm();
// ---- 효과음 (Web Audio API로 코드에서 직접 만든 소리. 오디오 컨텍스트는 하나만 사용) ----
// 처음 화면을 누르거나 키를 누른 순간에 소리를 켬 (브라우저 자동 재생 제한)
const AUD={ctx:null,out:null,loopT:null};
function actx(){try{if(!AUD.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AUD.ctx=new C();
  AUD.out=AUD.ctx.createGain();const lp=AUD.ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3600;AUD.out.connect(lp);lp.connect(AUD.ctx.destination)}
 if(AUD.ctx.state==="suspended")AUD.ctx.resume();return AUD.ctx}catch(e){return null}}
["pointerdown","touchstart","keydown"].forEach(ev=>addEventListener(ev,()=>{actx()},{capture:true,passive:true}));
const VOL=[0,.3,.5,.7,.85,1];                     // 음량 1~5 (기본 3, 크지 않게)
// notes: [주파수(또는 [주파수1, 주파수2]), 시작(초), 길이(초), 파형, 세기]
// ch: 같은 채널의 이전 소리는 끊고 새 소리만 (소리가 겹쳐 쌓이지 않게)
function play(notes,ch){if(st.mute)return;const c=actx();if(!c||c.state!=="running"&&c.state!=="suspended")return;
 try{AUD.out.gain.value=.2*(VOL[st.vol]??.7);stopCh(ch);const ns=[],t0=c.currentTime+.005;
  notes.forEach(([f,at,d,type,g])=>{(Array.isArray(f)?f:[f]).forEach(fr=>{const o=c.createOscillator(),v=c.createGain(),s=t0+at,e=s+d;
   o.type=type||"square";o.frequency.value=fr;v.gain.setValueAtTime(0,s);v.gain.linearRampToValueAtTime(g,s+.004);v.gain.setValueAtTime(g,Math.max(s+.005,e-.012));v.gain.linearRampToValueAtTime(0,e);
   o.connect(v);v.connect(AUD.out);o.start(s);o.stop(e+.02);ns.push(o)})});
  if(ch)AUD[ch]=ns}catch(e){}}
function stopCh(ch){if(!ch)return;(AUD[ch]||[]).forEach(o=>{try{o.stop()}catch(e){}});AUD[ch]=[]}
// 숫자 키: 실제 전화기와 같은 DTMF 두 음 (숫자마다 다른 소리)
const DTMF={"1":[697,1209],"2":[697,1336],"3":[697,1477],"4":[770,1209],"5":[770,1336],"6":[770,1477],"7":[852,1209],"8":[852,1336],"9":[852,1477],"*":[941,1209],"0":[941,1336],"#":[941,1477]};
const SND={
 key:k=>play([[DTMF[k]||[941,1336],0,.09,"sine",.3]],"ui"),               // 숫자 입력
 tap:()=>play([[1250,0,.025,"square",.12]],"ui"),                           // 화면 자판 글자 입력
 nav:()=>play([[620,0,.035,"square",.2]],"ui"),                             // 방향키 이동
 sel:()=>play([[1047,0,.05,"square",.2],[1568,.065,.07,"square",.2]],"ui"),  // 메뉴 선택
 cancel:()=>play([[392,0,.08,"square",.22]],"ui"),                          // 뒤로 가기
 err:()=>play([[175,0,.24,"square",.28]],"ui"),                             // 오류
 save:()=>play([[880,0,.05,"square",.18],[1175,.06,.05,"square",.18],[1568,.12,.09,"square",.18]],"ui"),  // 저장 완료
 pinErr:()=>play([[262,0,.11,"square",.26],[196,.15,.16,"square",.26]],"ui"),  // 비밀번호 오류
 unlock:()=>play([[1568,0,.05,"triangle",.32],[2093,.06,.11,"triangle",.32]],"ui"),  // 잠금 해제
 dial:()=>play([[[480,620],0,.13,"sine",.22]],"ui"),                        // 통화 버튼 (발신)
 conn:()=>play([[1760,0,.04,"sine",.26],[1760,.09,.06,"sine",.26]],"ui"),    // 통화 연결
 tick:()=>play([[1400,0,.018,"sine",.06]],"tk"),                            // 통화 중 대사가 바뀔 때 (아주 작게)
 end:()=>play([[660,0,.12,"square",.2],[440,.15,.2,"square",.2]],"ui"),      // 통화 종료
 open:()=>play([[523,0,.05,"square",.18],[784,.06,.05,"square",.18],[1047,.12,.08,"square",.18]],"ui"),
 close:()=>play([[1047,0,.05,"square",.18],[784,.06,.05,"square",.18],[523,.12,.08,"square",.18]],"ui"),
 send:()=>play([[784,0,.05,"square",.16],[988,.07,.05,"square",.16],[1319,.14,.05,"square",.16],[1760,.21,.09,"square",.16]],"ui"),  // 문자 전송
 msg:()=>play([[1319,0,.07,"square",.2],[1568,.09,.07,"square",.2],[2093,.18,.07,"square",.2],[1568,.27,.07,"square",.2],[2093,.36,.14,"square",.2]],"mg")};  // 문자 수신
// 연결 대기음 (Calling 화면): 1초 울리고 2초 쉬기를 반복
function waitOn(){waitOff();const one=()=>play([[[440,480],0,1,"sine",.16]],"lp");one();AUD.loopT=setInterval(one,3000)}
function waitOff(){clearInterval(AUD.loopT);AUD.loopT=null;stopCh("lp")}
let ringT;
const ringOn=()=>{ringOff();const r=()=>play([[1047,0,.12,"square",.2],[1319,.14,.12,"square",.2],[1047,.28,.12,"square",.2],[1319,.42,.12,"square",.2]],"rg");r();ringT=setInterval(r,1800)};
const ringOff=()=>{clearInterval(ringT);stopCh("rg")};

// ---- 화면 ----
let S=[{k:"idle"}],open=false,z=false;
const T=()=>S[S.length-1];
const go=o=>{S.push(o);render()};
const bk=()=>{if(S.length>1)S.pop();render()};
const home=()=>{S=[{k:"idle"}];render()};
const lst=(title,items,pick,o={})=>({k:"lst",title,items,pick,i:0,head:o.head,oncall:o.oncall,row:o.row,tabs:o.tabs,ti:0,lk:o.lk});
const digits=n=>String(n||"").replace(/\D/g,"");
const nameOf=n=>{const d=digits(n);return d?(st.contacts.find(c=>digits(c.tel)===d)||{}).n||"":""};
// 이름 없이 번호만 저장된 연락처인지 (그런 번호는 "알 수 없는 번호" 대신 번호를 보여줌)
const savedNoName=n=>{const d=digits(n);return !!d&&st.contacts.some(c=>digits(c.tel)===d&&!c.n)};
// 통화 화면의 이름 줄 + 번호 줄
const whoHtml=(name,num)=>name?`<div class="nm">${esc(name)}</div><div class="n7">${esc(fmt(num))}</div>`:savedNoName(num)?`<div class="nm">${esc(fmt(num))}</div>`:`<div class="nm">알 수 없는 번호</div><div class="n7">${esc(fmt(num))}</div>`;
// 번호 표시: 숫자만 입력하면 010-0000-0001처럼 하이픈을 넣어 보여줌 (*, #이 있으면 그대로)
const fmt=n=>{n=String(n||"");if(!/^\d+$/.test(n))return n;
 if(n.startsWith("02")){if(n.length<3)return n;if(n.length<6)return n.slice(0,2)+"-"+n.slice(2);if(n.length<10)return n.slice(0,2)+"-"+n.slice(2,5)+"-"+n.slice(5);return n.slice(0,2)+"-"+n.slice(2,6)+"-"+n.slice(6)}  // 서울 02 번호
 if(n.length<4)return n;if(n.length<8)return n.slice(0,3)+"-"+n.slice(3);return n.slice(0,3)+"-"+n.slice(3,7)+"-"+n.slice(7)};
const p2=n=>String(n).padStart(2,"0");
// 휴대폰 속 시계: data.js의 PHONE.date/time에서 시작해 실제 시간만큼 흐름
const T0=Date.now(),PD0=PHONE.date.split(".").map(Number),PT0=String(PHONE.time||"12:00").split(":").map(Number);
const BASE=new Date(PD0[0],PD0[1]-1,PD0[2],PT0[0],PT0[1]||0,0).getTime();
const pnow=()=>new Date(BASE+Date.now()-T0);
const pdate=()=>{const d=pnow();return d.getFullYear()+"."+p2(d.getMonth()+1)+"."+p2(d.getDate())};
const pdow=()=>"일월화수목금토"[pnow().getDay()];
const hm=()=>{const d=pnow();return p2(d.getHours())+":"+p2(d.getMinutes())};
const stamp=()=>pdate().slice(5)+" "+hm();
const mmss=s=>p2(Math.floor(s/60))+":"+p2(s%60);
// 메뉴
function openItem(n){if(typeof PRIVATE_FILES!=="undefined"&&PRIVATE_FILES.menu===n)go({k:"pin",to:"files",title:n,buf:"",err:0});else if(n==="전화번호부")openPb();else if(n==="통화기록")openLog();else if(n==="설정")openSet();else if(n==="메모장")openMemo();else if(n==="메시지")openMsg();else if(n==="사진첩")openGal(false);else if(n==="음악")openMp3();else if(n==="비밀 폴더")go({k:"pin",buf:"",err:0});else if(n==="PRIVATE")go({k:"pin",to:"files",title:"PRIVATE",buf:"",err:0});else go({k:"stub",title:n})}
const openMenu=()=>go(lst("메뉴",()=>MENU,i=>openItem(MENU[i])));
// 전화번호부
function openPb(){go(lst("전화번호부",()=>["＋ 새 연락처",...st.contacts.map(c=>esc(c.n||c.tel))],i=>i?openCt(i-1):newContact(),{oncall:i=>i&&startCall(st.contacts[i-1].tel,st.contacts[i-1].n)}))}
function openCt(ci){go(lst("전화번호부",()=>["통화","수정","삭제"],i=>{const c=st.contacts[ci];if(i==0)startCall(c.tel,c.n);else if(i==1)editContact(ci);else askDel(ci)},{head:()=>st.contacts[ci].n?`<div class="nm">${esc(st.contacts[ci].n)}</div>${esc(st.contacts[ci].tel)}`:`<div class="nm">${esc(st.contacts[ci].tel)}</div>`,oncall:()=>startCall(st.contacts[ci].tel,st.contacts[ci].n)}))}
function newContact(){ed("이름","Abc","",n=>{if(n.trim())ed("번호","123","",t=>{st.contacts.push({n:n.trim(),tel:t});save()})})}
function editContact(ci){const c=st.contacts[ci];ed("이름","Abc",c.n,n=>ed("번호","123",c.tel,t=>{c.n=n.trim()||c.n;c.tel=t||c.tel;save()}))}
function askDel(ci){go(lst("삭제할까요?",()=>["예","아니오"],i=>{if(i==0){st.contacts.splice(ci,1);save();S.pop();S.pop();render()}else bk()}))}
// 글자 입력 (화면 한글 자판, 두벌식)
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",JUNG="ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const JONG=["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const VC={"ㅗㅏ":"ㅘ","ㅗㅐ":"ㅙ","ㅗㅣ":"ㅚ","ㅜㅓ":"ㅝ","ㅜㅔ":"ㅞ","ㅜㅣ":"ㅟ","ㅡㅣ":"ㅢ"};
const TC={"ㄱㅅ":"ㄳ","ㄴㅈ":"ㄵ","ㄴㅎ":"ㄶ","ㄹㄱ":"ㄺ","ㄹㅁ":"ㄻ","ㄹㅂ":"ㄼ","ㄹㅅ":"ㄽ","ㄹㅌ":"ㄾ","ㄹㅍ":"ㄿ","ㄹㅎ":"ㅀ","ㅂㅅ":"ㅄ"};
const isV=j=>JUNG.includes(j),HG=/[\u3131-\u3163]/;
const comp=h=>h.c&&h.v?String.fromCharCode(0xAC00+(CHO.indexOf(h.c)*21+JUNG.indexOf(h.v))*28+(h.t?JONG.indexOf(h.t):0)):(h.c||h.v||"");
function hin(e,j){
 let h=e.h;const set=()=>{e.val=e.hb+(h?comp(h):"")};
 const nw=x=>{e.hb+=h?comp(h):"";h=e.h=x;set()};
 if(!h){e.hb=e.val;h=e.h=isV(j)?{v:j}:{c:j};return set()}
 if(isV(j)){
  if(h.t){const t=h.t,sp=Object.keys(TC).find(k=>TC[k]===t);if(sp){h.t=sp[0];return nw({c:sp[1],v:j})}h.t="";return nw({c:t,v:j})}
  if(h.c&&!h.v){h.v=j;return set()}
  if(h.v&&!h.t&&VC[h.v+j]){h.v=VC[h.v+j];return set()}
  return nw({v:j})}
 if(h.c&&h.v&&!h.t&&JONG.indexOf(j)>0){h.t=j;return set()}
 if(h.t&&TC[h.t+j]){h.t=TC[h.t+j];return set()}
 nw({c:j})}
function bsp(e){const h=e.h;
 if(h){
  if(h.t){const sp=Object.keys(TC).find(k=>TC[k]===h.t);h.t=sp?sp[0]:""}
  else if(h.v){const sp=Object.keys(VC).find(k=>VC[k]===h.v);h.v=sp?sp[0]:null}
  else h.c=null;
  if(!h.c&&!h.v){e.h=null;e.val=e.hb}else e.val=e.hb+comp(h);return}
 e.val=e.val.slice(0,-1)}
const ed=(label,mode,val,done)=>go({k:"ed",label,mode,val,done,kb:mode!=="123",h:null,hb:""});
function typeKey(e,k){if(/[\d*#]/.test(k)&&e.val.length<(e.kb?24:16)){e.h=null;e.val+=k}}
// 지금 글자를 받는 칸 (이름/번호 입력창 또는 메모의 제목/본문)
const tgt=()=>{const s=T();if(s.k==="ed"&&s.kb)return s;if(s.k==="med")return s.f[s.fi];if(s.k==="mc")return s.f[0];return null};
const KB={lang:"ko",sh:false};
const KO={q:"ㅂ",w:"ㅈ",e:"ㄷ",r:"ㄱ",t:"ㅅ",y:"ㅛ",u:"ㅕ",i:"ㅑ",o:"ㅐ",p:"ㅔ",a:"ㅁ",s:"ㄴ",d:"ㅇ",f:"ㄹ",g:"ㅎ",h:"ㅗ",j:"ㅓ",k:"ㅏ",l:"ㅣ",z:"ㅋ",x:"ㅌ",c:"ㅊ",v:"ㅍ",b:"ㅠ",n:"ㅜ",m:"ㅡ"};
const KS={"ㅂ":"ㅃ","ㅈ":"ㅉ","ㄷ":"ㄸ","ㄱ":"ㄲ","ㅅ":"ㅆ","ㅐ":"ㅒ","ㅔ":"ㅖ"};
const ROWS=["qwertyuiop","asdfghjkl","zxcvbnm"];
const lab=c=>KB.lang==="ko"?((KB.sh&&KS[KO[c]])||KO[c]):(KB.sh?c.toUpperCase():c);
function kbKey(ch){const s=tgt();if(!s)return;
 const sv=s.val,sh=s.h&&{...s.h},sb=s.hb;
 if(HG.test(ch))hin(s,ch);else{s.h=null;s.val+=ch}
 if(s.val.length>(s.max||24)||(s.maxB&&bytes(s.val)>s.maxB)){s.val=sv;s.h=sh;s.hb=sb}
 if(T().k==="med")dirty(T());if(T().k==="mc")T().dirty=true;
 KB.sh=false;SND.tap();fxNext="k";render()}
function physKey(e){const s=tgt();if(e.ctrlKey||e.metaKey||e.altKey)return false;
 if(/^Key[A-Z]$/.test(e.code)){const c=e.code[3].toLowerCase();let ch;if(KB.lang==="ko"){ch=KO[c];if(e.shiftKey&&KS[ch])ch=KS[ch]}else ch=e.shiftKey?c.toUpperCase():c;kbKey(ch);return true}
 if(e.code==="Space"){kbKey(" ");return true}
 if(e.key==="Enter"&&T().k==="mc"){kbKey("\n");return true}
 if(e.key==="Enter"&&T().k==="med"){const m=T();if(m.fi===0){m.fi=1;fxNext="k";render()}else kbKey("\n");return true}
 if(e.key.length===1&&/[^\w\s]/.test(e.key)){kbKey(e.key);return true}
 if(e.key==="Tab"){KB.lang=KB.lang==="ko"?"en":"ko";s.h=null;render();return true}
 return false}
let kbOn=false;
function updKb(){const t=tgt(),on=open&&!!t,p=$("#kb");p.classList.toggle("on",on);const ch=on!==kbOn;kbOn=on;if(!on){if(ch&&z)layoutZoom();return}
 const r=x=>`<div class="r">${x}</div>`,bn=(c,t)=>`<button data-ch="${c}">${t||c}</button>`;
 p.innerHTML=r([..."1234567890"].map(c=>bn(c)).join(""))+ROWS.map((row,i)=>r((i==2?`<button data-a="sh" class="${KB.sh?"hi":""}">⇧</button>`:"")+[...row].map(c=>bn(lab(c))).join("")+(i==2?'<button data-a="bs">⌫</button>':""))).join("")+(t.multi?r([...".,?!~'\"()-"].map(c=>bn(esc(c))).join("")+'<button data-a="nl" class="w">줄바꿈</button>'):"")+r(`<button data-a="lang" class="w">${KB.lang==="ko"?"한/영":"영/한"}</button><button data-ch=" " class="sp">스페이스</button><button data-a="ok" class="w">확인</button><button data-a="no" class="w">취소</button>`);if(ch&&z)layoutZoom()}
$("#kb").addEventListener("pointerdown",e=>{const t=e.target.closest("button");if(!t)return;e.preventDefault();
 if(t.dataset.ch!==undefined)return kbKey(t.dataset.ch);
 const a=t.dataset.a,s=tgt();
 if(a==="ok")return key("ok");if(a==="no")return key("sr");if(a==="nl")return kbKey("\n");
 if(a==="sh")KB.sh=!KB.sh;else if(a==="lang"){KB.lang=KB.lang==="ko"?"en":"ko";s.h=null}else if(a==="bs"){bsp(s);if(T().k==="med")dirty(T());if(T().k==="mc")T().dirty=true;SND.tap();fxNext="k"}
 render()});
// 통화
// 새 통화 기록: 기존 기록 12개는 그대로 두고, 새 기록(nw)만 최근 30개까지 저장
function log(o,type,dur){st.calls.unshift({type,name:o.name,num:fmt(o.num),at:stamp(),dur:dur||0,nw:1});let k=0;st.calls=st.calls.filter(c=>!c.nw||++k<=30);save()}
// 발신 → (2.2초) 연결 → 대본이 있으면 대사를 차례로 → 종료 화면 2초 → 이전 화면으로
// 새 통화만 대본을 재생 (연락처 이름으로 대본을 찾음. 모르는 번호는 대사 없음)
function startCall(num,name){if(!num){SND.err();return}if(T().k==="call"||T().k==="cend")return;const nm=nameOf(num)||name||"",sc=CALL_SCRIPTS[nameOf(num)]||CALL_SCRIPTS[Object.keys(CALL_SCRIPTS).find(k=>/\d/.test(k)&&digits(k)===digits(num))];  // 이름 없는 번호는 번호로 대본을 찾음
 const o={k:"call",num,name:nm,dir:"out",st:"calling",t0:Date.now(),script:sc?sc.lines:null,noAuto:!!sc&&sc.autoEnd===false,lms:sc&&sc.lineMs,li:-1};
 // once:true 대본: 한 번 통화한 뒤에는 다시 걸면 연결되지 않고 끊김 (저장돼서 새로고침해도 유지)
 const sk2=sc&&sc.once?digits(num):"";st.once=st.once||{};if(sk2&&st.once[sk2]){o.script=null;o.blocked=true}
 if(T().k==="dial")S.pop();S.push(o);SND.dial();render();
 o.rt=setTimeout(()=>{if(T()===o&&o.st==="calling"&&!o.done)waitOn()},200);   // Calling 화면 연결 대기음
 o.tm=setTimeout(()=>{if(T()!==o||o.done)return;clearTimeout(o.rt);waitOff();if(o.blocked)return endCall(o);if(sk2){st.once[sk2]=1;save()}o.st="on";o.t0=Date.now();SND.conn();render();if(o.script)o.tm=setTimeout(()=>nextLine(o),CALL_TIMING.firstLine)},CALL_TIMING.connect)}
const lineMs=l=>l.ms||CALL_TIMING.lineMs;
const callSec=o=>o.st==="on"?Math.floor((Date.now()-o.t0)/1000):0;
function dlgHtml(o){const l=o.script&&o.script[o.li];if(!l)return "";return `<div class="cw">${l.who===PHONE.owner?"Me":esc(l.who)}</div><div class="clt txt">${esc(l.text)}</div>`}
// 긴 대사가 상자를 넘치면 글자를 조금씩 줄여서 상자 안에 맞춤
function fitDlg(){const b=$("#cdlg"),t=b&&b.querySelector(".clt");if(!t)return;const lc=b.closest(".lcd");lc.classList.remove("cmp");
 const fit=()=>{let f=7;t.style.fontSize="";while(b.scrollHeight>b.clientHeight+1&&f>4.6){f-=.4;t.style.fontSize=f+"cqw"}return b.scrollHeight<=b.clientHeight+1};
 if(!fit()){lc.classList.add("cmp");fit()}}  // 그래도 넘치면 위쪽 아이콘을 접어서 대사 공간을 넓힘
// 글꼴(DOS Gothic)이 늦게 받아지면 글자 크기가 바뀌므로 다시 맞춤
try{document.fonts.addEventListener("loadingdone",()=>{if(T().k==="call")fitDlg()});document.fonts.load('16px "DOSGothic"',"가")}catch(e){}
function nextLine(o){if(T()!==o||o.done)return;o.li++;
 if(o.li>=o.script.length){if(o.noAuto)return;return endCall(o)}   // autoEnd:false 대본은 마지막 대사 뒤에도 통화를 유지 (상대가 끊을 때까지)
 SND.tick();const b=$("#cdlg");if(b){b.innerHTML=dlgHtml(o);b.classList.remove("in");void b.offsetWidth;b.classList.add("in");fitDlg()}
 o.tm=setTimeout(()=>nextLine(o),o.lms||lineMs(o.script[o.li]))}
function endCall(o){if(o.done)return;o.done=true;clearTimeout(o.tm);clearTimeout(o.rt);waitOff();const sec=callSec(o);log(o,o.dir==="in"?"in":"out",sec);SND.end();
 const e={k:"cend",num:o.num,name:o.name,dur:sec};if(T()===o)S[S.length-1]=e;else S.push(e);render();
 e.tm=setTimeout(()=>{if(T()===e)leaveEnd(e)},CALL_TIMING.endedHold)}
function leaveEnd(e){clearTimeout(e.tm);if(T()===e)S.pop();if(!S.length)S=[{k:"idle"}];render()}
function incoming(){const c=st.contacts[Math.floor(Math.random()*st.contacts.length)];if(!c)return;const o={k:"inc",num:c.tel,name:c.n};S=[S[0],o];ringOn();o.tm=setTimeout(()=>reject(o),20000);render()}
function answer(o){clearTimeout(o.tm);ringOff();S=[S[0],{k:"call",num:o.num,name:o.name,dir:"in",st:"on",t0:Date.now()}];SND.conn();render()}
function reject(o){clearTimeout(o.tm);ringOff();log(o,"miss");SND.end();home()}
// 통화기록 / 설정
const CT=["전체","부재중","발신","수신"],CF=[null,"miss","out","in"];
const ICN={out:"↗",in:"↙",miss:"×"},TN={out:"발신",in:"수신",miss:"부재중"};
// 탭에 맞는 기록만, 최신순 (at: "월.일 시:분")
const callsBy=ti=>st.calls.map((c,i)=>({c,i})).filter(x=>!CF[ti]||x.c.type===CF[ti]).sort((a,b)=>String(b.c.at).localeCompare(String(a.c.at))||a.i-b.i).map(x=>x.c);
// 통화 녹음: 통화기록 목록 아래쪽에 탭 종류(발신/수신)에 맞는 녹음 파일이 보임
const RECS=typeof RECORDINGS!=="undefined"?RECORDINGS:[];
const recsBy=ti=>RECS.filter(r=>!CF[ti]||(CTYPE[r.type]||r.type)===CF[ti]);
function logItems(s){const c=callsBy(s.ti),r=recsBy(s.ti);return [...(c.length?c:["(기록 없음)"]),...r.map((x,j)=>({rec:x,first:j===0}))]}
function openLog(){go(lst("통화기록",s=>logItems(s),(i,s)=>{const x=logItems(s)[i];if(x&&x.rec)openRecPlay(x.rec);else if(x&&typeof x!=="string")openCall(x)},
 {tabs:CT,row:c=>typeof c==="string"?c:c.rec?`${c.first?'<span class="rech">통화 녹음</span>':""}<span class="ic rec">●</span><span class="cn">${esc(c.rec.file)}</span><span class="ctm">${esc(String(c.rec.date).slice(5))} ${esc(c.rec.time)}</span>`:`<span class="ic ${c.type}">${ICN[c.type]}</span><span class="cn">${esc(c.name||c.num)}</span><span class="ctm">${esc(c.at)}</span>`,
  }))}
// 녹음 듣기: 줄마다 정해진 간격으로 대화가 나오고, 재생 위치는 녹음 길이에 맞춰 흘러감 (소리 없음)
let recT=null;
const recDur=r=>toSec(r.dur)||r.lines.length*3;
const recLen=r=>r.lines.length*(CALL_TIMING.recMs||CALL_TIMING.lineMs)+600;   // 화면에서 다 듣는 데 걸리는 시간(ms)
function openRecPlay(r){go({k:"rp",r,acc:0,t0:Date.now(),play:true});SND.sel();recRun()}
function recPos(s){return Math.min(recLen(s.r),s.acc+(s.play?Date.now()-s.t0:0))}
function recShown(s){return Math.min(s.r.lines.length,Math.floor((recPos(s)-300)/(CALL_TIMING.recMs||CALL_TIMING.lineMs))+1)}
function recRun(){clearInterval(recT);recT=setInterval(recTick,200)}
function recStop(){clearInterval(recT);recT=null}
function recTick(){const s=T();if(s.k!=="rp"){recStop();return}
 const pos=recPos(s),n=recShown(s);
 if(n!==s.n){if(s.n!=null&&n>s.n)SND.tick();s.n=n;const b=$("#lcd .rpl");if(b){b.innerHTML=recLinesHtml(s);b.scrollTop=b.scrollHeight}}
 if(pos>=recLen(s.r)&&s.play){s.acc=recLen(s.r);s.play=false;s.done=true;recStop();render();return}
 recBar(s)}
function recBar(s){const p=recPos(s)/recLen(s.r),d=recDur(s.r),t=$("#lcd .rpt"),f=$("#lcd .rpf");if(t)t.textContent=mmss(Math.round(d*p))+" / "+mmss(d);if(f)f.style.width=(p*100).toFixed(1)+"%"}
const recLinesHtml=s=>s.r.lines.slice(0,Math.max(0,recShown(s))).map((l,i,arr)=>`<div class="rln${i===arr.length-1?" cur":""}"><b>${l.who===PHONE.owner?"Me":esc(l.who)}</b> ${esc(l.text)}</div>`).join("");
// 통화 상세: 과거 기록을 보기만 함 (전화를 걸지 않음)
function openCall(c){go({k:"cdet",c})}
// 메시지 (대화방별, data.js의 MESSAGES)
const msgKey=(t,m)=>t.with+"|"+m.date+"|"+m.time+"|"+m.text.slice(0,12);
const sortedMsgs=t=>t.msgs.map((m,i)=>({m,i})).sort((a,b)=>(a.m.date+a.m.time).localeCompare(b.m.date+b.m.time)||a.i-b.i).map(x=>x.m);
const isIn=m=>m.from!==PHONE.owner;
const unread=t=>t.msgs.filter(m=>isIn(m)&&m.read===false&&!st.rd[msgKey(t,m)]).length;
// ---- 메시지 ----
// 메뉴: 새 메시지 작성 / 받은 메시지함 / 보낸 메시지함 / 임시보관함
// 받은 메시지함 = data.js의 MESSAGES 대화방 + 내가 보낸 메시지(st.sent). 원래 메시지는 바뀌지 않음
// 내가 보낸 메시지(st.sent)와 임시보관함(st.drafts)은 이 폰 저장 공간(yg1)에만 저장
const bytes=t=>[...String(t)].reduce((a,c)=>a+(c.charCodeAt(0)>127?2:1),0);   // 한글 2바이트, 영문·숫자 1바이트
const toLabel=n=>nameOf(n)||fmt(digits(n))||"";
// 번호에 맞는 대화방 키: data.js 대화방(이름의 번호가 같으면) → 없으면 번호로 새 대화방
const roomKeyOf=n=>{const d=digits(n),t=MESSAGES.find(t=>d&&digits(telOf(t.with))===d);return t?"m:"+t.with:"n:"+d};
function rooms(){const S2=st.sent||[],own=m=>({from:PHONE.owner,date:m.date,time:m.time,read:true,text:m.text,sid:m.id});
 const base=MESSAGES.map(t=>({key:"m:"+t.with,with:t.with,cn:t.with,tel:telOf(t.with),msgs:t.msgs.concat(S2.filter(m=>m.room==="m:"+t.with).map(own))}));
 const ex=[];S2.slice().reverse().forEach(m=>{if(m.room.startsWith("m:")&&MESSAGES.some(t=>"m:"+t.with===m.room))return;
  let r=ex.find(x=>x.key===m.room);if(!r){r={key:m.room,with:toLabel(m.num),cn:nameOf(m.num),tel:m.num,msgs:[]};ex.push(r)}r.msgs.push(own(m))});
 const last=r=>{const L=sortedMsgs(r),m=L[L.length-1];return m?m.date+m.time:""};
 return base.concat(ex).map((r,i)=>({r,i,k:last(r)})).sort((a,b)=>a.k.localeCompare(b.k)||a.i-b.i).map(x=>x.r)}  // 마지막 메시지 날짜 오름차순 (오래된 대화방이 위)
const roomBy=k=>rooms().find(r=>r.key===k);
const MSGM=["새 메시지 작성","받은 메시지함","보낸 메시지함","임시보관함"];
function openMsg(){go(lst("메시지",()=>MSGM,i=>{if(i==0)newMsg();else if(i==1)openInbox();else if(i==2)openSent();else openDrafts()},
 {row:(m,i)=>{const n=i==1?MESSAGES.reduce((a,t)=>a+unread(t),0):i==2?(st.sent||[]).length:i==3?(st.drafts||[]).length:0;
  return `<span class="cn">${i+1}. ${m}</span>${n?`<span class="td">${i==1?`<em>${n}</em>`:n}</span>`:""}`}}))}
function openInbox(){go(lst("받은 메시지함",()=>{const R2=rooms();return R2.length?R2:["(메시지 없음)"]},i=>{const t=rooms()[i];if(t)openThr(t)},
 {row:t=>{if(typeof t==="string")return t;const L=sortedMsgs(t),m=L[L.length-1]||{},u=unread(t);
  return `<span class="tw"><span class="tn">${esc(t.with)}${u?` <em>${u}</em>`:""}</span><span class="tp">${m.from===PHONE.owner?"↗ ":""}${esc(m.text||"")}</span></span><span class="td">${esc(String(m.date||"").slice(5))}</span>`},
  oncall:i=>{const t=rooms()[i];if(t)startCall(t.tel,t.cn)}}))}
function openThr(t){t.msgs.forEach(m=>{if(isIn(m)&&m.read===false)st.rd[msgKey(t,m)]=1});save();go({k:"thr",rk:t.key,sc:-1})}
// 새 메시지: 받는 사람 고르기 (번호 직접 입력 또는 전화번호부)
function newMsg(){go(lst("받는 사람",()=>["번호 직접 입력",...st.contacts.map(c=>esc(c.n||c.tel))],i=>{
  if(i===0)ed("받는 번호","123","",t=>{if(digits(t))compose(t)});else{const c=st.contacts[i-1];if(c)compose(c.tel)}},{lk:"선택"}))}
// 작성 화면 (메모장과 같은 화면 자판). did: 임시보관함에서 이어 쓰는 경우
function compose(num,rk,did,text){go({k:"mc",num:fmt(digits(num)),rk:rk||roomKeyOf(num),did:did||null,dirty:false,f:[{val:text||"",h:null,hb:"",max:1000,maxB:2000,multi:true}]})}
function mcText(o){return o.f[0].val.replace(/\s+$/,"")}
function putDraft(o){const tx=mcText(o);if(!tx)return false;st.drafts=st.drafts||[];
 let d=o.did&&st.drafts.find(x=>x.id===o.did);if(d){d.text=tx;d.num=o.num;d.rk=o.rk;d.saved=nowStamp()}else{d={id:"d"+Date.now(),num:o.num,rk:o.rk,text:tx,saved:nowStamp()};st.drafts.unshift(d);o.did=d.id}
 save();return true}
// 종료 키·폴더 닫기로 나가면 쓰던 내용을 임시보관함에 자동 저장
function autoDraft(o){if(o.dirty)putDraft(o)}
function mcCancel(o){if(!o.dirty||!mcText(o)){SND.cancel();return bk()}SND.sel();
 go(lst("임시보관함에 저장할까요?",()=>["예","아니오"],i=>{const c=S[S.length-2];if(i==0){putDraft(c);SND.save()}else SND.cancel();S.pop();S.pop();render()}))}
// 전송: "전송 중…" → "전송 완료" → 그 사람 대화방으로
function sendMc(o){const tx=mcText(o);if(!tx){SND.err();return render()}
 st.sent=st.sent||[];const m={id:"s"+Date.now(),num:o.num,room:o.rk,date:pdate(),time:hm(),text:tx};st.sent.push(m);
 if(o.did)st.drafts=(st.drafts||[]).filter(x=>x.id!==o.did);save();sendAnim(o.num,o.rk)}
function sendAnim(num,rk){const w={k:"msnd",num,ph:0};SND.send();
 if(T().k==="mc")S[S.length-1]=w;else S.push(w);render();
 setTimeout(()=>{if(T()!==w)return;w.ph=1;SND.save();render();
  setTimeout(()=>{if(T()!==w)return;S.pop();
   while(S.length>1&&!(T().k==="thr"&&T().rk===rk)&&!(T().k==="lst"&&T().title==="메시지"))S.pop();
   if(T().k==="thr"){T().sc=-1;render()}else{if(S.length===1)openMsg();const r=roomBy(rk);if(r)openThr(r);else render()}},800)},1400)}
// 보낸 메시지함: 내가 보낸 메시지만 최신순. 열어서 보고 지울 수 있음
const sentList=()=>(st.sent||[]).slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)||b.id.localeCompare(a.id));
const msgRow=(who,text,date)=>`<span class="tw"><span class="tn">${esc(who)}</span><span class="tp">${esc(text)}</span></span><span class="td">${esc(String(date||"").slice(5,10))}</span>`;
function openSent(){go(lst("보낸 메시지함",()=>{const L=sentList();return L.length?L:["(보낸 메시지 없음)"]},i=>{const m=sentList()[i];if(m)go({k:"smv",id:m.id,sc:0})},
 {lk:"열기",row:m=>typeof m==="string"?m:msgRow(toLabel(m.num),m.text,m.date)}))}
function askDelSent(id){go(lst("삭제할까요?",()=>["예","아니오"],i=>{if(i==0){st.sent=(st.sent||[]).filter(x=>x.id!==id);save();SND.save();S.pop();S.pop();render()}else{SND.cancel();bk()}}))}
// 임시보관함: 보내려다 만 메시지. 이어 쓰기 / 전송 / 삭제
const draftList=()=>st.drafts||[];
function openDrafts(){go(lst("임시보관함",()=>{const L=draftList();return L.length?L:["(저장된 메시지 없음)"]},i=>{const d=draftList()[i];if(d)draftOpts(d.id)},
 {lk:"열기",row:d=>typeof d==="string"?d:msgRow(toLabel(d.num),d.text,d.saved)}))}
function draftOpts(id){const D=()=>draftList().find(x=>x.id===id);
 go(lst("임시보관함",()=>["이어 쓰기","전송","삭제"],i=>{const d=D();if(!d)return bk();
  if(i==0){S.pop();compose(d.num,d.rk,d.id,d.text)}
  else if(i==1){S.pop();st.sent=st.sent||[];st.sent.push({id:"s"+Date.now(),num:d.num,room:d.rk,date:pdate(),time:hm(),text:d.text});st.drafts=draftList().filter(x=>x.id!==id);save();sendAnim(d.num,d.rk)}
  else go(lst("삭제할까요?",()=>["예","아니오"],j=>{if(j==0){st.drafts=draftList().filter(x=>x.id!==id);save();SND.save();S.pop();S.pop();render()}else{SND.cancel();bk()}}))},
  {head:()=>{const d=D();return d?`<div class="dh">${esc(toLabel(d.num))}</div><div class="dp">${esc(d.text)}</div>`:""}}))}
// 사진첩 / 비밀 폴더 (data.js의 GALLERY, PRIVATE)
const photosOf=pv=>pv?PRIVATE.photos:GALLERY;
function openGal(pv){go({k:"gal",pv,i:0})}
// 폴더 나가기: 사진 화면과 목록을 닫고 그 전 화면으로 (비밀 폴더는 다시 잠김)
function outGal(){while(S.length>1&&(T().k==="pv"||T().k==="gal"))S.pop();render()}
// PRIVATE: 비밀 파일 목록 → 본문 보기 (목록을 나가면 다시 잠김)
PRIVATE_FILES.files.sort((a,b)=>String(a.date||"").localeCompare(String(b.date||"")));  // 비밀 폴더: 날짜 오름차순
function openFiles(){go(lst(PRIVATE_FILES.title||"PRIVATE",()=>PRIVATE_FILES.files.length?PRIVATE_FILES.files:["(파일 없음)"],i=>{const f=PRIVATE_FILES.files[i];if(f)go({k:"fv",fi:i,sc:0})},
 {lk:"열기",head:PRIVATE_FILES.sub?()=>esc(PRIVATE_FILES.sub):undefined,row:f=>typeof f==="string"?f:`<span class="fn">${esc(f.name)}</span>${String(f.name).startsWith(f.date)?"":`<span class="fdt">${esc(f.date)}</span>`}`}))}
// 메모장
function openMemo(){go(lst("메모장",()=>{const r=["＋ 새 메모"];if(st.mdraft)r.push("↺ 작성 중이던 메모");return r.concat(memos())},
 i=>{const off=st.mdraft?2:1;if(i===0)memoEdit(null);else if(st.mdraft&&i===1)memoEdit(st.mdraft.id,st.mdraft);else{const m=memos()[i-off];if(m)go({k:"mv",id:m.id,sc:0})}},
 {row:m=>typeof m==="string"?esc(m):`<span class="mt1">${esc(m.title||"(제목 없음)")}</span><span class="md1">${esc(String(m.created||"").slice(0,10))}</span>`,
  head:()=>memos().length?"":"저장된 메모가 없어요"}))}
function memoEdit(id,dr){const m=id&&memos().find(x=>x.id===id);
 const fl=(v,max,multi)=>({val:v||"",h:null,hb:"",max,multi});
 go({k:"med",id:id||null,f:[fl(dr?dr.title:m&&m.title,20,false),fl(dr?dr.body:m&&m.body,500,true)],fi:dr?1:0,dirty:!!dr})}
function dirty(o){o.dirty=true;st.mdraft={id:o.id,title:o.f[0].val,body:o.f[1].val};save()}
function memoSave(o){const title=o.f[0].val.trim(),body=o.f[1].val.replace(/\s+$/,"");
 if(!title&&!body){delete st.mdraft;save();return bk()}
 const L=ownMemos();let m=o.id&&L.find(x=>x.id===o.id);
 if(m){m.title=title;m.body=body;m.updated=nowStamp()}else{m={id:"u"+Date.now(),title,body,created:nowStamp(),updated:""};L.unshift(m)}
 delete st.mdraft;save();S.pop();if(T().k==="mv")render();else go({k:"mv",id:m.id,sc:0})}
function memoCancel(o){if(!o.dirty)return bk();
 go(lst("저장하지 않고 나갈까요?",()=>["예","아니오"],i=>{if(i==0){delete st.mdraft;save();S.pop();S.pop();render()}else bk()}))}
function memoOpts(id){go(lst("메모",()=>["수정","삭제"],i=>{if(i==0){S.pop();memoEdit(id)}else go(lst("삭제할까요?",()=>["예","아니오"],j=>{if(j==0){st.memos=ownMemos().filter(x=>x.id!==id);if(st.mdraft&&st.mdraft.id===id)delete st.mdraft;save();S.pop();S.pop();S.pop();render()}else bk()}))}))}
function openSet(){go(lst("설정",()=>["효과음: "+(st.mute?"꺼짐":"켜짐"),"음량: "+st.vol+"/5","모든 데이터 초기화"],i=>{if(i==0){st.mute=!st.mute;save();SND.sel()}else if(i==1){st.vol=st.vol%5+1;save();SND.sel()}else go(lst("초기화할까요?",()=>["예","아니오"],j=>{if(j==0){try{localStorage.removeItem("yg1")}catch(e){}location.reload()}else bk()}))}))}

// ---- MP3 플레이어 (data.js의 MUSIC. 소리는 없고 화면만 재생) ----
// 화면을 나가도 계속 재생되고, 곡이 끝나면 다음 곡으로 (마지막 곡 다음은 처음으로)
const SONGS=typeof MUSIC!=="undefined"?MUSIC:[];
const PL={i:Math.min(st.mpi||0,Math.max(0,SONGS.length-1)),play:false,acc:0,t0:0};
if(st.mpv==null)st.mpv=3;
const sLen=i=>toSec(SONGS[i]&&SONGS[i].dur)*1000;
const mpPos=()=>Math.min(sLen(PL.i),PL.acc+(PL.play?Date.now()-PL.t0:0));
function mpSet(i,play){PL.i=(i+SONGS.length)%SONGS.length;PL.acc=0;PL.t0=Date.now();if(play!=null)PL.play=play;st.mpi=PL.i;save()}
function mpToggle(){if(PL.play){PL.acc=mpPos();PL.play=false}else{if(mpPos()>=sLen(PL.i))PL.acc=0;PL.play=true;PL.t0=Date.now()}}
function openMp3(){if(!SONGS.length)return go({k:"stub",title:"MP3"});go(lst("음악",()=>SONGS,i=>{if(i!==PL.i||!PL.play)mpSet(i,true);go({k:"mp"})},
 {lk:"재생",row:(m,i)=>`<span class="tw"><span class="tn">${i===PL.i&&PL.play?"♪ ":`${i+1}. `}${esc(m.title)}</span><span class="tp">${esc(m.artist)}</span></span>`}))}
function mpTick(){if(!SONGS.length)return;
 if(PL.play&&mpPos()>=sLen(PL.i)){mpSet(PL.i+1,true);if(T().k==="mp")render();else if(T().k==="lst"&&T().title==="음악")render()}
 if(T().k==="mp"){const p=mpPos(),L2=sLen(PL.i),c=$("#lcd .mpc"),f=$("#lcd .mpf");if(c)c.textContent=mmss(Math.floor(p/1000));if(f)f.style.width=(L2?p/L2*100:0).toFixed(1)+"%"}}

// ---- 키 처리 ----
function key(k){
 if(!open)return;fxNext="k";
 const s=T();
 if(s.k==="inc"){if(k==="call"||k==="ok"||k==="sl")answer(s);else if(k==="end"||k==="c"||k==="sr")reject(s);return}
 if(s.k==="call"){if(k==="end"||k==="c"||k==="sr")endCall(s);return}
 if(s.k==="cend"){if(k==="ok"||k==="sl"||k==="end"||k==="c"||k==="sr")leaveEnd(s);return}
 if(s.k==="mc"&&(k==="end"||k==="msg"||k==="cam"))autoDraft(s);
 if(k==="end"){SND.cancel();return home()}
 if(k==="msg"){S=[S[0]];SND.sel();return openMsg()}
 if(k==="cam"){S=[S[0]];SND.sel();return openGal(false)}
 if(/^[\d*#]$/.test(k))SND.key(k);
 if(s.k==="idle"){if(k==="sl"||k==="ok"){SND.sel();openMenu()}else if(k==="sr"){SND.sel();openPb()}else if(/\d/.test(k))go({k:"dial",num:k});return}
 else if(s.k==="lst"){const n=s.items(s).length;
  if(k==="u"){s.i=(s.i+n-1)%n;SND.nav()}else if(k==="d"){s.i=(s.i+1)%n;SND.nav()}
  else if((k==="l"||k==="r")&&s.tabs){s.ti=(s.ti+(k==="r"?1:s.tabs.length-1))%s.tabs.length;s.i=0;SND.nav()}
  else if(/^[1-9]$/.test(k)&&+k<=n){s.i=+k-1;s.pick(s.i,s)}
  else if(k==="ok"||k==="sl"){SND.sel();s.pick(s.i,s)}
  else if(k==="call"&&s.oncall)s.oncall(s.i,s);
  else if(k==="call")SND.err();
  else if(k==="sr"||k==="c"){SND.cancel();return bk()}}
 else if(s.k==="dial"){
  if(/[\d*#]/.test(k)&&s.num.length<16)s.num+=k;
  else if(k==="c"){s.num=s.num.slice(0,-1);if(!s.num)return bk()}
  else if(k==="call"||k==="ok"||k==="sl")return startCall(s.num);
  else if(k==="sr"){SND.cancel();return bk()}}
 else if(s.k==="ed"){
  if(k==="ok"||k==="sl"){SND.save();S.pop();s.done(s.val);return render()}
  else if(k==="c"){if(s.val)bsp(s);else{SND.cancel();return bk()}}
  else if(k==="sr"){SND.cancel();return bk()}
  else typeKey(s,k)}
 else if(s.k==="mv"){const l=$("#lcd .ls"),mx=l?l.scrollHeight-l.clientHeight:0,step=l?Math.max(10,l.clientHeight*.6):0;
  // ▲▼: 본문이 길면 먼저 스크롤, 끝에 닿으면 이전/다음 메모로 넘어감
  if(k==="u"||k==="d"){const cur=s.sc||0;SND.nav();
   if(k==="d"&&cur<mx-1)s.sc=Math.min(mx,cur+step);
   else if(k==="u"&&cur>0)s.sc=Math.max(0,cur-step);
   else{const L=memos(),j=L.findIndex(x=>x.id===s.id)+(k==="d"?1:-1);
    if(j>=0&&j<L.length){const pl=S[S.length-2];if(pl&&pl.k==="lst"&&pl.title==="메모장")pl.i=j+(st.mdraft?2:1);S[S.length-1]={k:"mv",id:L[j].id,sc:0}}}}
  else if(k==="ok"||k==="sl"){SND.sel();return memoOpts(s.id)}
  else if(k==="sr"||k==="c"){SND.cancel();return bk()}}
 else if(s.k==="pin"){
  if(/^\d$/.test(k)&&s.buf.length<4){s.buf+=k;s.err=0;
   if(s.buf.length===4){if(s.to==="files"){if(s.buf===PRIVATE_FILES.pin){SND.unlock();S.pop();return openFiles()}s.buf="";s.err=1;SND.pinErr()}
    else{if(s.buf===PRIVATE.pin){SND.unlock();S[S.length-1]={k:"gal",pv:true,i:0};return render()}s.buf="";s.err=1;SND.pinErr()}}}
  else if(k==="c"){if(s.buf)s.buf=s.buf.slice(0,-1);else{SND.cancel();return bk()}}
  else if(k==="sr"){SND.cancel();return bk()}}
 else if(s.k==="gal"){const n=photosOf(s.pv).length;
  if(!n){if(k==="sr"||k==="c"||k==="out"||k==="ok"||k==="sl"){SND.cancel();return outGal()}}
  else if(k==="l"||k==="r"){s.i=(s.i+(k==="r"?1:n-1))%n;SND.nav()}
  else if(k==="u"){s.i=Math.max(0,s.i-3);SND.nav()}else if(k==="d"){s.i=Math.min(n-1,s.i+3);SND.nav()}
  else if(/^[1-9]$/.test(k)&&+k<=n){s.i=+k-1;return go({k:"pv",pv:s.pv,i:s.i})}
  else if(k==="ok"||k==="sl"){SND.sel();return go({k:"pv",pv:s.pv,i:s.i})}
  else if(k==="sr"||k==="c"||k==="out"){SND.cancel();return outGal()}}
 else if(s.k==="pv"){const n=photosOf(s.pv).length;
  // 이전/다음 사진: 화면을 새로 그리는 효과가 나도록 새 화면으로 바꿈
  if(k==="l"||k==="u"||k==="r"||k==="d"){const j=(s.i+(k==="r"||k==="d"?1:n-1))%n;SND.nav();S[S.length-1]={k:"pv",pv:s.pv,i:j};const g=S[S.length-2];if(g&&g.k==="gal")g.i=j;return render()}
  else if(k==="sl"||k==="sr"||k==="c"||k==="ok"){SND.cancel();return bk()}
  else if(k==="out"){SND.cancel();return outGal()}}
 else if(s.k==="thr"){const l=$("#lcd .ls"),mx=l?l.scrollHeight-l.clientHeight:0,step=l?Math.max(10,l.clientHeight*.6):0,cur=s.sc<0?mx:(s.sc||0),t=roomBy(s.rk);
  if(!t){SND.cancel();return bk()}
  if(k==="u"){s.sc=Math.max(0,cur-step);SND.nav()}else if(k==="d"){s.sc=Math.min(mx,cur+step);SND.nav()}
  else if(k==="call")return startCall(t.tel,t.cn);
  else if(k==="sl"){SND.sel();return compose(t.tel,t.key)}
  else if(k==="sr"||k==="c"||k==="ok"){SND.cancel();return bk()}}
 else if(s.k==="mc"){const f=s.f[0];
  if(k==="ok"||k==="sl")return sendMc(s);
  else if(k==="sr")return mcCancel(s);
  else if(k==="c"){if(f.val){bsp(f);s.dirty=true}}
  else if(k==="u"||k==="d"){const l=$("#lcd .ls");if(l)l.scrollTop+=(k==="d"?1:-1)*l.clientHeight*.6;SND.nav();return}
  else if(/^[\d*#]$/.test(k)&&f.val.length<f.max&&bytes(f.val+k)<=f.maxB){f.h=null;f.val+=k;s.dirty=true}}
 else if(s.k==="msnd")return;
 else if(s.k==="smv"){const l=$("#lcd .ls"),mx=l?l.scrollHeight-l.clientHeight:0,step=l?Math.max(10,l.clientHeight*.6):0;
  if(k==="u"){s.sc=Math.max(0,(s.sc||0)-step);SND.nav()}else if(k==="d"){s.sc=Math.min(mx,(s.sc||0)+step);SND.nav()}
  else if(k==="ok"||k==="sl"){SND.sel();return askDelSent(s.id)}
  else if(k==="sr"||k==="c"){SND.cancel();return bk()}}
 else if(s.k==="med"){const f=s.f[s.fi];
  if(k==="u")s.fi=0;else if(k==="d")s.fi=1;
  else if(k==="ok"||k==="sl"){SND.save();return memoSave(s)}
  else if(k==="sr"){SND.cancel();return memoCancel(s)}
  else if(k==="c"){if(f.val){bsp(f);dirty(s)}}
  else if(/^[\d*#]$/.test(k)&&f.val.length<f.max){f.h=null;f.val+=k;dirty(s)}}
 else if(s.k==="fv"){const l=$("#lcd .ls"),mx=l?l.scrollHeight-l.clientHeight:0,step=l?Math.max(10,l.clientHeight*.6):0;
  if(k==="u"){s.sc=Math.max(0,(s.sc||0)-step);SND.nav()}else if(k==="d"){s.sc=Math.min(mx,(s.sc||0)+step);SND.nav()}
  else if(k==="sr"||k==="c"||k==="ok"||k==="sl"){SND.cancel();return bk()}}
 else if(s.k==="cdet"){if(k==="sr"||k==="c"||k==="ok"||k==="sl"){SND.cancel();return bk()}if(k==="call")SND.err()}
 else if(s.k==="rp"){
  if(k==="ok"||k==="sl"){if(s.done){s.acc=0;s.done=false;s.n=null;s.play=true;s.t0=Date.now();recRun()}else if(s.play){s.acc=recPos(s);s.play=false;recStop()}else{s.play=true;s.t0=Date.now();recRun()}SND.sel()}
  else if(k==="u"||k==="d"){const b=$("#lcd .rpl");if(b)b.scrollTop+=(k==="d"?1:-1)*b.clientHeight*.6;SND.nav();return}
  else if(k==="sr"||k==="c"){recStop();SND.cancel();return bk()}}
 else if(s.k==="mp"){
  if(k==="ok"||k==="sl"){mpToggle();SND.sel()}
  else if(k==="r"){mpSet(PL.i+1);SND.nav()}
  else if(k==="l"){if(mpPos()>3000)mpSet(PL.i);else mpSet(PL.i-1);SND.nav()}
  else if(k==="u"||k==="d"){st.mpv=Math.max(0,Math.min(5,st.mpv+(k==="u"?1:-1)));save();SND.nav()}
  else if(k==="sr"||k==="c"){SND.cancel();return bk()}}
 else if(s.k==="stub"){if(k==="sr"||k==="c"||k==="sl"){SND.cancel();bk();return}}
 render()}
// ---- 그리기 ----
const bt=x=>Array.isArray(x)?`<span ${x[1]?`data-k="${x[1]}"`:""}>${x[0]}</span>`:`<span>${x}</span>`;
const sk=(l,m,r)=>`<div class="sk">${bt(l)}${bt(m)}${bt(r)}</div>`;
// 상단 상태 표시줄 (모든 화면에 고정, 화면을 다시 그려도 그대로)
$("#lcd").innerHTML='<div id="stbar"></div><div id="lcdm"></div>';
const ICO={ant:'<svg viewBox="0 0 7 6" shape-rendering="crispEdges"><path d="M0 5h1v1H0zM2 3h1v3H2zM4 1h1v5H4zM6 0h1v6H6z" fill="currentColor"/></svg>',
 env:'<svg viewBox="0 0 9 7" shape-rendering="crispEdges"><path d="M0 0h9v7H0zM1 1v5h7V1zM1 1h1v1h1v1h1v1h1V3h1V2h1V1h1v1H7v1H6v1H5v1H4V4H3V3H2V2H1z" fill="currentColor" fill-rule="evenodd"/></svg>',
 note:'<svg class="skn" viewBox="0 0 8 9" shape-rendering="crispEdges"><path d="M3 0h1v6H3zM4 0h2v1H4zM5 1h2v1H5zM6 2h1v2H6zM1 5h2v1H1zM0 6h4v2H0zM1 8h2v1H1z" fill="currentColor"/></svg>',
 bat:'<svg viewBox="0 0 12 7" shape-rendering="crispEdges"><path d="M0 0h11v7H0zM1 1v5h9V1zM11 2h1v3h-1zM2 2h2v3H2zM5 2h2v3H5z" fill="currentColor" fill-rule="evenodd"/></svg>'};
let stbHtml="";
// 새 문자 알림음: 안 읽은 문자가 새로 생기면 한 번만 (봉투 아이콘과 같은 기준). 소리가 켜진 뒤에만 울리고 울린 문자는 기억
function checkNewMsg(){if(!AUD.ctx||AUD.ctx.state!=="running")return;st.ntf=st.ntf||{};let nw=0;
 MESSAGES.forEach(t=>t.msgs.forEach(m=>{const k=msgKey(t,m);if(isIn(m)&&m.read===false&&!st.rd[k]&&!st.ntf[k]){st.ntf[k]=1;nw++}}));
 if(nw){save();SND.msg()}}
function updStbar(){const env=MESSAGES.some(t=>unread(t)>0);
 const h=`<span class="l"><b class="tt">T</b>${ICO.ant}${env?ICO.env:""}${PL.play?ICO.note:""}</span><span class="r"><span class="tm">${hm()}</span>${ICO.bat}</span>`;
 if(h!==stbHtml){stbHtml=h;$("#stbar").innerHTML=h}}
const PHI='<svg class="phi" viewBox="0 0 9 9" shape-rendering="crispEdges"><path d="M1 0h2v1h1v2H3v1h1v1h1v1h1V5h2v1h1v2H8v1H6V8H5V7H4V6H3V5H2V4H1V3H0V1h1z" fill="currentColor"/></svg>';
const ARW='<span class="ar"><span data-k="u">▲</span><span data-k="d">▼</span></span>';
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
let lastT=null,fxNext="";
function render(){
 const s=T();let h;
 if(s.k==="idle")h=`<div class="lcd idle"><div class="cl"><b>${hm()}</b>${pdate()}(${pdow()})</div>${sk(["메뉴","sl"],"",["전화부","sr"])}</div>`;
 else if(s.k==="lst"){const it=s.items(s),hh=s.head&&s.head(s);if(s.i>=it.length)s.i=Math.max(0,it.length-1);
  const tb=s.tabs?`<div class="tabs"><span class="ta" data-k="l">◀</span>${s.tabs.map((t,j)=>`<span data-tab="${j}" class="${j===s.ti?"on":""}">${t}</span>`).join("")}<span class="ta" data-k="r">▶</span></div>`:"";
  h=`<div class="lcd ml"><div class="mt">${s.title}</div>${tb}${hh?`<div class="hd">${hh}</div>`:""}<div class="ls">${it.map((m,i)=>`<div class="mi${i===s.i?" sel":""}${s.row?" cr":""}" data-i="${i}">${s.row?s.row(m,i,s):`${i+1}. ${m}`}</div>`).join("")}</div>${sk([s.lk||"선택","sl"],ARW,["뒤로","sr"])}</div>`}
 else if(s.k==="fv"){const f=PRIVATE_FILES.files[s.fi];
  h=`<div class="lcd ml"><div class="mt">${esc(f.name)}</div><div class="gcap"><span>${s.fi+1}/${PRIVATE_FILES.files.length}</span><span>${esc(f.date)}</span></div><div class="ls"><div class="fbody txt">${esc(f.body)}</div></div>${sk(["",""],ARW,["뒤로","sr"])}</div>`}
 else if(s.k==="thr"&&!roomBy(s.rk))h=`<div class="lcd ml"><div class="mt">메시지</div><div class="ls bd">메시지가 없어요</div>${sk("","",["뒤로","sr"])}</div>`;
 else if(s.k==="thr"){const t=roomBy(s.rk);let pd="";
  const body=sortedMsgs(t).map(m=>{const sep=m.date!==pd?`<div class="dsep"><span>${esc(m.date)}</span></div>`:"";pd=m.date;
   return sep+`<div class="bw ${isIn(m)?"rx":"tx"}"><div class="bb txt">${esc(m.text)}</div><div class="bt">${esc(m.time)}</div></div>`}).join("");
  h=`<div class="lcd ml"><div class="mt">${esc(t.with)}</div><div class="ls thr">${body}</div>${sk(["답장","sl"],ARW,["뒤로","sr"])}</div>`}
 else if(s.k==="mc"){const f=s.f[0],b=bytes(f.val);
  h=`<div class="lcd paper"><div class="ph1"><div class="pl">받는 사람</div><div class="pt">${esc(toLabel(s.num))}</div><div class="pl">내용</div></div><div class="ls pf on" data-f="0"><div class="pb txt">${esc(f.val)}<u>|</u></div></div>${sk(["전송","sl"],`<span class="cnt">${b>80?"장문 "+b+"/"+f.maxB:b+"/80"}</span>`,["취소","sr"])}</div>`}
 else if(s.k==="msnd")h=`<div class="lcd ml"><div class="mt">메시지</div><div class="ls snd"><div class="sic${s.ph?" ok":""}">${ICO.env}</div><div class="stx">${s.ph?"전송 완료":"전송 중…"}</div><div class="rpbar"><i class="rpf${s.ph?" full":""}"></i></div><div class="sto">${esc(toLabel(s.num))}</div></div>${sk("","","")}</div>`;
 else if(s.k==="smv"){const m=(st.sent||[]).find(x=>x.id===s.id);
  h=m?`<div class="lcd paper"><div class="ph1"><div class="pl">받는 사람</div><div class="pt">${esc(toLabel(m.num))}</div><div class="pd">보냄 ${esc(m.date)} ${esc(m.time)}</div></div><div class="ls"><div class="pb txt">${esc(m.text)}</div></div>${sk(["삭제","sl"],ARW,["뒤로","sr"])}</div>`:`<div class="lcd ml"><div class="mt">보낸 메시지함</div><div class="ls bd">삭제된 메시지</div>${sk("","",["뒤로","sr"])}</div>`}
 else if(s.k==="pin")h=`<div class="lcd ml"><div class="mt">${esc(s.title||"비밀 폴더")}</div><div class="ls pin"><div class="pq">비밀번호 4자리를 입력하세요</div><div class="pdots">${[0,1,2,3].map(j=>`<i class="${j<s.buf.length?"on":""}"></i>`).join("")}</div><div class="perr">${s.err?(s.to==="files"?"비밀번호가 틀렸습니다<br>다시 입력하세요":"비밀번호가 틀렸습니다"):""}</div></div>${sk(["",""],"",["취소","sr"])}</div>`;
 else if(s.k==="gal"&&!photosOf(s.pv).length)h=`<div class="lcd ml"><div class="mt">${s.pv?"비밀 폴더":"사진첩"}</div><div class="ls bd">사진이 없어요</div>${sk("","",["나가기","out"])}</div>`;
 else if(s.k==="gal"){const P=photosOf(s.pv),c=P[s.i]||{};
  h=`<div class="lcd ml"><div class="mt">${s.pv?"비밀 폴더":"사진첩"}</div><div class="gcap"><span>${s.i+1}/${P.length}</span><span>${esc(c.date||"")} ${esc(c.time||"")}</span></div><div class="ls ggrid">${P.map((x,j)=>`<div class="gc${j===s.i?" sel":""}" data-g="${j}"><img src="${esc(x.file)}" alt="${esc(x.name)}" draggable="false"></div>`).join("")}</div>${sk(["보기","sl"],ARW,["나가기","out"])}</div>`}
 else if(s.k==="pv"){const P=photosOf(s.pv),c=P[s.i];
  h=`<div class="lcd ml pvw"><div class="mt">${esc(c.name)}</div><div class="pvbox"><img src="${esc(c.file)}" alt="${esc(c.name)}" draggable="false"><span class="pvl" data-k="l"></span><span class="pvr" data-k="r"></span></div><div class="gcap"><span>${s.i+1}/${P.length}</span><span>${esc(c.date)} ${esc(c.time)}</span></div>${sk(["목록","sl"],'<span class="ar"><span data-k="l">◀</span><span data-k="r">▶</span></span>',["나가기","out"])}</div>`}
 else if(s.k==="mv"){const m=memos().find(x=>x.id===s.id)||{};
  h=`<div class="lcd paper"><div class="ph1"><div class="pt">${esc(m.title||"(제목 없음)")}</div><div class="pd">작성 ${esc(m.created||"-")}${m.updated?` · 수정 ${esc(m.updated)}`:""}</div></div><div class="ls"><div class="pb txt">${esc(m.body||"")}</div></div>${sk(["옵션","sl"],ARW,["뒤로","sr"])}</div>`}
 else if(s.k==="med"){const f=s.f,cur=j=>s.fi===j?"<u>|</u>":"";
  h=`<div class="lcd paper"><div class="ph1"><div class="pl">제목</div><div class="pt pf${s.fi===0?" on":""}" data-f="0">${esc(f[0].val)}${cur(0)}</div><div class="pl">본문</div></div><div class="ls pf${s.fi===1?" on":""}" data-f="1"><div class="pb txt">${esc(f[1].val)}${cur(1)}</div></div>${sk(["저장","sl"],`<span class="cnt">${f[s.fi].val.length}/${f[s.fi].max}</span>`,["취소","sr"])}</div>`}
 else if(s.k==="ed")h=`<div class="lcd ml"><div class="mt">${s.label}</div><div class="ls"><div class="box${s.kb?" k":""}">${s.val}<u>|</u></div><div class="md">${s.kb?(KB.lang==="ko"?"한글":"ABC"):"123"}</div></div>${sk(["저장","sl"],["지움","c"],["취소","sr"])}</div>`;
 else if(s.k==="dial")h=`<div class="lcd ml"><div class="mt">전화걸기</div><div class="ls"><div class="box dn">${esc(fmt(s.num))}<u>|</u></div><div class="md dnm">${s.num?esc(nameOf(s.num)||(savedNoName(s.num)?"":"알 수 없는 번호")):""}</div></div>${sk(["통화","call"],["지움","c"],["뒤로","sr"])}</div>`;
 else if(s.k==="mp"){const m=SONGS[PL.i],p=mpPos(),L2=sLen(PL.i);
  h=`<div class="lcd ml"><div class="mt">MP3</div><div class="ls mp"><div class="mph"><div class="art"><svg viewBox="0 0 8 9" shape-rendering="crispEdges"><path d="M3 0h1v6H3zM4 0h2v1H4zM5 1h2v1H5zM6 2h1v2H6zM1 5h2v1H1zM0 6h4v2H0zM1 8h2v1H1z" fill="currentColor"/></svg></div><div class="mpi"><div class="mpn">${PL.i+1}/${SONGS.length}</div><div class="mpt">${esc(m.title)}</div><div class="mpa">${esc(m.artist)}</div></div></div><div class="eq${PL.play&&!RM?" on":""}">${[3,7,5,9,4,8,6,2,7,5,8,4].map((v,j)=>`<i style="--h:${v*10}%;--d:-${(j*.13).toFixed(2)}s"></i>`).join("")}</div><div class="rpbar"><i class="rpf mpf" style="width:${(L2?p/L2*100:0).toFixed(1)}%"></i></div><div class="mptm"><span class="mpc">${mmss(Math.floor(p/1000))}</span><span>${esc(m.dur)}</span></div><div class="mps"><span>${PL.play?"▶ 재생 중":"Ⅱ 일시정지"}</span><span class="mpv">음량 ${"▮".repeat(st.mpv)}${"▯".repeat(5-st.mpv)}</span></div></div>${sk([PL.play?"정지":"재생","sl"],'<span class="ar"><span data-k="l">◀</span><span data-k="r">▶</span></span>',["뒤로","sr"])}</div>`}
 else if(s.k==="rp"){const r=s.r;s.n=recShown(s);
  h=`<div class="lcd ml"><div class="mt">${esc(r.file)}</div><div class="gcap rc"><span>${esc(r.name)} · ${esc(r.type)}</span><span>${esc(r.date)} ${esc(r.time)}</span></div><div class="rpb"><div class="rpbar"><i class="rpf"></i></div><div class="rpt"></div><div class="rps">${s.done?"■ 재생 완료":s.play?"▶ 재생 중":"Ⅱ 일시정지"}</div></div><div class="ls rpl txt">${recLinesHtml(s)}</div>${sk([s.done?"다시":s.play?"정지":"재생","sl"],ARW,["뒤로","sr"])}</div>`}
 else if(s.k==="cdet"){const c=s.c,at=String(c.at),dt=PHONE.date.slice(0,4)+"."+at.slice(0,5),tm=at.slice(6);
  h=`<div class="lcd ml"><div class="mt">통화 상세</div><div class="ls"><div class="hd"><div class="cd"><div class="cdt ${c.type}">${ICN[c.type]} ${TN[c.type]}</div>${(n=>n?`<div class="cdn">${esc(n)}</div><div class="n7">${esc(fmt(c.num))}</div>`:savedNoName(c.num)?`<div class="cdn">${esc(fmt(c.num))}</div>`:`<div class="cdn">알 수 없는 번호</div><div class="n7">${esc(fmt(c.num))}</div>`)(c.name||nameOf(c.num))}<div class="cdr"><span>날짜</span><b>${dt}</b></div><div class="cdr"><span>시간</span><b>${tm}</b></div>${c.type==="miss"||!c.dur?"":`<div class="cdr"><span>통화 시간</span><b>${mmss(c.dur)}</b></div>`}</div></div></div>${sk("","",["뒤로","sr"])}</div>`}
 else if(s.k==="call"){const on=s.st==="on";
  h=`<div class="lcd call${on&&s.script?" hasdlg":""}"><div class="cl2">${PHI}${whoHtml(s.name,s.num)}<div class="cst">${on?`Connected <span class="ctime">${mmss(callSec(s))}</span>`:"Calling..."}</div></div>${on&&s.script?`<div class="cdlg" id="cdlg">${dlgHtml(s)}</div>`:""}${sk("","",["End","end"])}</div>`}
 else if(s.k==="cend")h=`<div class="lcd call"><div class="cl2">${PHI}${whoHtml(s.name,s.num)}<div class="cst">Call ended ${mmss(s.dur)}</div></div>${sk("","",["OK","ok"])}</div>`;
 else if(s.k==="inc")h=`<div class="lcd call"><div class="cl2">전화 수신<div class="nm">${s.name||s.num}</div><span class="n7">${s.num}</span></div>${sk(["받기","call"],"",["거절","end"])}</div>`;
 else h=`<div class="lcd ml"><div class="mt">${s.title}</div><div class="ls bd">준비 중이에요</div>${sk("","",["뒤로","sr"])}</div>`;
 const L=$("#lcdm");L.querySelectorAll(".ghost").forEach(g=>g.remove());updStbar();
 const big=lastT!==null&&s!==lastT,old=big&&!RM?L.innerHTML:"";
 L.innerHTML=h;
 // LCD 갱신 효과: 화면이 바뀌면 잔상 + 짧은 갱신, 버튼만 누르면 아주 짧은 깜빡임
 const lc=L.firstElementChild;
 if(!RM&&lc){if(old){const g=document.createElement("div");g.className="ghost";g.innerHTML=old;L.appendChild(g);setTimeout(()=>g.remove(),260)}
  if(big)lc.classList.add("fx-s");else if(fxNext)lc.classList.add("fx-k")}
 lastT=s;fxNext="";updKb();
 const l=L.querySelector(".ls"),e=L.querySelector(".sel");
 if(l&&e){if(e.offsetTop<l.scrollTop)l.scrollTop=e.offsetTop;else if(e.offsetTop+e.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=e.offsetTop+e.offsetHeight-l.clientHeight}
 if(l&&s.k==="gal"){const g=l.querySelector(".gc.sel");if(g){if(g.offsetTop<l.scrollTop)l.scrollTop=g.offsetTop-4;else if(g.offsetTop+g.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=g.offsetTop+g.offsetHeight-l.clientHeight+4}}
 if(s.k==="call")fitDlg();
 if(l&&s.k==="mv")l.scrollTop=s.sc||0;
 if(l&&s.k==="fv")l.scrollTop=s.sc||0;
 if(l&&s.k==="smv")l.scrollTop=s.sc||0;
 if(l&&s.k==="mc")l.scrollTop=l.scrollHeight;
 if(s.k==="msnd"&&!RM)requestAnimationFrame(()=>{const f=L.querySelector(".rpf");if(f)f.classList.add("go")});
 if(s.k==="rp"){const b=L.querySelector(".rpl");if(b)b.scrollTop=b.scrollHeight;recBar(s)}else if(recT)recStop();
 if(l&&s.k==="thr")l.scrollTop=s.sc<0?l.scrollHeight:s.sc;
 if(l&&s.k==="med"&&s.fi===1)l.scrollTop=l.scrollHeight;
 if(l&&lc&&l.scrollHeight>l.clientHeight+1){const b=document.createElement("div");b.className="sbar";b.style.top=l.offsetTop+"px";b.style.height=l.clientHeight+"px";
  b.innerHTML=`<i style="top:${l.scrollTop/l.scrollHeight*100}%;height:${l.clientHeight/l.scrollHeight*100}%"></i>`;lc.appendChild(b)}}
$("#lcd").onclick=e=>{if(!open)return;const t=e.target.closest("[data-k],[data-i],[data-tab],[data-f],[data-g]");if(!t)return;const s=T();fxNext="k";
 if(t.dataset.g!==undefined){if(s.k==="gal"&&photosOf(s.pv)[+t.dataset.g]){s.i=+t.dataset.g;SND.sel();go({k:"pv",pv:s.pv,i:s.i})}return}
 if(t.dataset.tab!==undefined){if(s.tabs){s.ti=+t.dataset.tab;s.i=0;SND.nav();render()}}
 else if(t.dataset.f!==undefined){if(s.k==="med"){s.fi=+t.dataset.f;render()}}
 else if(t.dataset.i!==undefined){if(s.k==="lst"){s.i=+t.dataset.i;SND.sel();s.pick(s.i,s);render()}}
 else key(t.dataset.k)};
let lastHm="";
// 바깥 화면: 노래 재생 중이면 시계 아래에 ♪ 곡 제목 – 가수 (길면 옆으로 흐름)
const OM=document.createElement("div");OM.id="om";OM.className="om";OM.hidden=true;OM.innerHTML='<span class="omn">♪</span><span class="omw"><span class="omt"></span></span>';$("#oc .oc").appendChild(OM);
let omTxt=null;
function updOuter(){const on=PL.play&&SONGS.length>0,tx=on?SONGS[PL.i].title+" – "+SONGS[PL.i].artist:"";OM.hidden=!on;if(tx===omTxt)return;omTxt=tx;
 const t=OM.querySelector(".omt"),w=OM.querySelector(".omw");t.textContent=tx;t.classList.remove("mq");t.style.removeProperty("--mx");
 if(on&&!RM)requestAnimationFrame(()=>{const d=t.scrollWidth-w.clientWidth;if(d>1){t.style.setProperty("--mx",-d+"px");t.style.setProperty("--md",Math.max(4,d/12)+"s");t.classList.add("mq")}})}
const tick=()=>{const t=hm();updStbar();checkNewMsg();updOuter();if(t===lastHm)return;lastHm=t;$("#ot").textContent=t;$("#od").textContent=pdate()+"("+pdow()+")";if(T().k==="idle")render()};
// ---- 폴더 열기/닫기, 클로즈업 ----
function swap(v){if(!v){zoom(false);waitOff();const s=T();if(s.k==="mc")autoDraft(s);if(s.k==="call")endCall(s);else if(s.k==="inc")reject(s);if(T().k==="cend")clearTimeout(T().tm)}open=v;SND[v?"open":"close"]();if(!v)home();render();const a=$(v?"#pc":"#po"),b=$(v?"#po":"#pc");a.classList.remove("show");setTimeout(()=>{a.classList.remove("on");b.classList.add("on");document.body.classList.toggle("cl",!v);$("#zm").hidden=!v;requestAnimationFrame(()=>b.classList.add("show"))},300);$("#tg").textContent=v?"폴더 닫기":"폴더 열기"}
$("#pc").onclick=()=>{if(!open)swap(true)};
$("#tg").onclick=()=>swap(!open);
// 클로즈업: 예전 클로즈업(화면 위주 확대)보다 조금 작게. LCD를 화면 가운데에 크게 보여줌
function layoutZoom(){const p=$("#po");if(!z){p.style.transform="";return}
 const r=$(".stage").getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,cx=r.left+r.width/2,cy=r.top+p.offsetTop+h/2;
 const top=$(".bar").getBoundingClientRect().bottom+8,kb=$("#kb"),kbOn=kb.classList.contains("on");
 const bottom=kbOn?innerHeight-kb.offsetHeight-8:innerHeight-12,aH=bottom-top;
 const LW=.717*w,LH=.274*h,LC=.243*h;           // LCD 폭, 높이, 폰 위에서 LCD 가운데까지
 const S2=Math.min(Math.min(innerWidth*.7,368)/LW,aH*.92/LH);
 const ty=top+aH/2-(LC-h/2)*S2;                   // LCD 가운데를 남은 공간 가운데에
 p.style.transformOrigin="50% 50%";p.style.transform=`translate(${innerWidth/2-cx}px,${ty-cy}px) scale(${S2})`}
function zoom(v){if(v===z)return;z=v;document.documentElement.classList.toggle("zm",v);
 if(v){window.scrollTo(0,0);document.documentElement.style.overflow="hidden"}else document.documentElement.style.overflow="";
 layoutZoom();$("#zm").textContent=v?"클로즈업 해제":"클로즈업"}
addEventListener("resize",()=>{if(z)layoutZoom()});
$("#zm").onclick=()=>zoom(!z);
document.body.classList.add("cl");  // 닫힌 폰은 화면 세로 가운데에
tick();render();setInterval(tick,1000);
// 통화 시간은 화면 전체를 다시 그리지 않고 숫자만 바꿈 (대사 전환이 끊기지 않게)
setInterval(()=>{mpTick();const s=T();if(s.k==="call"&&s.st==="on"){const e=$("#lcd .ctime");if(e)e.textContent=mmss(callSec(s))}},250);
