(() => {
'use strict';
if (window.__iwasV040Loaded) return;
window.__iwasV040Loaded = true;
const ID='iwas', ROOT='iwas-top-dock', SIDE='iwas-sidebar', MANAGER='iwas-manager', BACK='iwas-backdrop';
const META='iwas_chat_data_v1';
const IMGS=['https://i.postimg.cc/hvv9G2rt/Screenshot-20261126-123603.jpg','https://i.postimg.cc/prrDdsZt/Screenshot-20261126-123619.jpg','https://i.postimg.cc/4yyz3W5R/Screenshot-20261126-123659.jpg','https://i.postimg.cc/rmQ1cBSV/Screenshot-20261126-123712.jpg','https://i.postimg.cc/mD8YRvQr/Screenshot-20261126-123724.jpg','https://i.postimg.cc/Px2Whgmd/Screenshot-20261126-123740.jpg'];
const FIXED=['switcher','avatars','quote','music'];
const DEF_BTN={prev:IMGS[0],play:IMGS[1],pause:IMGS[2],next:IMGS[3]};
const BTN_LABEL={prev:'上一首',play:'播放',pause:'暂停',next:'下一首'};
/* 当前配色 / 深色自带的那套图；浅色没选配色时返回 null */
const skinArt=()=>{const s=settings();return SKINS.find(x=>x.id===s.skin)?.imgs||(s.theme==='dark'?DARK_IMGS:null);};
const btnImg=(b,k)=>safeUrl(b?.btnImgs?.[k])||skinArt()?.[['prev','play','pause','next'].indexOf(k)]||DEF_BTN[k];
const musicBlock=()=>settings().layout.find(x=>x.type==='music');
let timer=null, results=[], active=-1, initialized=false, observer=null, selId=null, saveT=null;
let iwScrollT=0;addEventListener('scroll',()=>{iwScrollT=Date.now();},{capture:true,passive:true});const idleScroll=()=>Date.now()-iwScrollT>280;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const ctx=()=>{try{return window.SillyTavern?.getContext?.()||{};}catch(e){return{};}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>/^https?:|^data:image\/|^\/user\/files\//i.test(String(s||''))?String(s):'';
const uid=()=>'b'+Math.random().toString(36).slice(2,8);
function defaultLayout(){return [
 {id:'hero',type:'music',imgs:[IMGS[0],IMGS[1],IMGS[2]],size:'full'},
 {id:'switcher',type:'switcher',size:'full'},
 {id:'avatars',type:'avatars',title:'头像存档',sub:'AVATARS',img:IMGS[3],size:'half'},
 {id:'quote',type:'quote',title:'字体颜色',sub:'COLOR',img:IMGS[4],size:'half'},
 {id:'note',type:'text',title:'Soft light spilling',sub:'01 · MONO',text:'Grey morning, quiet hours in the city.',img:IMGS[5],size:'full'},
 {id:'gallery',type:'gallery',title:'FRAGMENTS',imgs:[IMGS[3],IMGS[4],IMGS[5]],size:'full'},
 {id:'widget',type:'widget',title:'WIDGET',size:'full'}
];}
const defaults={headerAvatar:'',headerTitle:'𝗹𝗼𝘃𝗲 𝘂 - ⩊ - 𝗮𝗻𝘆𝘂𝗲',headerSub:'★ :☆あぃしてる :★',recentPeople:[],avatarProfiles:[{name:'默认',char:'',user:''}],activeAvatar:0,avatarMirror:{},lookT:0,quote:{mode:'three',colors:['#d58ca7','#a58acb','#83a9c5'],keepDeco:true,enabled:false,fontFamily:'',fontSize:null,fontWeight:null,letterSpacing:null,lineHeight:null,fontEnabled:false},
 fontLibrary:{fonts:[],urls:[],files:{}},cssProfiles:[],activeCss:0,customCss:'',uiColor:{light:{},dark:{}},uiColorProfiles:[],widgetText:'',widgetCss:'',theme:'light',skin:'',skinBackup:null,skinPal:{},layoutSlots:[],layoutPrev:null,headScale:1,footScale:1,quoteProfiles:[],quoteMirror:{},keepAlive:{enabled:false,action:'notice',notify:true,useEl:false,graceSec:25,fixKb:true,sound:'off',blockSound:false},hideOpen:{wand:false,opt:false},dock:{placeholder:'搜索正文聊天记录…',iconL:'sparkle',iconR:'chatheart',imgL:'',imgR:'',h:38,w:100,mt:0,mb:0,r:0,followTheme:true,followPanels:false},dockFit:{auto:true,extra:0,sel:''},widgetProfiles:[],hide:{wandBtn:false,optBtn:false,wand:[],opt:[]},music:{queue:[],idx:0,mode:0,src:'netease',lists:[],active:'',api:''},nameMask:{enabled:false,names:[],mode:'text',replacement:'♡',image:'',width:48},activeLayoutId:''};
const CK_KEY='iwas_music_cookie';
const ckLoad=()=>{try{return localStorage.getItem(CK_KEY)||'';}catch(e){return'';}};
const ckSave=v=>{try{v=String(v||'').trim();if(v)localStorage.setItem(CK_KEY,v);else localStorage.removeItem(CK_KEY);}catch(e){}};
function ckBind(mm){const d=Object.getOwnPropertyDescriptor(mm,'cookie');
 if(d&&'value' in d){const old=String(d.value||'').trim();delete mm.cookie;if(old&&!ckLoad())ckSave(old);setTimeout(()=>{try{save();}catch(e){}},0);}/* 旧版本存在设置文件里的凭证，搬到本机并从设置里抹掉 */
 if(!Object.getOwnPropertyDescriptor(mm,'cookie')?.get)Object.defineProperty(mm,'cookie',{get:ckLoad,set:ckSave,enumerable:false,configurable:true});}
function musicNorm(mm){
 if(!Array.isArray(mm.lists))mm.lists=[];
 if(typeof mm.api!=='string')mm.api='';ckBind(mm);
 if(mm.lists.some(l=>!l||typeof l!=='object'))mm.lists=mm.lists.filter(l=>l&&typeof l==='object');
 if(!mm.lists.length)mm.lists.push({id:'l'+Date.now().toString(36),name:'我的歌单',cover:'',idx:0,queue:Array.isArray(mm.queue)?mm.queue:[]});
 const seen=new Set();
 mm.lists.forEach(l=>{if(!l.id||seen.has(l.id))l.id='l'+Math.random().toString(36).slice(2,9);seen.add(l.id);if(!Array.isArray(l.queue))l.queue=[];if(typeof l.name!=='string'||!l.name)l.name='歌单';if(typeof l.cover!=='string')l.cover='';if(!(l.idx>=0))l.idx=0;if(l.daily&&l.queue.length>50){l.queue.length=50;}if(l.idx>=l.queue.length)l.idx=0;});
 let act=mm.lists.find(l=>l.id===mm.active);if(!act){act=mm.lists[0];mm.active=act.id;}
 const d=Object.getOwnPropertyDescriptor(mm,'queue');
 if(!d||d.enumerable||mm.queue!==act.queue)Object.defineProperty(mm,'queue',{value:act.queue,writable:true,enumerable:false,configurable:true});}
function settings(){const c=ctx();c.extensionSettings ||= {};c.extensionSettings[ID] ||= {};const s=c.extensionSettings[ID];for(const [k,v] of Object.entries(defaults))if(s[k]===undefined)s[k]=structuredClone(v);if(!Array.isArray(s.layout)||!s.layout.length||(s.layoutVer||0)<2){s.layout=defaultLayout();s.layoutVer=3;}
 else if((s.layoutVer||0)<3){s.layout.forEach(b=>{if(b.type==='carousel')b.type='music';if(b.type==='switcher'){b.title='';b.sub='';}if(b.id==='avatars'||b.id==='quote')b.size='half';});s.layoutVer=3;}
 if((s.layoutVer||0)<4){const qb=s.layout.find(b=>b.type==='quote');if(qb&&/^(引号|引用)颜色$/.test(String(qb.title||'').trim()))qb.title='字体颜色';s.layoutVer=4;}
 if(!s.fontLibrary||typeof s.fontLibrary!=='object')s.fontLibrary={fonts:[],urls:[]};
 if(!Array.isArray(s.fontLibrary.fonts))s.fontLibrary.fonts=[];
 if(!Array.isArray(s.fontLibrary.urls))s.fontLibrary.urls=[];if(typeof s.fontLibrary.css!=='string')s.fontLibrary.css='';if(!s.fontLibrary.files||typeof s.fontLibrary.files!=='object')s.fontLibrary.files={};
 if(!Array.isArray(s.widgetProfiles))s.widgetProfiles=[];if(!s.dockFit||typeof s.dockFit!=='object')s.dockFit=structuredClone(defaults.dockFit);if(typeof s.dockFit.extra!=='number')s.dockFit.extra=0;if(typeof s.dockFit.sel!=='string')s.dockFit.sel='';if(!s.hide||typeof s.hide!=='object')s.hide=structuredClone(defaults.hide);for(const k of ['wand','opt'])if(!Array.isArray(s.hide[k]))s.hide[k]=[];
 if(!s.quoteMirror||typeof s.quoteMirror!=='object'||Array.isArray(s.quoteMirror))s.quoteMirror={};if(!s.hideOpen||typeof s.hideOpen!=='object')s.hideOpen={wand:false,opt:false};
 if(!s.keepAlive||typeof s.keepAlive!=='object')s.keepAlive=structuredClone(defaults.keepAlive);const ka=s.keepAlive;if(typeof ka.enabled!=='boolean')ka.enabled=false;if(!['notice','stop','retry'].includes(ka.action))ka.action='notice';ka.useEl=ka.useEl===true;if(!['off','gen','always'].includes(ka.sound))ka.sound='off';ka.blockSound=ka.blockSound===true;ka.fixKb=ka.fixKb!==false;ka.notify=ka.notify!==false;ka.graceSec=Math.min(120,Math.max(10,Number(ka.graceSec)||25));
 const mm=s.music;musicNorm(mm);if(!Array.isArray(mm.queue))mm.queue=[];if(!(mm.idx>=0&&mm.idx<mm.queue.length))mm.idx=0;if(![0,1,2,3].includes(mm.mode))mm.mode=0;if(!['netease','netease-vk','qq-vk','kugou'].includes(mm.src))mm.src='netease';
 return s;}
function save(){try{ctx().saveSettingsDebounced?.();}catch(e){console.warn('[iwas] save settings',e);}}
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(save,400);}
function chatKeyId(){const c=ctx();return c.chatId?String(c.groupId||'')+'|'+c.chatId:'';}
function quoteMirrorSet(on){const k=chatKeyId();if(!k)return;const m=settings().quoteMirror;delete m[k];m[k]=!!on;const ks=Object.keys(m);if(ks.length>300)ks.slice(0,ks.length-300).forEach(x=>delete m[x]);save();}
function chatData(){const c=ctx();c.chatMetadata ||= {};
 /* 聊天还没加载好时只返回一份临时默认值，不往还没就绪的聊天里写东西 */
 if('chatId' in c&&!c.chatId)return{avatarProfiles:structuredClone(defaults.avatarProfiles),activeAvatar:0,quote:structuredClone(defaults.quote)};
 c.chatMetadata[META] ||= structuredClone({avatarProfiles:defaults.avatarProfiles,activeAvatar:0,quote:defaults.quote});const d=c.chatMetadata[META];
 for(const k of ['avatarProfiles','activeAvatar','quote'])if(d[k]===undefined)d[k]=structuredClone(defaults[k]);
 /* 你上一次手动开/关的结果优先，防止聊天文件没存上时被还原 */
 const k2=chatKeyId(),mv=k2?settings().quoteMirror[k2]:undefined;if(typeof mv==='boolean'&&d.quote&&d.quote.enabled!==mv)d.quote.enabled=mv;
 if(!d.quote||typeof d.quote!=='object')d.quote=structuredClone(defaults.quote);
 for(const k of ['fontFamily','fontSize','fontWeight','letterSpacing','lineHeight','fontEnabled'])if(d.quote[k]===undefined)d.quote[k]=structuredClone(defaults.quote[k]);
avMoveChat(d,k2);
 return d;}
function saveChat(){try{const r=ctx().saveMetadata?.();if(r&&typeof r.catch==='function')r.catch(e=>console.warn('[iwas] save chat metadata',e));}catch(e){console.warn('[iwas] save chat metadata',e);}}
/* ---------- 头像库 ---------- */
const avKey=p=>(p?.char||'')+'|'+(p?.user||'');
const avNewId=()=>'av'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function avAdd(lib,p){let hit=lib.find((x,i)=>i&&avKey(x)===avKey(p));if(hit)return hit;hit={id:avNewId(),name:p.name&&p.name!=='默认'?p.name:`存档 ${lib.length}`,char:p.char||'',user:p.user||'',...(p.adj?{adj:structuredClone(p.adj)}:{})};lib.push(hit);return hit;}
/* 旧版存在某个聊天里的头像 → 收进头像库（删掉过的不会再回来） */
function avImport(lib,list){const gone=settings().avatarGone||[];let last=null;for(const p of list||[])if(p&&(p.char||p.user)&&!gone.includes(avKey(p)))last=avAdd(lib,p);return last;}
function avLib(){const s=settings();if(!Array.isArray(s.avatarLib))s.avatarLib=[];const lib=s.avatarLib;
 if(lib[0]?.id!=='orig')lib.unshift({id:'orig',name:'原头像',char:'',user:''});
 if(!s.avLibReady){s.avLibReady=true;for(const v of [...Object.values(s.avatarByChar||{}),...Object.values(s.avatarMirror||{})])avImport(lib,v?.profiles);save();}
 return lib;}
function avMoveChat(d,k){if(!k||d.avMoved)return;const s=settings(),m=(s.avatarMirror||{})[k];
 const old=m&&(m.rev||0)>(d.rev||0)?{list:m.profiles,i:m.active}:{list:d.avatarProfiles,i:d.activeAvatar};
 const lib=avLib();avImport(lib,old.list);const act=old.list?.[Number(old.i)||0];
 if(!d.avSel&&act&&(act.char||act.user))d.avSel=lib.find((x,i)=>i&&avKey(x)===avKey(act))?.id;
 d.avMoved=true;save();}
function avCur(){const d=chatData(),lib=avLib(),id=(settings().avatarSel||{})[chatKeyId()]||d.avSel;return lib.find(p=>p.id===id)||lib[0];}
function avSelect(id,ck=chatKeyId()){if(!ck)return;const s=settings();s.avatarSel ||= {};delete s.avatarSel[ck];s.avatarSel[ck]=id;const ks=Object.keys(s.avatarSel);if(ks.length>1000)delete s.avatarSel[ks[0]];if(ck===chatKeyId()){chatData().avSel=id;saveChat();}save();}
/* 点小图只是预览，点「应用」才换聊天里的头像 */
let avPreview={ck:'',id:''};
function avLook(id){avPreview={ck:chatKeyId(),id};}
function avView(){return(avPreview.ck===chatKeyId()&&avLib().find(p=>p.id===avPreview.id))||avCur();}
function avRefresh(){renderAvatars();renderHome();applyAvatars();}
function currentChat(){const a=ctx().chat;return Array.isArray(a)?a:[];}
function msgText(m){return String(m?.mes??m?.message??'');}
const IC={
sparkle:'<path d="M11 3.8c.8 4.6 2.6 6.4 7.2 7.2-4.6.8-6.4 2.6-7.2 7.2-.8-4.6-2.6-6.4-7.2-7.2 4.6-.8 6.4-2.6 7.2-7.2Z"/><path d="M18.6 15.8c.3 1.6 1 2.3 2.6 2.6-1.6.3-2.3 1-2.6 2.6-.3-1.6-1-2.3-2.6-2.6 1.6-.3 2.3-1 2.6-2.6Z"/>',
chatheart:'<path d="M7 4.5h10a3 3 0 0 1 3 3v6.2a3 3 0 0 1-3 3h-4.6L8 20v-3.3H7a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3Z"/><path d="M12 13.4c-2-1.3-2.8-2.2-2.8-3.2a1.4 1.4 0 0 1 2.8-.3 1.4 1.4 0 0 1 2.8.3c0 1-.8 1.9-2.8 3.2Z"/>',
panel:'<rect x="3.5" y="4.5" width="17" height="15" rx="4"/><path d="M9.5 4.5v15"/>',
history:'<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.4l3 1.8"/>',
search:'<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/>',
back:'<path d="m15 18-6-6 6-6M9 12h11"/>' ,close:'<path d="m6 6 12 12M18 6 6 18"',chev:'<path d="m9 18 6-6-6-6"/>',
swap:'<path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5"/>',
face:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2c1 1.3 2.1 1.9 3.5 1.9s2.5-.6 3.5-1.9"/><path d="M9 10h.01M15 10h.01"/>',
quote:'<path d="M9.5 8C7 8.4 5.5 10 5.5 12.5V16H10v-4H7.4M18.5 8c-2.5.4-4 2-4 4.5V16H19v-4h-2.6"/>',
sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>',
grid:'<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
layers:'<path d="m12 4 8 4.2-8 4.2-8-4.2Z"/><path d="m4 12.2 8 4.2 8-4.2M4 16.2 12 20.4l8-4.2"/>',
moon:'<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>',
sun:'<circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/>',
plus:'<path d="M12 5v14M5 12h14"/>',trash:'<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12h8.4L17 7"/>',
up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',
grip:'<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
play:'<path d="M8.5 5.8v12.4a.6.6 0 0 0 .92.5l9.6-6.2a.6.6 0 0 0 0-1L9.42 5.3a.6.6 0 0 0-.92.5Z"/>',
pause:'<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',
prev:'<path d="M17.5 6.2v11.6L9 12zM6.5 6v12"/>',next:'<path d="M6.5 6.2v11.6L15 12zM17.5 6v12"/>',
shuffle:'<path d="M4 7h3.2c4.3 0 5.3 10 9.6 10H20M4 17h3.2c1.7 0 3-1.5 4-3.3M13.3 9.3C14.2 8 15.3 7 16.8 7H20M17.6 4.4 20.2 7l-2.6 2.6M17.6 14.4l2.6 2.6-2.6 2.6"/>',
repeat:'<path d="M5 11V9.6A2.6 2.6 0 0 1 7.6 7H19M16 4l3 3-3 3M19 13v1.4a2.6 2.6 0 0 1-2.6 2.6H5M8 20l-3-3 3-3"/>',
repeat1:'<path d="M5 11V9.6A2.6 2.6 0 0 1 7.6 7H19M16 4l3 3-3 3M19 13v1.4a2.6 2.6 0 0 1-2.6 2.6H5M8 20l-3-3 3-3M11 10.6l1.3-.8v4.4"/>',
stop:'<rect x="7" y="7" width="10" height="10" rx="2.6"/>',
list:'<path d="M5 7h14M5 12h14M5 17h8"/>',
image:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="9" cy="9" r="1.4"/><path d="m20 15-4.5-4.5L6 20"/>',
heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.4A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
star:'<path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.2l-4.8 2.7 1-5.4-4-3.8 5.4-.7Z"/>',
menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
user:'<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/>'
};
Object.assign(IC,{export:'<path d="M12 15V4M8 8l4-4 4 4M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>',import:'<path d="M12 4v11M8 11l4 4 4-4M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14"/>'});
Object.assign(IC,{cal:'<rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M8 3.5V7M16 3.5V7M4 10.5h16"/>',edit:'<path d="M4.5 19.5l1-4L16 5a2 2 0 0 1 3 3L8.5 18.5Z"/><path d="m14 7 3 3"/>',refresh:'<path d="M19 12a7 7 0 1 1-2.1-5M19 4.5V8h-3.5"/>',shield:'<path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/>'});
const DOCK_ICONS=['sparkle','chatheart','panel','history','grid','layers','face','quote','sliders','list','heart','star','menu','bell','user'];
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]||IC.plus}</svg>`;}
function avatarOf(ch){const file=ch?.avatar||ch?.avatar_url||'';return file?('/characters/'+encodeURIComponent(file)):'';}
function characterItems(){const c=ctx();const arr=Array.isArray(c.characters)?c.characters:[];return arr.map((x,i)=>({name:x.name||x.avatar||`角色 ${i+1}`,avatar:avatarOf(x),id:i,type:'char'}));}
function groupItems(){const c=ctx();const arr=Array.isArray(c.groups)?c.groups:Object.values(c.groups||{});return arr.map((x,i)=>({name:x.name||`群组 ${i+1}`,avatar:x.avatar?('/characters/'+encodeURIComponent(x.avatar)):'',id:x.id??i,type:'group'}));}
function recentStack(){const rem=(settings().recentPeople||[]).filter(x=>x&&x.avatar);const cur=currentItem();const out=[];if(cur&&cur.avatar)out.push(cur);rem.forEach(x=>{if(!out.some(o=>sameItem(o,x)))out.push(x);});return out;}
function recentList(){const rem=settings().recentPeople||[];const all=[...groupItems(),...characterItems()];return [...rem,...all.filter(x=>!rem.some(r=>r.type===x.type&&String(r.id)===String(x.id)))];}
function currentItem(){const c=ctx();if(c.groupId!==undefined&&c.groupId!==null&&c.groupId!==''){const g=groupItems().find(x=>String(x.id)===String(c.groupId));if(g)return g;}return characterItems()[Number(c.characterId)]||null;}
const bgImg=u=>safeUrl(u)?`style="background-image:url('${esc(avSrc(u))}')"`:'';
function sub(name,title,back){return `<div class="iw-subhead"><button data-back="${back||'home'}">${icon('chev')}</button><b>${title}</b></div>`;}
function ensure(){
 if(!$('#'+BACK)){const b=document.createElement('div');b.id=BACK;document.body.append(b);}
 if(!$('#'+SIDE)){const p=document.createElement('aside');p.id=SIDE;p.innerHTML=`
 <div class="iw-head" id="iw-head"><div class="iw-brand-avatar" data-img="head"><img alt=""><span>＋</span></div><div class="iw-brand-copy"><b id="iw-head-title"></b><small id="iw-head-sub"></small></div><button class="iw-collapse" data-close="sidebar" aria-label="收起">${icon('close')}</button></div>
 <div class="iw-side-scroll">
  <section class="iw-view" data-view="home"><div class="iw-grid" id="iw-home-grid"></div></section>
    <section class="iw-view" data-view="avatars" hidden>${sub('', '头像存档')}<p class="iw-hint">存过的头像在所有聊天里都能看到，点下面的小图预览，点「应用到当前聊天」才会换。点击图片可从相册导入。</p><div id="iw-avatar-profiles"></div><div class="iw-row"><input id="iw-profile-name" placeholder="新存档名称"><button data-avatar-action="new">${icon('plus')}新建</button><button data-avatar-action="rename">改名</button></div></section>
  <section class="iw-view" data-view="quote" hidden>${sub('', '字体与颜色')}<div class="iw-seg iw-ftabs"><button data-ftab="body" class="active">正文字体</button><button data-ftab="quote">引用字体</button><button data-ftab="color">字体颜色</button></div>
  <div class="iw-fpanel" data-fpanel="body">
   <div class="iw-label-s">PREVIEW · 预览</div>
   <div class="iw-fprev"><div class="iw-font-preview" id="iw-body-font-preview">午后的阳光洒在书页上 · Soft sunlight 123</div></div>
   <div class="iw-label-s">FONT · 字体</div>
   <div class="iw-fbox"><select id="iw-body-font-family"><option value="">跟随酒馆默认字体</option></select>
    <div class="iw-frow"><input id="iw-body-font-name" placeholder="字体名称（可选）"><label class="iw-fbtn">导入字体<input id="iw-body-font-file" type="file" accept=".ttf,.otf,.woff,.woff2,font/*"></label></div>
    <p class="iw-fnote">支持 TTF / OTF / WOFF / WOFF2。字体保存在本机，重新进入酒馆会自动应用。</p>
    <div class="iw-field iw-switch-row" style="margin:16px 0 0"><span><b class="iw-fl">状态栏也用我的字体</b><small>关闭后，状态栏和正文里的界面优先显示它们自带的字体</small></span><div class="iw-tgl" id="iw-status-font" role="switch" aria-checked="true" tabindex="0"><i></i></div></div>
   </div>
   <div class="iw-label-s">TYPOGRAPHY · 排版</div>
   <div class="iw-fbox" id="iw-body-font-sliders"></div>
   <div class="iw-label-s">COLOR · 全局字体颜色</div>
   <div class="iw-fbox"><div class="iw-frow" style="margin-top:0"><input id="iw-body-font-color" type="color" value="#333333"><input id="iw-body-font-color-text" placeholder="留空 = 酒馆默认颜色"></div><div class="iw-body-color-swatches" id="iw-body-color-swatches"></div><button class="iw-slot-btn" data-body-color-save style="margin-top:0">收藏当前颜色</button></div>
   <button class="iw-primary" data-body-font-save>保存并应用</button><button class="iw-slot-btn" data-body-font-reset>恢复默认</button>
  </div>
  <div class="iw-fpanel" data-fpanel="quote" hidden>
   <div class="iw-label-s">PREVIEW · 预览</div>
   <div class="iw-fprev"><div class="iw-font-preview" id="iw-qfont-preview">「这是一段引用文字预览 · Soft sunlight 123」</div></div>
   <div class="iw-label-s">FONT · 字体</div>
   <div class="iw-fbox"><div class="iw-field iw-switch-row" style="margin:0 0 16px"><span><b class="iw-fl">启用独立引用字体</b><small>只改引用文字，关闭时跟随正文字体</small></span><div id="iw-qfont-enabled" class="iw-tgl" role="switch" aria-checked="false" tabindex="0"><i></i></div></div><select id="iw-qfont-family"><option value="">跟随正文 / 酒馆默认字体</option></select>
    <div class="iw-frow"><input id="iw-qfont-name" placeholder="字体名称（可选）"><label class="iw-fbtn">导入字体<input id="iw-qfont-file" type="file" accept=".ttf,.otf,.woff,.woff2,font/*"></label></div>
    <p class="iw-fnote">支持 TTF / OTF / WOFF / WOFF2。字体保存在本机，重新进入酒馆会自动应用。</p>
   </div>
   <div class="iw-label-s">TYPOGRAPHY · 排版</div>
   <div class="iw-fbox" id="iw-qfont-sliders"></div>
   <button class="iw-primary" data-qfont-save>保存并应用</button><button class="iw-slot-btn" data-qfont-reset>恢复默认</button>
  </div>
  <div class="iw-fpanel" data-fpanel="color" hidden><div class="iw-quote-preview-wrap"><div class="iw-bubble iw-quote-preview">「这是一段聊天正文引号效果预览」</div></div><div class="iw-field iw-switch-row"><span><b class="iw-fl">应用字体颜色</b><small>关闭后不再给引号文字上色，恢复酒馆 / 主题原样</small></span><div id="iw-quote-on" class="iw-tgl on" role="switch" aria-checked="true" tabindex="0"><i></i></div></div><div class="iw-field"><label>渐变方式</label><select id="iw-quote-mode"><option value="single">单色</option><option value="two">双色渐变</option><option value="three">三色渐变</option></select></div><div class="iw-color-row" id="iw-colors"></div><button class="iw-slot-btn" data-quote-gen style="margin-top:0">以颜色 1 生成同色系（由深到浅）</button><button class="iw-slot-btn iw-adj-toggle" data-adj-toggle>色相 / 明度微调（基于上一个颜色）${icon('chev')}</button><div class="iw-field iw-switch-row"><span><b class="iw-fl">保留引用美化</b><small>开：保留美化的背景/边框；关：去掉美化，只显示文字（不开字体颜色也有效）</small></span><div id="iw-quote-keep" class="iw-tgl" role="switch" aria-checked="false" tabindex="0"><i></i></div></div><button class="iw-primary" data-quote-save>保存并应用到聊天</button><button class="iw-slot-btn" data-quote-reset>恢复默认</button><div class="iw-label-s" style="margin-top:26px">COLOR ARCHIVE · 颜色存档</div><div class="iw-row"><input id="iw-quote-pname" placeholder="存档名称"><button data-qp="save">保存当前</button></div><div id="iw-quote-profiles"></div></div></section>
  <section class="iw-view" data-view="settings" hidden>${sub('', '设置')}
   <div class="iw-module-list">
    <button class="iw-module" data-view-open="layout"><span class="iw-module-icon">${icon('layers')}</span><span><b>装饰与布局</b><small>完整预览 · 拖动卡片 · 文案与图片</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="css"><span class="iw-module-icon">${icon('code')}</span><span><b>界面 CSS</b><small>编辑 · 保存 · 切换</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="widget"><span class="iw-module-icon">${icon('grid')}</span><span><b>自定义小组件</b><small>文字 · CSS · 存档 · 导出导入</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="hide"><span class="iw-module-icon">${icon('menu')}</span><span><b>隐藏菜单按钮</b><small>魔法棒 · 主菜单 · 自选隐藏</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="keepalive"><span class="iw-module-icon">${icon('shield')}</span><span><b>保活</b><small>切后台不断连 · 卡住自动处理 · 日志</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="backup"><span class="iw-module-icon">${icon('swap')}</span><span><b>整套配置备份</b><small>导出 · 导入 · 换机一键恢复</small></span>${icon('chev')}</button>
   </div>
   <div class="iw-label-s" style="margin-top:18px">THEME · 外观</div>
   <div class="iw-seg"><button data-theme="light">${icon('sun')}浅色</button><button data-theme="dark">${icon('moon')}深色</button></div>${skinHTML()}
   <button class="iw-danger" data-layout-reset>恢复默认布局</button></section>
  <section class="iw-view" data-view="gen" hidden>${sub('', '生图记录','home')}<p class="iw-hint">同一张图重新生成过的会收在一起，点右上角圆点展开。点图片可放大、下载，存下来的图不带提示词。</p><div id="iw-gen"></div></section>
  <section class="iw-view" data-view="css" hidden>${sub('', '界面样式 CSS','settings')}<p class="iw-hint">点下面预览里的任意位置（或点名称标签），在预览下方直接改颜色，浅色、深色各存一套。想写更多样式，在页面最下面的框里写 CSS。</p><div id="iw-beauty"></div><div id="iw-uc-prof"></div><div class="iw-uc-tabs" id="iw-uc-tabs"></div><div class="iw-editor-frame iw-uc-frame" id="iw-uc-frame"></div><div id="iw-uc-panel"></div><label class="iw-label" style="margin:22px 2px 6px">自己写 CSS</label><div class="iw-row"><input id="iw-css-name" placeholder="样式名称"><button data-css-action="save">保存</button></div><div class="iw-row"><select id="iw-css-select"></select><button data-css-action="apply">切换</button><button data-css-action="delete">删除</button></div><textarea id="iw-css-editor" spellcheck="false" placeholder="在这里编写界面 CSS…"></textarea><button class="iw-primary" data-css-action="apply-editor">应用当前编辑内容</button></section>
  <section class="iw-view" data-view="widget" hidden>${sub('', '自定义小组件','settings')}<label class="iw-label">小组件文字 / 内容</label><textarea id="iw-widget-text" placeholder="写一点想放在侧边栏里的内容…"></textarea><label class="iw-label">小组件 CSS（作用于 .iw-widget-box）</label><textarea id="iw-widget-css" placeholder=".iw-widget-box{ ... }"></textarea><button class="iw-primary" data-widget-save>保存小组件</button><p class="iw-hint">保存后显示在侧边栏。想放哪张卡片、用哪个存档，到「装饰与布局」选中小组件卡片即可预览切换。</p>
   <div class="iw-label-s" style="margin-top:26px">WIDGET ARCHIVE · 小组件存档</div><div class="iw-row"><input id="iw-wg-name" placeholder="存档名称"><button data-wga="save">保存当前</button></div><div id="iw-wg-list"></div><p class="iw-hint">点存档名称可载入到上面的编辑框；同名保存会覆盖。</p>
   <div class="iw-label-s" style="margin-top:26px">EXPORT / IMPORT · 导出导入</div><div class="iw-seg"><button data-wga="exportAll">${icon('export')}导出全部存档</button><button data-wga="exportCur">${icon('export')}导出当前内容</button></div><button class="iw-slot-btn" data-wga="copyAll">复制全部存档代码</button><button class="iw-slot-btn" data-wga="importFile">${icon('import')}从文件导入</button><label class="iw-label">或粘贴导出的代码</label><textarea id="iw-wg-paste" spellcheck="false" placeholder="把导出的 JSON 粘贴到这里…"></textarea><button class="iw-primary" data-wga="importPaste">导入粘贴的代码</button><p class="iw-hint">导入的小组件会作为新存档加入，不会覆盖已有存档。</p></section>
  <section class="iw-view" data-view="hide" hidden>${sub('', '隐藏菜单按钮','settings')}<p class="iw-hint">打开开关＝隐藏该按钮，关闭＝显示。设置对所有聊天通用，随时可以回来改。</p><div id="iw-hide-body"></div></section>
  <section class="iw-view" data-view="reading" hidden>${sub('', '阅读定位','home')}<p class="iw-hint">回复生成完后，自动回到这条回复的正文开头，不用自己往上翻。开头的思考过程 / 折叠栏会跳过。</p>
   <div class="iw-hide-list"><div class="iw-hide-row"><span><b>生成完回到开头</b><small>生成结束后自动定位；这时你手动滑动屏幕，就不再抢着滚动</small></span><div class="iw-tgl" id="iw-read-on" role="switch" aria-checked="true" tabindex="0" data-read="toggle"><i></i></div></div><div class="iw-hide-row"><span><b>生成中不息屏</b><small>回复生成时屏幕常亮，生成完恢复正常息屏</small></span><div class="iw-tgl" id="iw-awake-on" role="switch" aria-checked="false" tabindex="0" data-awake><i></i></div></div></div>
   <div class="iw-seg"><button data-read="now">现在跳到最新回复开头</button></div>
   <div class="iw-label-s" style="margin-top:26px">FIND · 找出卡在哪里</div>
   <div class="iw-seg"><button data-perf="record">录 20 秒卡顿</button></div>
   <p class="iw-hint" id="iw-pf-rec" style="white-space:pre-line">点完关掉侧边栏，像平时一样滑动、点按，20 秒后回来看结果。</p>
   <div class="iw-label-s" style="margin-top:26px">BOOST · 一键极速</div>
   <div class="iw-seg"><button data-perf="turbo">开启极速</button><button data-perf="restore">恢复原样</button></div>
   <p class="iw-hint">会关掉毛玻璃和动画、只加载 10 层、降低生成时的刷新频率、收起旧楼层的内嵌界面。</p>
   <div class="iw-label-s" style="margin-top:26px">SMOOTH · 流畅优化</div><p class="iw-hint">一次开一项，试试哪个最有用；关掉就恢复原样。</p>
   <div class="iw-hide-list">
    <div class="iw-hide-row"><span><b>聊天滑动优化</b><small>屏幕外的楼层先不绘制，聊天区去掉阴影和毛玻璃。如果楼层里的悬浮界面错位或被裁掉，请关掉</small></span><div class="iw-tgl" id="iw-pf-lazy" role="switch" aria-checked="false" tabindex="0" data-perf="lazy"><i></i></div></div>
    <div class="iw-hide-row"><span><b>加载优化</b><small>聊天里的图片和网页框滑到附近才加载，屏幕外的楼层后绘制</small></span><div class="iw-tgl" id="iw-pf-fastload" role="switch" aria-checked="false" tabindex="0" data-perf="fastload"><i></i></div></div>
    <div class="iw-hide-row"><span><b>下滑不刷新页面</b><small>手滑下拉时，浏览器不再自动刷新</small></span><div class="iw-tgl" id="iw-pf-norefresh" role="switch" aria-checked="true" tabindex="0" data-perf="norefresh"><i></i></div></div>
    <div class="iw-hide-row"><span><b>关闭毛玻璃和阴影</b><small>手机滑动卡顿时优先试这个</small></span><div class="iw-tgl" id="iw-pf-noblur" role="switch" aria-checked="false" tabindex="0" data-perf="noblur"><i></i></div></div>
    <div class="iw-hide-row"><span><b>收起旧楼层内嵌界面</b><small>只显示最近 2 层的状态栏 / 前端界面；关掉就能再看到旧的</small></span><div class="iw-tgl" id="iw-pf-noframe" role="switch" aria-checked="false" tabindex="0" data-perf="noframe"><i></i></div></div>
    <div class="iw-hide-row"><span><b>关闭动画</b><small>切换页面、弹窗直接出现；美化里的动态装饰也会停</small></span><div class="iw-tgl" id="iw-pf-noanim" role="switch" aria-checked="false" tabindex="0" data-perf="noanim"><i></i></div></div>
   </div>
   <div class="iw-label-s" style="margin-top:26px">LOAD · 打开聊天时加载的楼层</div>
   <div class="iw-seg"><button data-perf="load:10">10 层</button><button data-perf="load:20">20 层</button><button data-perf="load:50">50 层</button><button data-perf="load:100">100 层</button><button data-perf="load:0">全部</button></div>
   <p class="iw-hint">改的是酒馆自带的设置，聊天记录不会删；更早的楼层可以点「显示更多消息」。</p>
   <div class="iw-seg"><button data-perf="check">卡顿体检</button></div>
   <p class="iw-hint" id="iw-pf-report" style="white-space:pre-line"></p></section>
  <section class="iw-view" data-view="keepalive" hidden>${sub('', '保活','settings')}<p class="iw-hint">手机切到后台时，酒馆页面容易被系统冻结，正在生成的回复就卡住不动。打开后会尽量保持页面活着（默认不占用声音，可在下面改）；回到前台发现生成卡住时，按下面的方式处理，并记录从发送到出字的时间线。</p>
   <div class="iw-hide-list">
    <div class="iw-hide-row"><span><b>保活开关</b><small id="iw-ka-sub">已关闭</small></span><div class="iw-tgl" id="iw-ka-on" role="switch" aria-checked="false" tabindex="0" data-ka="toggle"><i></i></div></div>
    <div class="iw-hide-row"><span><b>隐藏播放器</b><small>额外循环播放一段静音音频，后台更不容易被冻结；可能占用系统的媒体控制。「不用声音」时不生效</small></span><div class="iw-tgl" id="iw-ka-el" role="switch" aria-checked="false" tabindex="0" data-ka="useel"><i></i></div></div>
    <div class="iw-hide-row"><span><b>提示弹窗</b><small>判定卡住、或后台期间生成结束时，是否弹出提示；关闭后只记日志，不打扰</small></span><div class="iw-tgl" id="iw-ka-nt" role="switch" aria-checked="true" tabindex="0" data-ka="notify"><i></i></div></div>
    <div class="iw-hide-row"><span><b>等待时长</b><small>回到前台后，多久没有新内容才算卡住</small></span><div class="iw-ka-step"><button data-ka="g-" aria-label="减少">−</button><b id="iw-ka-g">25 秒</b><button data-ka="g+" aria-label="增加">+</button></div></div>
    <div class="iw-hide-row"><span><b>修复输入栏键盘</b><small>点输入栏、键盘弹出期间，暂停 iwas 自己的后台排版计算（减少卡顿），并在键盘收起后把页面位置复位（消除键盘下方的空白）。不依赖上面的保活开关</small></span><div class="iw-tgl" id="iw-ka-kb" role="switch" aria-checked="true" tabindex="0" data-ka="fixkb"><i></i></div></div>
   </div>
   <div class="iw-label-s" style="margin-top:26px">SOUND · 保活声音</div>
   <div class="iw-seg"><button id="iw-ka-s-off" data-ka="snd:off">不用声音</button><button id="iw-ka-s-gen" data-ka="snd:gen">仅生成时</button><button id="iw-ka-s-always" data-ka="snd:always">一直播放</button></div>
   <p class="iw-hint">「不用声音」不会打扰视频，但切后台时页面更容易被冻结。另外两项保活更稳，可能让别的 App 声音变小或变闷。</p>
   <div class="iw-hide-list"><div class="iw-hide-row"><span><b>拦截其他声音</b><small>把别的脚本 / 插件的声音静音（提示音、朗读也会没声），iwas 音乐播放器不受影响。不依赖保活开关</small></span><div class="iw-tgl" id="iw-ka-blk" role="switch" aria-checked="false" tabindex="0" data-ka="block"><i></i></div></div></div>
   <div class="iw-seg"><button data-ka="sndcheck">查一下现在谁在出声</button></div>
   <div class="iw-label-s" style="margin-top:26px">ACTION · 卡住以后怎么办</div>
   <div class="iw-seg"><button id="iw-ka-a-notice" data-ka="act:notice">提示</button><button id="iw-ka-a-stop" data-ka="act:stop">自动停止</button><button id="iw-ka-a-retry" data-ka="act:retry">重新生成</button></div>
   <p class="iw-hint" id="iw-ka-desc"></p>
   <div class="iw-label-s" style="margin-top:26px">STATUS · status</div>
   <div class="iw-stat"><span>Breath<em>声音通道</em></span><b id="iw-ka-a">—</b></div><div class="iw-stat"><span>Still here<em>quiet pulse</em></span><b id="iw-ka-w">—</b></div><div class="iw-stat"><span>Paused / Reloaded / Stuck<em>挂起 / 重载 / 卡死</em></span><b id="iw-ka-c">0 / 0 / 0</b></div>
   <div class="iw-log-head"><div class="iw-label-s">LOG · 日志</div><button class="iw-log-tg" data-ka="logtoggle" id="iw-ka-lt" aria-expanded="false"><span id="iw-ka-lt-t">展开</span><i></i></button></div>
   <pre class="iw-ka-log" id="iw-ka-log">（暂无记录）</pre>
   <div class="iw-seg"><button data-ka="copy">复制日志</button><button data-ka="clear">清空</button><button data-ka="restart">重启保活</button></div></section>
  <section class="iw-view" data-view="backup" hidden>${sub('', '整套配置备份','settings')}<p class="iw-hint">把 iwas 的设置打包成一个文件，换手机、重装酒馆或备份时一键恢复。先勾选要包含的内容（打开＝包含）。</p><div id="iw-bk-body"></div></section>
  <section class="iw-view" data-view="layout" hidden>${sub('', '装饰与布局','settings')}<p class="iw-hint">下方就是侧边栏的完整样子。点卡片选中并编辑文案/图片；拖动卡片右上角的 ⠿ 调整位置，半行卡片会两两并排。点最上方的「顶部栏」可改搜索框文案、两侧图标、宽度和高度。</p><div id="iw-lslots"></div><div class="iw-editor-frame" id="iw-editor"></div><div class="iw-add-row"><button data-add="text">${icon('plus')}文字卡</button><button data-add="image">${icon('plus')}图片卡</button><button data-add="gallery">${icon('plus')}图集</button><button data-add="widget">${icon('plus')}小组件</button></div><div id="iw-block-panel"></div></section>
 </div>
 <div class="iw-foot"><button class="iw-now" data-sw-toggle="foot"><img alt=""><span><b id="iw-now-name">—</b><small>当前聊天</small></span></button><button class="iw-gear" data-view-open="settings" aria-label="设置">${icon('sliders')}</button></div>
 <input id="iw-image-input" type="file" accept="image/*" hidden><input id="iw-beauty-file" type="file" accept="image/*" multiple hidden><input id="iw-wg-file" type="file" accept=".json,application/json,text/plain" hidden><input id="iw-bk-file" type="file" accept=".json,application/json,text/plain" hidden></aside>`;document.body.append(p);}
 if(!$('#'+MANAGER)){const p=document.createElement('aside');p.id=MANAGER;p.innerHTML=`<div class="iw-manager-head"><div><small>CHAT LIBRARY</small><b>聊天记录</b></div><button data-close="manager" aria-label="关闭">${icon('close')}</button></div><div class="iw-manager-body">
 <div id="iw-chat-main">
  <button class="iw-primary" data-new-chat>${icon('plus')}新建聊天</button>
  <button type="button" class="iw-label-s iw-list-tg" data-list-toggle aria-expanded="true">SWITCH · 点击收起聊天</button><div id="iw-mgr-list"></div>
  <div class="iw-alias-card" id="iw-alias-card">
   <div class="iw-alias-head"><b>角色备注名</b><small id="iw-alias-hint">仅对当前聊天窗口生效</small></div>
   <div class="iw-alias-row"><input id="iw-alias-input" type="text" maxlength="40" autocomplete="off" placeholder="输入备注名"><button type="button" class="iw-alias-save" data-alias-save>保存</button><button type="button" class="iw-alias-clear" data-alias-clear aria-label="清除备注">清除</button></div>
  </div>
  <div class="iw-mask-entry">
   <button type="button" class="iw-mask-entry-copy" data-mask-open aria-label="打开文字打码设置"><span><b>文字打码</b><small>自定义名字与替换内容</small></span></button>
   <div class="iw-mask-entry-actions"><span class="iw-mask-status" id="iw-mask-status">已关闭</span><button class="iw-tgl" id="iw-mask-quick" data-mask-toggle role="switch" aria-label="开关文字打码" aria-checked="false"><i></i></button></div>
  </div>
  <div class="iw-stat"><span>当前聊天消息</span><b id="iw-message-count">0</b></div><div class="iw-panel iw-hd"><div class="iw-hd-head"><b>楼层隐藏</b><small id="iw-hd-status"></small></div><p class="iw-hd-note">只保留最近几层发给 AI，更早的隐藏</p><div class="iw-hd-chips"><button data-hd="keep:10">10 层</button><button data-hd="keep:20">20 层</button><button data-hd="keep:50">50 层</button><button data-hd="keep:0">不限</button></div><div class="iw-hd-row"><input id="iw-hd-n" type="number" inputmode="numeric" min="1" placeholder="自定义保留层数"><button data-hd="apply">应用</button></div><div class="iw-hd-row"><span>记住隐藏状态</span><button class="iw-tgl" id="iw-hd-mem" data-hd="mem" role="switch" aria-label="记住隐藏状态" aria-checked="true"><i></i></button></div><button class="iw-hd-all" data-hd="showall">全部取消隐藏</button></div><div class="iw-stat iw-ce-row"><span>角色聊天展开</span><button class="iw-tgl" id="iw-ce-quick" data-ce-toggle role="switch" aria-label="开关角色聊天展开" aria-checked="true"><i></i></button></div><div class="iw-ce-actions"><button class="iw-manager-action" data-manager="top">回到顶部</button><button class="iw-manager-action" data-manager="bottom">回到底部</button><button class="iw-manager-action" data-manager="refresh">刷新列表</button></div>
 </div>
 <div id="iw-mask-page" hidden>
  <div class="iw-subhead"><button data-mask-back aria-label="返回">${icon('chev')}</button><b>文字打码</b></div>
  <div class="iw-mask-page-desc">把指定内容替换成自定义文字或图片贴纸。设置完成后返回聊天记录，可随时快速开关。</div>
  <div class="iw-mask-card">
   <div class="iw-mask-title"><span><b>NAME MASK</b><small>名字打码 · 隐私装饰</small></span><div class="iw-tgl" id="iw-mask-enabled" role="switch" aria-checked="false" tabindex="0"><i></i></div></div>
   <p class="iw-mask-note">同时作用于聊天正文与气泡发言人名称。仅改变当前页面显示，不修改原始聊天记录。</p>
   <label class="iw-mask-label">需要打码的内容</label>
   <div id="iw-mask-name-list" class="iw-mask-name-list"></div>
   <button type="button" class="iw-mask-add" data-mask-add>${icon('plus')}<span>添加打码内容</span></button>
   <div class="iw-mask-label">打码样式</div>
   <div class="iw-mask-modes"><button class="on" data-mask-mode="text">文字</button><button data-mask-mode="image">图片贴纸</button></div>
   <div id="iw-mask-text-box"><label class="iw-mask-label">自定义替换内容</label><input id="iw-mask-replacement" type="text" maxlength="80" placeholder="输入替换文字或符号"></div>
   <div id="iw-mask-image-box" hidden><label class="iw-mask-label">导入打码图片</label><div class="iw-mask-image-row"><button data-mask-upload>＋ 从手机相册选择</button><span id="iw-mask-image-state">尚未选择图片</span></div><label class="iw-mask-label">图片大小 <b id="iw-mask-width-v">48</b> px</label><input id="iw-mask-width" type="range" min="16" max="140" step="1" value="48"><div class="iw-mask-preview" id="iw-mask-preview">图片预览</div></div>
   <button class="iw-primary" data-mask-save>保存并应用</button><button class="iw-mask-reset" data-mask-reset>关闭打码 / 恢复原样</button>
   <input id="iw-mask-file" type="file" accept="image/*" hidden>
  </div>
 </div></div>`;document.body.append(p); }
 const ms=document.getElementById('iw-mask-style');if(!ms){const st=document.createElement('style');st.id='iw-mask-style';st.textContent='\n#iwas-manager .iw-mask-card{margin:18px 0 16px;padding:15px;border:1px solid var(--line);border-radius:18px;background:var(--card);box-shadow:0 7px 22px rgba(80,60,70,.045)}\n#iwas-manager .iw-mask-title{display:flex;align-items:center;justify-content:space-between;gap:12px}#iwas-manager .iw-mask-title span{display:flex;flex-direction:column;gap:4px}#iwas-manager .iw-mask-title b{font-size:11px;letter-spacing:2px;color:var(--ink)}#iwas-manager .iw-mask-title small{font-size:10px;color:var(--mute)}\n#iwas-manager .iw-mask-note{font-size:10px;line-height:1.7;color:var(--mute);margin:10px 0 14px}#iwas-manager .iw-mask-label{display:block;font-size:10px;color:var(--mute);margin:12px 1px 6px;letter-spacing:.3px}#iwas-manager .iw-mask-label b{color:var(--ink)}\n#iwas-manager #iw-mask-replacement{width:100%;box-sizing:border-box;border:1px solid var(--line)!important;border-radius:11px!important;background:var(--bg)!important;color:var(--ink)!important;padding:10px 11px;font-size:12px;box-shadow:none!important}\n#iwas-manager .iw-mask-modes{display:flex;gap:7px;margin:7px 0 10px}#iwas-manager .iw-mask-modes button,#iwas-manager .iw-mask-image-row button{flex:1;border:1px solid var(--line);border-radius:10px;padding:8px 9px;background:var(--bg);color:var(--mute);font-size:10px;box-shadow:none}#iwas-manager .iw-mask-modes button.on{background:var(--soft);border-color:var(--dot);color:var(--ink)}\n#iwas-manager .iw-mask-image-row{display:flex;align-items:center;gap:8px}#iwas-manager .iw-mask-image-row span{font-size:9px;color:var(--mute)}#iwas-manager #iw-mask-width{width:100%;accent-color:var(--ink)}#iwas-manager .iw-mask-preview{min-height:54px;margin:8px 0 10px;border:1px dashed var(--line);border-radius:12px;display:grid;place-items:center;color:var(--mute);font-size:10px;background:var(--bg)}#iwas-manager .iw-mask-preview img{object-fit:contain}\n#iwas-manager .iw-mask-card [data-mask-save]{width:100%;margin-top:8px}#iwas-manager .iw-mask-reset{display:block;margin:10px auto 0;border:0;background:transparent;color:var(--mute);font-size:10px;padding:5px 10px;box-shadow:none}\n.iw-mask-node{display:inline!important;vertical-align:baseline!important} .iw-mask-node img{display:inline-block!important;vertical-align:middle!important}\n';document.head.append(st); }
}
function mount(){if($('#'+ROOT))return;const bar=document.createElement('section');bar.id=ROOT;bar.innerHTML=`<button class="iw-tool" data-open="sidebar" aria-label="侧边栏">${icon('sparkle')}</button><label class="iw-search">${icon('search')}<input id="iw-search-input" type="search" placeholder="搜索正文聊天记录…" autocomplete="off"></label><button class="iw-tool" data-open="manager" aria-label="聊天记录管理">${icon('chatheart')}</button><div id="iw-search-results" hidden></div>`;const chat=$('#chat');if(chat?.parentElement)chat.parentElement.insertBefore(bar,chat);else document.body.prepend(bar);applyDock();}
function panel(which,on){if(on)setTimeout(()=>{try{followMaybe();}catch(e){}},400);const target=which==='sidebar'?$('#'+SIDE):$('#'+MANAGER);const other=which==='sidebar'?$('#'+MANAGER):$('#'+SIDE);other?.classList.remove('open');target?.classList.toggle('open',on);const visible=!!$('#'+SIDE+'.open')||!!$('#'+MANAGER+'.open');$('#'+BACK)?.classList.toggle('visible',visible);document.body.classList.toggle('iw-panel-open',visible);}
function view(name){$$('.iw-view').forEach(v=>v.hidden=v.dataset.view!==name);$('.iw-side-scroll')?.scrollTo({top:0});if(name==='home')renderHome();if(name==='layout'||name==='settings')lsWarm();if(name==='gen'){genTab='chat';genShown=30;renderGen();}if(name==='avatars'){avAdjSide='';avLook('');renderAvatars();}if(name==='quote')renderQuote();if(name==='css')renderCss();if(name==='widget')renderWidget();if(name==='hide')renderHide();if(name==='backup')renderBackup();if(name==='layout'){renderSlots();renderEditor();}if(name==='settings')renderSettings();if(name==='keepalive')kaRender();if(name==='reading')readRender();kaViewTimer(name==='keepalive');}

/* ---------- 改色方案 ---------- */
const SKINS=[
 {id:'mono',dark:false,v:{bg:'#efeeed',card:'#f9f9f8',soft:'#e3e2e0',ink:'#1c1c1c',mute:'#8f8e8c',line:'#d9d8d6',dot:'#a3a2a0'},imgs:['https://i.postimg.cc/KjSzV1ck/1000094916.jpg','https://i.postimg.cc/gjFJ5xcd/1000094917.jpg','https://i.postimg.cc/J0Vngs7w/1000094918.jpg','https://i.postimg.cc/6qJ3S86B/1000094919.jpg','https://i.postimg.cc/VvQ6TJsf/1000094920.jpg','https://i.postimg.cc/HnDxKrWp/1000094921.jpg','https://i.postimg.cc/cCyHjv1K/1000094922.jpg','https://i.postimg.cc/XqSJhrNr/1000094923.jpg','https://i.postimg.cc/XqSJhrNB/1000094924.jpg']},
 {id:'slate',dark:false,v:{bg:'#f1f2f4',card:'#ffffff',soft:'#e2e4e9',ink:'#22252b',mute:'#8a909b',line:'#d8dbe1',dot:'#a7aebb'},imgs:['https://i.postimg.cc/Hk4QtC28/1000094901.jpg','https://i.postimg.cc/Sx7WGprW/1000094902.jpg','https://i.postimg.cc/BncxCGg2/1000094903.jpg','https://i.postimg.cc/qvX8GdLL/1000094904.jpg','https://i.postimg.cc/2SF4xfwd/1000094905.jpg','https://i.postimg.cc/htb90qr4/1000094906.jpg','https://i.postimg.cc/GmJkj1QR/1000094907.jpg','https://i.postimg.cc/qvX8GdLv/1000094908.jpg','https://i.postimg.cc/vZLWvdzH/1000094909.jpg','https://i.postimg.cc/BncxCGgK/1000094913.jpg','https://i.postimg.cc/3xCgZHBm/1000094914.jpg']},
 {id:'mist',dark:false,v:{bg:'#f4f6f9',card:'#ffffff',soft:'#e6ecf3',ink:'#232b36',mute:'#8f9db0',line:'#dae2ec',dot:'#aebfd6'},imgs:['https://i.postimg.cc/mZtSS6hM/1000094892.jpg','https://i.postimg.cc/y6kTTrW6/1000094893.jpg','https://i.postimg.cc/nVgGSYQh/1000094894.jpg','https://i.postimg.cc/wxZQ4csv/1000094895.jpg','https://i.postimg.cc/44qQ2bhH/1000094896.jpg','https://i.postimg.cc/HWVttPjc/1000094897.jpg','https://i.postimg.cc/Pf9QVz81/1000094898.jpg','https://i.postimg.cc/pV4JcYnf/1000094899.jpg','https://i.postimg.cc/9XKYgtqP/1000094900.jpg']},
 {id:'cream',dark:false,v:{bg:'#faf6ef',card:'#fffdf9',soft:'#f1e8da',ink:'#3b2e24',mute:'#b09f8c',line:'#e9ddca',dot:'#dcc6a4'},imgs:['https://i.postimg.cc/ZYBrNBDN/1000094883.jpg','https://i.postimg.cc/T2LrbLHr/1000094884.jpg','https://i.postimg.cc/ZYBrNBDF/1000094885.jpg','https://i.postimg.cc/qBh8KhZy/1000094886.jpg','https://i.postimg.cc/y6gFRgry/1000094887.jpg','https://i.postimg.cc/WpB0wNQD/1000094888.jpg','https://i.postimg.cc/G3WvxLZT/1000094889.jpg','https://i.postimg.cc/BZLxFLwD/1000094890.jpg','https://i.postimg.cc/ZYBrNBDn/1000094891.jpg']},
 {id:'rose',dark:false,v:{bg:'#faf6f7',card:'#ffffff',soft:'#f3eaed',ink:'#3a2a31',mute:'#b39aa4',line:'#ecdfe4',dot:'#e9b7c5'},imgs:['https://i.postimg.cc/ZKJ5SX3J/1000094874.jpg','https://i.postimg.cc/qMpvTWnT/1000094875.jpg','https://i.postimg.cc/J4RzLSJn/1000094876.jpg','https://i.postimg.cc/7YqZkj7Y/1000094877.jpg','https://i.postimg.cc/029yshm6/1000094878.jpg','https://i.postimg.cc/J4RzLSJt/1000094879.jpg','https://i.postimg.cc/wT9jpnNn/1000094880.jpg','https://i.postimg.cc/gkG2W1Rm/1000094881.jpg','https://i.postimg.cc/tC94j8Py/1000094882.jpg']}
];
const DARK_IMGS=['https://i.postimg.cc/x1s5JK2M/Screenshot-20261126-193742.jpg','https://i.postimg.cc/HkSzcQg7/Screenshot-20261126-193753.jpg','https://i.postimg.cc/qvBQv19N/Screenshot-20261126-193814.jpg','https://i.postimg.cc/cL1TLFVH/Screenshot-20261126-193837.jpg','https://i.postimg.cc/zGDpGx9v/Screenshot-20261126-193856.jpg','https://i.postimg.cc/t4RD4BLC/Screenshot-20261126-193915.jpg','https://i.postimg.cc/0y5ZyVLR/Screenshot-20261126-193939.jpg','https://i.postimg.cc/CxMJxcWy/Screenshot-20261126-194017.jpg','https://i.postimg.cc/qvBQv19T/Screenshot-20261126-194024.jpg','https://i.postimg.cc/P5fK5SBn/Screenshot-20261126-194059.jpg'];
const SKIN_SEL=['#iwas-top-dock','#iwas-sidebar','#iwas-manager','#iw-search-results'];
function skinCss(){return SKINS.map(k=>{const sel=SKIN_SEL.map(x=>'html body[data-iw-skin="'+k.id+'"] '+x).join(',');
 return sel+'{--bg:'+k.v.bg+';--card:'+k.v.card+';--soft:'+k.v.soft+';--ink:'+k.v.ink+';--mute:'+k.v.mute+';--line:'+k.v.line+';--shadow:'+(k.dark?'0 6px 20px #00000055':'0 6px 20px #28202a12')+'}';}).join('\n')
 +'\n#iwas-sidebar .iw-skins{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:12px;padding:12px 16px;border-radius:999px;background:var(--soft);border:1px solid var(--line)}'
 +'\n#iwas-sidebar .iw-skins button{flex:none;width:24px;height:24px;padding:0;border:0!important;border-radius:50%!important;background:var(--a)!important;box-shadow:inset 0 0 0 1px #00000014!important;outline:0;transition:transform .15s}'
 +'\n#iwas-sidebar .iw-skins button.active{outline:1.5px solid var(--ink);outline-offset:3px}#iwas-sidebar .iw-skins button:active{transform:scale(.9)}'
 +'\n#iwas-sidebar #iw-lslots{margin-bottom:26px}#iwas-sidebar .iw-ls-card{border:1px solid var(--line);border-radius:18px;background:var(--card);overflow:hidden}'
 +'\n#iwas-sidebar .iw-ls-new{display:flex;align-items:center;gap:8px;padding:5px 5px 5px 15px}#iwas-sidebar .iw-ls-new input{flex:1;min-width:0;height:28px;padding:0;border:0!important;border-radius:0!important;background:transparent!important;color:var(--ink);font-size:11.5px;letter-spacing:.3px;box-shadow:none!important;outline:0}#iwas-sidebar .iw-ls-new input::placeholder{color:var(--mute)}'
 +'\n#iwas-sidebar .iw-ls-add{flex:none;width:28px;height:28px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:var(--ink);color:var(--card);box-shadow:none}#iwas-sidebar .iw-ls-add svg{width:13px;height:13px}'
 +'\n#iwas-sidebar .iw-ls-row{display:flex;align-items:center;gap:2px;padding:1px 6px 1px 4px;border-top:1px dashed var(--line)}#iwas-sidebar .iw-ls-main{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:7px 6px 7px 10px;border:0;background:transparent;color:var(--ink);text-align:left;box-shadow:none}'
 +'\n#iwas-sidebar .iw-ls-no{flex:0 0 22px;font-size:10px;letter-spacing:1px;color:var(--mute);font-variant-numeric:tabular-nums}#iwas-sidebar .iw-ls-tx{min-width:0;display:flex;flex-direction:column;gap:3px}#iwas-sidebar .iw-ls-tx b{font-size:11.5px;font-weight:600;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:flex;align-items:center;gap:7px}#iwas-sidebar .iw-ls-tx b i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--ink)}#iwas-sidebar .iw-ls-tx small{font-size:9.5px;color:var(--mute);letter-spacing:.4px}'
 +'\n#iwas-sidebar .iw-ls-empty{margin:0;padding:9px 15px 11px;border-top:1px dashed var(--line);font-size:10.5px;line-height:1.7;color:var(--mute)}#iwas-sidebar .iw-ls-undo{display:block;margin:10px auto 0}';}
function injectSkinCss(){let st=document.getElementById('iw-skin-style');if(!st){st=document.createElement('style');st.id='iw-skin-style';document.head.appendChild(st);}st.textContent=skinCss();}
const snapImgs=()=>{const o={};settings().layout.forEach(b=>{o[b.id]={img:b.img,imgs:Array.isArray(b.imgs)?[...b.imgs]:undefined,btnImgs:b.btnImgs?{...b.btnImgs}:undefined};});return o;};
function skinFill(sk){const L=sk.imgs;let k=0;const nx=()=>L[k++%L.length];
 settings().layout.forEach(b=>{if(Array.isArray(b.imgs)&&b.imgs.length)b.imgs=b.imgs.map(nx);if(b.type==='music')b.btnImgs={prev:nx(),play:nx(),pause:nx(),next:nx()};if(b.img)b.img=nx();});}
function skinRepair(withDark){const all=new Set([...SKINS.flatMap(x=>x.imgs),...(withDark?DARK_IMGS:[])]),def=defaultLayout();
 settings().layout.forEach(b=>{const d=def.find(x=>x.id===b.id);
  if(b.img&&all.has(b.img))b.img=(d&&d.img)||IMGS[5];
  if(Array.isArray(b.imgs))b.imgs=b.imgs.map((u,i)=>all.has(u)?((d&&d.imgs&&d.imgs[i])||IMGS[i%IMGS.length]):u);
  if(b.btnImgs)Object.keys(b.btnImgs).forEach(k=>{if(all.has(b.btnImgs[k]))delete b.btnImgs[k];});});}
function skinApply(id){const s=settings(),sk=id==='__dark'?{imgs:DARK_IMGS}:SKINS.find(x=>x.id===id);
 if(sk){if(!s.skinBackup)s.skinBackup=snapImgs();skinFill(sk);return;}
 if(s.skinBackup){s.layout.forEach(b=>{const o=s.skinBackup[b.id];if(!o)return;if(o.img!==undefined)b.img=o.img;if(o.imgs)b.imgs=[...o.imgs];if(o.btnImgs)b.btnImgs={...o.btnImgs};else delete b.btnImgs;});s.skinBackup=null;}skinRepair(true);}
/* 按图片自动取色（跨域取不到时沿用上面的内置配色） */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function skinSample(url){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onerror=()=>res(null);im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,16,16);const d=g.getImageData(0,0,16,16).data;let x=0,y=0,n=0;
  for(let i=0;i<d.length;i+=4){const r=d[i]/255,gg=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),l=(mx+mn)/2,ch=mx-mn;n++;if(ch<.02)continue;let h=mx===r?((gg-b)/ch)%6:mx===gg?(b-r)/ch+2:(r-gg)/ch+4;h*=Math.PI/3;const w=ch*(1-Math.abs(2*l-1));x+=w*Math.cos(h);y+=w*Math.sin(h);}
  res({x:x/n,y:y/n});}catch(e){res(null);}};im.src=url;});}
function skinPalette(h,c,dark){const f=n=>Math.round(n*10)/10;
 if(dark){const S=f(clamp(c*80,2,14));return{bg:`hsl(${h},${S}%,8%)`,card:`hsl(${h},${S}%,12%)`,soft:`hsl(${h},${S}%,17%)`,line:`hsl(${h},${S}%,21%)`,ink:`hsl(${h},${S+4}%,93%)`,mute:`hsl(${h},${S}%,58%)`,dot:`hsl(${h},${S+4}%,34%)`};}
 const S=f(clamp(c*120,3,24));return{bg:`hsl(${h},${S}%,97.5%)`,card:'#ffffff',soft:`hsl(${h},${S+2}%,93.5%)`,line:`hsl(${h},${S}%,90%)`,ink:`hsl(${h},${f(Math.min(S+6,26))}%,14%)`,mute:`hsl(${h},${f(Math.max(S-4,4))}%,64%)`,dot:`hsl(${h},${f(clamp(c*200,6,40))}%,72%)`};}
const skinBusy={};
async function skinExtract(sk){const s=settings();s.skinPal||={};if(skinBusy[sk.id]||s.skinPal[sk.id])return;skinBusy[sk.id]=1;
 try{const r=(await Promise.all(sk.imgs.slice(0,6).map(skinSample))).filter(Boolean);if(r.length<3)return;
  const x=r.reduce((a,b)=>a+b.x,0)/r.length,y=r.reduce((a,b)=>a+b.y,0)/r.length,c=Math.hypot(x,y),h=Math.round(((Math.atan2(y,x)*180/Math.PI)+360)%360);
  sk.v=skinPalette(h,c,sk.dark);s.skinPal[sk.id]=sk.v;save();injectSkinCss();skinDots();}
 finally{skinBusy[sk.id]=0;}}
function skinDots(){$$('[data-skin]').forEach(b=>{const k=SKINS.find(x=>x.id===b.dataset.skin);if(k)b.style.setProperty('--a',k.v.dot);});}
function skinWarm(){SKINS.forEach(k=>skinExtract(k));}
function skinLoadCache(){const s=settings();if(!s.skin){const dk=s.theme==='dark';skinRepair(!dk);if(dk&&!s.skinBackup)skinApply('__dark');save();}}
const skinHTML=()=>`<div class="iw-skins">${SKINS.map(k=>`<button data-skin="${k.id}" aria-label="配色 ${k.id}" style="--a:${k.v.dot}"></button>`).join('')}</div>`;

/* ---------- 布局存档 ---------- */
const lsClone=o=>JSON.parse(JSON.stringify(o));
/* 布局存档同时保存独立的美化配色，避免切换布局时只换图片、不换颜色。 */
function layoutLookSnapshot(){
 const s=settings();
 return lsClone({theme:s.theme||'light',skin:s.skin||'',skinBackup:s.skinBackup||null,skinPal:s.skinPal||{},uiColor:s.uiColor||{light:{},dark:{}},customCss:s.customCss||'',/* 顶部名片图片/文字、缩放、搜索栏图标图片一并存进布局 */headerAvatar:s.headerAvatar||'',headerTitle:s.headerTitle||'',headerSub:s.headerSub||'',headScale:s.headScale??1,footScale:s.footScale??1,dock:dockCfg(),widgetText:s.widgetText||'',widgetCss:s.widgetCss||''});
}
function restoreLayoutLook(look){
 if(!look||typeof look!=='object')return false;
 const s=settings();
 if(look.theme==='light'||look.theme==='dark')s.theme=look.theme;
 if(typeof look.skin==='string')s.skin=look.skin;
 if(look.skinBackup===null||typeof look.skinBackup==='object')s.skinBackup=lsClone(look.skinBackup);
 if(look.skinPal&&typeof look.skinPal==='object')s.skinPal=lsClone(look.skinPal);
 if(look.uiColor&&typeof look.uiColor==='object')s.uiColor=lsClone(look.uiColor);
 if(typeof look.customCss==='string')s.customCss=look.customCss;
 if(typeof look.headerAvatar==='string')s.headerAvatar=look.headerAvatar;
 if(typeof look.headerTitle==='string')s.headerTitle=look.headerTitle;
 if(typeof look.headerSub==='string')s.headerSub=look.headerSub;
 if(look.headScale!==undefined)s.headScale=look.headScale;
 if(look.footScale!==undefined)s.footScale=look.footScale;
 if(typeof look.widgetText==='string')s.widgetText=look.widgetText;
 if(typeof look.widgetCss==='string')s.widgetCss=look.widgetCss;
 if(look.dock&&typeof look.dock==='object')s.dock=Object.assign({},structuredClone(defaults.dock),lsClone(look.dock));
 /* 每一步单独保护：任何一步出错，后面的颜色 / 图片也会继续应用 */
 for(const fn of [injectSkinCss,applyTheme,applyUiColors,()=>applyCss(s.customCss),applyHead,applyDock,renderWidgetStyle,renderSettings,lookStore]){try{fn();}catch(e){console.warn('[iwas] restore look step',e);}}
 return true;
}
function ensureLayoutSlotIds(){
 const s=settings();let changed=false;const seen=new Set();
 if(!Array.isArray(s.layoutSlots))s.layoutSlots=[];
 s.layoutSlots.forEach(x=>{if(!x||typeof x!=='object')return;if(!x.id||seen.has(String(x.id))){x.id=uid();changed=true;}seen.add(String(x.id));if(!Array.isArray(x.layout)){x.layout=[];changed=true;}});
 if(!s.activeLayoutId)s.activeLayoutId='';
 if(s.activeLayoutId&&!s.layoutSlots.some(x=>x.id===s.activeLayoutId)){s.activeLayoutId='';changed=true;}
 if(changed)save();
 return s;
}
function renderSlots(){
 const box=$('#iw-lslots');if(!box)return;const s=ensureLayoutSlotIds();
 /* 只按唯一存档 ID 标记当前项，不再用整份布局 JSON 猜测 */
 const active=s.activeLayoutId||'';
 const rows=s.layoutSlots.map((x,n)=>{const on=x.id===active,d=new Date(x.t||0),dt=isNaN(d)||!x.t?'':` · ${d.getMonth()+1}/${d.getDate()}`;
  const count=Array.isArray(x.layout)?x.layout.length:0;
  return `<div class="iw-ls-row"><button class="iw-ls-main" data-ls="use:${esc(x.id)}"><span class="iw-ls-no">${pad2(n+1)}</span><span class="iw-ls-tx"><b>${on?'<i></i>':''}${esc(x.name||'未命名布局')}</b><small>${count} 张卡片${dt}${x.look?'':' · 未含配色，点右侧刷新重存'}${on?' · 当前':''}</small></span></button><button class="iw-mu-x" data-ls="over:${esc(x.id)}" aria-label="用当前布局覆盖">${icon('refresh')}</button><button class="iw-mu-x" data-ls="del:${esc(x.id)}" aria-label="删除">${icon('close')}</button></div>`;}).join('');
 box.innerHTML=`<div class="iw-label-s" style="margin-top:18px">LAYOUTS · 布局存档</div><div class="iw-ls-card"><div class="iw-ls-new"><input id="iw-ls-name" maxlength="16" placeholder="给当前布局起个名字…" spellcheck="false"><button class="iw-ls-add" data-ls="save" aria-label="保存当前布局">${icon('plus')}</button></div>${rows||'<p class="iw-ls-empty">还没有存档。想换图又想留着现在的布局，先在这里存一份。</p>'}</div>${s.layoutPrev?'<button class="iw-mu-chip iw-ls-undo" data-ls="undo">撤销上次切换</button>':''}`;
}
/* 提前下载当前布局和所有布局存档里的图片，切换时直接显示 */
const lsWarmed=new Map();
function lsWarm(){const s=settings(),urls=new Set();
 const add=(layout,look)=>{(layout||[]).forEach(b=>[b?.img,...(b?.imgs||[]),...Object.values(b?.btnImgs||{})].forEach(u=>urls.add(u)));[look?.headerAvatar,look?.dock?.imgL,look?.dock?.imgR].forEach(u=>urls.add(u));};
 add(s.layout);(s.layoutSlots||[]).forEach(x=>add(x?.layout,x?.look));if(s.layoutPrev?.layout)add(s.layoutPrev.layout,s.layoutPrev.look);
 urls.forEach(u=>{if(avLocal(u))avLoad(u);else if(/^https?:/i.test(u||'')&&!lsWarmed.has(u)){const i=new Image();i.onerror=()=>lsWarmed.delete(u);lsWarmed.set(u,i);i.src=u;}});}
/* 首页没显示时不用重画，返回首页时本来就会重画 */
function lsRenderHome(){const h=$('.iw-view[data-view="home"]');if(!h||!h.hidden)renderHome();}
function applyLayoutSnapshot(layout,id,look){
 const s=settings();
 if(!Array.isArray(layout)){window.toastr?.warning?.('这个布局存档的数据格式不正确','iwas');return false;}
 /* 每次都从存档生成全新的对象，避免两个存档共享卡片/图片对象引用。图片 URL（含 data URL）原样保留。 */
 let next;try{next=lsClone(layout);}catch(e){console.warn('[iwas] clone layout failed',e);window.toastr?.error?.('布局数据读取失败','iwas');return false;}
 s.layoutPrev={layout:lsClone(Array.isArray(s.layout)?s.layout:[]),look:layoutLookSnapshot()};
 s.layout=next;
 s.activeLayoutId=String(id||'');
 s.layoutVer=3;
 /* 新版存档恢复主题、皮肤色板、自定义界面颜色和 CSS；旧版存档没有 look 字段时保持当前配色。 */
 if(look){try{restoreLayoutLook(look);}catch(e){console.warn('[iwas] restore look',e);}}
 selId=null;save();
 for(const fn of [lsRenderHome,renderEditorFrame,renderPanel,renderSlots,renderSettings]){try{fn();}catch(e){console.warn('[iwas] layout render step',e);}}
 return true;
}
function lsAction(a){
 const s=ensureLayoutSlotIds();
 const sep=String(a||'').indexOf(':');const k=sep<0?String(a||''):String(a).slice(0,sep);const id=sep<0?'':String(a).slice(sep+1);
 const find=()=>s.layoutSlots.find(x=>String(x.id)===id);
 if(k==='save'){
  if(s.layoutSlots.length>=12){window.toastr?.warning?.('最多保存 12 份，先删掉一份吧','iwas');return;}
  const inp=$('#iw-ls-name'),nm=(inp?.value||'').trim()||'布局 '+(s.layoutSlots.length+1),slot={id:uid(),name:nm,t:Date.now(),layout:lsClone(s.layout),look:layoutLookSnapshot()};
  s.layoutSlots.push(slot);s.activeLayoutId=slot.id;save();renderSlots();window.toastr?.success?.('已保存「'+nm+'」','iwas');return;
 }
 if(k==='use'){
  const x=find();if(!x)return;
  if(!Array.isArray(x.layout)||!x.layout.length){window.toastr?.warning?.('这个布局存档内容为空','iwas');return;}
  const ok=applyLayoutSnapshot(x.layout,x.id,x.look);
  if(ok)window.toastr?.success?.('已应用布局「'+x.name+'」','iwas');return;
 }
 if(k==='over'){
  const x=find();if(!x)return;if(!confirm('用当前布局覆盖「'+x.name+'」？'))return;
  x.layout=lsClone(s.layout);x.look=layoutLookSnapshot();x.t=Date.now();s.activeLayoutId=x.id;save();renderSlots();return;
 }
 if(k==='del'){
  const x=find();if(!x)return;if(!confirm('删除布局存档「'+x.name+'」？'))return;
  s.layoutSlots=s.layoutSlots.filter(y=>y.id!==x.id);if(s.activeLayoutId===x.id)s.activeLayoutId='';save();renderSlots();return;
 }
 if(k==='undo'){
  if(!s.layoutPrev)return;
  const prev=s.layoutPrev;
  /* 兼容 V6 及更早版本：旧撤销记录只有 layout 数组。 */
  const prevLayout=Array.isArray(prev)?lsClone(prev):lsClone(prev.layout||[]);
  const prevLook=Array.isArray(prev)?null:prev.look;
  s.layoutPrev={layout:lsClone(s.layout),look:layoutLookSnapshot()};
  s.layout=prevLayout;s.activeLayoutId='';
  if(prevLook)restoreLayoutLook(prevLook);
  selId=null;save();lsRenderHome();renderEditorFrame();renderPanel();renderSlots();
 }
}
const LOOK_KEY='iwas_look_v1';
const lookRead=()=>{try{return JSON.parse(localStorage.getItem(LOOK_KEY)||'null');}catch(e){return null;}};
/* 记下你选的配色：同时写进酒馆设置和本机，两边取最新的，谁没存上都不会丢 */
function lookStore(){const s=settings();s.lookT=Date.now();try{localStorage.setItem(LOOK_KEY,JSON.stringify({skin:s.skin||'',theme:s.theme||'light',t:s.lookT}));}catch(e){}save();}
function lookRestore(){const s=settings(),l=lookRead();if(!l||!(l.t>(s.lookT||0)))return false;
 const sk=SKINS.some(x=>x.id===l.skin)?l.skin:'',th=l.theme==='dark'?'dark':'light';s.lookT=l.t;
 if(sk===(s.skin||'')&&th===(s.theme||'light'))return false;
 s.skin=sk;s.theme=th;skinApply(sk||(th==='dark'?'__dark':''));save();return true;}
function reapplyLook(){try{const ch=lookRestore();injectSkinCss();applyTheme();applyBodyFont();renderSettings();if(ch)renderHome();}catch(e){console.warn('[iwas] reapplyLook',e);}}
let lookObs=null,lookFix=[];
/* 别的美化脚本改了 body 的 class / 属性把配色冲掉时，自动补回来 */
function watchLook(){if(lookObs||!document.body)return;let t=null;
 lookObs=new MutationObserver(()=>{const s=settings(),sk=SKINS.find(x=>x.id===s.skin),dark=sk?sk.dark:s.theme==='dark',b=document.body;
  const ok=b.classList.contains('iwas-dark')===dark&&(sk?b.dataset.iwSkin===sk.id:!b.dataset.iwSkin);if(ok)return;
  const now=Date.now();lookFix=lookFix.filter(x=>now-x<3000);if(lookFix.length>=15)return;lookFix.push(now);
  clearTimeout(t);t=setTimeout(applyTheme,60);});
 lookObs.observe(document.body,{attributes:true,attributeFilter:['class','data-iw-skin']});}
function applyTheme(){const s=settings(),sk=SKINS.find(x=>x.id===s.skin),dark=sk?sk.dark:s.theme==='dark';document.body.classList.toggle('iwas-dark',dark);if(sk)document.body.dataset.iwSkin=sk.id;else delete document.body.dataset.iwSkin;try{applyFollow(true);}catch(e){}}
/* ---------- top dock (搜索栏) 设置 ---------- */
const clampN=(v,a,b,d)=>{v=Number(v);return isFinite(v)?Math.min(b,Math.max(a,v)):d;};
function dockCfg(){const s=settings();if(!s.dock||typeof s.dock!=='object')s.dock={};for(const [k,v] of Object.entries(defaults.dock))if(s.dock[k]===undefined)s.dock[k]=v;return s.dock;}
function dockIconHTML(d,side){const im=safeUrl(d['img'+side]);return im?`<img src="${esc(im)}" alt="">`:icon(d['icon'+side]);}
function dockThemeValue(el,prop){try{return getComputedStyle(el).getPropertyValue(prop).trim();}catch(e){return '';}}
/* ===== 跟随酒馆美化：从酒馆真实元素 + 主题变量提取整套配色，同时作用于顶部栏、侧边栏/设置页、聊天记录抽屉、角色聊天展开 ===== */
const FP={sig:'',pal:null};
function fpParse(c){c=String(c||'').trim();if(!c||c==='transparent')return null;let m=c.match(/^#([0-9a-f]{3,8})$/i);if(m){let h=m[1];if(h.length<=4)h=h.split('').map(x=>x+x).join('');const n=k=>parseInt(h.slice(k,k+2),16);return{r:n(0),g:n(2),b:n(4),a:h.length>=8?n(6)/255:1};}
 m=c.match(/^rgba?\(([^)]+)\)/);if(m){const q=m[1].split(/[ ,\/]+/).filter(Boolean).map(x=>x.endsWith('%')?parseFloat(x)/100:Number(x));if(q.length>=3&&q.slice(0,3).every(isFinite))return{r:q[0],g:q[1],b:q[2],a:q.length>3&&isFinite(q[3])?q[3]:1};}
 m=c.match(/^color\(srgb\s+([^)]+)\)/);if(m){const q=m[1].split(/[ \/]+/).filter(Boolean).map(Number);if(q.length>=3&&q.slice(0,3).every(isFinite))return{r:q[0]*255,g:q[1]*255,b:q[2]*255,a:q.length>3&&isFinite(q[3])?q[3]:1};}
 return null;}
const fpRgb=c=>`rgb(${Math.round(Math.min(255,Math.max(0,c.r)))}, ${Math.round(Math.min(255,Math.max(0,c.g)))}, ${Math.round(Math.min(255,Math.max(0,c.b)))})`;
const fpOver=(f,b)=>({r:f.r*f.a+b.r*(1-f.a),g:f.g*f.a+b.g*(1-f.a),b:f.b*f.a+b.b*(1-f.a),a:1});
const fpMix=(f,b,t)=>({r:f.r*t+b.r*(1-t),g:f.g*t+b.g*(1-t),b:f.b*t+b.b*(1-t),a:1});
const fpLum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);};
const fpCr=(a,b)=>{const x=fpLum(a),y=fpLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const fpDiff=(a,b)=>Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b);
const fpSat=c=>{const mx=Math.max(c.r,c.g,c.b),mn=Math.min(c.r,c.g,c.b);return mx?(mx-mn)/mx:0;};
/* 把 var(--xxx) 解析成真实颜色：用探针元素读 computed，能处理 color-mix / 嵌套 var */
function fpVar(name){
 const hosts=[$('#top-bar'),$('#top-settings-holder'),document.body,document.documentElement].filter(Boolean);
 for(const h of hosts){try{const pr=document.createElement('span');pr.style.cssText='position:absolute;visibility:hidden;pointer-events:none;color:var('+name+')!important;background-color:var('+name+')!important';h.append(pr);const cs=getComputedStyle(pr),c1=fpParse(cs.backgroundColor),c2=fpParse(cs.color);pr.remove();
  if(c1&&c1.a>0)return c1;const inh=fpParse(getComputedStyle(h).color);if(c2&&(!inh||fpDiff(c2,inh)>3))return c2;}catch(e){}}
 return null;}
function fpEl(sel){try{const el=$(sel);if(!el)return null;return fpParse(getComputedStyle(el).backgroundColor);}catch(e){return null;}}
function stPalette(){
 const bodyCs=getComputedStyle(document.body);
 let fg=fpVar('--SmartThemeBodyColor')||fpParse(bodyCs.color)||{r:230,g:230,b:230,a:1};fg={...fg,a:1};
 const dark=fpLum(fg)>.4;
 let base=null;for(const el of [document.body,document.documentElement]){const c=fpParse(getComputedStyle(el).backgroundColor);if(c&&c.a>=.9){base=c;break;}}
 if(!base)base=dark?{r:24,g:24,b:27,a:1}:{r:246,g:245,b:246,a:1};
 const solid=c=>c&&c.a>=.12?fpOver(c,base):null;
 /* 面板底：优先酒馆自己的面板色（设置 / 预设抽屉），再退到各层 tint */
 let bg=solid(fpVar('--SmartThemeBlurTintColor'))||solid(fpEl('#left-nav-panel'))||solid(fpEl('#right-nav-panel'))||solid(fpEl('.drawer-content'))||solid(fpEl('#top-bar'))||solid(fpVar('--SmartThemeChatTintColor'))||solid(fpEl('#sheld'))||solid(fpEl('#chat'))||base;
 if(fpCr(fg,bg)<4.5)bg=dark?{r:28,g:28,b:31,a:1}:{r:247,g:246,b:247,a:1};
 const pickTint=n=>{const t=fpVar(n);if(!t||t.a<.05)return null;const c=fpOver(t,bg);return fpCr(fg,c)>=4.5&&fpDiff(c,bg)>=8?c:null;};
 const W={r:255,g:255,b:255,a:1};
 const card=pickTint('--SmartThemeBotMesBlurTintColor')||fpMix(W,bg,dark?.07:.62);
 let soft=pickTint('--SmartThemeUserMesBlurTintColor')||fpMix(fg,bg,dark?.1:.06);
 if(fpDiff(soft,card)<10)soft=fpMix(fg,bg,dark?.13:.09);
 let line=null;{const b=fpVar('--SmartThemeBorderColor');if(b&&b.a>=.15){const c=fpOver(b,bg);if(fpDiff(c,bg)>=14)line=c;}}
 if(!line)line=fpMix(fg,bg,dark?.16:.12);
 let mute=fpMix(fg,bg,.58);if(fpCr(mute,bg)<3)mute=fpMix(fg,bg,.72);
 let accent=null;for(const n of ['--SmartThemeQuoteColor','--SmartThemeEmColor','--SmartThemeUnderlineColor']){const c=fpVar(n);if(!c)continue;const o=fpOver(c,bg);if(fpCr(o,bg)>=3&&fpSat(o)>.12){accent=o;break;}}
 if(!accent)accent=fpMix(fg,bg,.8);
 let bar=null;for(const sel of ['#top-bar','#top-settings-holder']){const c=fpEl(sel);if(c&&c.a>=.05){bar=fpOver(c,base);break;}}
 if(!bar)bar=bg;
 let barLine=null;{const el=$('#top-bar')||$('#top-settings-holder');if(el){const cs=getComputedStyle(el),c=fpParse(cs.borderBottomColor);if(parseFloat(cs.borderBottomWidth)>0&&c&&c.a>=.05)barLine=fpOver(c,bar);}}
 if(!barLine)barLine=line;
 /* 搜索栏配色：先读美化的主题变量（换美化时它们一定会变），读不到再看正下方实际背景，最后才用顶部栏底色 */
 const panelOpen=!!document.querySelector('#'+SIDE+'.open,#'+MANAGER+'.open');
 const src={};let dockBg=null;
 if(panelOpen&&FP.pal&&FP.pal.dockBg){dockBg=FP.pal.dockBg;src.dockBg=FP.pal.src?.dockBg||'沿用';}
 if(!dockBg){for(const n of ['--SmartThemeBlurTintColor','--SmartThemeChatTintColor']){const c=solid(fpVar(n));if(c&&fpCr(fg,c)>=3){dockBg=c;src.dockBg='变量 '+n.replace('--SmartTheme','');break;}}}
 if(!dockBg)try{const dk=$('#'+ROOT);if(dk){const r=dk.getBoundingClientRect(),x=Math.min(innerWidth-2,Math.max(2,r.left+10)),y=Math.min(innerHeight-2,Math.max(2,r.bottom+3));
  const layers=[];for(const el of document.elementsFromPoint(x,y)){if(el.id===ROOT||el.closest('#'+ROOT+',#'+SIDE+',#'+MANAGER+',#'+BACK+',#iw-search-results'))continue;const c=fpParse(getComputedStyle(el).backgroundColor);if(c&&c.a>0){layers.push(c);if(c.a>=.98)break;}}
  if(layers.length){let acc=layers[layers.length-1].a>=.98?{...layers[layers.length-1]}:fpOver(layers[layers.length-1],base);for(let i=layers.length-2;i>=0;i--)acc=fpOver(layers[i],acc);if(fpCr(fg,acc)>=3){dockBg=acc;src.dockBg='正下方背景';}}}}catch(e){}
 if(!dockBg){dockBg=bar;src.dockBg='顶部栏底色';}
 /* 搜索框 / 圆钮底色：用美化的消息气泡色，没有就按背景深浅自动算 */
 let dockSoft=panelOpen&&FP.pal&&FP.pal.dockSoft?FP.pal.dockSoft:null;
 if(dockSoft)src.dockSoft=FP.pal.src?.dockSoft||'沿用';
 if(!dockSoft)for(const n of ['--SmartThemeUserMesBlurTintColor','--SmartThemeBotMesBlurTintColor']){const t=fpVar(n);if(!t||t.a<.05)continue;const o=fpOver(t,dockBg);if(fpDiff(o,dockBg)>=8&&fpCr(fg,o)>=3.5){dockSoft=o;src.dockSoft='变量 '+n.replace('--SmartTheme','');break;}}
 if(!dockSoft){dockSoft=fpMix(fg,dockBg,fpLum(dockBg)<.4?.12:.07);src.dockSoft='由背景和文字色推算';}
 src.fg=(fpVar('--SmartThemeBodyColor')?'变量 BodyColor':'页面文字色');
 return{dark,bg,card,soft,line,mute,fg,accent,bar,barLine,dockBg,dockSoft,src};}
function applyFollow(force){
 const s=settings(),d=dockCfg(),on=d.followTheme!==false;
 const bar=$('#'+ROOT),popup=$('#iw-search-results');
 if(bar)bar.classList.toggle('iw-follow-theme',on);if(popup)popup.classList.toggle('iw-follow-theme',on);
 let P;try{P=stPalette();}catch(e){console.warn('[iwas] follow palette',e);return;}
 const panelsOn=on&&d.followPanels===true&&!s.skin;
 const sideEl=$('#'+SIDE),mgrEl=$('#'+MANAGER);
 const key=[on,panelsOn,!!bar,!!popup,!!sideEl,!!mgrEl,...['bg','card','soft','line','mute','fg','accent','bar','barLine','dockBg','dockSoft'].map(k=>fpRgb(P[k]))].join('|');
 if(!force&&key===FP.sig)return;FP.sig=key;FP.pal=P;
 /* 角色聊天展开：永远跟随酒馆，不受开关影响 */
 const rs=document.documentElement.style;rs.setProperty('--cce-accent',fpRgb(P.accent));rs.setProperty('--cce-fg',fpRgb(P.fg));rs.setProperty('--cce-line',fpRgb(P.line));
 const FK=['bg','fg','line','soft','muted'];
 if(on){
  const set=el=>{if(!el)return;el.style.setProperty('--iw-follow-bg',fpRgb(P.dockBg));el.style.setProperty('--iw-follow-fg',fpRgb(P.fg));el.style.setProperty('--iw-follow-line',fpRgb(P.barLine));el.style.setProperty('--iw-follow-soft',fpRgb(P.dockSoft));el.style.setProperty('--iw-follow-muted',fpRgb(fpMix(P.fg,P.dockSoft,.62)));};
  set(bar);set(popup);
  if(popup){popup.style.setProperty('--iw-follow-bg',fpRgb(P.bg));popup.style.setProperty('--iw-follow-line',fpRgb(P.line));popup.style.setProperty('--iw-follow-muted',fpRgb(P.mute));}
 }else{[bar,popup].forEach(el=>{if(el)FK.forEach(k=>el.style.removeProperty('--iw-follow-'+k));});}
 /* 侧边栏 / 设置页 / 聊天记录抽屉：6 个基础色换成酒馆配色（「界面CSS」里手动改过的项优先） */
 const V={'--bg':P.bg,'--card':P.card,'--soft':P.soft,'--ink':P.fg,'--mute':P.mute,'--line':P.line};
 [sideEl,mgrEl].forEach(el=>{if(!el)return;
  if(panelsOn){for(const [k,v] of Object.entries(V))el.style.setProperty(k,fpRgb(v));el.style.setProperty('--shadow',P.dark?'0 1px 2px #00000050':'0 6px 20px #0000001a');el.style.setProperty('--iw-accent',fpRgb(P.accent));el.classList.add('iw-follow-panel');}
  else{[...Object.keys(V),'--shadow','--iw-accent'].forEach(k=>el.style.removeProperty(k));el.classList.remove('iw-follow-panel');}});
 document.body.classList.toggle('iw-following-panels',panelsOn);
}

function followSwatchHTML(){const d=dockCfg();if(d.followTheme===false||!FP.pal)return '';const P=FP.pal,S=P.src||{};
 const it=[['搜索栏背景',P.dockBg,S.dockBg],['搜索框 / 圆钮',P.dockSoft,S.dockSoft],['文字',P.fg,S.fg],['边线',P.barLine,'顶部栏边框 / 边框色变量']];
 return `<div class="iw-fswatch" style="display:flex;flex-wrap:wrap;gap:8px 12px;margin:2px 0 14px">${it.map(([n,c,sr])=>`<span style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--mute)"><i style="width:18px;height:18px;border-radius:6px;border:1px solid var(--line);background:${fpRgb(c)};display:inline-block"></i>${n}<small style="opacity:.7">${esc(sr||'')}</small></span>`).join('')}</div>`;}
function applyDockTheme(){applyFollow(true);}
function applyDock(){const bar=$('#'+ROOT);if(!bar)return;const d=dockCfg(),st=bar.style;
 st.setProperty('--dk-h',clampN(d.h,28,64,38)+'px');st.setProperty('--dk-w',clampN(d.w,50,100,100)+'%');st.setProperty('--dk-mt',clampN(d.mt,0,24,0)+'px');st.setProperty('--dk-mb',clampN(d.mb,-12,24,0)+'px');st.setProperty('--dk-r',clampN(d.r,0,32,0)+'px');
 const inp=$('#iw-search-input');if(inp){const ph=d.placeholder||'';if(inp.getAttribute('placeholder')!==ph)inp.setAttribute('placeholder',ph);}
 [['[data-open="sidebar"]','L'],['[data-open="manager"]','R']].forEach(([sel,side])=>{const b=$(sel,bar);if(!b)return;const key=(safeUrl(d['img'+side])||'')+'|'+d['icon'+side];if(b.dataset.k!==key){b.dataset.k=key;b.innerHTML=dockIconHTML(d,side);}});applyDockTheme();fitDock();}
function renderSettings(){const s=settings(),t=s.theme;$$('[data-theme]').forEach(b=>b.classList.toggle('active',!s.skin&&b.dataset.theme===t));$$('[data-skin]').forEach(b=>b.classList.toggle('active',b.dataset.skin===s.skin));skinDots();}
function applyScales(){const s=settings();const h=$('#iw-head'),f=$('.iw-foot');if(h)h.style.zoom=(Number(s.headScale)||1)===1?'':s.headScale;if(f)f.style.zoom=(Number(s.footScale)||1)===1?'':s.footScale;}
function applyHead(){applyScales();applyHeadTx();applyModBox();const s=settings();const t=$('#iw-head-title'),u=$('#iw-head-sub');if(t)t.textContent=s.headerTitle||'';if(u)u.textContent=s.headerSub||'';applyHeaderAvatar();}
function updateFoot(){const it=currentItem();const n=$('#iw-now-name');if(n)n.textContent=(it&&it.type==='char'&&aliasCur())||it?.name||ctx().name2||'未选择角色';const im=$('.iw-now img');if(im){if(it?.avatar){im.src=it.avatar;im.style.display='block';}else im.style.display='none';}}
/* ---------- blocks ---------- */
function stackHTML(list,n){return list.slice(0,n).map(x=>`<img src="${esc(x.avatar)}" alt="" onerror="this.style.opacity='.2'">`).join('');}
/* ---------- v0.5.6 · 文案文字样式 / 图片遮罩 ---------- */
const TX_KEYS=['t','s','b'];
function txStyle(o){o=o||{};let cls='',st='';
 TX_KEYS.forEach(c=>{const sz=Number(o[c+'S'])||0,cl=/^#[0-9a-f]{6}$/i.test(o[c+'C']||'')?o[c+'C']:'';
  if(sz>=8){cls+=' k-'+c+'s';st+=`--k-${c}s:${Math.min(40,sz)}px;`;}
  if(cl){cls+=' k-'+c+'c';st+=`--k-${c}c:${cl};`;}});
 return{cls,st};}
const TX_NAME={t:'标题',s:'小字 / 英文标签',b:'正文 / 底部小字'};
function txGroups(b){const t=b.type;
 if(t==='music')return[['t','歌名'],['s','顶部 MUSIC 标签'],['b','歌手']];
 if(t==='avatars'||t==='quote')return[['t','标题'],['s','小字 / 英文标签'],['b','底部小字']];
 if(t==='text')return[['t','标题'],['s','小字 / 英文标签'],['b','正文']];
 if(t==='image')return[['t','标题'],['s','小字 / 英文标签']];
 if(t==='gallery'||t==='widget')return[['t','标题']];
 return[];}
function txPanelHTML(scope,groups,o){o=o||{};if(!groups.length)return'';
 return `<label class="iw-label">文字大小 / 颜色</label><div class="iw-txbox">${groups.map(([c,name])=>{const sz=Number(o[c+'S'])||0,cl=/^#[0-9a-f]{6}$/i.test(o[c+'C']||'')?o[c+'C']:'#888888',has=sz>=8||/^#[0-9a-f]{6}$/i.test(o[c+'C']||'');
  return `<div class="iw-tx"><span class="iw-tx-n">${name}</span><div class="iw-tx-r"><input type="range" data-tx="${scope}:${c}S" min="0" max="36" step="1" value="${sz>=8?sz:0}"><b data-txv="${scope}:${c}S">${sz>=8?sz+'px':'默认'}</b><input type="color" data-tx="${scope}:${c}C" value="${cl}"><button data-txreset="${scope}:${c}" ${has?'':'class="dim"'}>重置</button></div></div>`;}).join('')}</div>`;}
function maskPanelHTML(b){if(!['avatars','quote','image'].includes(b.type))return'';
 const def=b.type==='image'?69:66,v=(b.mask===undefined||b.mask===null||b.mask==='')?def:Math.round(Math.min(1,Math.max(0,Number(b.mask)))*100);
 return `<label class="iw-label">图片灰色遮罩深浅 <b data-maskv>${v}</b>%</label><div class="iw-tx-r" style="padding:0 2px"><input type="range" data-bmask min="0" max="100" step="1" value="${v}"><button data-bmaskreset>默认</button></div>`;}
function txOf(scope,create){if(scope==='head'){const s=settings();if(create&&!s.headTx)s.headTx={};return s.headTx;}const b=findBlock(scope);if(!b)return null;if(create&&!b.tx)b.tx={};return b.tx;}
function applyHeadTx(){const el=$('#iw-head');if(!el)return;const o=settings().headTx||{};
 [...el.classList].filter(c=>/^k-[tsb][sc]$/.test(c)).forEach(c=>el.classList.remove(c));
 ['ts','tc','ss','sc','bs','bc'].forEach(k=>el.style.removeProperty('--k-'+k));
 const T=txStyle(o);T.cls.trim().split(/\s+/).filter(Boolean).forEach(c=>el.classList.add(c));
 T.st.split(';').filter(Boolean).forEach(kv=>{const i=kv.indexOf(':');el.style.setProperty(kv.slice(0,i),kv.slice(i+1));});}
function modCfg(){const s=settings(),d={py:11,gap:9,ic:36};if(!s.modBox||typeof s.modBox!=='object')s.modBox={};for(const k in d){const v=Number(s.modBox[k]);s.modBox[k]=(s.modBox[k]!=null&&Number.isFinite(v))?v:d[k];}return s.modBox;}
function applyModBox(){const el=$('#'+SIDE);if(!el)return;const m=modCfg();el.style.setProperty('--mod-py',m.py+'px');el.style.setProperty('--mod-gap',m.gap+'px');el.style.setProperty('--mod-ic',m.ic+'px');}
const PATCH_CSS=`
#iwas-sidebar .iw-module-list{gap:var(--mod-gap,9px)}
#iwas-sidebar .iw-module{padding:var(--mod-py,11px) 14px;gap:13px;border-radius:20px}
#iwas-sidebar .iw-module-icon{width:var(--mod-ic,36px);height:var(--mod-ic,36px);border-radius:13px;flex:none}
#iwas-sidebar .iw-module-icon svg{width:17px;height:17px}
#iwas-sidebar .iw-module>span:nth-child(2){gap:2px}
#iwas-sidebar .iw-module small{margin-top:0;line-height:1.3}
.iw-edit-mod{margin:12px 0 4px;border-radius:20px;cursor:pointer}
.iw-edit-mod.selected{outline:2px solid var(--ink);outline-offset:1px}
.iw-edit-mod .iw-module{pointer-events:none}
#iwas-sidebar .iw-recent,#iwas-sidebar .iw-side-scroll,#iwas-sidebar .iw-ka-log{scrollbar-width:none;-ms-overflow-style:none}
#iwas-sidebar .iw-recent::-webkit-scrollbar,#iwas-sidebar .iw-side-scroll::-webkit-scrollbar,#iwas-sidebar .iw-ka-log::-webkit-scrollbar{display:none;width:0;height:0}
#iwas-sidebar .iw-mu-queue,#iwas-sidebar .iw-mu-results{scrollbar-width:none;-ms-overflow-style:none}
#iwas-sidebar .iw-mu-queue::-webkit-scrollbar,#iwas-sidebar .iw-mu-results::-webkit-scrollbar{display:none;width:0;height:0}
#iwas-sidebar .iw-recent{padding:8px 6px 14px;margin:-6px -4px 0;scroll-padding:0 6px}
#iwas-sidebar .iw-mu-x .iw-mu-dot{display:block;width:8px;height:8px;border-radius:50%;background:var(--line);box-shadow:0 0 0 3px transparent;transition:background .15s,box-shadow .15s}
#iwas-sidebar .iw-mu-x:active .iw-mu-dot{background:var(--mute);box-shadow:0 0 0 3px var(--soft)}
#iwas-sidebar .iw-ka-log{max-height:none;overflow:hidden;margin:12px 0 14px}
#iwas-sidebar .iw-log-head{display:flex;align-items:center;justify-content:space-between;margin-top:26px}
#iwas-sidebar .iw-log-head .iw-label-s{margin-top:0;margin-bottom:0}
#iwas-sidebar .iw-log-tg{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;background:var(--soft);color:var(--mute);padding:6px 12px;font-size:11px;line-height:1;cursor:pointer;box-shadow:none}
#iwas-sidebar .iw-log-tg i{width:6px;height:6px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:translateY(-2px) rotate(45deg);transition:transform .2s}
#iwas-sidebar .iw-log-tg.open i{transform:translateY(1px) rotate(-135deg)}
#iwas-sidebar .iw-ka-log.open{max-height:300px;overflow:auto}
.iw-stat span em{font-style:normal;margin-left:7px;font-size:10px;opacity:.5;letter-spacing:.5px}
.iw-block .iw-card-cap{background:linear-gradient(transparent,rgba(0,0,0,var(--k-mask,.66)))!important}
.iw-block .iw-hero-cap{background:linear-gradient(transparent,rgba(0,0,0,var(--k-mask,.69)))!important}
.iw-block.k-ts :is(.iw-card-title,.iw-card-cap b,.iw-hero-cap b,.iw-mu-title,.iw-t-gallery .iw-card-label,.iw-t-widget .iw-card-label){font-size:var(--k-ts)!important}
.iw-block.k-tc :is(.iw-card-title,.iw-card-cap b,.iw-hero-cap b,.iw-mu-title,.iw-t-gallery .iw-card-label,.iw-t-widget .iw-card-label){color:var(--k-tc)!important}
.iw-block.k-ss :is(.iw-card-cap small,.iw-hero-cap small,.iw-t-text .iw-card-label,.iw-mu-no){font-size:var(--k-ss)!important}
.iw-block.k-sc :is(.iw-card-cap small,.iw-hero-cap small,.iw-t-text .iw-card-label,.iw-mu-no){color:var(--k-sc)!important;opacity:1!important}
.iw-block.k-bs :is(.iw-card-cap span,.iw-text-main p,.iw-mu-artist){font-size:var(--k-bs)!important}
.iw-block.k-bc :is(.iw-t-avatars .iw-card-cap span,.iw-text-main p,.iw-mu-artist){color:var(--k-bc)!important;opacity:1!important}
#iw-head.k-ts #iw-head-title{font-size:var(--k-ts)!important}
#iw-head.k-tc #iw-head-title{color:var(--k-tc)!important}
#iw-head.k-ss #iw-head-sub{font-size:var(--k-ss)!important}
#iw-head.k-sc #iw-head-sub{color:var(--k-sc)!important}
.iw-txbox{display:flex;flex-direction:column;gap:8px;margin-top:6px}
.iw-tx{padding:9px 12px;border-radius:16px;background:var(--soft)}
.iw-tx-n{display:block;font-size:11px;color:var(--mute);margin-bottom:6px}
.iw-tx-r{display:flex;align-items:center;gap:8px}
.iw-tx-r input[type=range]{flex:1;min-width:0;margin:0}
.iw-tx-r b{min-width:34px;text-align:right;font-size:11px;font-weight:500}
.iw-tx-r input[type=color]{width:30px;height:26px;padding:0;border:1px solid var(--line);border-radius:9px;background:transparent;flex:none}
.iw-tx-r button{flex:none;border:0;border-radius:11px;padding:6px 10px;font-size:11px;background:var(--card);color:var(--ink)}
.iw-tx-r button.dim{opacity:.45}
`;
function patchCss(){let st=document.getElementById('iwas-patch-css');if(!st){st=document.createElement('style');st.id='iwas-patch-css';document.head.append(st);}st.textContent=PATCH_CSS;}
function blockHTML(b,edit){
 const size=['half','third','twothird'].includes(b.size)?b.size:'full';const sc=Number(b.scale)||1;const s=settings();let inner='',attr='';
 const im=(key,url)=>edit?`data-img="block:${b.id}:${key}"`:'';
 if(b.type==='switcher'){const r=recentStack();const more=Math.max(0,r.length-5);inner=`<div class="iw-pill" ${edit?'':'data-sw-toggle="pill"'}><div class="iw-stack">${stackHTML(r,5)}</div>${more?`<em>+${more}</em>`:''}<span class="iw-online"><i></i>Faves</span><span class="iw-sw-chev${swOpen&&!edit?' open':''}">${icon('chev')}</span></div>${edit?'':`<div class="iw-sw-panel${swOpen?' open':''}">${swOpen?swHtml:''}</div>`}`;}
 else if(b.type==='avatars'){const p=avCur();inner=`<div class="iw-card-img" ${bgImg(b.img)} ${im('img')}></div><div class="iw-card-cap"><small>${esc(b.sub||'AVATARS')}</small><b>${esc(b.title)}</b><span>${avLib().length} 套 · ${esc(p.name||'默认')}</span></div>`;if(!edit)attr='data-view-open="avatars"';}
 else if(b.type==='quote'){const q=chatData().quote||{};const c=(q.colors||['#999']).slice(0,q.mode==='single'?1:q.mode==='two'?2:3);const st=c.length>1?`background-image:linear-gradient(90deg,${c.join(',')});-webkit-background-clip:text;background-clip:text;color:transparent`:`color:${c[0]}`;inner=`<div class="iw-card-img" ${bgImg(b.img)} ${im('img')}></div><div class="iw-card-cap"><small>${esc(b.sub||'COLOR')}</small><b>${esc(b.title)}</b><span style="${esc(st)};font-weight:700">「Aa」</span></div>`;if(!edit)attr='data-view-open="quote"';}
 else if(b.type==='music'){inner=musicHTML(b,edit);}
 else if(b.type==='carousel'){inner=carHTML(b,edit);}
 else if(b.type==='image'){inner=`<div class="iw-hero" ${bgImg(b.img)} ${im('img')}><div class="iw-hero-cap"><small>${esc(b.sub||'')}</small><b>${esc(b.title||'')}</b></div></div>`;}
 else if(b.type==='gallery'){inner=`<div class="iw-card-label">${esc(b.title||'')}</div><div class="iw-gal">${(b.imgs||[]).map((u,i)=>`<div class="iw-gal-i" ${bgImg(u)} ${im('imgs:'+i)} ${!edit&&!i?'data-view-open="gen" role="button" aria-label="生图记录"':''}></div>`).join('')||'<span class="iw-hint">还没有图片</span>'}</div>`;}
 else if(b.type==='widget'){const w=wgOf(b);inner=`<div class="iw-wgs" data-wg="${w.id}"><div class="iw-card-label">${esc(b.title||'WIDGET')}</div><div class="iw-widget-box">${(w.text?esc(w.text):'<span class="iw-widget-empty">· 这里还空着 ·</span>')}</div></div>`;}
 else {inner=`<div class="iw-text-wrap"><div class="iw-text-main"><div class="iw-card-label">${esc(b.sub||'')}</div><div class="iw-card-title">${esc(b.title||'')}</div><p>${esc(b.text||'')}</p></div>${b.img?`<div class="iw-text-img" ${bgImg(b.img)} ${im('img')} ${edit?'':'data-view-open="reading" role="button" aria-label="阅读定位"'}></div>`:''}</div>`;}
 const handle=edit?`<span class="iw-handle" data-handle="${b.id}">${icon('grip')}</span>`:'';
 const T=txStyle(b.tx),mk=(b.mask===undefined||b.mask===null||b.mask==='')?null:Math.min(1,Math.max(0,Number(b.mask)));const stl=(sc!==1?`zoom:${sc};`:'')+T.st+(mk!==null&&!isNaN(mk)?`--k-mask:${mk};`:'');
 return `<div class="iw-block iw-${size} iw-t-${b.type}${T.cls}${edit&&selId===b.id?' selected':''}" data-block="${b.id}" ${attr}${stl?` style="${stl}"`:''}>${handle}${inner}</div>`;
}
const car={};
function carHTML(b,edit){const a=(b.imgs||[]).filter(Boolean),n=a.length;if(!n)return '<div class="iw-car-empty">还没有图片，点编辑添加</div>';const cur=((car[b.id]||0)%n+n)%n;const cards=n===1?[['c',0]]:n===2?[['c',0],['r',1]]:[['l',-1],['c',0],['r',1]];
 return `<div class="iw-car">${n>1?`<button class="iw-car-arrow l" data-car="${b.id}:-1">${icon('chev')}</button>`:''}${cards.map(([p,k])=>{const i=(cur+k+n)%n;return `<div class="iw-car-card ${p}" ${bgImg(a[i])} ${edit?`data-img="block:${b.id}:imgs:${(b.imgs||[]).indexOf(a[i])}"`:(k?`data-car="${b.id}:${k}"`:'')}></div>`;}).join('')}${n>1?`<button class="iw-car-arrow r" data-car="${b.id}:1">${icon('chev')}</button>`:''}</div>`;}
function renderHome(){const g=$('#iw-home-grid');if(!g)return;g.innerHTML=settings().layout.map(b=>blockHTML(b,false)).join('');updateMusicUI();if(swOpen)renderSwitcher();}
/* ---------- layout editor ---------- */
function findBlock(id){return settings().layout.find(b=>b.id===id);}
function renderEditorFrame(){const f=$('#iw-editor');if(!f)return;const s=settings();const dk=dockCfg(),dh=clampN(dk.h,28,64,38);f.innerHTML=`<div class="iw-edit-dock${selId==='dock'?' selected':''}" data-docksel><div class="iw-edd" style="--t:${dh-8}px;height:${dh}px;width:${clampN(dk.w,50,100,100)}%;border-radius:${clampN(dk.r,0,32,0)}px"><span class="iw-edd-t">${dockIconHTML(dk,'L')}</span><span class="iw-edd-s">${icon('search')}<em>${esc(dk.placeholder)}</em></span><span class="iw-edd-t">${dockIconHTML(dk,'R')}</span></div></div><div class="iw-head iw-edit-head${selId==='head'?' selected':''}" data-headsel style="zoom:${Number(s.headScale)||1}"><div class="iw-brand-avatar" ${bgImg(s.headerAvatar)} ${selId==='head'?'data-img="head"':''}>${s.headerAvatar?'':'<span>＋</span>'}</div><div class="iw-brand-copy"><b>${esc(s.headerTitle)}</b><small>${esc(s.headerSub)}</small></div></div><div class="iw-grid iw-editing">${s.layout.map(b=>blockHTML(b,true)).join('')}</div><div class="iw-edit-mod${selId==='mod'?' selected':''}" data-modsel><div class="iw-module"><span class="iw-module-icon">${icon('sliders')}</span><span><b>设置页功能框</b><small>点这里调整上下高度</small></span>${icon('chev')}</div></div><div class="iw-edit-foot" style="zoom:${Number(s.footScale)||1}"><span>当前角色</span><i>${icon('sliders')}</i></div>`;}
function renderPanel(){const box=$('#iw-block-panel');if(!box)return;
 if(!selId){box.innerHTML='<p class="iw-hint">点击上方任意卡片进行编辑。</p>';return;}
 if(selId==='dock'){const d=dockCfg();
  const pick=side=>`<div class="iw-icon-pick">${DOCK_ICONS.map(n=>`<button data-dockicon="${side}:${n}" class="${!safeUrl(d['img'+side])&&d['icon'+side]===n?'on':''}">${icon(n)}</button>`).join('')}</div><div class="iw-slot-row" style="margin-top:8px"><button class="iw-slot-thumb" data-img="dock:${side}" ${bgImg(d['img'+side])}>${safeUrl(d['img'+side])?'':icon('image')}</button><button class="iw-slot-btn" style="margin-top:0" data-img="dock:${side}">${icon('image')}从相册上传自定义图标</button>${safeUrl(d['img'+side])?`<button class="iw-slot-btn" style="margin-top:0;width:auto;padding:9px 12px" data-dockclear="${side}">清除</button>`:''}</div>`;
  const rng=(k,label,min,max,unit)=>`<label class="iw-label">${label} <b data-dv="${k}">${d[k]}</b>${unit}</label><input type="range" data-dr="${k}" min="${min}" max="${max}" step="1" value="${d[k]}">`;
  box.innerHTML=`<div class="iw-panel"><b>顶部搜索栏</b><div class="iw-field iw-switch-row" style="margin-top:14px"><span><b class="iw-fl">跟随酒馆美化</b><small>搜索栏自动取当前酒馆美化的背景、输入框底色、文字色和边框色，换美化后实时跟着变</small></span><div class="iw-tgl${d.followTheme!==false?' on':''}" role="switch" aria-checked="${d.followTheme!==false}" tabindex="0" data-dockfollow><i></i></div></div><div class="iw-field iw-switch-row" style="margin-top:0"><span><b class="iw-fl">侧边栏 / 设置页 / 聊天记录也跟随</b><small>配色取自酒馆设置、预设面板；选了五色皮肤时以皮肤为准；「界面CSS」里手动改过的颜色仍然优先</small></span><div class="iw-tgl${d.followPanels===true?' on':''}" role="switch" aria-checked="${d.followPanels===true}" tabindex="0" data-dockfollowpanels><i></i></div></div></div>${followSwatchHTML()}<label class="iw-label">搜索框占位文案</label><input data-df="placeholder" value="${esc(d.placeholder)}" placeholder="搜索正文聊天记录…"><label class="iw-label">左侧图标（点击侧边栏）</label>${pick('L')}<label class="iw-label">右侧图标（点击聊天记录管理）</label>${pick('R')}${rng('h','高度',28,64,'px')}${rng('w','宽度',50,100,'%')}${rng('mt','上方间距',0,24,'px')}${rng('mb','下方间距（负数可贴紧下方内容）',-12,24,'px')}${rng('r','圆角',0,32,'px')}${fitPanelHTML()}<button class="iw-slot-btn" data-dockreset>恢复顶部栏默认</button></div>`;return;}
 if(selId==='mod'){const m=modCfg();const rng=(k,label,min,max)=>`<label class="iw-label">${label} <b data-mv="${k}">${m[k]}</b>px</label><input type="range" data-mr="${k}" min="${min}" max="${max}" step="1" value="${m[k]}">`;
  box.innerHTML=`<div class="iw-panel"><b>设置页功能框</b>${rng('py','上下高度（越大越高）',2,26)}${rng('gap','框与框的间距',4,24)}${rng('ic','图标大小',26,48)}<button class="iw-slot-btn" data-modreset>恢复默认</button></div>`;return;}
 if(selId==='head'){const s=settings();box.innerHTML=`<div class="iw-panel"><b>顶部名片</b><label class="iw-label">主标题</label><input data-hf="headerTitle" value="${esc(s.headerTitle)}"><label class="iw-label">副标题</label><input data-hf="headerSub" value="${esc(s.headerSub)}"><button class="iw-slot-btn" data-img="head">${icon('image')}从相册更换头像</button><label class="iw-label">顶部名片大小 ${Math.round((Number(s.headScale)||1)*100)}%</label><div class="iw-seg"><button data-hscale="head:-1">缩小</button><button data-hscale="head:1">放大</button><button data-hscale="head:0">重置</button></div><label class="iw-label">底部栏大小 ${Math.round((Number(s.footScale)||1)*100)}%</label><div class="iw-seg"><button data-hscale="foot:-1">缩小</button><button data-hscale="foot:1">放大</button><button data-hscale="foot:0">重置</button></div>${txPanelHTML('head',[['t','主标题'],['s','副标题']],s.headTx)}</div>`;return;}
 const b=findBlock(selId);if(!b){box.innerHTML='';return;}
 const fixed=FIXED.includes(b.type);const hasImg=['image','text','avatars','quote'].includes(b.type);
 let h=`<div class="iw-panel"><b>编辑卡片</b>`;
 if(!['music','switcher','carousel'].includes(b.type))h+=`<label class="iw-label">标题</label><input data-bf="title" value="${esc(b.title||'')}">`;
 if(!['gallery','widget','carousel','music','switcher'].includes(b.type))h+=`<label class="iw-label">小字 / 英文标签</label><input data-bf="sub" value="${esc(b.sub||'')}">`;
 if(b.type==='text')h+=`<label class="iw-label">正文文案</label><textarea data-bf="text">${esc(b.text||'')}</textarea>`;
 if(hasImg)h+=`<label class="iw-label">图片</label><div class="iw-slot-row"><button class="iw-slot-thumb" data-img="block:${b.id}:img" ${bgImg(b.img)}>${b.img?'':icon('image')}</button><input data-bf="img" placeholder="或粘贴图片链接" value="${esc(String(b.img||'').startsWith('data:')?'':b.img||'')}"></div><button class="iw-slot-btn" data-bclear="img">清除图片</button>`;
 if(b.type==='gallery'||b.type==='carousel'||b.type==='music'){h+=`<label class="iw-label">${b.type==='music'?'自定义封面图（点击更换；按上面选项决定是否优先显示）':'图集（点击更换）'}</label><div class="iw-slot-row wrap">${(b.imgs||[]).map((u,i)=>`<span class="iw-gal-edit"><button class="iw-slot-thumb" data-img="block:${b.id}:imgs:${i}" ${bgImg(u)}></button><button class="iw-x" data-bimgdel="${i}">×</button></span>`).join('')}${(b.imgs||[]).length<9?`<button class="iw-slot-thumb" data-img="block:${b.id}:imgs:new">${icon('plus')}</button>`:''}</div>`;}
 if(b.type==='music'){h+=`<label class="iw-label">歌曲封面</label><div class="iw-seg"><button data-cfirst="1" class="${b.customFirst!==false?'active':''}">优先自定义图片</button><button data-cfirst="0" class="${b.customFirst===false?'active':''}">优先歌曲封面</button></div><label class="iw-label">播放按钮图片（方形圆角，点击更换）</label><div class="iw-slot-row wrap">${['prev','play','pause','next'].map(k=>`<span class="iw-btn-edit"><button class="iw-slot-thumb" data-img="block:${b.id}:btn:${k}" style="background-image:url('${esc(btnImg(b,k))}')"></button><small>${BTN_LABEL[k]}</small></span>`).join('')}</div><button class="iw-slot-btn" data-btnreset>恢复默认按钮图片</button>`;}
  if(b.type==='widget')h+=`<label class="iw-label">小组件内容（预览 · 点击切换）</label><div class="iw-wg-pick">${wgPickHTML(b)}</div>${settings().widgetProfiles.length?'':'<p class="iw-hint" style="margin:8px 2px 0">还没有存档。到「设置 → 自定义小组件」保存后，这里就能预览选择。</p>'}`;
 h+=txPanelHTML(b.id,txGroups(b),b.tx)+maskPanelHTML(b);
 const cs=['half','third','twothird'].includes(b.size)?b.size:'full';h+=`<label class="iw-label">宽度</label><div class="iw-seg"><button data-bsize="third" class="${cs==='third'?'active':''}">1/3</button><button data-bsize="half" class="${cs==='half'?'active':''}">1/2</button><button data-bsize="twothird" class="${cs==='twothird'?'active':''}">2/3</button><button data-bsize="full" class="${cs==='full'?'active':''}">整行</button></div><label class="iw-label">整体大小 ${Math.round((Number(b.scale)||1)*100)}%</label><div class="iw-seg"><button data-bscale="-1">缩小</button><button data-bscale="1">放大</button><button data-bscale="0">重置</button></div><div class="iw-seg" style="margin-top:8px"><button data-bmove="-1">${icon('up')}上移</button><button data-bmove="1">${icon('down')}下移</button></div>`;
 if(!fixed&&b.id!=='note'&&b.id!=='gallery')h+=`<button class="iw-danger" data-bdel>${icon('trash')}删除此卡片</button>`;
 box.innerHTML=h+'</div>';}
function renderEditor(){renderEditorFrame();renderPanel();}
function select(id){selId=id;renderEditor();setTimeout(()=>$('#iw-block-panel')?.scrollIntoView({block:'nearest',behavior:'smooth'}),30);}
function touched(){saveSoon();renderEditorFrame();renderHome();}
function addBlock(type){const s=settings();const b={id:uid(),type,size:'full',title:type==='text'?'新的文字':type==='image'?'新的图片':type==='gallery'?'GALLERY':'WIDGET',sub:'',text:'',img:'',imgs:[]};if(type==='text')b.text='在这里写点什么…';s.layout.push(b);save();selId=b.id;renderEditor();renderHome();setTimeout(()=>$('#iw-block-panel')?.scrollIntoView({block:'nearest',behavior:'smooth'}),30);}
function moveBlock(id,delta){const a=settings().layout,i=a.findIndex(b=>b.id===id),j=i+delta;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];touched();}
/* drag to reorder (handle only, so page scrolling still works) */
let drag=null;
function dragStart(e){/* 输入控件与可交互按钮绝不进入拖拽逻辑，避免移动端点击时被 preventDefault 吞掉焦点 */if(e.target.closest('input,textarea,select,button,[contenteditable="true"]'))return;const h=e.target.closest('[data-handle]');if(!h)return;e.preventDefault();const el=h.closest('.iw-block');const r=el.getBoundingClientRect();const ghost=el.cloneNode(true);ghost.classList.add('iw-ghost');ghost.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:13000;pointer-events:none`;document.body.append(ghost);el.classList.add('dragging');drag={id:h.dataset.handle,el,ghost,dx:e.clientX-r.left,dy:e.clientY-r.top,target:null,after:false};}
function dragMove(e){if(!drag)return;e.preventDefault();drag.ghost.style.left=(e.clientX-drag.dx)+'px';drag.ghost.style.top=(e.clientY-drag.dy)+'px';
 const sc=$('.iw-side-scroll');if(sc){const r=sc.getBoundingClientRect();if(e.clientY<r.top+60)sc.scrollTop-=12;else if(e.clientY>r.bottom-60)sc.scrollTop+=12;}
 $$('.iw-drop-before,.iw-drop-after').forEach(x=>x.classList.remove('iw-drop-before','iw-drop-after'));
 const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('#iw-editor .iw-block');
 if(t&&t!==drag.el){const a=settings().layout;const ti=a.findIndex(b=>b.id===t.dataset.block),di=a.findIndex(b=>b.id===drag.id);drag.target=t.dataset.block;drag.after=di<ti;t.classList.add(drag.after?'iw-drop-after':'iw-drop-before');}else drag.target=null;}
function dragEnd(){if(!drag)return;const d=drag;drag=null;d.ghost.remove();d.el.classList.remove('dragging');$$('.iw-drop-before,.iw-drop-after').forEach(x=>x.classList.remove('iw-drop-before','iw-drop-after'));
 if(d.target){const a=settings().layout;const di=a.findIndex(b=>b.id===d.id);const [item]=a.splice(di,1);let ti=a.findIndex(b=>b.id===d.target);if(d.after)ti++;a.splice(ti,0,item);save();renderHome();}
 renderEditorFrame();}
/* ---------- switcher ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let swSel=null,swTok=0,swOpen=false,swHtml='',swCache={key:'',t:0,list:null};
const sameItem=(a,b)=>a&&b&&a.type===b.type&&String(a.id)===String(b.id);
function fmtTime(t){const d=new Date(t);if(!t||isNaN(d))return{a:'',b:''};const p=n=>String(n).padStart(2,'0');return{a:`${p(d.getHours())}:${p(d.getMinutes())}`,b:`${p(d.getMonth()+1)}/${p(d.getDate())}`};}
async function loadChats(item){try{if(!item||item.type!=='char')return null;const ch=ctx().characters?.[item.id];if(!ch?.avatar)return null;const c=ctx();const r=await fetch('/api/characters/chats',{method:'POST',headers:c.getRequestHeaders?c.getRequestHeaders():{'Content-Type':'application/json'},body:JSON.stringify({avatar_url:ch.avatar})});if(!r.ok)return null;const j=await r.json();const arr=(Array.isArray(j)?j:Object.values(j||{})).filter(x=>x&&x.file_name);arr.sort((a,b)=>(Date.parse(b.last_mes)||0)-(Date.parse(a.last_mes)||0));return arr.map(x=>({file:x.file_name,mes:String(x.mes||'').replace(/<[^>]+>/g,' ').slice(0,60),time:x.last_mes,count:x.chat_items}));}catch(e){console.warn('[iwas] loadChats',e);return null;}}
/* 聊天名：酒馆自动生成的「角色名 - 日期@时间」显示角色名；你在聊天文件管理里改过名的，完整显示你改的名字 */
function chatLabel(name,item){const auto=/^(.*?)\s*[-–—_]\s*\d{4}[-.\/]\d{1,2}[-.\/]\d{1,2}\s*@\s*\d{1,2}\s*h\s*\d{1,2}\s*m(\s*\d{1,2}\s*s)?(\s*\d{1,3}\s*ms)?\s*$/i.exec(name);
 if(auto){const pre=auto[1].trim();return pre||item?.name||name;}
 if(/^\d{4}[-.\/]\d{1,2}[-.\/]\d{1,2}\s*@\s*\d/.test(name))return item?.name||name;
 return name.trim()||item?.name||name;}
function chatTimeline(list,item){const cur=currentItem(),isCur=sameItem(cur,item),chatId=String(ctx().chatId||'');
 const av=item?.avatar?`<img class="iw-tl-av" src="${esc(item.avatar)}" onerror="this.style.opacity='.15'">`:'<span class="iw-tl-av"></span>';
 if(!list)return '<p class="iw-hint">无法直接读取该角色的聊天列表。</p>'+(isCur?'<button class="iw-primary" data-open-native-chats>打开酒馆聊天记录列表</button>':'');
 if(!list.length)return '<p class="iw-hint">这个角色还没有聊天记录。</p>';
 return `<div class="iw-tl2">${list.map(x=>{const t=fmtTime(x.time),name=x.file.replace(/\.jsonl$/,''),now=isCur&&name===chatId;let dn=name.replace(/\s*[-–—_]\s*\d{4}[-.\/]\d{1,2}[-.\/]\d{1,2}.*$/,'').trim();if(!dn||/^\d{4}[-.\/]\d/.test(dn))dn=item.name||name;{const al=item.type==='char'?aliasGet(ctx().characters?.[item.id]?.avatar,name):'';if(al)dn=al;}return `<button class="iw-tl-row${now?' on':''}" data-open-chat="${esc(x.file)}" data-chat-ref="${item.type}:${esc(item.id)}"><span class="iw-tl-time"><b>${t.a}</b><small>${t.b}</small></span><i class="iw-dot"></i>${av}<span class="iw-tl-body"><b><span class="iw-tl-name">${esc(dn)}</span><em class="iw-tag">${now?'Now':(x.count??'Chat')+(x.count!=null?' notes':'')}</em></b><small>${esc(x.mes||'点击切换到这条聊天')}</small></span></button>`;}).join('')}</div>`;}
async function loadChatsCached(item,force){const key=item.type+':'+item.id;if(!force&&swCache.key===key&&Date.now()-swCache.t<8000)return swCache.list;const list=await loadChats(item);swCache={key,t:Date.now(),list};return list;}
async function renderSwitcher(force){if(!swOpen||!$('#iw-home-grid .iw-sw-panel'))return;const cur=currentItem();let rec=(settings().recentPeople||[]).slice(0,8);if(cur&&!rec.some(x=>sameItem(x,cur)))rec.unshift(cur);
 if(!swSel||!rec.some(x=>sameItem(x,swSel)))swSel=cur||rec[0]||null;
 const set=h=>{swHtml=h;$$('#iw-home-grid .iw-sw-panel').forEach(p=>p.innerHTML=h);};
 const people=`<div class="iw-recent">${rec.map(x=>`<button class="iw-person${sameItem(x,swSel)?' on':''}" data-sw-pick="${x.type}:${esc(x.id)}"><img src="${esc(x.avatar)}" onerror="this.style.opacity='.15'"><span>${esc(x.name)}</span></button>`).join('')||'<p class="iw-hint">还没有聊天过的角色</p>'}</div>`;
 const item=swSel;if(!item){set(people);return;}
 const head=`<div class="iw-tl-head"><h3>${esc(item.name)}</h3><div class="iw-stack sm">${stackHTML(rec.filter(x=>!sameItem(x,item)),3)}</div>${rec.length>4?`<em>+${rec.length-4}</em>`:''}</div>`;
 const tok=++swTok;if(swCache.key!==item.type+':'+item.id||force)set(people+head+'<p class="iw-hint">读取聊天列表…</p>');else set(people+head+chatTimeline(swCache.list,item));
 const chats=await loadChatsCached(item,force);if(tok!==swTok||!swOpen)return;set(people+head+chatTimeline(chats,item));}
function toggleSw(foot){const home=$('[data-view="home"]');if(home?.hidden)view('home');swOpen=foot?true:!swOpen;renderHome();if(swOpen){renderSwitcher(true);setTimeout(()=>$('#iw-home-grid .iw-t-switcher')?.scrollIntoView({block:'nearest',behavior:'smooth'}),80);}}
/* 切到指定角色的指定聊天。懒加载的角色卡在切换时会从服务器重读，预先写入的聊天名会被盖掉，所以切完要核对 */
async function openCharChat(chid,name){let c=ctx();
 if(c.groupId||String(c.characterId)!==String(chid)){
  await c.unshallowCharacter?.(Number(chid));c=ctx();if(c.characters?.[chid])c.characters[chid].chat=name;
  await c.selectCharacterById(Number(chid),{switchMenu:false});c=ctx();
  if(c.groupId||String(c.characterId)!==String(chid))throw new Error('角色还没切过去（酒馆可能在保存或生成中），请稍后再点一次');}
 if(String(c.chatId)!==name)await c.openCharacterChat(name);}
async function openChat(file,type,id){const c=ctx(),name=String(file).replace(/\.jsonl$/,'');try{if(type==='char'&&c.selectCharacterById&&c.openCharacterChat){await openCharChat(id,name);swOpen=false;panel('sidebar',false);panel('manager',false);setTimeout(rememberCurrent,800);return;}if(!sameItem(currentItem(),{type,id})){if(type==='char'&&c.selectCharacterById)await c.selectCharacterById(Number(id));else clickNativeCharacter(type,id);await wait(1000);}
 const c2=ctx();if(typeof c2.openCharacterChat==='function')await c2.openCharacterChat(name);else{const nat=$('#past_chat');const opt=nat&&$$('option',nat).find(o=>o.value.replace(/\.jsonl$/,'')===name);if(opt){nat.value=opt.value;nat.dispatchEvent(new Event('change',{bubbles:true}));}else{window.toastr?.info?.('请在酒馆原生聊天记录里选择这条聊天','iwas');return;}}
 swOpen=false;panel('sidebar',false);panel('manager',false);setTimeout(rememberCurrent,800);}catch(e){console.warn('[iwas] openChat',e);window.toastr?.error?.('切换聊天失败','iwas');}}
function newChat(){const btn=$('#option_start_new_chat');if(btn){btn.click();panel('manager',false);panel('sidebar',false);return;}const c=ctx();const run=c.executeSlashCommandsWithOptions||c.executeSlashCommands;if(run){run.call(c,'/newchat');panel('manager',false);return;}window.toastr?.info?.('请在酒馆菜单里选择「开始新聊天」','iwas');}
/* ---------- NAME MASK：正文 + 发言人名称，仅改显示层 ---------- */
const msk=document.getElementById('iw-mask-layout-style');if(!msk){const st=document.createElement('style');st.id='iw-mask-layout-style';st.textContent=`
#iwas-manager .iw-manager-body{overflow:auto;min-height:0;flex:1}
#iwas-manager #iw-chat-main>.iw-manager-action{display:block;width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--ink);font-size:12px;text-align:center;box-shadow:none;appearance:none;-webkit-appearance:none}
#iwas-manager #iw-chat-main>.iw-manager-action:active{background:var(--soft)}
#iwas-manager .iw-mask-entry-copy{flex:1;min-width:0;display:flex;align-items:center;text-align:left;padding:2px 0;border:0;background:transparent;box-shadow:none;color:var(--ink)}
#iwas-manager .iw-mask-entry-copy>span{display:flex;flex-direction:column;gap:5px}
#iwas-manager .iw-mask-entry-copy:focus-visible{outline:2px solid var(--line);outline-offset:4px}
#iwas-manager .iw-mask-name-row button{font-size:20px;line-height:1;border:0;background:transparent;color:var(--mute);box-shadow:none}
#iwas-manager .iw-mask-page-head>button{width:auto;min-width:54px;padding:8px 12px;font-size:11px;border-radius:18px}
#iwas-manager .iw-mask-entry{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:18px 0;padding:15px 13px;border:1px solid var(--line);border-radius:20px;background:var(--card)}
#iwas-manager .iw-mask-entry-copy,#iwas-manager .iw-mask-entry-actions{display:flex;align-items:center;gap:10px}
#iwas-manager .iw-mask-entry-copy>span:last-child{display:flex;flex-direction:column;gap:5px}
#iwas-manager .iw-mask-entry-copy b{font-size:13px;font-weight:600;color:var(--ink)}
#iwas-manager .iw-mask-entry-copy small{font-size:10px;color:var(--mute)}
#iwas-manager .iw-mask-entry-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:14px;background:var(--soft);color:var(--ink)}
#iwas-manager .iw-mask-entry-icon svg{width:17px;height:17px}
#iwas-manager .iw-mask-status{font-size:9px;color:var(--mute);white-space:nowrap}
#iwas-manager .iw-mask-arrow{width:28px;height:28px;border:0;border-radius:50%;background:var(--soft);color:var(--ink);display:grid;place-items:center;padding:0}
#iwas-manager .iw-mask-arrow svg{width:15px;height:15px}
#iwas-manager .iw-mask-page-head{display:flex;align-items:center;gap:12px;margin:4px 0 12px}
#iwas-manager .iw-mask-page-head>button{width:36px;height:36px;border:1px solid var(--line);border-radius:50%;background:var(--card);color:var(--ink);display:grid;place-items:center}
#iwas-manager .iw-mask-page-head>div{display:flex;flex-direction:column;gap:4px}
#iwas-manager .iw-mask-page-head small{font-size:9px;letter-spacing:2px;color:var(--mute)}
#iwas-manager .iw-mask-page-head b{font-size:18px;font-weight:600;color:var(--ink)}
#iwas-manager .iw-mask-page-desc{font-size:11px;line-height:1.75;color:var(--mute);margin:0 2px 16px}
#iwas-manager .iw-mask-card{margin:0 0 18px;padding:17px;border-radius:22px}

#iwas-manager .iw-mask-title{padding-bottom:4px}
#iwas-manager .iw-mask-name-list{display:flex;flex-direction:column;gap:8px}
#iwas-manager .iw-mask-name-row{display:flex;align-items:center;gap:8px}
#iwas-manager .iw-mask-name-row input{min-width:0;flex:1;box-sizing:border-box;border:1px solid var(--line)!important;border-radius:11px!important;background:var(--bg)!important;color:var(--ink)!important;padding:10px 11px;font-size:12px;box-shadow:none!important}
#iwas-manager .iw-mask-name-row button{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border:1px solid var(--line);border-radius:11px;background:var(--bg);color:var(--mute)}
#iwas-manager .iw-mask-add{width:100%;display:flex;align-items:center;justify-content:center;gap:7px;margin-top:9px;padding:10px;border:1px dashed var(--line);border-radius:11px;background:transparent;color:var(--mute);font-size:11px}
#iwas-manager .iw-mask-add svg{width:14px;height:14px}
/* V5：管理页开关复用 iwas 其他设置页的完整滑块样式 */
#iwas-manager .iw-tgl{flex:0 0 46px;width:46px;height:28px;box-sizing:border-box;border:0!important;border-radius:14px!important;background:var(--line)!important;position:relative;display:block;padding:0;cursor:pointer;transition:background .2s;-webkit-tap-highlight-color:transparent}
#iwas-manager .iw-tgl i{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 4px #0003;transition:transform .2s}
#iwas-manager .iw-tgl.on{background:var(--ink)!important}
#iwas-manager .iw-tgl.on i{transform:translateX(18px)}
#iwas-manager #iw-chat-main>.iw-stat{margin-bottom:2px}
#iwas-manager #iw-chat-main>.iw-manager-action{margin-top:9px;min-height:46px;border-radius:18px}
#iwas-manager #iw-chat-main>.iw-stat+.iw-manager-action{margin-top:9px}
#iwas-manager .iw-subhead{display:flex;align-items:center;gap:10px;margin:2px 0 14px}
#iwas-manager .iw-subhead button{width:34px;height:34px;min-width:34px;display:grid;place-items:center;border:0;border-radius:50%;background:var(--card);color:var(--ink);box-shadow:var(--shadow);padding:0}
#iwas-manager .iw-subhead button svg{transform:rotate(180deg)}
#iwas-manager .iw-subhead b{font-size:17px;font-weight:600;color:var(--ink)}
/* 输入控件必须能正常获得焦点；避免侧栏/卡片层级样式吞掉手机端点击与键盘输入 */
#iwas-sidebar input,#iwas-sidebar textarea,#iwas-sidebar select,#iwas-manager input,#iwas-manager textarea,#iwas-manager select,#iwas-manager [contenteditable=\"true\"]{pointer-events:auto!important;user-select:text!important;-webkit-user-select:text!important;touch-action:manipulation;position:relative;z-index:1}
#iwas-sidebar input:not([type=\"checkbox\"]):not([type=\"radio\"]),#iwas-sidebar textarea,#iwas-manager input:not([type=\"checkbox\"]):not([type=\"radio\"]),#iwas-manager textarea{caret-color:var(--ink)!important}
#iwas-manager #iw-chat-main>.iw-stat{margin:14px 0 4px}
#iwas-manager #iw-chat-main>.iw-manager-action{margin-top:8px}


`;document.head.append(st);}

function maskCfg(){const s=settings();if(!s.nameMask||typeof s.nameMask!=='object')s.nameMask={};const d={enabled:false,names:[],mode:'text',replacement:'♡',image:'',width:48};for(const [k,v] of Object.entries(d))if(s.nameMask[k]===undefined)s.nameMask[k]=v;return s.nameMask;}
function maskNamesParse(v){return [...new Set(String(v||'').split(/[\n,，;；]+/).map(x=>x.trim()).filter(Boolean))].sort((a,b)=>b.length-a.length);}
function maskEscape(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function maskRestore(root){if(!root)return;root.querySelectorAll('.iw-mask-node').forEach(n=>{const t=document.createTextNode(n.dataset.original||n.textContent||'');n.replaceWith(t);});}
function maskTextNode(node,cfg,rx){const p=node.parentElement;if(!p||p.closest('.iw-mask-node,script,style,textarea,input,button,select,option,[contenteditable="true"]'))return;const raw=node.nodeValue;if(!raw||!rx.test(raw)){rx.lastIndex=0;return;}rx.lastIndex=0;const frag=document.createDocumentFragment();let last=0,m;while((m=rx.exec(raw))){if(m.index>last)frag.append(document.createTextNode(raw.slice(last,m.index)));const span=document.createElement('span');span.className='iw-mask-node';span.dataset.original=m[0];if(cfg.mode==='image'&&cfg.image){const im=document.createElement('img');im.src=cfg.image;im.alt='';im.style.width=Math.max(16,Math.min(140,Number(cfg.width)||48))+'px';im.style.height='auto';im.style.maxWidth='100%';im.style.verticalAlign='middle';im.style.objectFit='contain';span.append(im);}else span.textContent=cfg.replacement||'♡';frag.append(span);last=m.index+m[0].length;}if(last<raw.length)frag.append(document.createTextNode(raw.slice(last)));node.replaceWith(frag);}
function maskApply(){const root=$('#chat');if(!root)return;const cfg=maskCfg();maskObserver?.disconnect();maskRestore(root);if(cfg.enabled&&cfg.names.length){const rx=new RegExp(cfg.names.map(maskEscape).join('|'),'gi');const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];let n;while((n=walker.nextNode()))nodes.push(n);nodes.forEach(x=>maskTextNode(x,cfg,rx));}if(maskObserver?.root===root)maskObserver.observe(root,{childList:true,subtree:true,characterData:true});}
let maskTimer=0,maskObserver=null;function maskSchedule(){clearTimeout(maskTimer);maskTimer=setTimeout(()=>{try{maskApply();}catch(e){console.warn('[iwas] name mask',e);}},120);}function maskObserve(){const root=$('#chat');if(!root||maskObserver?.root===root)return;maskObserver?.disconnect();maskObserver=new MutationObserver(()=>maskSchedule());maskObserver.root=root;maskObserver.observe(root,{childList:true,subtree:true,characterData:true});}
function renderMaskUI(){
 const c=maskCfg(),sw=$('#iw-mask-enabled');
 if(!sw)return;
 sw.classList.toggle('on',!!c.enabled);sw.setAttribute('aria-checked',!!c.enabled);
 const quick=$('#iw-mask-quick');if(quick){quick.classList.toggle('on',!!c.enabled);quick.setAttribute('aria-checked',!!c.enabled);}
 const status=$('#iw-mask-status');if(status)status.textContent=c.enabled?'已开启':'已关闭';
 const list=$('#iw-mask-name-list');
 if(list){const names=Array.isArray(c.names)?c.names:[];const shown=names.length?names:[''];list.innerHTML=shown.map((name,i)=>`<div class="iw-mask-name-row"><input type="text" data-mask-name="${i}" value="${esc(name)}" placeholder="输入需要打码的内容"><button type="button" data-mask-remove="${i}" aria-label="删除这一条">×</button></div>`).join('');}
 const rep=$('#iw-mask-replacement'),width=$('#iw-mask-width');
 if(rep)rep.value=c.replacement||'♡';if(width)width.value=c.width||48;
 $$('[data-mask-mode]').forEach(b=>b.classList.toggle('on',b.dataset.maskMode===(c.mode||'text')));
 const tb=$('#iw-mask-text-box'),ib=$('#iw-mask-image-box');if(tb)tb.hidden=c.mode==='image';if(ib)ib.hidden=c.mode!=='image';
 const wv=$('#iw-mask-width-v');if(wv)wv.textContent=String(c.width||48);
 const st=$('#iw-mask-image-state');if(st)st.textContent=c.image?'已选择图片':'尚未选择图片';
 const pv=$('#iw-mask-preview');if(pv)pv.innerHTML=c.image?`<img src="${c.image}" style="width:${c.width||48}px;height:auto;max-width:100%">`:'图片预览';
}
function maskSaveFromUI(){
 const c=maskCfg();c.names=maskNamesParse((c.names||[]).join('\n'));
 c.replacement=$('#iw-mask-replacement')?.value||'♡';c.width=clampN($('#iw-mask-width')?.value,16,140,48);
 c.enabled=$('#iw-mask-enabled')?.classList.contains('on')||false;
 $$('[data-mask-mode]').forEach(b=>{if(b.classList.contains('on'))c.mode=b.dataset.maskMode;});
 save();maskApply();renderMaskUI();window.toastr?.success?.('名字打码已保存并应用','iwas');
}
async function renderMgr(){setTimeout(hdRender,0);const box=$('#iw-mgr-list');if(!box)return;aliasRenderUI();renderMaskUI();renderCeUI();maskObserve();maskSchedule();renderManager();const item=currentItem();if(!item){box.innerHTML='<p class="iw-hint">请先打开一个角色。</p>';return;}box.innerHTML='<p class="iw-hint">读取聊天列表…</p>';const chats=await loadChats(item);box.innerHTML=chatTimeline(chats,item);}
function rememberCurrent(){const s=settings();const item=currentItem();if(item){s.recentPeople=(s.recentPeople||[]).filter(x=>!(x.type===item.type&&String(x.id)===String(item.id)));s.recentPeople.unshift(item);s.recentPeople=s.recentPeople.slice(0,12);save();}updateFoot();renderHome();}
function clickNativeCharacter(type,id){const selectors=type==='group'?[`#group_list [data-group-id="${CSS.escape(String(id))}"]`,`#group_list .group_select[data-id="${CSS.escape(String(id))}"]`]:[`#rm_print [data-chid="${CSS.escape(String(id))}"]`,`#rm_print .character_select[data-chid="${CSS.escape(String(id))}"]`,`#character-list [data-chid="${CSS.escape(String(id))}"]`];for(const sel of selectors){const el=$(sel);if(el){el.click();return true;}}const opener=$('#rm_button');if(opener)opener.click();window.toastr?.info?.('已打开酒馆角色列表，请在原生列表中选择角色。','iwas');return false;}
/* 聊天列表收起 / 展开，记住上次的选择 */
function listRender(){const b=$('[data-list-toggle]'),box=$('#iw-mgr-list');if(!b||!box)return;const off=settings().listFold===true;box.hidden=off;b.textContent='SWITCH · 点击'+(off?'展开':'收起')+'聊天';b.setAttribute('aria-expanded',!off);}
function renderManager(){listRender();const el=$('#iw-message-count');if(el)el.textContent=String(currentChat().length);}
let resDismissed=false;
function renderResults(){const box=$('#iw-search-results');if(!box)return;const input=$('#iw-search-input');if(!results.length){box.hidden=!(input?.value.trim());box.innerHTML=input?.value.trim()?'<div class="iw-no-result">没有找到匹配内容</div>':'';return;}box.hidden=false;box.innerHTML=results.slice(0,80).map((r,i)=>`<button data-result="${i}"><b>${esc(r.name)}</b><small>第 ${r.index+1} 楼</small><span>${esc(r.preview)}</span></button>`).join('');if(resDismissed)box.hidden=true;}
function search(q){const v=String(q||'').trim().toLowerCase();results=[];active=-1;if(v)currentChat().forEach((m,i)=>{const t=msgText(m);if(t.toLowerCase().includes(v))results.push({index:i,name:m.name||(m.is_user?'我':'角色'),preview:t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,100)});});active=results.length?0:-1;renderResults();}
function jump(i){if(!results.length)return;active=(i+results.length)%results.length;const r=results[active];const el=$(`#chat .mes[mesid="${r.index}"]`)||$(`#chat .mes[data-mesid="${r.index}"]`);renderResults();if(el){jumpAllow();el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('iw-flash');setTimeout(()=>el.classList.remove('iw-flash'),1500);}else window.toastr?.info?.(`第 ${r.index+1} 楼暂未加载到页面中。`,'iwas');}
function hex2hsl(hex){let h=String(hex||'#aaaaaa').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let hh=0,ss=0;if(mx!==mn){const d=mx-mn;ss=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60;}return[hh,ss*100,l*100];}
function hsl2hex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return '#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');}
function tints(hex){const [h,s,l]=hex2hsl(hex);const st=Math.max(6,Math.min(15,(93-l)/2.2));return [1,2].map(k=>hsl2hex(h,Math.max(8,s-k*4),Math.max(l,Math.min(84,l+st*k))));}
function shiftHex(hex,dh,dl){const [h,s,l]=hex2hsl(hex);return hsl2hex(((h+dh)%360+360)%360,s,Math.min(95,Math.max(8,l+dl)));}

/* 字体文件存在本机 IndexedDB，不再塞进酒馆设置：设置文件小，保存 / 启动 / 切换都快 */
let fontDbP=null,fontKeys=new Set(),fontReadyDone=false,fontDbFailed=false;const fontMem=new Map(),fontBuf=new Map(),fontLoading={};
function fontDb(){if(fontDbP)return fontDbP;const mine=fontDbP=new Promise(res=>{let done=false;const fin=v=>{if(done)return;done=true;if(!v){fontDbFailed=true;if(fontDbP===mine)fontDbP=null;}else fontDbFailed=false;res(v);};try{if(!window.indexedDB)return fin(null);const r=indexedDB.open('iwasFontFiles',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('files');}catch(e){}};r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{try{db.close();}catch(e){}if(fontDbP===mine)fontDbP=null;};db.onclose=()=>{if(fontDbP===mine)fontDbP=null;};fin(db);};r.onerror=()=>fin(null);r.onblocked=()=>fin(null);setTimeout(()=>fin(null),5000);}catch(e){fin(null);}});return mine;}
function fontIdb(mode,fn,again){return fontDb().then(db=>new Promise(res=>{if(!db)return res(undefined);try{const tx=db.transaction('files',mode),rq=fn(tx.objectStore('files'));let out;if(rq)rq.onsuccess=()=>{out=rq.result;};tx.oncomplete=()=>res(out);tx.onerror=tx.onabort=()=>res(undefined);}catch(e){fontDbP=null;if(again)return res(undefined);fontIdb(mode,fn,true).then(res);}}));}
const fontReady=fontIdb('readonly',st=>st.getAllKeys()).then(k=>{fontKeys=new Set(k||[]);fontReadyDone=true;});
function dataUrlBuf(u){const b=atob(String(u).split(',')[1]||''),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;}
function fontHas(n){const l=qFontLibrary();return fontKeys.has(n)||!!l.files[n]||!!(l.remote&&l.remote[n]);}
function fontNames(){return (qFontLibrary().fonts||[]).filter(n=>fontHas(n)||fontDbFailed);}
/* ===== 字体服务器备份：IndexedDB 被手机清掉 / 启动时打不开时，从酒馆服务器的 user/files 找回 ===== */
function fontSniff(buf){try{const u=new Uint8Array(buf.slice(0,4)),t=String.fromCharCode(...u);if(t==='OTTO')return'otf';if(t==='wOFF')return'woff';if(t==='wOF2')return'woff2';if(t==='ttcf')return'ttc';return'ttf';}catch(e){return'ttf';}}
function fontHash(str){let h=5381;for(const ch of String(str))h=((h<<5)+h+ch.codePointAt(0))>>>0;return h.toString(16);}
async function fontRemoteSave(family,buf,ext){try{if(!buf||buf.byteLength>90*1024*1024)return false;const c=ctx(),lib=qFontLibrary();const headers=c.getRequestHeaders?c.getRequestHeaders():{'Content-Type':'application/json'};const name='iwas-font-'+fontHash(family)+'.'+(ext||'ttf');const du=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||''));r.onerror=rej;r.readAsDataURL(new Blob([buf]));});const b64=du.slice(du.indexOf(',')+1);const r=await fetch('/api/files/upload',{method:'POST',headers,body:JSON.stringify({name,data:b64})});if(!r.ok)return false;let path='user/files/'+name;try{const j=await r.json();if(j&&j.path)path=String(j.path);}catch(e){}lib.remote ||= {};lib.remote[family]={path,ext:ext||'ttf'};return true;}catch(e){console.warn('[iwas] font remote save',e);return false;}}
async function fontRemoteLoad(path){try{const url=String(path).startsWith('/')?path:'/'+path;const r=await fetch(url,{cache:'force-cache'});if(!r.ok)return null;return await r.arrayBuffer();}catch(e){return null;}}
const fontTry={},fontBackupTried=new Set();
try{navigator.storage?.persist?.();}catch(e){}
/* 旧版存在设置里的字体文件，搬进 IndexedDB 后从设置里抹掉 */
async function fontMigrate(){try{await fontReady;if(!await fontDb())return;const lib=qFontLibrary();let moved=false;for(const [n,d] of Object.entries(lib.files||{})){try{const ok=await fontIdb('readwrite',st=>st.put(dataUrlBuf(d),n));if(ok!==undefined){fontKeys.add(n);delete lib.files[n];moved=true;}}catch(e){}}if(moved)save();}catch(e){console.warn('[iwas] font migrate',e);}}
function fontFiles(){const lib=qFontLibrary();lib.files ||= {};return lib.files;}
function fontPreload(){fontReady.then(()=>{let p=Promise.resolve();fontNames().forEach(n=>{p=p.then(()=>loadFontRuntime(n));});});}
function fontFiles(){const lib=qFontLibrary();lib.files ||= {};return lib.files;}
function loadFontRuntime(name){if(!name)return Promise.resolve();if(fontMem.has(name))return Promise.resolve();if(fontLoading[name])return fontLoading[name];fontLoading[name]=(async()=>{let ok=false;try{await fontReady;let buf=await fontIdb('readonly',st=>st.get(name)),from='idb';if(!buf){const d=fontFiles()[name];if(d){buf=dataUrlBuf(d);from='legacy';}}if(!buf){const rm=qFontLibrary().remote?.[name];if(rm&&rm.path){buf=await fontRemoteLoad(rm.path);if(buf)from='remote';}}if(buf){fontBuf.set(name,buf);const face=new FontFace(qFontName(name),buf);await face.load();document.fonts.add(face);fontMem.set(name,face);ok=true;setTimeout(fontFrames,0);updateBodyFontPreview();updateQFontPreview();if(from==='remote'){fontIdb('readwrite',st=>st.put(buf,name)).then(r=>{if(r!==undefined)fontKeys.add(name);});}else if(!(qFontLibrary().remote&&qFontLibrary().remote[name])&&!fontBackupTried.has(name)){fontBackupTried.add(name);fontRemoteSave(name,buf,fontSniff(buf)).then(r=>{if(r)save();});}}}catch(e){console.warn('[iwas] font load',name,e);}finally{delete fontLoading[name];}if(!ok){const n=fontTry[name]=(fontTry[name]||0)+1;if(n<=5&&(fontHas(name)||fontDbFailed||fontTry[name]<=2))setTimeout(()=>loadFontRuntime(name),Math.min(9000,1500*n));}})();return fontLoading[name];}
function bodyFontCfg(){const s=settings();if(!s.bodyFont||typeof s.bodyFont!=='object')s.bodyFont={family:'',globalFontSize:null,chatFontSize:null,fontWeight:null,letterSpacing:null,lineHeight:null,globalFontColor:'',savedColors:[]};if(!Array.isArray(s.bodyFont.savedColors))s.bodyFont.savedColors=[];return s.bodyFont;}
function bodyFontInstall(){$('#iwas-body-font-imports')?.remove();}/* 已移除「导入字体 CSS」：不再加载外链 @import */
function applyBodyFont(){const f=bodyFontCfg(),X=f.statusFont===false?':not(#chat .mes_text *)':'';bodyFontInstall();if(f.family)loadFontRuntime(f.family);const rules=[];if(f.family)rules.push(`font-family:"${qFontName(f.family)}",sans-serif!important`);if(f.fontWeight!=null)rules.push(`font-weight:${Number(f.fontWeight)}!important`);const chat=[];if(f.chatFontSize!=null)chat.push(`font-size:${Number(f.chatFontSize)}px!important`);if(f.letterSpacing!=null)chat.push(`letter-spacing:${Number(f.letterSpacing)}px!important`);if(f.lineHeight!=null)chat.push(`line-height:${Number(f.lineHeight)}!important`);let css='';if(rules.length)css+=`body,.mes_text,#chat,.message${X},#send_textarea{${rules.join(';')}}`;if(f.family){const ff=`font-family:"${qFontName(f.family)}",sans-serif!important`;const sel=['#send_form :not([class*="fa-"]):not(svg):not(path)','#qr--bar :not([class*="fa-"])','.qr--button','.qr--button *','#extensionsMenu :not([class*="fa-"])','#options :not([class*="fa-"])','.options-content','.options-content *:not([class*="fa-"])','.list-group-item:not([class*="fa-"])','.popup :not([class*="fa-"])','.menu_button:not([class*="fa-"])','button:not([class*="fa-"]):not(.iw-step)','select','input','textarea'];if(!X)sel.push('#chat .mes_text :not([class*="fa-"]):not(svg):not(svg *)');css+=sel.map(r=>r+X).join(',')+`{${ff}}`;css+=`:root{--mainFontFamily:"${qFontName(f.family)}",sans-serif!important}`+['#left-nav-panel','#right-nav-panel','#top-settings-holder','.drawer-content','.popup','.select2-container','.select2-dropdown','.ui-widget','.ui-menu','#completion_prompt_manager','#character_popup','#world_popup'].map(r=>`${r} :not([class*="fa-"]):not(i):not(svg):not(svg *)${X}`).join(',')+`{${ff}}`;}if(f.family)css+=`:root{--monoFontFamily:"${qFontName(f.family)}",monospace!important}body ${FONT_SKIP}${X}{font-family:"${qFontName(f.family)}",sans-serif!important}`;if(f.globalFontColor)css+=`:root{--SmartThemeBodyColor:${f.globalFontColor}!important}body,.mes_text,.mes_text p,.mes_text span:not([class*="fa-"]),.mes_text div,.mes_text b,.mes_text strong,.ch_name,.mes_timer,#send_textarea,.drawer-content label,.drawer-content span:not([class*="fa-"]),#extensions_menu,#extensions_menu .list-group-item,#extensions_menu span,#extensions_menu i,#extensionsMenuButton,.menu_button,.interactable{color:${f.globalFontColor}!important}`;if(f.globalFontSize!=null)css+=`body :not(.mes_text):not(.mes_text *){font-size:${Number(f.globalFontSize)}px!important}`;if(chat.length)css+=`#chat .mes .mes_text,#chat .mes .mes_text p,#chat .mes .mes_text span{${chat.join(';')}}`;let st=$('#iwas-body-font-style');if(!st){st=document.createElement('style');st.id='iwas-body-font-style';document.head.append(st);}if(st.textContent!==css)st.textContent=css;updateBodyFontPreview();fontFrames();}
function updateBodyFontPreview(){const f=bodyFontCfg(),p=$('#iw-body-font-preview');if(!p)return;p.style.fontFamily=f.family?`"${qFontName(f.family)}",sans-serif`:'inherit';p.style.fontSize=(f.chatFontSize||16)+'px';p.style.fontWeight=f.fontWeight||400;p.style.letterSpacing=(f.letterSpacing??0)+'px';p.style.lineHeight=f.lineHeight||1.6;p.style.color=f.globalFontColor||'inherit';}
function renderBodyFont(){const f=bodyFontCfg(),lib=qFontLibrary(),sel=$('#iw-body-font-family');if(!sel)return;const names=[...new Set([...fontNames(),...(f.family?[f.family]:[])])];sel.innerHTML='<option value="">跟随酒馆默认字体</option>'+names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');sel.value=f.family||'';const sf=$('#iw-status-font');if(sf){sf.classList.toggle('on',f.statusFont!==false);sf.setAttribute('aria-checked',String(f.statusFont!==false));}const defs=[['chatFontSize','正文对话字号',10,32,.5,16,'px'],['globalFontSize','全局界面字号',10,24,.5,14,'px'],['fontWeight','字体粗细',100,900,100,400,''],['letterSpacing','正文字符间距',-2,10,.1,0,'px'],['lineHeight','正文行间距',1,3,.05,1.6,'倍']];$('#iw-body-font-sliders').innerHTML=`${defs.map(([k,n,min,max,step,d,u])=>`<div class="iw-font-slider"><div class="iw-font-slider-title">${n}<b data-body-font-value="${k}">${f[k]??('默认 '+d)}${f[k]==null?'':u}</b></div><div class="iw-font-range"><button type="button" class="iw-step" data-step="-1" aria-label="减少">−</button><input type="range" data-body-font-range="${k}" min="${min}" max="${max}" step="${step}" value="${f[k]??d}"><button type="button" class="iw-step" data-step="1" aria-label="增加">+</button><button type="button" data-body-font-default="${k}">默认</button></div></div>`).join('')}`;$('#iw-body-font-color-text').value=f.globalFontColor||'';$('#iw-body-font-color').value=/^#[0-9a-f]{6}$/i.test(f.globalFontColor||'')?f.globalFontColor:'#333333';const sw=$('#iw-body-color-swatches');if(sw){const presets=['#000000','#3D352E','#4A4643','#6E5A4F','#9E7676','#6B7B6E','#6C7A89','#FFFFFF'];const colors=[...new Set([...presets,...f.savedColors])];sw.innerHTML=colors.map(c=>`<button type="button" data-body-color-pick="${c}" title="${c}" style="background:${c}"></button>`).join('');}updateBodyFontPreview();}
let fontToastEl=null;function fontToastStart(){try{fontToastEnd();fontToastEl=window.toastr?.info?.('正在导入字体，较大的中文字体可能需要几十秒，请稍等…','iwas',{timeOut:0,extendedTimeOut:0});}catch(e){}}function fontToastEnd(){try{if(fontToastEl)window.toastr?.clear?.(fontToastEl);}catch(e){}fontToastEl=null;}
function fontBackupLater(family,buf){if(fontBackupTried.has(family))return;fontBackupTried.add(family);setTimeout(()=>{fontRemoteSave(family,buf,fontSniff(buf)).then(r=>{if(r)save();});},2500);}
async function fontSaveFile(family,file){const buf=await file.arrayBuffer();await fontReady;const lib=qFontLibrary();lib.remote ||= {};
 /* 先让字体立刻可用，再存储；服务器备份放到后台，不拖慢导入 */
 const old=fontMem.get(family);if(old){try{document.fonts.delete(old);}catch(e){}fontMem.delete(family);}delete fontLoading[family];fontBuf.delete(family);
 const face=new FontFace(qFontName(family),buf);const idbP=fontIdb('readwrite',st=>st.put(buf,family));
 await face.load();document.fonts.add(face);fontMem.set(family,face);fontBuf.set(family,buf);
 const ok=await idbP;if(ok!==undefined)fontKeys.add(family);
 lib.fonts=[...new Set([...(lib.fonts||[]),family])];fontTry[family]=0;
 if(ok!==undefined){delete lib.files[family];save();fontBackupLater(family,buf);}
 else{const rem=await fontRemoteSave(family,buf,fontSniff(buf));if(rem)delete lib.files[family];else lib.files[family]=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||''));r.onerror=rej;r.readAsDataURL(file);});save();}
 setTimeout(fontFrames,0);updateBodyFontPreview();updateQFontPreview();}
/* 正文里的状态栏 / HTML 若渲染在 iframe 里，外层样式够不到：把字体和样式也塞进去 */
/* 不能改字体的元素：各种图标字体、SVG、公式，以及引号字体的预览框 */
const FONT_SKIP='*:not([class*="fa-"]):not(.fa):not(.fas):not(.far):not(.fab):not([class*="icon"]):not([class^="ri-"]):not([class^="bi-"]):not([class*="material-"]):not(i:empty):not(svg):not(:where(#iw-qfont-preview))';
const fontFaceDone=new WeakMap(),fontWatched=new WeakSet();
function fontStyleInto(parent,doc,css){let st=[...parent.children].find(c=>c.tagName==='STYLE'&&c.dataset.iwFont);if(!css){st?.remove();return;}if(!st){st=doc.createElement('style');st.dataset.iwFont='1';parent.append(st);}if(st.textContent!==css)st.textContent=css;/* 不强制覆盖的样式放到最前面，界面自己写的字体才能盖过它 */if(css.startsWith(':where')&&parent.firstChild!==st)parent.prepend(st);else if(!css.startsWith(':where')&&parent.lastElementChild!==st)parent.append(st);}
/* 递归处理：任意位置的 iframe（含嵌套）和 shadow DOM */
function fontWalk(root,name,css){root.querySelectorAll('*').forEach(el=>{
 if(el.shadowRoot){try{fontStyleInto(el.shadowRoot,el.ownerDocument,name&&bodyFontCfg().statusFont!==false?`${FONT_SKIP}{font-family:"${name}",sans-serif!important}`:'');fontWatch(el.shadowRoot);fontWalk(el.shadowRoot,name,css);}catch(e){}}
 if(el.tagName!=='IFRAME')return;
 try{const d=el.contentDocument;if(!d||!d.head)return;fontStyleInto(d.head,d,css);
  if(name&&fontFaceDone.get(d)!==name){fontFaceDone.set(d,name);const FF=el.contentWindow.FontFace,face=new FF(name,fontBuf.get(name));face.load().then(()=>d.fonts.add(face)).catch(()=>{});}
  fontWatch(d);fontWalk(d,name,css);
  if(!el.dataset.iwFl){el.dataset.iwFl='1';el.addEventListener('load',()=>setTimeout(fontFrames,50));}}catch(e){}});}
/* 脚本后来才插入的界面，也要补上字体 */
let fontScanTimer=0;
const fontNeedsScan=n=>n.nodeType===1&&(n.tagName==='IFRAME'||!!n.shadowRoot||[...n.getElementsByTagName('*')].some(e=>e.tagName==='IFRAME'||e.shadowRoot));
function fontWatch(root){if(fontWatched.has(root))return;fontWatched.add(root);new MutationObserver(list=>{if(!bodyFontCfg().family||fontScanTimer)return;if(list.some(m=>[...m.addedNodes].some(fontNeedsScan)))fontScanTimer=setTimeout(()=>{fontScanTimer=0;fontFrames();},600);}).observe(root,{childList:true,subtree:true});}
function fontFrames(){try{const f=bodyFontCfg(),name=f.family?qFontName(f.family):'';if(name&&!fontBuf.has(name)){loadFontRuntime(name).then(()=>{if(fontBuf.has(name))fontFrames();});return;}
 const css=!name?'':f.statusFont===false?`:where(html,body){font-family:"${name}",sans-serif}`:`html body,html body ${FONT_SKIP}{font-family:"${name}",sans-serif!important}`;
 if(name)fontWatch(document.body);fontWalk(document,name,css);}catch(e){}}
let bfRaf=0;function applyBodyFontSoon(){if(bfRaf)return;bfRaf=requestAnimationFrame(()=>{bfRaf=0;applyBodyFont();});}
async function importBodyFontFile(file){if(!file)return;const family=qFontName($('#iw-body-font-name')?.value||file.name.replace(/\.[^.]+$/,''));if(!family)return;try{fontToastStart();await fontSaveFile(family,file);bodyFontCfg().family=family;save();if($('#iw-body-font-name'))$('#iw-body-font-name').value='';renderBodyFont();renderQFont();applyBodyFont();fontToastEnd();window.toastr?.success?.('字体已导入并保存，下次进入酒馆会自动应用','iwas');}catch(e){fontToastEnd();window.toastr?.error?.('字体导入失败：'+(e?.message||e)+'（请确认是 TTF / OTF / WOFF / WOFF2 字体文件）','iwas');}}
async function importQFontFile(file){if(!file)return;const family=qFontName($('#iw-qfont-name')?.value||file.name.replace(/\.[^.]+$/,''));if(!family)return;try{fontToastStart();await fontSaveFile(family,file);const q=chatData().quote;q.fontFamily=family;q.fontEnabled=true;saveChat();if($('#iw-qfont-name'))$('#iw-qfont-name').value='';renderBodyFont();renderQFont();applyQuoteTypography();fontToastEnd();window.toastr?.success?.('字体已导入并保存，下次进入酒馆会自动应用','iwas');}catch(e){fontToastEnd();window.toastr?.error?.('字体导入失败：'+(e?.message||e)+'（请确认是 TTF / OTF / WOFF / WOFF2 字体文件）','iwas');}}

function qFontName(v){return String(v||'').trim().replace(/["'{};<>]/g,'').slice(0,80);}
function qFontLibrary(){const s=settings();s.fontLibrary ||= {fonts:[],urls:[],files:{}};s.fontLibrary.files ||= {};return s.fontLibrary;}
function migrateLegacyFontFiles(){const lib=qFontLibrary();if(lib.legacyMigrated){fontMigrate();return;}let changed=false;for(const key of ['iwas_body_font_data_v1','iwas_quote_font_data_v1']){try{const old=JSON.parse(localStorage.getItem(key)||'{}');for(const [name,data] of Object.entries(old||{})){if(name&&data&&!lib.files[name]){lib.files[name]=data;lib.fonts=[...new Set([...(lib.fonts||[]),name])];changed=true;}}localStorage.removeItem(key);}catch(e){}}const done=()=>{lib.legacyMigrated=true;if(changed)save();setTimeout(fontMigrate,0);};try{if(!window.indexedDB){done();return;}const req=indexedDB.open('iwasFontStudioDB',1);req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains('fonts')){db.close();done();return;}const tx=db.transaction('fonts','readonly'),get=tx.objectStore('fonts').getAll();get.onsuccess=()=>{for(const row of get.result||[]){if(row.fontName&&row.fontDataUrl&&!lib.files[row.fontName]){lib.files[row.fontName]=row.fontDataUrl;lib.fonts=[...new Set([...(lib.fonts||[]),row.fontName])];changed=true;}}};tx.oncomplete=()=>{db.close();done();};tx.onerror=()=>{db.close();done();};};req.onerror=done;}catch(e){done();}}
function qFontInstallCss(){bodyFontInstall();}
function qFontRules(q){if(!q.fontEnabled)return '';const keep=q.keepDeco!==false,base='#chat .mes_text';const targets=keep?[`${base} q .iw-qi`,`${base} .iw-quoted`]:[`${base} q`,`${base} .iw-quoted`];const props=[];if(q.fontFamily)props.push(`font-family:"${qFontName(q.fontFamily)}",sans-serif!important`);if(q.fontSize!==null&&q.fontSize!==undefined)props.push(`font-size:${Number(q.fontSize)}px!important`);if(q.fontWeight!==null&&q.fontWeight!==undefined)props.push(`font-weight:${Number(q.fontWeight)}!important`);if(q.letterSpacing!==null&&q.letterSpacing!==undefined)props.push(`letter-spacing:${Number(q.letterSpacing)}px!important`);if(q.lineHeight!==null&&q.lineHeight!==undefined)props.push(`line-height:${Number(q.lineHeight)}!important`);return props.length?targets.join(',')+'{'+props.join(';')+'}':'';}
/* 引号样式统一在这里拼：字号修正、关美化、上色、独立字体，各自独立开关 */
function quoteSheet(q){
 const keep=q.keepDeco!==false,color=q.enabled!==false,base='#chat .mes_text';
 let css='';
 /* 上色或关美化时，引号文字的字号跟随所在段落；单独设了引用字号时不干预 */
 const ownSize=q.fontEnabled&&q.fontSize!==null&&q.fontSize!==undefined;
 if(!ownSize&&(color||!keep))css+=[`q`,`q .iw-qi`,`.iw-quoted`].map(x=>`html body ${base} ${x}:not(#_):not(#_)`).join(',')+'{font-size:inherit!important}';
 /* 关美化 + 自定义字号时字号加在 q 上，里层包裹要跟着 q 走 */
 if(ownSize&&!keep)css+=`html body ${base} q .iw-qi:not(#_):not(#_){font-size:inherit!important}`;
 if(!keep){
  /* 把 q 打回普通行内文字，清掉美化留下的缩进和上下空隙；:not(#_) 只是为了抬高优先级 */
  const plain=`html body ${base} q:not(#_):not(#_)`;
  css+=`${plain}{display:inline!important;position:static!important;float:none!important;width:auto!important;min-width:0!important;max-width:none!important;height:auto!important;min-height:0!important;margin:0!important;padding:0!important;inset:auto!important;transform:none!important;text-indent:0!important;text-align:inherit!important;background-color:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;outline:0!important}${plain}::before,${plain}::after{content:none!important;display:none!important}`;
  /* 没开字体颜色：文字回到酒馆默认的引号颜色，避免原来的浅色字在去掉底色后看不见 */
  if(!color)css+=`${plain}{color:var(--SmartThemeQuoteColor,inherit)!important;-webkit-text-fill-color:currentColor!important;background-image:none!important;text-shadow:none!important}${plain} *{color:inherit!important;-webkit-text-fill-color:currentColor!important;text-shadow:none!important}`;
 }
 if(color)css+=quoteStyleCss(quoteColors(),keep);
 return css+qFontRules(q);
}
function applyQuoteTypography(){
 qFontInstallCss();
 const q=chatData().quote||{};if(q.fontEnabled&&q.fontFamily)loadFontRuntime(q.fontFamily);let st=$('#iwas-quote-style');if(!st){st=document.createElement('style');st.id='iwas-quote-style';document.head.append(st);}
 if(st){const next=quoteSheet(q);if(st.textContent!==next)st.textContent=next;}
 updateQFontPreview();
}
function updateQFontPreview(){
 const q=chatData().quote||{},p=$('#iw-qfont-preview');if(!p)return;
 p.style.fontFamily=q.fontEnabled&&q.fontFamily?`"${qFontName(q.fontFamily)}",sans-serif`:'inherit';
 p.style.fontSize=q.fontEnabled?(q.fontSize||15)+'px':'inherit';p.style.fontWeight=q.fontEnabled?(q.fontWeight||600):'inherit';
 p.style.letterSpacing=q.fontEnabled?(q.letterSpacing??0)+'px':'normal';p.style.lineHeight=q.fontEnabled?(q.lineHeight||1.5):'inherit';p.style.color='var(--ink)';
}
function renderQFont(){
 const q=chatData().quote||{},lib=qFontLibrary(),sel=$('#iw-qfont-family');if(!sel)return;
 const names=[...new Set([...fontNames(),...(q.fontFamily?[q.fontFamily]:[])])];
 sel.innerHTML='<option value="">跟随正文 / 酒馆默认字体</option>'+names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
 sel.value=q.fontFamily||'';
 const defs=[['fontSize','字号',10,32,.5,15,'px'],['fontWeight','粗细',100,900,100,600,''],['letterSpacing','字距',-2,10,.1,0,'px'],['lineHeight','行距',1,3,.05,1.5,'倍']];
 $('#iw-qfont-sliders').innerHTML=`${defs.map(([key,label,min,max,step,def,unit])=>`<div class="iw-font-slider"><div class="iw-font-slider-title">${label}<b data-qfont-value="${key}">${q[key]??('默认 '+def)}${q[key]===null||q[key]===undefined?'':unit}</b></div><div class="iw-font-range"><button type="button" class="iw-step" data-step="-1" aria-label="减少">−</button><input type="range" data-qfont-range="${key}" min="${min}" max="${max}" step="${step}" value="${q[key]??def}"><button type="button" class="iw-step" data-step="1" aria-label="增加">+</button><button type="button" data-qfont-default="${key}">默认</button></div></div>`).join('')}`;
 const sw=$('#iw-qfont-enabled');if(sw){sw.classList.toggle('on',!!q.fontEnabled);sw.setAttribute('aria-checked',String(!!q.fontEnabled));}
 updateQFontPreview();
}
function saveQFontFromUI(){
 const q=chatData().quote,sel=$('#iw-qfont-family');q.fontFamily=sel?.value||'';
 ['fontSize','fontWeight','letterSpacing','lineHeight'].forEach(k=>{const el=$(`[data-qfont-range="${k}"]`);if(el)q[k]=Number(el.value);});
 saveChat();applyQuoteTypography();window.toastr?.success?.('引用字体样式已应用','iwas');
}

const qCols=()=>$$('#iw-colors input[type=color]');
function quoteUI(){return{enabled:!!$('#iw-quote-on')?.classList.contains('on'),mode:$('#iw-quote-mode').value,colors:qCols().map(x=>x.value),keepDeco:!!$('#iw-quote-keep')?.classList.contains('on')};}
function qProfiles(){const s=settings();if(!Array.isArray(s.quoteProfiles))s.quoteProfiles=[];return s.quoteProfiles;}
function renderQuoteProfiles(){const box=$('#iw-quote-profiles');if(!box)return;const list=qProfiles(),q=chatData().quote||{};const nOf=m=>m==='single'?1:m==='two'?2:3;
 box.innerHTML=list.length?list.map((p,i)=>{const c=p.colors.slice(0,nOf(p.mode));const bg=c.length>1?`linear-gradient(90deg,${c.join(',')})`:c[0];const on=q.mode===p.mode&&(q.keepDeco!==false)===(p.keepDeco!==false)&&JSON.stringify((q.colors||[]).slice(0,nOf(q.mode)))===JSON.stringify(c);
  return `<div class="iw-qp${on?' on':''}"><button class="iw-qp-main" data-qp="use:${i}"><i style="background:${esc(bg)}"></i><b>${esc(p.name)}</b></button><button class="iw-qp-x" data-qp="del:${i}" aria-label="删除">×</button></div>`;}).join(''):'<p class="iw-hint" style="margin:4px 2px">还没有存档，调好颜色后点「保存当前」。</p>';}
let fontTab='body';
function setFontTab(n){fontTab=n;$$('[data-ftab]').forEach(b=>b.classList.toggle('active',b.dataset.ftab===n));$$('[data-fpanel]').forEach(p=>p.hidden=p.dataset.fpanel!==n);}
function renderQuote(){setFontTab(fontTab);renderBodyFont();renderQFont();if(!fontReadyDone)fontReady.then(()=>{renderBodyFont();renderQFont();});fontPreload();const q=chatData().quote;$('#iw-quote-mode').value=q.mode;const en=$('#iw-quote-on');if(en){const on=q.enabled!==false;en.classList.toggle('on',on);en.setAttribute('aria-checked',on);}const kp=$('#iw-quote-keep');if(kp){const on=q.keepDeco!==false;kp.classList.toggle('on',on);kp.setAttribute('aria-checked',on);}
 $('#iw-colors').innerHTML=[0,1,2].map(i=>`<div class="iw-color" data-color-index="${i}"><span>颜色 ${i+1}</span><input type="color" value="${esc(q.colors[i]||'#aaaaaa')}"><input type="text" class="iw-hex" data-hex="${i}" maxlength="7" placeholder="#000000" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="颜色 ${i+1} 代码">${i?`<div class="iw-adj"><small>色相</small><input type="range" data-adj="${i}:h" min="-60" max="60" value="0"><small>明度</small><input type="range" data-adj="${i}:l" min="-30" max="30" value="0"></div>`:''}</div>`).join('');$$('#iw-colors .iw-hex').forEach((el,i)=>el.onblur=()=>{el.value=qCols()[i].value;});previewQuote();renderQuoteProfiles();$('[data-adj-toggle]')?.classList.toggle('open',$('#iw-colors').classList.contains('adj-open'));}
function previewQuote(){const q=chatData().quote;const mode=$('#iw-quote-mode')?.value||q.mode;const vals=qCols().map(x=>x.value);$$('#iw-colors .iw-hex').forEach((el,i)=>{if(el!==document.activeElement)el.value=vals[i];});const c=vals.slice(0,mode==='single'?1:mode==='two'?2:3);const p=$('.iw-quote-preview');if(p)p.style.backgroundImage=`linear-gradient(90deg,${(c.length<2?[c[0],c[0]]:c).join(',')})`;if(p)p.style.webkitBackgroundClip='text';if(p)p.style.color='transparent';}
function applyQuote(){const d=chatData();d.quote.mode=$('#iw-quote-mode').value;const u=quoteUI();d.quote.colors=u.colors;d.quote.keepDeco=u.keepDeco;saveChat();applyQuoteToMessages();renderQuoteProfiles();window.toastr?.success?.('字体颜色已应用','iwas');}
function quoteColors(){const q=chatData().quote||{};const colors=(Array.isArray(q.colors)&&q.colors.length?q.colors:['#d58ca7']).filter(Boolean);return colors.slice(0,q.mode==='single'?1:q.mode==='two'?2:3);}
/* 颜色用一张带 !important 的样式表下发：酒馆自带的 <q> 引号和我们包出来的 .iw-quoted 都吃得到，改色立即全局生效 */
function quoteStyleCss(c,keep){
 const base='#chat .mes_text';
 /* 开：只给 q 里面包的 .iw-qi 和我们自己包的 .iw-quoted 上色，q 本身的美化原样保留；关：直接给 q 上色并清掉它的美化 */
 const targets=keep?[`${base} q .iw-qi`,`${base} .iw-quoted`]:[`${base} q`,`${base} .iw-quoted`];
 const sel=targets.join(','),kid=targets.map(x=>x+' *').join(',');
 if(c.length<2){const k=c[0];return `${sel}{color:${k}!important;-webkit-text-fill-color:${k}!important;background:none!important;-webkit-background-clip:border-box!important;background-clip:border-box!important}${kid}{color:inherit!important;-webkit-text-fill-color:inherit!important}`;}
 return `${sel}{background-image:linear-gradient(90deg,${c.join(',')})!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}${kid}{color:inherit!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}`;}
function applyQuoteToMessages(){
 qFontInstallCss();
 let st=$('#iwas-quote-style');if(!st){st=document.createElement('style');st.id='iwas-quote-style';document.head.append(st);}
 const qd=chatData().quote||{},keep=qd.keepDeco!==false;if(qd.fontEnabled&&qd.fontFamily)loadFontRuntime(qd.fontFamily);const css=quoteSheet(qd);if(st.textContent!==css)st.textContent=css;
 if(qd.enabled===false&&!qd.fontEnabled)return;
 const chat=$('#chat');if(!chat)return;
 // 酒馆已经把 "..." 包成 <q> 的，交给样式表；这里只补包没被酒馆处理的 “” 「」『』
 $$('.mes',chat).slice(-80).forEach(message=>{
  const root=$('.mes_text',message);if(!root)return;
  if(keep)$$('q',root).forEach(q=>{if(q.firstElementChild?.classList.contains('iw-qi')&&q.children.length===1)return;const w=document.createElement('span');w.className='iw-qi';while(q.firstChild)w.append(q.firstChild);q.append(w);});
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode()){const n=walker.currentNode;if(n.parentElement?.closest('.iw-quoted,q,code,pre,script,style,textarea'))continue;if(/[“「『\"][^”」』\"]+[”」』\"]/.test(n.nodeValue||''))nodes.push(n);}
  nodes.forEach(node=>{
   const raw=node.nodeValue||'';const re=/([“「『\"])([^”」』\"]+)([”」』\"])/g;
   if(!re.test(raw))return;re.lastIndex=0;
   const frag=document.createDocumentFragment();let last=0,match;
   while((match=re.exec(raw))){frag.append(document.createTextNode(raw.slice(last,match.index)));const span=document.createElement('span');span.className='iw-quoted';span.textContent=match[0];frag.append(span);last=re.lastIndex;}
   frag.append(document.createTextNode(raw.slice(last)));node.parentNode?.replaceChild(frag,node);
  });
 });
}
function isUserMes(m){
 // 酒馆的 is_user 是元素属性（is_user="true"），不是 class，也不是 data-*
 const attr=m.getAttribute('is_user');if(attr==='true')return true;if(attr==='false')return false;
 const msg=currentChat()[Number(m.getAttribute('mesid'))];if(msg&&typeof msg.is_user==='boolean')return msg.is_user;
 return m.classList.contains('is_user')||m.dataset.isUser==='true';}
const avPre={};
function curAvatarProfile(){return avCur();}
/* 只动头像图片本身，头像框、遮罩等外层美化不碰 */
const AV_DEF={x:50,y:50,zoom:100,size:100};
let avAdjSide='';
const AV_PROPS=['object-fit','object-position','object-view-box','scale'];
const avViewBox=()=>!!window.CSS?.supports?.('object-view-box','inset(1%)');
function avAdj(p,side){return {...AV_DEF,...(p?.adj?.[side]||{})};}
function avStyle(img,a){
 const on=Object.keys(AV_DEF).some(k=>Number(a[k])!==AV_DEF[k]);
 if(!on){if(img.dataset.iwAdj){const old=JSON.parse(img.dataset.iwAdj);AV_PROPS.forEach(k=>{if(old[k])img.style.setProperty(k,old[k][0],old[k][1]);else img.style.removeProperty(k);});delete img.dataset.iwAdj;}return;}
 if(!img.dataset.iwAdj){const old={};AV_PROPS.forEach(k=>{const v=img.style.getPropertyValue(k);if(v)old[k]=[v,img.style.getPropertyPriority(k)];});img.dataset.iwAdj=JSON.stringify(old);}
 const set=(k,v)=>img.style.setProperty(k,v,'important');
 const cut=1-100/Math.max(100,Number(a.zoom)),x=Number(a.x)/100,y=Number(a.y)/100,pc=v=>(v*100).toFixed(2)+'%';
 set('object-fit','cover');set('object-position',`${a.x}% ${a.y}%`);
 set('object-view-box',`inset(${pc(cut*y)} ${pc(cut*(1-x))} ${pc(cut*(1-y))} ${pc(cut*x)})`);
 set('scale',String(Number(a.size)/100));}
function fixMes(m,p){
 /* 被楼层隐藏的消息也带 is_system，照样换头像；只跳过酒馆自己的系统消息 */
 if(m.getAttribute('is_system')==='true'){const msg=currentChat()[Number(m.getAttribute('mesid'))];if(!msg||msg.extra?.type)return;}
 const side=isUserMes(m)?'user':'char',src=avSrc(p[side]);
 const img=$('.mesAvatarWrapper .avatar img, .avatar img, img.mesAvatar',m);if(!img)return;
 const now=img.getAttribute('src');if(now!==img.dataset.iwSet)img.dataset.iwSrc=now||'';
 const want=src||img.dataset.iwSrc;if(want&&now!==want){img.setAttribute('src',want);img.removeAttribute('srcset');}
 if(src)img.dataset.iwSet=src;else delete img.dataset.iwSet;
 avStyle(img,avAdj(p,side));}
/* 头像图片缓存：服务器里的头像只下载一次，之后直接用本地副本；失败自动重试。
   文件名由图片内容算出，同名即同图，可以一直缓存 */
const avBlob=new Map(),avPending=new Map(),avFail=new Map(),avQueue=[];let avRunning=0;
const AV_STORE='iwas-avatars-v1';
const avLocal=u=>/^\/user\/files\//i.test(u||'');
const avSrc=u=>avBlob.get(u)||u;
function avSlot(){return new Promise(res=>{if(avRunning<3){avRunning++;res();}else avQueue.push(res);});}
function avDone(){const next=avQueue.shift();if(next)next();else avRunning--;}
async function avFetch(u){
 let store=null;try{store=await window.caches?.open(AV_STORE);const hit=await store?.match(u);if(hit){const b=await hit.blob();if(b.size)return b;}}catch(e){}
 for(let n=0;n<3;n++){
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),15000);
  try{const r=await fetch(u,{signal:ac.signal});
   if(r.ok){const copy=r.clone(),b=await r.blob();if(b.size&&/^image\//i.test(b.type)){try{await store?.put(u,copy);}catch(e){}return b;}}
  }catch(e){}finally{clearTimeout(to);}
  if(n<2)await new Promise(r=>setTimeout(r,800*(n+1)));}
 return null;}
/* 返回可直接显示的地址；加载不出来返回 null。force：用户正在看，忽略刚失败过的冷却时间 */
function avLoad(u,force){
 if(!avLocal(u))return Promise.resolve(u||null);
 if(avBlob.has(u))return Promise.resolve(avBlob.get(u));
 if(avPending.has(u))return avPending.get(u);
 if(!force&&Date.now()-(avFail.get(u)||0)<15000)return Promise.resolve(null);
 const job=(async()=>{await avSlot();
  try{const b=await avFetch(u);if(!b){avFail.set(u,Date.now());return null;}
   if(!avBlob.has(u))avBlob.set(u,URL.createObjectURL(b));avFail.delete(u);return avBlob.get(u);
  }finally{avDone();avPending.delete(u);}})();
 avPending.set(u,job);return job;}
function preloadAvatars(p){[p.char,p.user].forEach(u=>{if(avLocal(u)&&!avBlob.has(u)&&!avPending.has(u))avLoad(u).then(ok=>{if(ok)applyAvatars();});});}
/* 把面板里带 data-av-u 的元素填上图片：缓存里有就立刻显示，没有就等加载完 */
function avHydrate(wrap){$$('[data-av-u]',wrap).forEach(el=>{const u=el.dataset.avU,isImg=el.tagName==='IMG';
 const show=src=>{if(isImg)el.src=src;else el.style.backgroundImage=`url("${src}")`;};
 if(!avLocal(u)){if(safeUrl(u))show(u);return;}
 if(avBlob.has(u)){show(avBlob.get(u));return;}
 /* 先直接显示，不用排队等缓存；缓存好了再换成本地副本 */
 let dead=false;const fail=()=>{if(dead&&isImg&&el.isConnected)el.replaceWith(Object.assign(document.createElement('small'),{textContent:'没加载出来'}));};
 if(isImg)el.onerror=()=>{avLoad(u,true).then(src=>{if(src)show(src);else{dead=true;fail();}});};
 show(u);
 avLoad(u,true).then(src=>{if(src&&el.isConnected)show(src);});});}
function applyAvatars(){const p=curAvatarProfile(),chat=$('#chat');if(!chat)return;preloadAvatars(p);$$('.mes',chat).forEach(m=>fixMes(m,p));}
/* 新消息一插入就在同一个微任务里换头像（早于浏览器绘制），不再先闪一下原头像 */
let avObs=null;
function watchAvatars(){const chat=$('#chat');if(!chat)return;avObs?.disconnect();
 avObs=new MutationObserver(recs=>{let p=null;const seen=new Set();
  for(const r of recs){const nodes=r.type==='attributes'?[r.target]:Array.from(r.addedNodes);
   for(const n of nodes){if(n.nodeType!==1)continue;const own=n.closest?.('.mes');const list=own?[own]:$$('.mes',n);
    for(const m of list){if(seen.has(m))continue;seen.add(m);p ||= curAvatarProfile();fixMes(m,p);}}}});
 avObs.observe(chat,{childList:true,subtree:true,attributes:true,attributeFilter:['src','is_user','mesid']});}
function renderAvatars(){const wrap=$('#iw-avatar-profiles');if(!wrap)return;const lib=avLib(),cur=avView(),idx=lib.indexOf(cur),thumbX=$('.iw-thumbs',wrap)?.scrollLeft||0;/* 重画后停在原来的位置 */
 wrap.innerHTML=`<div class="iw-post"><div class="iw-post-head"><span class="iw-post-av" data-av-u="${esc(cur.char)}"></span><span><b>${esc(cur.name||'存档')}</b><small>${cur===avCur()?'当前聊天在用':'预览中，点应用才会换'} · ${idx+1}/${lib.length}</small></span></div><div class="iw-avatar-edit"><button class="iw-avatar-slot" data-avatar-slot="char"><span class="iw-slot-img">${cur.char?`<img data-side="char" data-av-u="${esc(cur.char)}" alt="">`:icon('image')}</span><b>角色头像</b><small>点击从相册导入</small></button><button class="iw-avatar-slot" data-avatar-slot="user"><span class="iw-slot-img">${cur.user?`<img data-side="user" data-av-u="${esc(cur.user)}" alt="">`:icon('image')}</span><b>我的头像</b><small>点击从相册导入</small></button></div>${avAdjPanel(cur)}<div class="iw-thumbs">${lib.map((p,i)=>`<button class="iw-thumb${i===idx?' active':''}" data-profile="${p.id}" title="${esc(p.name)}" data-av-u="${esc(p.char||p.user)}">${p.char||p.user?'':esc((p.name||'?').slice(0,1))}</button>`).join('')}</div></div><button class="iw-primary" data-avatar-action="apply">应用到当前聊天</button>${cur.id==='orig'?'<button class="iw-danger" data-avatar-action="clear-orig">清除头像</button>':''}<button class="iw-danger" data-avatar-action="delete">删除当前存档</button>`;{const t=$('.iw-thumbs',wrap);if(t)t.scrollLeft=thumbX;}$$('.iw-slot-img img',wrap).forEach(img=>avStyle(img,avAdj(cur,img.dataset.side)));avHydrate(wrap);}
function avAdjPanel(cur){if(cur.id==='orig')return '';const a=avAdj(cur,avAdjSide);const rows=!avAdjSide?[]:[['x','左右位置',0,100],['y','上下位置',0,100],['zoom','图片放大',100,300],['size','头像显示大小',50,200]].filter(r=>avViewBox()||r[0]!=='zoom');
 return `<div class="iw-av-adj"><div class="iw-seg"><button data-adj-side="char" class="${avAdjSide==='char'?'active':''}">调角色头像</button><button data-adj-side="user" class="${avAdjSide==='user'?'active':''}">调我的头像</button></div>${rows.map(([k,label,min,max])=>`<div class="iw-font-slider"><div class="iw-font-slider-title">${label}<b data-av-value="${k}">${a[k]}%</b></div><div class="iw-font-range"><button type="button" class="iw-step" data-step="-1" aria-label="减少">−</button><input type="range" data-av-adj="${k}" min="${min}" max="${max}" step="1" value="${a[k]}"><button type="button" class="iw-step" data-step="1" aria-label="增加">+</button></div></div>`).join('')}${avAdjSide?'<button class="iw-slot-btn" data-avatar-action="adj-reset">恢复默认</button>':''}</div>`;}
/* ===== 一键美化：多选图片 → 自动放进卡片 + 按图片配色 ===== */
let beautyBusy=false;
function beautyHSL(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,sat=0;
 if(d){sat=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}return[h,sat,l];}
function beautyHex(h,sat,l){h=(h%360+360)%360;const a=sat*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');};return'#'+f(0)+f(8)+f(4);}
/* 直接从图片里取实际颜色：浅色部分、深色部分、最主要的彩色 */
function beautyTones(datas){const sum=()=>({w:0,c:[0,0,0]}),put=(o,c,w)=>{o.w+=w;for(let i=0;i<3;i++)o.c[i]+=c[i]*w;};
 const light=sum(),dark=sum(),bins=Array.from({length:12},sum);let total=0,colored=0;
 return Promise.all(datas.map(u=>new Promise(res=>{const im=new Image();if(/^https?:/i.test(u))im.crossOrigin='anonymous';im.onerror=res;im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,32,32);const d=g.getImageData(0,0,32,32).data;
  for(let i=0;i<d.length;i+=4){const px=[d[i],d[i+1],d[i+2]],[h,sat,l]=beautyHSL(...px),chroma=sat*(1-Math.abs(2*l-1));total++;
   if(l>.68)put(light,px,1);else if(l<.3)put(dark,px,1);
   if(chroma>=.06&&l>.12&&l<.93){colored++;put(bins[Math.floor(h/30)%12],px,Math.min(chroma,.5));}}}catch(e){}res();};im.src=u;}))).then(()=>{
  const avg=(o,f)=>o.w?o.c.map(v=>v/o.w):f;const top=bins.reduce((a,b)=>b.w>a.w?b:a);
  /* 把相邻色相一起算进主色，避免刚好卡在分界上 */
  const i=bins.indexOf(top),main=sum();[11,0,1].forEach(k=>{const b=bins[(i+k)%12];if(b.w)put(main,avg(b),b.w);});
  if(!total)return null;
  const lt=avg(light,[244,244,244]),dk=avg(dark,[34,32,34]);
  return{light:lt,dark:dk,accent:total&&colored/total>.015?avg(main,dk):dk};});}
/* 两种颜色按比例混合；k 是第二种颜色占的比例 */
const beautyMix=(a,b,k)=>a.map((v,i)=>v*(1-k)+b[i]*k);
const beautyRgb=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
function beautyRatio(a,b){const L=c=>{const[r,g,bl]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*r+.7152*g+.0722*bl;};const x=L(a),y=L(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
/* 文字看不清时自动加深 / 提亮 */
function beautyFit(c,bg,min){const to=beautyRatio(bg,[0,0,0])>beautyRatio(bg,[255,255,255])?[0,0,0]:[255,255,255];for(let k=0;k<=1;k+=.05){const m=beautyMix(c,to,k);if(beautyRatio(m,bg)>=min)return m;}return to;}
function beautySchemes(t){const W=[255,255,255],K=[0,0,0],mix=beautyMix,[,sat,l]=beautyHSL(...t.accent);
 /* 图片主色本身很浅很柔（粉、蓝等）时，底色跟着主色走；主色很深（酒红等）时，底色保持图片里的浅色 */
 const soft=sat>0&&l>.45,base=soft?mix(t.accent,W,.55):t.light;
 const make=(name,bg,card,fill,line,accent)=>{const ink=beautyFit(accent,fill,7),mute=beautyFit(mix(ink,bg,.35),fill,3.8);
  return{name,p:{bg:beautyRgb(bg),card:beautyRgb(card),soft:beautyRgb(fill),ink:beautyRgb(ink),mute:beautyRgb(mute),line:beautyRgb(line)}};};
 const ink=mix(t.accent,t.dark,.45),tint=(k)=>mix(base,t.accent,soft?k:k*.45);
 const night=mix(t.dark,K,.45),lightInk=mix(t.accent,W,.82);
 return[
  make('贴近图片',mix(base,W,.6),mix(base,W,.88),tint(.14),tint(.24),ink),
  make('更浅',mix(base,W,.85),W,mix(tint(.1),W,.45),mix(tint(.2),W,.3),ink),
  make('颜色更浓',mix(tint(.18),W,.25),mix(base,W,.75),tint(.34),tint(.46),mix(ink,K,.2)),
  make('黑白为主',[247,247,247],W,[235,234,235],[220,219,220],mix(t.dark,K,.2)),
  make('深色',night,mix(night,t.accent,.1),mix(night,t.accent,.2),mix(night,t.accent,.3),lightInk)];}
function beautyColorSet(t,i){const list=beautySchemes(t),p=list[i%list.length].p;return{light:{...p},dark:{...(settings().theme==='dark'?p:list[4].p)}};}
function beautyPlace(urls){const s=settings();let k=0;const nx=()=>urls[k++%urls.length];
 s.layout.forEach(b=>{
  if(b.type==='music'){b.imgs=[nx(),nx(),nx()];b.customFirst=true;}
  else if(b.type==='gallery'||b.type==='carousel')b.imgs=Array.from({length:(b.imgs||[]).length||3},nx);
  else if(['avatars','quote','image'].includes(b.type)||(b.type==='text'&&b.img))b.img=nx();});
 s.layout.forEach(b=>{if(b.type==='music')b.btnImgs={prev:nx(),play:nx(),pause:nx(),next:nx()};});}
function beautyShow(){save();applyUiColors();applyTheme();lsRenderHome();renderUiColor();renderBeauty();}
async function beautyRun(files){files=Array.from(files||[]).filter(f=>/^image\//.test(f.type)).slice(0,16);if(!files.length||beautyBusy)return;
 beautyBusy=true;renderBeauty();
 try{const datas=[];for(const f of files){try{datas.push(await imageToData(f,720));}catch(e){}}
  if(!datas.length)throw new Error('图片读取失败');
  const tones=await beautyTones(datas),urls=[];if(!tones)throw new Error('取色失败');for(const d of datas)urls.push(await avatarUpload(d)||d);
  const s=settings();s.beautyUndo={imgs:structuredClone(snapImgs()),first:s.layout.find(b=>b.type==='music')?.customFirst,uiColor:ucSnap(),skin:s.skin||'',skinBackup:structuredClone(s.skinBackup||null)};
  s.beauty={urls,tones,key:'',n:0,c:0,v:4};s.skin='';s.skinBackup=null;beautyPlace(urls);
  if(s.theme==='dark')s.skinBackup=structuredClone(snapImgs());/* 深色模式下启动时不要换回自带图 */
  s.uiColor=beautyColorSet(tones,0);s.beauty.key=beautyKey(beautyUrls());lookStore();beautyShow();window.toastr?.success?.(`已用 ${urls.length} 张图美化好了`,'iwas');
 }catch(e){console.warn('[iwas] beauty',e);window.toastr?.error?.('美化失败，请换几张图再试','iwas');}
 finally{beautyBusy=false;renderBeauty();}}
/* 当前页面上正在用的图片（切换布局存档后就是那套存档的图） */
function beautyUrls(){const set=new Set();settings().layout.forEach(b=>[...(b.imgs||[]),b.img,...Object.values(b.btnImgs||{})].forEach(u=>{if(safeUrl(u))set.add(u);}));return [...set];}
const beautyKey=urls=>fontHash([...urls].sort().join('|'));
async function beautyRecolor(){const s=settings(),urls=beautyUrls();if(beautyBusy)return;if(!urls.length){window.toastr?.info?.('当前页面还没有图片','iwas');return;}beautyBusy=true;
 try{const key=beautyKey(urls);let b=s.beauty;
  if(b?.v!==4||b.key!==key){const tones=await beautyTones(urls.map(avSrc));if(!tones){window.toastr?.error?.('这些图片读不到颜色（网络链接的图可能不允许读取）','iwas');return;}b=s.beauty={urls,tones,key,n:0,c:-1,v:4};}
  b.c=((b.c??-1)+1)%beautySchemes(b.tones).length;
  if(s.skin){s.skin='';s.skinBackup=null;lookStore();applyTheme();}
  s.uiColor=beautyColorSet(b.tones,b.c);save();
  const side=$('#'+SIDE);side?.classList.add('iw-no-anim');applyUiColors();void side?.offsetHeight;
  requestAnimationFrame(()=>requestAnimationFrame(()=>side?.classList.remove('iw-no-anim')));
  setTimeout(()=>{const pn=$('#iw-uc-panel');if(pn)pn.innerHTML=ucPanelHTML();},250);
 }catch(e){console.warn('[iwas] beauty color',e);}finally{beautyBusy=false;renderBeauty();}}
/* 换图片位置，颜色不变 */
function beautyShuffle(){if(beautyBusy||!beautyUrls().length)return;beautyBusy=true;renderBeauty();
 /* 先让“正在处理”显示出来再换，连点也只执行一次 */
 setTimeout(()=>{try{beautyShuffleNow();}catch(e){console.warn('[iwas] beauty shuffle',e);}finally{beautyBusy=false;renderBeauty();}},60);}
function beautyShuffleNow(){const s=settings(),u=beautyUrls(),r=1%u.length;
 beautyPlace([...u.slice(r),...u.slice(0,r)]);if(s.beauty)s.beauty.key=beautyKey(beautyUrls());
 if(s.skinBackup)s.skinBackup=structuredClone(snapImgs());
 beautyShow();}
function beautyUndo(){const s=settings(),o=s.beautyUndo;if(!o)return;
 s.layout.forEach(b=>{const v=o.imgs[b.id];if(!v)return;if(v.img!==undefined)b.img=v.img;if(v.imgs)b.imgs=[...v.imgs];if(v.btnImgs)b.btnImgs={...v.btnImgs};else delete b.btnImgs;if(b.type==='music'){if(o.first===undefined)delete b.customFirst;else b.customFirst=o.first;}});
 s.uiColor=o.uiColor;s.skin=o.skin;s.skinBackup=o.skinBackup;delete s.beautyUndo;delete s.beauty;lookStore();beautyShow();}
function beautyLabel(){const b=settings().beauty;if(b?.v!==4||b.key!==beautyKey(beautyUrls()))return'';const list=beautySchemes(b.tones),i=(b.c||0)%list.length;return ` · ${list[i].name} ${i+1}/${list.length}`;}
function renderBeauty(){const box=$('#iw-beauty');if(!box)return;const s=settings();
 box.innerHTML=`<div class="iw-label-s" style="margin-top:6px">AUTO · 一键美化</div><button class="iw-primary" data-beauty="pick"${beautyBusy?' disabled':''}>${beautyBusy?'正在处理…':'选择多张图片'}</button>${!beautyBusy?'<button class="iw-slot-btn" data-beauty="shuffle">换图片位置</button><button class="iw-slot-btn" data-beauty="color">换个配色'+beautyLabel()+'</button>':''}${s.beautyUndo&&!beautyBusy?'<button class="iw-slot-btn" data-beauty="undo">撤回美化</button>':''}<p class="iw-hint">图片会自动放进首页的卡片和播放按钮，并按图片颜色配好浅色、深色两套。建议选 6 张以上，会覆盖当前配色。</p>`;}
function renderCss(){renderBeauty();const d=settings();$('#iw-css-editor').value=d.customCss||'';const sel=$('#iw-css-select');sel.innerHTML=(d.cssProfiles||[]).map((p,i)=>`<option value="${i}">${esc(p.name||'样式 '+(i+1))}</option>`).join('');if(sel.options.length)sel.value=String(d.activeCss||0);renderUiColor();}
function applyCss(css){let style=$('#iwas-user-css');if(!style){style=document.createElement('style');style.id='iwas-user-css';document.head.append(style);}style.textContent=String(css||'');}
/* ---------- 界面 CSS · 可视化配色（v0.6.7） ---------- */
const UC_BASE=[['bg','页面底色（面板、头部、底部栏）'],['card','卡片底色（功能框、输入框、当前角色条）'],['soft','浅灰块（搜索框、圆钮、胶囊条）'],['ink','主文字 / 黑色按钮 / 选中描边'],['mute','次要文字、图标、占位符'],['line','细线、边框、未播放进度']];
const UC_REGS=[['base','基础色'],['dock','顶部栏'],['head','头部与面板'],['music','音乐播放器'],['switcher','角色与聊天列表'],['cards','卡片文字'],['btn','按钮与输入框'],['module','设置功能框'],['foot','底部栏'],['drawer','聊天记录抽屉'],['misc','开关·分段·强调']];
const UC_INPUTS=['.iw-row input','.iw-row select','.iw-field select','.iw-panel textarea','.iw-panel input:not([type=range]):not([type=color]):not([type=checkbox])','#iw-css-editor','#iw-widget-text','#iw-widget-css'];
const UC_BOTH=(a,p)=>[[a,p],['M '+a,p]];
/* 每项：[id, 名称, 默认色(基础色名或#色值), 规则[[选择器, 属性, 值模板?]]]；选择器：无前缀=侧边栏内，M =聊天记录抽屉内，#开头=原样 */
const UC_ITEMS={
 dock:[
  ['dock-bg','顶部栏底色','card',[['#iwas-top-dock','background-color'],['.iw-edd','background-color']]],
  ['dock-line','顶部栏下边细线','line',[['#iwas-top-dock','border-bottom-color'],['.iw-edd','border-color']]],
  ['dock-btn','左右圆钮底色','soft',[['#iwas-top-dock .iw-tool','background-color'],['.iw-edd-t','background-color']]],
  ['dock-ic','左右圆钮图标','mute',[['#iwas-top-dock .iw-tool','color'],['.iw-edd-t','color']]],
  ['search-bg','搜索框底色','soft',[['#iwas-top-dock .iw-search','background-color'],['.iw-edd-s','background-color']]],
  ['search-ph','搜索框占位文字 / 放大镜','mute',[['#iwas-top-dock .iw-search','color'],['#iwas-top-dock #iw-search-input::placeholder','color'],['.iw-edd-s','color']]],
  ['search-tx','搜索框输入的文字','ink',[['#iwas-top-dock #iw-search-input','color']]],
  ['result-bg','搜索结果下拉框底色','card',[['#iw-search-results','background-color']]],
  ['result-tx','搜索结果文字','ink',[['#iw-search-results button','color']]]],
 head:[
  ['side-bg','侧边栏 / 抽屉整体背景','bg',[['#iwas-sidebar','background-color'],['#iwas-manager','background-color']]],
  ['side-line','面板外边框','line',[['#iwas-sidebar','border-color'],['#iwas-manager','border-color']]],
  ['head-bg','头部背景','bg',[['.iw-head','background-color'],['M .iw-manager-head','background-color']]],
  ['head-title','头部标题','ink',[['.iw-brand-copy b','color'],['M .iw-manager-head b','color']]],
  ['head-sub','头部小字','mute',[['.iw-brand-copy small','color'],['M .iw-manager-head small','color']]],
  ['head-ava','头像外框','line',[['.iw-brand-avatar','border-color']]],
  ['head-btn','收起 / 关闭钮底色','card',[['.iw-collapse','background-color'],['M .iw-manager-head button','background-color']]],
  ['head-btn-ic','收起 / 关闭钮图标','ink',[['.iw-collapse','color'],['M .iw-manager-head button','color']]]],
 music:[
  ['mu-title','歌名','ink',[['.iw-mu-title','color']]],
  ['mu-artist','歌手','mute',[['.iw-mu-artist','color']]],
  ['mu-search','搜索框底色','soft',[['.iw-mu-search','background-color']]],
  ['mu-search-tx','搜索框文字 / 图标','mute',[['.iw-mu-search','color'],['.iw-mu-search .ph','color']]],
  ['mu-bar-on','进度条：已播放','ink',[['.iw-mu-range','--uc-on']]],
  ['mu-bar-off','进度条：未播放','line',[['.iw-mu-range','--uc-off']]],
  ['mu-thumb','进度条圆点','card',[['.iw-mu-range','--uc-thumb']]],
  ['mu-time','进度条两边的时间','mute',[['.iw-mu-bar .t','color']]],
  ['mu-btn','上一首 / 播放 / 下一首 底色（没换图时）','soft',[['.iw-mu-sq.img','background-color']]],
  ['mu-chip-on','选中的音源标签底','ink',[['.iw-mu-chip.on','background-color'],['.iw-mu-chip.on','border-color']]],
  ['mu-chip-on-tx','选中的音源标签字','card',[['.iw-mu-chip.on','color']]],
  ['mu-chip','未选中的音源标签字','mute',[['.iw-mu-chip','color']]],
  ['mu-row-tx','歌曲名','ink',[['.iw-mu-row .tx b','color'],['.iw-mu-qmain .tx b','color']]],
  ['mu-row-sub','歌手 / 序号','mute',[['.iw-mu-row .tx small','color'],['.iw-mu-qmain .tx small','color'],['.iw-mu-qmain .no','color']]],
  ['mu-row-on','正在播放那一行的底','soft',[['.iw-mu-qrow.on','background-color']]],
  ['mu-ring','中间封面的边框','#ffffff',[['.iw-mu-card.c','border-color'],['.iw-mu-card.c','box-shadow','0 0 0 1px $,0 8px 22px #0000001a']]]],
 switcher:[
  ['pill-bg','头像条底色','soft',[['.iw-pill','background-color']]],
  ['pill-tx','头像条文字','ink',[['.iw-pill','color']]],
  ['pill-chip','头像条小数字底','card',[['.iw-pill em','background-color']]],
  ['pill-chip-tx','头像条小数字字','mute',[['.iw-pill em','color']]],
  ['person-tx','角色头像下的名字','ink',[['.iw-person','color']]],
  ['stack-bd','头像描边','card',[['.iw-stack img','border-color'],['.iw-person img','border-color']]],
  ['tl-line','聊天列表竖线','line',[['.iw-tl2:before','background-color'],['M .iw-tl2:before','background-color']]],
  ['tl-dot','聊天列表圆点（未选中）','mute',UC_BOTH('.iw-tl-row .iw-dot','background-color')],
  ['tl-dot-on','聊天列表圆点（当前）','ink',UC_BOTH('.iw-tl-row.on .iw-dot','background-color')],
  ['tl-name','聊天名','ink',[...UC_BOTH('.iw-tl-body b','color'),...UC_BOTH('.iw-tl-head h3','color')]],
  ['tl-sub','聊天小字 / 时间','mute',[...UC_BOTH('.iw-tl-body small','color'),...UC_BOTH('.iw-tl-time b','color'),...UC_BOTH('.iw-tl-time small','color')]],
  ['tag-bg','「当前」小标签底','ink',UC_BOTH('.iw-tag','background-color')],
  ['tag-tx','「当前」小标签字','card',UC_BOTH('.iw-tag','color')]],
 cards:[
  ['card-label','卡片英文小标签','mute',[['.iw-card-label','color'],['.iw-label-s','color']]],
  ['card-title','卡片标题','ink',[['.iw-card-title','color']]],
  ['card-text','卡片正文','mute',[['.iw-text-main p','color']]],
  ['widget-bg','小组件框底色','soft',[['.iw-widget-box','background-color']]],
  ['widget-tx','小组件文字','ink',[['.iw-widget-box','color']]]],
 btn:[
  ['btn-bg','主按钮底色','ink',UC_BOTH('.iw-primary','background-color')],
  ['btn-tx','主按钮文字','card',UC_BOTH('.iw-primary','color')],
  ['btn2-bg','次按钮底色','card',[['.iw-slot-btn','background-color'],['.iw-row button','background-color'],['.iw-add-row button','background-color'],['.iw-danger','background-color'],['M .iw-manager-body>button:not(.iw-primary)','background-color']]],
  ['btn2-tx','次按钮文字','ink',[['.iw-slot-btn','color'],['.iw-row button','color'],['.iw-add-row button','color'],['M .iw-manager-body>button:not(.iw-primary)','color']]],
  ['btn2-line','次按钮边框','line',[['.iw-slot-btn','border-color'],['.iw-danger','border-color'],['M .iw-manager-body>button:not(.iw-primary)','border-color']]],
  ['danger','删除类按钮文字','#b0606f',UC_BOTH('.iw-danger','color')],
  ['input-bg','输入框底色','card',UC_INPUTS.map(x=>[x,'background-color'])],
  ['input-tx','输入框文字','ink',UC_INPUTS.map(x=>[x,'color'])],
  ['input-line','输入框边框','line',UC_INPUTS.map(x=>[x,'border-color'])]],
 module:[
  ['mod-bg','功能框底色','card',[['.iw-module','background-color']]],
  ['mod-line','功能框边框','line',[['.iw-module','border-color']]],
  ['mod-title','功能框标题','ink',[['.iw-module b','color']]],
  ['mod-sub','功能框小字','mute',[['.iw-module small','color']]],
  ['mod-ic-bg','功能框图标底','soft',[['.iw-module-icon','background-color']]],
  ['mod-ic','功能框图标','ink',[['.iw-module-icon','color']]],
  ['mod-arrow','功能框右侧小箭头','mute',[['.iw-module>svg','color']]]],
 foot:[
  ['foot-bg','底部栏背景','bg',[['.iw-foot','background-color']]],
  ['now-bg','当前角色条底色','card',[['.iw-now','background-color']]],
  ['now-line','当前角色条边框','line',[['.iw-now','border-color']]],
  ['now-tx','当前角色名','ink',[['.iw-now b','color']]],
  ['now-sub','当前角色小字','mute',[['.iw-now small','color']]],
  ['gear-bg','设置齿轮底色','card',[['.iw-gear','background-color']]],
  ['gear-ic','设置齿轮图标','ink',[['.iw-gear','color']]],
  ['gear-line','设置齿轮边框','line',[['.iw-gear','border-color']]]],
 drawer:[
  ['stat-bg','统计条底色','card',UC_BOTH('.iw-stat','background-color')],
  ['stat-line','统计条边框','line',UC_BOTH('.iw-stat','border-color')],
  ['stat-tx','统计条文字','mute',UC_BOTH('.iw-stat','color')],
  ['stat-num','统计条数字','ink',UC_BOTH('.iw-stat b','color')]],
 misc:[
  ['accent','强调色（选中描边、开关打开、当前圆点）','ink',[['.iw-tgl.on','background-color'],['.iw-online i','background-color'],['.iw-person.on img','outline-color'],['.iw-wgp.on','border-color'],['.iw-qp.on','border-color'],['.iw-thumb.active','outline-color'],['.iw-block.selected','outline-color'],['.iw-edit-head.selected','outline-color'],['.iw-uc-reg.selected','outline-color'],['.iw-icon-pick button.on','background-color']]],
  ['tgl-off','开关关闭时的底色','line',[['.iw-tgl','background-color']]],
  ['tgl-knob','开关圆点','#ffffff',[['.iw-tgl i','background-color']]],
  ['seg-bg','分段控件底色','soft',[['.iw-seg','background-color'],['.iw-skins','background-color']]],
  ['seg-tx','分段控件未选中字','mute',[['.iw-seg button','color']]],
  ['seg-on','分段控件选中块底','card',[['.iw-seg button.active','background-color']]],
  ['seg-on-tx','分段控件选中字','ink',[['.iw-seg button.active','color']]],
  ['panel-bg','白色面板底色','card',[['.iw-panel','background-color'],['.iw-post','background-color']]],
  ['panel-line','白色面板边框','line',[['.iw-panel','border-color'],['.iw-post','border-color']]],
  ['hint','灰色说明文字','mute',[['.iw-hint','color']]],
  ['label','表单项名称','mute',[['.iw-label','color'],['.iw-field label','color']]]]
};
const UC_FLAT={};Object.entries(UC_ITEMS).forEach(([g,arr])=>arr.forEach(([id,name,d,rules])=>{UC_FLAT[id]={id,name,d,rules,g};}));
const UC_BASEIDS=UC_BASE.map(x=>x[0]);
let ucSel='base';
const ucMode=()=>document.body.classList.contains('iwas-dark')?'dark':'light';
function ucStore(mode){const s=settings();if(!s.uiColor||typeof s.uiColor!=='object')s.uiColor={};for(const m of ['light','dark'])if(!s.uiColor[m]||typeof s.uiColor[m]!=='object'||Array.isArray(s.uiColor[m]))s.uiColor[m]={};return s.uiColor[mode||ucMode()];}
function ucHex(c){c=String(c||'').trim();let m=c.match(/^#([0-9a-f]{3})$/i);if(m)return '#'+m[1].split('').map(x=>x+x).join('').toLowerCase();m=c.match(/^#([0-9a-f]{6})/i);if(m)return '#'+m[1].toLowerCase();m=c.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);if(m)return '#'+[m[1],m[2],m[3]].map(n=>Math.min(255,+n).toString(16).padStart(2,'0')).join('');return '#888888';}
function ucExpand(sel){if(sel[0]==='#')return[sel];if(sel.startsWith('M '))return['#'+MANAGER+' '+sel.slice(2)];return['#'+SIDE+' '+sel];}
function ucCss(){const s=settings();let out='';
 for(const mode of ['light','dark']){const st=(s.uiColor&&s.uiColor[mode])||{};const pre=mode==='dark'?'html body.iwas-dark ':'html body:not(.iwas-dark) ';
  for(const [id,v] of Object.entries(st)){if(!/^#[0-9a-f]{6}$/i.test(v))continue;
   if(UC_BASEIDS.includes(id)){out+=`${pre}:is(#iwas-top-dock,#iwas-sidebar,#iwas-manager,#iw-search-results){--${id}:${v}!important}\n`;continue;}
   const it=UC_FLAT[id];if(!it)continue;
   for(const [sel,prop,tpl] of it.rules){const val=tpl?tpl.replace('$',v):v;out+=ucExpand(sel).map(x=>pre+x).join(',')+`{${prop}:${val}!important}\n`;}}}
 return out;}
function applyUiColors(){let st=$('#iwas-ui-colors');if(!st){st=document.createElement('style');st.id='iwas-ui-colors';const u=$('#iwas-user-css');if(u)document.head.insertBefore(st,u);else document.head.append(st);}st.textContent=ucCss();}
function ucMocks(){const ph='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';return {
 dock:`<div class="iw-edd" style="--t:30px;height:38px"><span class="iw-edd-t">${icon('sparkle')}</span><span class="iw-edd-s">${icon('search')}<em>搜索正文聊天记录…</em></span><span class="iw-edd-t">${icon('chatheart')}</span></div>`,
 head:`<div class="iw-head"><div class="iw-brand-avatar"><span>＋</span></div><div class="iw-brand-copy"><b>顶部名片标题</b><small>SUB TITLE</small></div><div class="iw-collapse">${icon('chev')}</div></div>`,
 music:`<div class="iw-mu"><div class="iw-mu-search">${icon('search')}<span class="ph">搜索歌曲 / 歌手</span></div><div class="iw-uc-murow"><div class="iw-mu-card c" style="background-image:linear-gradient(135deg,#dcd8dd,#b6b0ba)"></div><div class="iw-mu-meta"><div class="iw-mu-title">歌曲名称</div><div class="iw-mu-artist">歌手 · 专辑</div></div></div><div class="iw-mu-bar"><span class="t">01:12</span><input type="range" class="iw-mu-range" min="0" max="1000" value="400" style="--p:40%" tabindex="-1"><span class="t dur">03:20</span></div><div class="iw-mu-ctrl"><span class="iw-mu-sq img"></span><span class="iw-mu-sq img main"></span><span class="iw-mu-sq img"></span></div><div class="iw-mu-srcs"><span class="iw-mu-chip on">网易云</span><span class="iw-mu-chip">QQ 音乐</span></div><div class="iw-mu-qrow on"><div class="iw-mu-qmain"><span class="no">01</span><span class="tx"><b>当前播放的歌</b><small>歌手</small></span></div></div></div>`,
 switcher:`<div class="iw-pill"><div class="iw-stack"><img src="${ph}" alt=""><img src="${ph}" alt=""><img src="${ph}" alt=""></div><em>12</em><span class="iw-online"><i></i>在线</span></div><div class="iw-recent" style="padding-bottom:4px"><div class="iw-person on"><img src="${ph}" alt=""><span>角色名</span></div><div class="iw-person"><img src="${ph}" alt=""><span>另一位</span></div></div><div class="iw-tl2"><div class="iw-tl-row on"><span class="iw-tl-time"><b>12:30</b><small>今天</small></span><span class="iw-dot"></span><span class="iw-tl-body"><b><span class="iw-tl-name">当前聊天</span><i class="iw-tag">当前</i></b><small>最近一条消息的摘要</small></span></div></div>`,
 cards:`<div class="iw-t-text"><div class="iw-card-label">01 · MONO</div><div class="iw-card-title">卡片标题</div><div class="iw-text-main"><p>卡片正文示例，淡淡的灰色文字。</p></div><div class="iw-widget-box">小组件内容</div></div>`,
 btn:`<div class="iw-row"><input value="输入框里的文字" readonly tabindex="-1"></div><div class="iw-primary">主按钮</div><div class="iw-slot-btn">次按钮</div><div class="iw-danger">删除按钮</div>`,
 module:`<div class="iw-module"><span class="iw-module-icon">${icon('layers')}</span><span><b>装饰与布局</b><small>完整预览 · 拖动卡片</small></span>${icon('chev')}</div>`,
 foot:`<div class="iw-foot"><div class="iw-now"><span><b>当前角色名</b><small>NOW CHATTING</small></span></div><div class="iw-gear">${icon('sliders')}</div></div>`,
 drawer:`<div class="iw-stat"><span>当前聊天消息</span><b>128</b></div>`,
 misc:`<div class="iw-field iw-switch-row" style="margin:4px 2px"><span><b class="iw-fl">开关示例</b><small>灰色说明文字</small></span><div class="iw-tgl on"><i></i></div></div><div class="iw-seg"><button class="active">浅色</button><button>深色</button></div><label class="iw-label" style="margin:10px 2px 0">表单项名称</label>`,
};}
function ucPreviewHTML(){const m=ucMocks();return Object.keys(m).map(r=>`<div class="iw-uc-reg${ucSel===r?' selected':''}" data-ucreg="${r}">${m[r]}</div>`).join('');}
function ucCloseHTML(){const m=ucMocks();const rs=ucSel==='base'?['dock','head','cards','btn']:[ucSel];return `<div class="iw-uc-close">${rs.map(r=>`<div class="iw-uc-reg">${m[r]}</div>`).join('')}</div>`;}
function ucPanelHTML(){const st=ucStore(),mode=ucMode();const cs=getComputedStyle($('#'+SIDE));
 const defOf=d=>d[0]==='#'?d:ucHex(cs.getPropertyValue('--'+d));
 const items=ucSel==='base'?UC_BASE.map(([id,name])=>({id,name,d:id})):(UC_ITEMS[ucSel]||[]).map(([id,name,d])=>({id,name,d}));
 const nm=(UC_REGS.find(r=>r[0]===ucSel)||[])[1]||'';
 return `<div class="iw-panel"><b>${nm}</b>${ucCloseHTML()}<p class="iw-hint" style="margin:6px 0 10px">正在调：<b>${mode==='dark'?'深色':'浅色'}模式</b>（浅色、深色各存一套；到「设置 → 外观」切换后再调另一套）。没动过的项跟着基础色走。</p><div class="iw-uc-list">${items.map(it=>{const has=/^#[0-9a-f]{6}$/i.test(st[it.id]||'');return `<div class="iw-uc-row"><span class="iw-uc-n">${it.name}</span><input type="color" data-uc="${it.id}" value="${has?st[it.id]:defOf(it.d)}"><button data-ucreset="${it.id}" class="${has?'':'dim'}">重置</button></div>`;}).join('')}</div><button class="iw-slot-btn" data-ucregreset>恢复「${nm}」默认</button><button class="iw-slot-btn" data-ucall>恢复全部默认（${mode==='dark'?'深色':'浅色'}）</button></div>`;}
function renderUiColor(){const tabs=$('#iw-uc-tabs'),fr=$('#iw-uc-frame'),pn=$('#iw-uc-panel');if(!tabs||!fr||!pn)return;const pf=$('#iw-uc-prof');if(pf)pf.innerHTML=ucProfHTML();
 tabs.innerHTML=UC_REGS.map(([id,n])=>`<button data-ucreg="${id}" class="${id===ucSel?'on':''}">${n}</button>`).join('');
 fr.innerHTML=ucPreviewHTML();pn.innerHTML=ucPanelHTML();}
function ucPick(id){ucSel=id;renderUiColor();setTimeout(()=>$('#iw-uc-panel')?.scrollIntoView({block:'start',behavior:'smooth'}),30);}
function ucReset(ids){const st=ucStore();ids.forEach(i=>delete st[i]);applyUiColors();save();renderUiColor();}

let ucUndo=null;
function ucProfs(){const s=settings();if(!Array.isArray(s.uiColorProfiles))s.uiColorProfiles=[];return s.uiColorProfiles;}
function ucSnap(){ucStore();const u=settings().uiColor;return{light:structuredClone(u.light),dark:structuredClone(u.dark)};}
function ucProfHTML(){const ps=ucProfs(),cur=JSON.stringify(ucSnap());
 const rows=ps.map((p,i)=>{const on=JSON.stringify({light:p.light||{},dark:p.dark||{}})===cur,d=new Date(p.t||0),dt=isNaN(d)||!p.t?'':` · ${d.getMonth()+1}/${d.getDate()}`,n=Object.keys(p.light||{}).length+Object.keys(p.dark||{}).length;
  return `<div class="iw-ls-row"><button class="iw-ls-main" data-ucprof="apply:${i}"><span class="iw-ls-no">${pad2(i+1)}</span><span class="iw-ls-tx"><b>${on?'<i></i>':''}${esc(p.name)}</b><small>${n} 项自定义${dt}${on?' · 当前':''}</small></span></button><button class="iw-mu-x" data-ucprof="over:${i}" aria-label="用当前配色覆盖">${icon('refresh')}</button><button class="iw-mu-x" data-ucprof="del:${i}" aria-label="删除">${icon('close')}</button></div>`;}).join('');
 return `<div class="iw-label-s" style="margin-top:18px">COLORS · 配色存档</div><div class="iw-ls-card"><div class="iw-ls-new"><input id="iw-uc-name" maxlength="16" placeholder="给当前配色起个名字…" spellcheck="false"><button class="iw-ls-add" data-ucprof="save" aria-label="保存当前配色">${icon('plus')}</button></div>${rows||'<p class="iw-ls-empty">还没有存档。调好颜色后起个名字保存，之后可随时切换。</p>'}</div>${ucUndo?'<button class="iw-mu-chip iw-ls-undo" data-ucprof="undo">撤销上次切换</button>':''}`;}
function ucProfAct(a){const ps=ucProfs(),[k,n]=a.split(':'),i=Number(n),s=settings();
 if(k==='save'){const inp=$('#iw-uc-name');const name=(inp?.value||'').trim()||`配色 ${ps.length+1}`;ps.push({name,t:Date.now(),...ucSnap()});save();renderUiColor();return;}
 const p=ps[i];
 if(k==='apply'&&p){ucUndo=ucSnap();s.uiColor={light:structuredClone(p.light||{}),dark:structuredClone(p.dark||{})};applyUiColors();save();renderUiColor();return;}
 if(k==='over'&&p){if(window.confirm(`用当前配色覆盖「${p.name}」？`)){Object.assign(p,ucSnap(),{t:Date.now()});save();renderUiColor();}return;}
 if(k==='del'&&p){if(window.confirm(`删除配色存档「${p.name}」？`)){ps.splice(i,1);save();renderUiColor();}return;}
 if(k==='undo'&&ucUndo){s.uiColor=ucUndo;ucUndo=null;applyUiColors();save();renderUiColor();}}
function renderWidget(){const s=settings();$('#iw-widget-text').value=s.widgetText||'';$('#iw-widget-css').value=s.widgetCss||'';renderWgList();}
/* ---------- 小组件存档 / 导出导入 ---------- */
const WG_MAX=40;
const wgList=()=>settings().widgetProfiles;
const wgId=()=>'w'+Math.random().toString(36).slice(2,8);
function wgOf(b){const s=settings(),p=b?.wg?s.widgetProfiles.find(x=>x.id===b.wg):null;return p?{id:p.id,text:p.text||''}:{id:'live',text:s.widgetText||''};}
function scopeSel(sel,sc){if(!sel)return sel;if(/^(#|body\b|html\b|:root)/i.test(sel))return sel;return sc+' '+sel;}
function scopeRules(css,sc){let i=0,res='';while(i<css.length){const j=css.slice(i).search(/[{;}]/);if(j<0)break;const p=i+j,ch=css[p];if(ch==='}'){i=p+1;continue;}if(ch===';'){res+=css.slice(i,p+1);i=p+1;continue;}
  const pre=css.slice(i,p).trim();let d=1,k=p+1;while(k<css.length&&d>0){if(css[k]==='{')d++;else if(css[k]==='}')d--;k++;}const body=css.slice(p+1,k-1);
  if(/^@(media|supports|container|layer)\b/i.test(pre))res+=pre+'{'+scopeRules(body,sc)+'}';else if(pre[0]==='@')res+=pre+'{'+body+'}';else res+=pre.split(',').map(x=>scopeSel(x.trim(),sc)).join(',')+'{'+body+'}';i=k;}return res;}
function scopeCss(css,id){const clean=String(css||'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/@import[^;]*;?/gi,'');return scopeRules(clean,`.iw-wgs[data-wg="${id}"]`);}
function renderWidgetStyle(){const s=settings();let st=$('#iw-widget-style');if(!st){st=document.createElement('style');st.id='iw-widget-style';document.head.append(st);}
 const css=[scopeCss(s.widgetCss,'live'),...s.widgetProfiles.map(p=>scopeCss(p.css,p.id))].join('\n');if(st.textContent!==css)st.textContent=css;}
function wgPickHTML(b){const s=settings(),cur=(b.wg&&s.widgetProfiles.some(p=>p.id===b.wg))?b.wg:'live';
 const card=(id,name,text)=>`<div class="iw-wgp${cur===id?' on':''}" role="button" data-wgpick="${id}"><small><span>${esc(name)}</span><span>${cur===id?'使用中':'点击使用'}</span></small><div class="iw-wgs" data-wg="${id}"><div class="iw-widget-box">${text?esc(text):'<span class="iw-widget-empty">· 这里还空着 ·</span>'}</div></div></div>`;
 return card('live','当前编辑内容',s.widgetText)+s.widgetProfiles.map(p=>card(p.id,p.name,p.text)).join('');}
function renderWgList(){const box=$('#iw-wg-list');if(!box)return;const list=wgList();
 box.innerHTML=list.length?list.map((p,i)=>`<div class="iw-qp"><button class="iw-qp-main" data-wga="load:${i}"><span class="iw-wg-dot">${icon('grid')}</span><b>${esc(p.name)}</b></button><button class="iw-qp-x" data-wga="exp:${i}" aria-label="导出">${icon('export')}</button><button class="iw-qp-x" data-wga="del:${i}" aria-label="删除">×</button></div>`).join(''):'<p class="iw-hint" style="margin:4px 2px">还没有存档，写好内容后点「保存当前」。</p>';}
function wgPack(items){return JSON.stringify({iwas:'widgets',v:1,widgets:items.map(p=>({name:String(p.name||'小组件'),text:String(p.text||''),css:String(p.css||'')}))},null,1);}
function downloadText(name,text){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);return true;}catch(e){return false;}}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true;}catch(e){try{const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0;left:-999px';document.body.append(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return !!ok;}catch(e2){return false;}}}
async function wgExport(items,fname){if(!items.length){window.toastr?.info?.('还没有可导出的存档','iwas');return;}const t=wgPack(items);const d=downloadText(fname,t),c=await copyText(t);
 const msg=d&&c?'已下载文件，代码也复制到剪贴板':d?'已下载文件':c?'下载失败，代码已复制到剪贴板':'导出失败';(d||c?window.toastr?.success:window.toastr?.error)?.call(window.toastr,msg,'iwas');}
function importWidgets(raw){let j;try{j=JSON.parse(String(raw||'').trim());}catch(e){window.toastr?.error?.('不是有效的导出内容（JSON 解析失败）','iwas');return;}
 let arr=Array.isArray(j?.widgets)?j.widgets:Array.isArray(j)?j:(j&&typeof j==='object'&&('css' in j||'text' in j)?[j]:[]);
 arr=arr.filter(x=>x&&typeof x==='object'&&(x.css!==undefined||x.text!==undefined));
 if(!arr.length){window.toastr?.error?.('没有找到可导入的小组件','iwas');return;}
 const list=wgList();let n=0;
 for(const x of arr){if(list.length>=WG_MAX){window.toastr?.info?.(`存档已满（${WG_MAX} 个）`,'iwas');break;}let name=String(x.name||'导入的小组件').slice(0,30);const base=name;let k=2;while(list.some(p=>p.name===name))name=`${base} ${k++}`;list.push({id:wgId(),name,text:String(x.text||'').slice(0,5000),css:String(x.css||'').slice(0,20000)});n++;}
 save();renderWgList();renderWidgetStyle();renderHome();if(selId)renderPanel();window.toastr?.success?.(`已导入 ${n} 个小组件`,'iwas');}
function widgetAction(act){const k=act.split(':')[0],v=Number(act.split(':')[1]),list=wgList();
 switch(k){
  case 'save':{const nm=$('#iw-wg-name'),name=(nm.value.trim()||`小组件 ${list.length+1}`).slice(0,30),text=$('#iw-widget-text').value,css=$('#iw-widget-css').value;const ex=list.find(p=>p.name===name);
   if(ex){ex.text=text;ex.css=css;window.toastr?.success?.('已覆盖同名存档','iwas');}else{if(list.length>=WG_MAX){window.toastr?.info?.(`存档已满（${WG_MAX} 个）`,'iwas');return;}list.push({id:wgId(),name,text,css});window.toastr?.success?.('小组件已存档','iwas');}
   nm.value='';save();renderWgList();renderWidgetStyle();renderHome();break;}
  case 'load':{const p=list[v];if(!p)return;$('#iw-widget-text').value=p.text||'';$('#iw-widget-css').value=p.css||'';$('#iw-wg-name').value=p.name;window.toastr?.info?.('已载入到编辑框，点「保存小组件」可设为当前内容','iwas');break;}
  case 'del':{const p=list[v];if(p&&confirm(`删除存档「${p.name}」？`)){list.splice(v,1);save();renderWgList();renderWidgetStyle();renderHome();if(selId)renderPanel();}break;}
  case 'exp':{const p=list[v];if(p)wgExport([p],`iwas-widget-${p.name.replace(/[^\w\u4e00-\u9fa5-]+/g,'_')}.json`);break;}
  case 'exportAll':wgExport(list,'iwas-widgets.json');break;
  case 'exportCur':wgExport([{name:'当前小组件',text:$('#iw-widget-text').value,css:$('#iw-widget-css').value}],'iwas-widget-current.json');break;
  case 'copyAll':{if(!list.length){window.toastr?.info?.('还没有可导出的存档','iwas');break;}copyText(wgPack(list)).then(ok=>(ok?window.toastr?.success:window.toastr?.error)?.call(window.toastr,ok?'已复制全部存档代码':'复制失败','iwas'));break;}
  case 'importFile':$('#iw-wg-file')?.click();break;
  case 'importPaste':{const t=$('#iw-wg-paste');if(!t.value.trim()){window.toastr?.info?.('先把导出的代码粘贴进来','iwas');break;}importWidgets(t.value);t.value='';break;}
 }}
/* ---------- 顶栏自适应：自动避开美化的顶栏 ---------- */
const FIT_SKIP=new Set([ROOT,SIDE,MANAGER,BACK,'iw-search-results','chat','form_sheld','send_form']);
let fitCur=0,fitInfo=null;const fitSeen=new Map(),fitT0=Date.now(),FIT_BAD=/toast|popup|dialog|modal|snack|tooltip|dropdown|drawer-content|loader|select2/i;
const elName=el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.classList[0]?'.'+el.classList[0]:'');
function fitScan(sel){const out=[];
 if(sel){try{$$(sel).forEach(el=>{const r=el.getBoundingClientRect();if(r.width>0&&r.height>0)out.push({el,b:r.bottom});});}catch(e){}return out;}
 const roots=new Set([...document.body.children,...Array.from($('#sheld')?.children||[])]);
 const now=Date.now();roots.forEach(el=>{if(!(el instanceof HTMLElement)||FIT_SKIP.has(el.id))return;
  if(FIT_BAD.test(el.id+' '+(typeof el.className==='string'?el.className:''))||/^(alert|status|dialog|alertdialog)$/.test(el.getAttribute('role')||'')||el.hasAttribute('aria-live'))return;
  const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)<.05)return;
  if(!['fixed','absolute','sticky'].includes(cs.position)&&el.id!=='top-bar')return;
  const r=el.getBoundingClientRect();if(r.width<innerWidth*.5||r.height<14||r.height>260||r.top>70||r.bottom<8||r.bottom>innerHeight*.45)return;
  /* 启动 6 秒后才出现、且存在不到 2.5 秒的元素（临时弹窗）不算美化顶栏 */
  if(!fitSeen.has(el))fitSeen.set(el,now);if(now-fitT0>6000&&now-fitSeen.get(el)<2500)return;out.push({el,b:r.bottom});});
 if(fitSeen.size>60)for(const k of fitSeen.keys())if(!k.isConnected)fitSeen.delete(k);
 return out;}
function fitText(){const f=settings().dockFit;if(f.auto===false)return '自动避让已关闭'+(f.extra?`，仅应用手动补偿 ${f.extra}px`:'');return fitInfo?`检测到 ${fitInfo.name}，底边 ${fitInfo.bottom}px；这条已下移 ${fitCur}px`:'没检测到会盖住这条的美化顶栏'+(f.extra?`；手动补偿 ${f.extra}px`:'');}
function fitDock(){const bar=$('#'+ROOT);if(!bar)return;const f=settings().dockFit,r0=bar.getBoundingClientRect();if(!(r0.height>0))return;
 let auto=0;fitInfo=null;
 if(f.auto!==false){const c=fitScan(String(f.sel||'').trim());if(c.length){const m=c.reduce((a,b)=>b.b>a.b?b:a);auto=Math.max(0,Math.round(m.b-(r0.top-fitCur)));fitInfo={name:elName(m.el),bottom:Math.round(m.b)};}}
 const v=clampN(Math.round(auto+clampN(f.extra,-40,120,0)),0,220,0);
 if(v!==fitCur||!bar.style.getPropertyValue('--dk-auto')){fitCur=v;bar.style.setProperty('--dk-auto',v+'px');}
 const o=$('#iw-fit-info');if(o)o.textContent=fitText();}
function fitPanelHTML(){const f=settings().dockFit,on=f.auto!==false;
 return `<div class="iw-field iw-switch-row" style="margin-top:16px"><span><b class="iw-fl">自动避开美化顶栏</b><small>换美化后，自动把这条下移到美化顶栏下面，不再被盖住一半</small></span><div class="iw-tgl${on?' on':''}" role="switch" aria-checked="${on}" tabindex="0" data-fitauto><i></i></div></div><label class="iw-label">手动补偿 <b data-fv>${f.extra}</b>px（正数下移，负数上移）</label><input type="range" data-fr="extra" min="-40" max="120" step="1" value="${f.extra}"><label class="iw-label">指定美化顶栏（可选，CSS 选择器）</label><input data-ff="sel" value="${esc(f.sel)}" placeholder="例如 #top-bar，留空＝自动识别"><p class="iw-hint" id="iw-fit-info" style="margin:8px 2px 0">${esc(fitText())}</p><button class="iw-slot-btn" data-fitnow>重新检测</button>`;}
/* 只有美化 / 主题真的变了才重新取色：取色要整页计算样式，定时重复做会让点击和滑动发卡 */
let followKey='',touchAt=0;
function followSig(){const de=document.documentElement,st=de.style,vars=[];for(let i=0;i<st.length;i++)if(st[i].startsWith('--SmartTheme'))vars.push(st.getPropertyValue(st[i]));
 let len=0,n=0;document.querySelectorAll('style,link[rel="stylesheet"]').forEach(e=>{if(/^(iwas|iw-)/.test(e.id)||e.dataset.iwFont)return;n++;len+=e.tagName==='STYLE'?e.textContent.length:e.href.length;});
 return [vars.join(),de.className,document.body.className,n,len].join('|');}
function followMaybe(){if(followSig()===followKey)return;fitDock();applyFollow();followKey=followSig();}
function startFit(){let t=null;const run=()=>{if(kbBusy()||Date.now()-touchAt<800){t=setTimeout(run,800);return;}followMaybe();};const d=()=>{clearTimeout(t);t=setTimeout(run,600);};
 ['touchstart','touchmove','touchend','pointerdown','wheel'].forEach(k=>document.addEventListener(k,()=>{touchAt=Date.now();},{capture:true,passive:true}));
 let rt=null;const size=()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!kbBusy())fitDock();},300);};window.addEventListener('resize',size);window.addEventListener('orientationchange',size);
 [500,3000].forEach(ms=>setTimeout(()=>{fitDock();applyFollow(true);followKey=followSig();},ms));
 try{new MutationObserver(d).observe(document.head,{childList:true,subtree:true,characterData:true});for(const el of [document.documentElement,document.body])new MutationObserver(d).observe(el,{attributes:true,attributeFilter:['class','style']});}catch(e){}
 setInterval(()=>{if(!document.hidden&&idleScroll())run();},8000);}
/* ---------- 整套配置导出 / 导入 ---------- */
const BK=[
 {id:'look',name:'布局与外观',sub:'卡片布局 · 顶部名片 · 顶部栏 · 浅深色',keys:['layout','layoutVer','headerAvatar','headerTitle','headerSub','headScale','footScale','theme','skin','layoutSlots','dock','dockFit']},
 {id:'css',name:'界面 CSS',sub:'当前样式、配色与样式存档',keys:['customCss','cssProfiles','activeCss','uiColor','uiColorProfiles']},
 {id:'widget',name:'自定义小组件',sub:'当前内容与小组件存档',keys:['widgetText','widgetCss','widgetProfiles']},
 {id:'quote',name:'颜色存档',sub:'引号文字颜色存档',keys:['quoteProfiles']},
 {id:'hide',name:'隐藏菜单设置',sub:'魔法棒 / 菜单按钮的隐藏选择',keys:['hide']},
 {id:'music',name:'音乐歌单',sub:'歌单、播放模式、音源',keys:['music']},
 {id:'chat',name:'当前聊天的头像与字体颜色',sub:'头像存档图片较大，只作用于当前聊天',chat:true}
];
const bkSel={look:1,css:1,widget:1,quote:1,hide:1,music:1,chat:0};
let bkUndo=null;
const bkIds=()=>BK.filter(x=>bkSel[x.id]).map(x=>x.id);
function bkPack(ids){const s=settings(),sec={};BK.filter(x=>ids.includes(x.id)).forEach(x=>{if(x.chat){const d=chatData();const lib=avLib();sec.chat={avatarProfiles:lib.slice(1),activeAvatar:Math.max(0,lib.indexOf(avCur())-1),quote:d.quote};}else{const o={};x.keys.forEach(k=>{if(s[k]!==undefined)o[k]=s[k];});sec[x.id]=o;}});
 const out=JSON.parse(JSON.stringify({iwas:'config',v:1,ver:'0.5.1',time:Date.now(),sections:sec}));if(out.sections.music)delete out.sections.music.cookie;return out;}
function bkOk(k,v){if(k==='layout'||/Profiles$/.test(k))return Array.isArray(v);if(k==='layoutVer')return typeof v==='number';const d=defaults[k];if(d===undefined)return true;return typeof v===typeof d&&Array.isArray(v)===Array.isArray(d)&&v!==null;}
function bkApply(sec){const s=settings();const keepM={api:s.music?.api||'',cookie:s.music?.cookie||''};
 BK.forEach(x=>{const o=sec[x.id];if(!o||typeof o!=='object')return;
  if(x.chat){const d=chatData();if(Array.isArray(o.avatarProfiles)){const st=settings(),keys=o.avatarProfiles.map(avKey);st.avatarGone=(st.avatarGone||[]).filter(k=>!keys.includes(k));const lib=avLib();avImport(lib,o.avatarProfiles);const a=o.avatarProfiles[Number(o.activeAvatar)||0],hit=a&&lib.find((x,i)=>i&&avKey(x)===avKey(a));if(hit)avSelect(hit.id);save();}if(o.quote&&typeof o.quote==='object')d.quote=o.quote;saveChat();return;}
  x.keys.forEach(k=>{if(o[k]!==undefined&&bkOk(k,o[k]))s[k]=structuredClone(o[k]);});});
 if(sec.music&&s.music&&typeof s.music==='object'){delete s.music.cookie;if(!s.music.api)s.music.api=keepM.api;}
 if(!Array.isArray(s.layout)||!s.layout.length)s.layout=defaultLayout();s.layoutVer=Math.max(3,Number(s.layoutVer)||0);
 if(sec.music){playTok++;try{au.pause();}catch(e){}au.dataset.real='0';au.removeAttribute('src');loadedIdx=-1;mu.playing=false;mu.loading=false;mu.msg='';}
 settings();save();selId=null;applyTheme();applyHead();applyDock();applyUiColors();applyCss(s.customCss);renderWidgetStyle();applyHide();applyQuoteToMessages();applyBodyFont();applyAvatars();renderHome();updateMusicUI();}
function bkImport(raw){let j;try{j=JSON.parse(String(raw||'').trim());}catch(e){window.toastr?.error?.('不是有效的导出内容（JSON 解析失败）','iwas');return;}
 if(j?.iwas==='widgets'){importWidgets(raw);return;}
 if(j?.iwas!=='config'||!j.sections||typeof j.sections!=='object'){window.toastr?.error?.('这不是 iwas 整套配置文件','iwas');return;}
 const ids=BK.filter(x=>bkSel[x.id]&&j.sections[x.id]).map(x=>x.id);
 if(!ids.length){window.toastr?.info?.('文件里没有你勾选的内容，先勾选要导入的部分','iwas');return;}
 const names=BK.filter(x=>ids.includes(x.id)).map(x=>x.name).join('、');
 if(!confirm(`将覆盖当前的：${names}。\n确定导入？（导入后可撤销一次）`))return;
 bkUndo=bkPack(ids);bkApply(Object.fromEntries(ids.map(id=>[id,j.sections[id]])));renderBackup();window.toastr?.success?.(`已导入：${names}`,'iwas');}
async function fileOut(t,fname){const d=downloadText(fname,t),c=await copyText(t);const msg=d&&c?'已下载文件，代码也复制到剪贴板':d?'已下载文件':c?'下载失败，代码已复制到剪贴板':'导出失败';(d||c?window.toastr?.success:window.toastr?.error)?.call(window.toastr,msg,'iwas');}
function renderBackup(){const box=$('#iw-bk-body');if(!box)return;
 const tgl=id=>`<div class="iw-tgl${bkSel[id]?' on':''}" role="switch" aria-checked="${!!bkSel[id]}" tabindex="0" data-bks="${id}"><i></i></div>`;
 box.innerHTML=`<div class="iw-label-s">CONTENT · 包含内容</div><div class="iw-hide-list">${BK.map(x=>`<div class="iw-hide-row"><span><b>${esc(x.name)}</b><small>${esc(x.sub)}</small></span>${tgl(x.id)}</div>`).join('')}</div>
 <div class="iw-label-s" style="margin-top:26px">EXPORT · 导出</div><button class="iw-primary" style="margin-top:0" data-bk="export">${icon('export')}导出所选配置</button><button class="iw-slot-btn" data-bk="copy">复制配置代码</button>
 <div class="iw-label-s" style="margin-top:26px">IMPORT · 导入</div><button class="iw-slot-btn" style="margin-top:0" data-bk="file">${icon('import')}从文件导入</button><label class="iw-label">或粘贴导出的代码</label><textarea id="iw-bk-paste" spellcheck="false" placeholder="把导出的 JSON 粘贴到这里…"></textarea><button class="iw-primary" data-bk="paste">导入粘贴的代码</button><button class="iw-slot-btn" data-bk="undo">撤销上次导入</button>
 <p class="iw-hint">导入只会覆盖上面勾选、且文件里有的内容，覆盖前会确认；导入后可撤销一次（刷新页面后失效）。界面 CSS 会直接生效，请只导入自己信任的配置。</p>`;}
function backupAction(k){switch(k){
 case 'export':case 'copy':{const ids=bkIds();if(!ids.length){window.toastr?.info?.('先勾选要导出的内容','iwas');return;}const t=JSON.stringify(bkPack(ids),null,1);if(k==='copy')copyText(t).then(ok=>(ok?window.toastr?.success:window.toastr?.error)?.call(window.toastr,ok?'已复制配置代码':'复制失败','iwas'));else{const d=new Date(),p=n=>String(n).padStart(2,'0');fileOut(t,`iwas-config-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}.json`);}break;}
 case 'file':$('#iw-bk-file')?.click();break;
 case 'paste':{const t=$('#iw-bk-paste');if(!t.value.trim()){window.toastr?.info?.('先把导出的代码粘贴进来','iwas');return;}bkImport(t.value);break;}
 case 'undo':{if(!bkUndo){window.toastr?.info?.('没有可撤销的导入','iwas');return;}bkApply(bkUndo.sections);bkUndo=null;window.toastr?.success?.('已撤销上次导入','iwas');break;}
 }}
/* ---------- 隐藏菜单 / 魔法棒按钮 ---------- */
const HIDE_SEL={wand:'#extensionsMenu .list-group-item, #extensionsMenu a',opt:'#options a'};
function hideItems(g){const seen=new Set(),out=[];const els=$$(HIDE_SEL[g]);els.forEach(el=>{if(els.some(o=>o!==el&&el.contains(o)))return;const label=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,40);if(!label)return;const key=el.id?('#'+el.id):('t:'+label);if(seen.has(key))return;seen.add(key);out.push({el,key,label});});return out;}
function applyHide(){const h=settings().hide;document.body.classList.toggle('iw-hide-wandbtn',!!h.wandBtn);document.body.classList.toggle('iw-hide-optbtn',!!h.optBtn);
 ['wand','opt'].forEach(g=>{const keys=new Set(h[g]);$$(HIDE_SEL[g]).forEach(el=>{const label=(el.textContent||'').replace(/\s+/g,' ').trim().slice(0,40);if(!label)return;const key=el.id?('#'+el.id):('t:'+label);const hide=keys.has(key);el.classList.toggle('iw-x-hide',hide);const box=el.parentElement;if(box?.classList.contains('extension_container'))box.classList.toggle('iw-x-hide',hide&&box.children.length===1);});});}
let hideObs=null;
function watchHide(){hideObs?.disconnect();let t=null;hideObs=new MutationObserver(()=>{clearTimeout(t);t=setTimeout(applyHide,200);});['#extensionsMenu','#options'].forEach(sel=>{const el=$(sel);if(el)hideObs.observe(el,{childList:true,subtree:true});});}
function renderHide(){const box=$('#iw-hide-body');if(!box)return;const h=settings().hide;
 const tgl=(on,attrs)=>`<div class="iw-tgl${on?' on':''}" role="switch" aria-checked="${on}" tabindex="0" ${attrs}><i></i></div>`;
 const grp=(g,tag,title)=>{const items=hideItems(g),keys=new Set(h[g]),open=!!(settings().hideOpen||{})[g],nh=items.filter(x=>keys.has(x.key)).length;
  const head=`<div class="iw-label-s" style="margin-top:26px">${tag}</div><button class="iw-slot-btn iw-adj-toggle${open?' open':''}" data-hfold="${g}" aria-expanded="${open}">${title}里的按钮 · ${items.length}${nh?` · 已隐藏 ${nh}`:''}${icon('chev')}</button>`;
  if(!open)return head;
  return head+`<div class="iw-seg" style="margin-top:12px"><button data-hall="${g}:1">全部隐藏</button><button data-hall="${g}:0">全部显示</button></div><div class="iw-hide-list" style="margin-top:12px">${items.length?items.map(x=>`<div class="iw-hide-row"><span><b>${esc(x.label)}</b></span>${tgl(keys.has(x.key),`data-hg="${g}" data-hk="${esc(x.key)}"`)}</div>`).join(''):`<p class="iw-hint" style="margin:4px 2px">还没读取到${title}里的按钮，稍等酒馆加载完成后重新打开此页。</p>`}</div>`;};
 box.innerHTML=`<div class="iw-label-s">ENTRY · 入口按钮</div><div class="iw-hide-list"><div class="iw-hide-row"><span><b>魔法棒按钮</b><small>隐藏输入框旁的魔法棒入口</small></span>${tgl(h.wandBtn,'data-hb="wand"')}</div><div class="iw-hide-row"><span><b>菜单按钮</b><small>隐藏输入框旁的 ☰ 菜单入口</small></span>${tgl(h.optBtn,'data-hb="opt"')}</div></div>${grp('wand','WAND · 魔法棒里的按钮','魔法棒')}${grp('opt','MENU · 菜单里的按钮','菜单')}<button class="iw-danger" data-hreset>全部恢复显示</button>`;}
function imageToData(file,max=640,mime='image/jpeg'){
 const draw=(src,w,h)=>{const scale=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const g=c.getContext('2d');try{g.imageSmoothingQuality='high';}catch(e){}g.drawImage(src,0,0,c.width,c.height);return c.toDataURL(mime,.85);};
 const slow=()=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{try{resolve(draw(im,im.naturalWidth||im.width,im.naturalHeight||im.height));}catch(e){reject(e);}finally{URL.revokeObjectURL(url);}};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('图片读取失败'));};im.src=url;});
 if(window.createImageBitmap)return createImageBitmap(file).then(bm=>{try{return draw(bm,bm.width,bm.height);}finally{bm.close?.();}}).catch(()=>slow());
 return slow();}
let pendingImageTarget=null;
function pickImage(t){pendingImageTarget=t;$('#iw-image-input').click();}
async function handleImage(file){const t=pendingImageTarget;if(!file||!t)return;try{const isDock=t.startsWith('dock:');const data=await imageToData(file,t.startsWith('avatar:')?384:t.startsWith('plist:')?240:t.includes(':btn:')?256:isDock?160:720,isDock?'image/png':'image/jpeg');
 if(isDock){const sd=t.split(':')[1];dockCfg()['img'+sd]=data;save();applyDock();renderEditor();}
 else if(t.startsWith('avatar:')){avatarSetImage(t.split(':')[1],data);}
 else if(t.startsWith('plist:')){const l=mstate().lists.find(x=>x.id===t.slice(6));if(!l)return;l.cover=data;l.coverCustom=true;save();renderMuPanels();updateMusicUI();}
 else if(t==='head'){settings().headerAvatar=data;save();applyHeaderAvatar();if(!$('#iw-editor')?.closest('[hidden]'))renderEditor();}
 else if(t.startsWith('block:')){const [,id,key,i]=t.split(':');const b=findBlock(id);if(!b)return;if(key==='img')b.img=data;else if(key==='btn'){b.btnImgs ||= {};b.btnImgs[i]=data;}else{b.imgs ||= [];if(i==='new')b.imgs.push(data);else b.imgs[Number(i)]=data;}save();renderEditor();renderHome();}
 window.toastr?.success?.('图片已保存','iwas');}catch(e){window.toastr?.error?.('图片读取失败','iwas');}}
function applyHeaderAvatar(){const src=settings().headerAvatar;$$('#iw-head .iw-brand-avatar span').forEach(sp=>sp.style.display=src?'none':'');const img=$('.iw-brand-avatar img');if(img){if(src){img.src=src;img.style.display='block';}else{img.removeAttribute('src');img.style.display='none';}}}
function persistAvatar(){avSelect(avView().id);avLook('');applyAvatars();renderAvatars();renderHome();window.toastr?.success?.('头像已应用到当前聊天','iwas');}
/* ---------- music (header player) ---------- */
const MODES=['列表循环','随机播放','单曲循环','播完即停'],MODE_IC=['repeat','shuffle','repeat1','stop'];
const pad2=n=>String(n).padStart(2,'0');
const ft=s=>{if(!isFinite(s)||s<0)return'0:00';s=Math.floor(s);return Math.floor(s/60)+':'+pad2(s%60);};
const nmOf=a=>Array.isArray(a)?a.map(x=>typeof x==='object'?(x?.name||''):String(x||'')).filter(Boolean).join(' / '):String(a||'');
const VK='https://api.vkeys.cn/v2/music/',MT='https://api.i-meto.com/meting/api?server=kugou';
const vkParse=j=>(Array.isArray(j?.data)?j.data:[]).map(x=>({id:x.id??x.mid,name:x.song,artist:nmOf(x.singer),cover:x.cover||''}));
/* search：能搜索的音源；direct：地址本身就是音频跳转，放不出来时由播放器报错后换下一个 */
const SRC=[
 {id:'netease',label:'网易云',search:q=>`${nApi()}/cloudsearch?keywords=${q}&limit=8`,parse:j=>(j?.result?.songs||[]).map(nSong),url:id=>`${nApi()}/song/url/v1?id=${id}&level=exhigh&timestamp=${Date.now()}`,pick:j=>{const d=j?.data?.[0];return d&&!d.freeTrialInfo?d.url:'';}},
 {id:'ne-match',url:id=>`${nApi()}/song/url/match?id=${id}`,pick:j=>typeof j?.data==='string'?j.data:j?.data?.url},
 {id:'netease-vk',label:'网易云·备',search:q=>`${VK}netease?word=${q}`,parse:vkParse,url:id=>`${VK}netease?id=${id}`,pick:j=>j?.data?.url},
 {id:'ne-qijieya',direct:true,url:id=>`https://api.qijieya.cn/meting/?server=netease&type=url&id=${id}&br=320`},
 {id:'ne-injahow',direct:true,url:id=>`https://api.injahow.cn/meting/?server=netease&type=url&id=${id}&br=320`},
 {id:'ne-outer',direct:true,url:id=>`https://music.163.com/song/media/outer/url?id=${id}.mp3`},
 {id:'qq-vk',label:'QQ音乐',search:q=>`${VK}tencent?word=${q}`,parse:vkParse,url:id=>`${VK}tencent?id=${id}`,pick:j=>j?.data?.url},
 {id:'kugou',label:'酷狗',search:q=>`${MT}&type=search&id=${q}`,parse:j=>(Array.isArray(j)?j:[]).map(x=>({id:x.id,name:x.name,artist:nmOf(x.artist),cover:x.pic||''})),url:id=>`${MT}&type=song&id=${id}`,pick:j=>j?.[0]?.url||j?.url}
];
/* 这几种来源的歌曲 id 都是网易云 id，可以互相通用（netease-gd 是旧版存下来的） */
const NE_API=new Set(['netease','netease-gd','netease-vk']),NE_URL=['netease','ne-match','netease-vk','ne-qijieya','ne-injahow','ne-outer'];
const au=new Audio();au.__iw=1;au.preload='none';au.dataset.real='0';
const mu={cpIdx:null,qView:'songs',imp:'',impMsg:'',impBusy:false,dailyBusy:false,showAcc:false,playing:false,loading:false,q:'',results:[],showRes:false,showQ:false,busy:false,smsg:'',msg:'',seeking:false,fb:0,fails:0};
let playTok=0,loadedIdx=-1,unlocked=false;
function unlock(){if(unlocked)return;unlocked=true;try{au.dataset.real='0';au.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';au.play().catch(()=>{});}catch(e){}}
async function jpost(url,params,ms=9000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params).toString(),signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('HTTP '+r.status);const txt=await r.text();try{return JSON.parse(txt);}catch(e){return null;}}finally{clearTimeout(t);}}
async function jget(url,ms=9000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{signal:c.signal,credentials:'omit'});if(!r.ok)throw new Error('HTTP '+r.status);const txt=await r.text();try{return JSON.parse(txt);}catch(e){return null;}}finally{clearTimeout(t);}}
const mstate=()=>settings().music;
function fbCovers(){const b=settings().layout.find(x=>x.type==='music');const a=(b?.imgs||[]).filter(Boolean);return a.length?a:(skinArt()||IMGS).slice(0,3);}
function stageCovers(){const m=mstate(),q=m.queue,fb=fbCovers();
 if(!q.length){const n=fb.length,c=((mu.fb%n)+n)%n;return{c:fb[c],l:fb[(c-1+n)%n],r:fb[(c+1)%n],showL:n>2,showR:n>1};}
 const n=q.length,i=m.idx;const mb=musicBlock(),cf=mb?.customFirst!==false&&(!!(mb?.imgs||[]).filter(Boolean).length||!!skinArt());const cv=k=>{const j=(i+k+n)%n;return cf?fb[j%fb.length]:(safeUrl(q[j]?.cover)||fb[j%fb.length]);};
 return{c:cv(0),l:cv(-1),r:cv(1),showL:n>2,showR:n>1};}
function muResultsHTML(){const m=mstate();
 const chips=`<div class="iw-mu-srcs">${SRC.filter(s=>s.search).map(s=>`<button class="iw-mu-chip${m.src===s.id?' on':''}" data-mu="src:${s.id}">${s.label}</button>`).join('')}<button class="iw-mu-chip x" data-mu="closeRes">收起</button></div>`;
 const rows=mu.busy?'<p class="iw-mu-note">搜索中…</p>':mu.results.map((r,i)=>`<button class="iw-mu-row" data-mu="add:${i}"><span class="cv" ${bgImg(r.cover)}></span><span class="tx"><b>${esc(r.name)}</b><small>${esc(r.artist)}</small></span><span class="ad">${icon('plus')}</span></button>`).join('');
 return chips+rows+(mu.smsg&&!mu.busy?`<p class="iw-mu-note">${esc(mu.smsg)}</p>`:'');}
function muSongsHTML(){const m=mstate();if(!m.queue.length)return '<p class="iw-mu-note">歌单还是空的，先搜索一首歌吧</p>';
 return m.queue.map((s,i)=>`<div class="iw-mu-qrow${i===m.idx?' on':''}"><button class="iw-mu-qmain" data-mu="play:${i}"><span class="no">${pad2(i+1)}</span><span class="tx"><b>${esc(s.name)}</b><small>${esc(s.artist)}</small></span></button><button class="iw-mu-x" data-mu="cp:${i}" aria-label="加入其他歌单"><i class="iw-mu-dot"></i></button><button class="iw-mu-x" data-mu="del:${i}" aria-label="移除">${icon('close')}</button></div>`).join('');}
function musicHTML(b,edit){const d=k=>edit?'':`data-mu="${k}"`,sc=stageCovers();
 const search=`<div class="iw-mu-search">${icon('search')}${edit?'<span class="ph">搜索歌曲 / 歌手…</span>':`<input class="iw-mu-q" type="text" placeholder="搜索歌曲 / 歌手…" enterkeyhint="search" autocomplete="off" value="${esc(mu.q)}">`}<button class="iw-mu-go" ${d('search')} aria-label="搜索">${icon('chev')}</button></div>`;
 const sq=(k,ic,cls='')=>{const key=k==='toggle'?(mu.playing?'pause':'play'):k;const u=btnImg(b,key);return `<button class="iw-mu-sq img ${cls}" ${d(k)} aria-label="${BTN_LABEL[key]}" style="background-image:url('${esc(avSrc(u))}')"></button>`;};
 return `<div class="iw-mu${mu.playing?' playing':''}">
 <div class="iw-mu-top"><span class="iw-mu-no">MUSIC · NO. 00 / 00</span><span class="iw-mu-tools"><span class="iw-mu-eq"><i></i><i></i><i></i><i></i></span><button class="iw-mu-ico mode" ${d('mode')} aria-label="模式">${icon('repeat')}</button><button class="iw-mu-ico queue${mu.showQ?' on':''}" ${d('queue')} aria-label="歌单">${icon('list')}</button></span></div>
 ${search}
 <div class="iw-mu-results" ${(!edit&&mu.showRes)?'':'hidden'}>${(!edit&&mu.showRes)?muResultsHTML():''}</div>
 <div class="iw-mu-queue" ${(!edit&&mu.showQ)?'':'hidden'}>${(!edit&&mu.showQ)?muQueueHTML():''}</div>
 <div class="iw-mu-stage"><button class="iw-mu-arrow l" ${d('prev')} aria-label="上一首">${icon('chev')}</button><div class="iw-mu-card l" ${bgImg(sc.l)} ${sc.showL?'':'hidden'}></div><div class="iw-mu-card r" ${bgImg(sc.r)} ${sc.showR?'':'hidden'}></div><div class="iw-mu-card c" ${bgImg(sc.c)}></div><button class="iw-mu-arrow r" ${d('next')} aria-label="下一首">${icon('chev')}</button></div>
 <div class="iw-mu-row2"><div class="iw-mu-meta"><div class="iw-mu-title">Search a song</div><div class="iw-mu-artist">搜索想听的歌</div></div><div class="iw-mu-ctrl">${sq('prev','prev')}${sq('toggle','play','main')}${sq('next','next')}</div></div>
 <div class="iw-mu-bar"><span class="t cur">0:00</span><input class="iw-mu-range" type="range" min="0" max="1000" value="0" ${edit?'disabled':''}><span class="t dur">0:00</span></div>
 </div>`;}
const muRoot=()=>$('#iw-home-grid .iw-mu');
function setCard(el,url,show){if(!el)return;el.hidden=!show;if(!show)return;if(el.dataset.u!==url){const first=el.dataset.u===undefined;el.dataset.u=url;el.style.backgroundImage=`url("${String(avSrc(url)||'').replace(/"/g,'%22')}")`;if(!first){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');}}}
function updateProgress(){const r=muRoot();if(!r)return;const rg=r.querySelector('.iw-mu-range');if(!rg)return;const dur=isFinite(au.duration)&&au.dataset.real==='1'?au.duration:0,cur=au.dataset.real==='1'?(au.currentTime||0):0;
 if(!mu.seeking){const p=dur?Math.min(1000,Math.round(cur/dur*1000)):0;rg.value=p;rg.style.setProperty('--p',(p/10)+'%');r.querySelector('.cur').textContent=ft(cur);}
 r.querySelector('.dur').textContent=dur?ft(dur):'0:00';}
function updateMusicUI(){const r=muRoot();if(!r)return;const m=mstate(),q=m.queue,s=q[m.idx],sc=stageCovers();mu.shownKey=m.idx+'|'+(s?s.id:'')+'|'+q.length;
 r.classList.toggle('playing',mu.playing);r.classList.toggle('loading',mu.loading);
 setCard(r.querySelector('.iw-mu-card.l'),sc.l,sc.showL);setCard(r.querySelector('.iw-mu-card.r'),sc.r,sc.showR);setCard(r.querySelector('.iw-mu-card.c'),sc.c,true);
 r.querySelector('.iw-mu-no').textContent=`MUSIC · NO. ${pad2(q.length?m.idx+1:0)} / ${pad2(q.length)}`;
 r.querySelector('.iw-mu-title').textContent=s?s.name:'Search a song';muSession(s);
 r.querySelector('.iw-mu-artist').textContent=mu.loading?'LOADING…':(mu.msg||(s?s.artist:'搜索想听的歌'));
 const mb=r.querySelector('.iw-mu-sq.main');if(mb){const u=btnImg(musicBlock(),mu.playing?'pause':'play');if(mb.dataset.u!==u){mb.dataset.u=u;mb.style.backgroundImage=`url("${u.replace(/"/g,'%22')}")`;}mb.setAttribute('aria-label',mu.playing?'暂停':'播放');}
  r.querySelectorAll('.iw-mu-arrow').forEach(a=>a.hidden=q.length===1);
 const md=r.querySelector('.iw-mu-ico.mode');if(md){md.innerHTML=icon(MODE_IC[m.mode||0]);md.title=MODES[m.mode||0];}
 if(mu.showQ)renderMuPanels();updateProgress();}
function renderMuPanels(){const r=muRoot();if(!r)return;const rs=r.querySelector('.iw-mu-results'),qq=r.querySelector('.iw-mu-queue');
 rs.hidden=!mu.showRes;{const h=mu.showRes?muResultsHTML():'';if(rs._h!==h){rs._h=h;rs.innerHTML=h;}}muKeepForm(qq);qq.hidden=!mu.showQ;{const h=mu.showQ?muQueueHTML():'';if(qq._h!==h){qq._h=h;qq.innerHTML=h;muRestoreForm(qq);}else muFocus=null;}r.querySelector('.iw-mu-ico.queue')?.classList.toggle('on',mu.showQ);}
async function musicSearch(q){q=String(q||'').trim();if(!q)return;mu.q=q;mu.busy=true;mu.showRes=true;mu.showQ=false;mu.smsg='';mu.results=[];renderMuPanels();
 const first=mstate().src,order=[first,...SRC.filter(s=>s.search).map(s=>s.id).filter(i=>i!==first)];
 for(const id of order){const s=SRC.find(x=>x.id===id);if(!s)continue;try{const j=await jget(s.search(encodeURIComponent(q)));const list=s.parse(j).filter(x=>x.id!=null&&x.id!==''&&x.name).slice(0,8).map(x=>({...x,api:s.id}));if(list.length){mu.results=list;mu.smsg=id===first?'':`「${SRC.find(x=>x.id===first)?.label}」没有结果，已自动换到「${s.label}」`;break;}}catch(e){console.warn('[iwas] search',id,e);}}
 if(!mu.results.length)mu.smsg='没有找到，换个关键词或切换音源试试';mu.busy=false;renderMuPanels();}
async function urlFrom(sid,id,ms){const s=SRC.find(x=>x.id===sid);if(!s)return'';try{let u=s.url(encodeURIComponent(id));if(!s.direct)u=String(s.pick(await apiGet(u,ms||9000))||'');if(!/^https?:\/\//i.test(u))return'';if(location.protocol==='https:')u=u.replace(/^http:\/\//i,'https://');return u;}catch(e){return'';}}
const normT=t=>String(t||'').toLowerCase().replace(/[(（\[【][^)）\]】]*[)）\]】]/g,'').replace(/[\s\-_·•.,，。!！?？'"“”‘’:：;；\/\\|&+]+/g,'');
function nameHit(list,song){const n=normT(song.name);if(!n)return null;return list.find(x=>{const m=normT(x.name);return m&&(m===n||m.includes(n)||n.includes(m));})||null;}
async function altUrl(s,song,strict){try{const j=await jget(s.search(encodeURIComponent(`${song.name} ${song.artist}`)),7000);const list=s.parse(j).filter(x=>x.id!=null&&x.id!=='');const r=strict?nameHit(list,song):list[0];if(!r)return'';return await urlFrom(s.id,r.id,7000);}catch(e){return'';}}
/* tried：这首歌已经试过的音源。先用歌曲自己的音源，不行就按顺序换别的：先要求歌名对得上，实在没有再放宽 */
async function resolveUrl(song,tried){tried=tried||new Set();
 /* 先按同一个歌曲 id 取（保证是同一首），都不行再按歌名去别的平台找 */
 for(const id of (NE_API.has(song.api)?NE_URL:[song.api])){if(tried.has(id))continue;tried.add(id);const u=await urlFrom(id,song.id,7000);if(u)return{url:u,via:id};}
 for(const strict of [true,false]){for(const s of SRC){if(!s.search||tried.has(s.id+':q'))continue;const u=await altUrl(s,song,strict);if(u){tried.add(s.id+':q');return{url:u,via:s.id};}}}
 return null;}
async function fillCover(song){const s=SRC.find(x=>x.id===song.api);if(!s?.pic||!song.picId||song.cover)return;try{const j=await jget(s.pic(encodeURIComponent(song.picId)),7000);const u=safeUrl(j?.url);if(u){song.cover=u;saveSoon();updateMusicUI();}}catch(e){}}
async function playIdx(i){const m=mstate(),q=m.queue;if(!q.length)return;i=((i%q.length)+q.length)%q.length;m.idx=i;saveSoon();const tok=++playTok;mu.loading=true;mu.msg='';mu.playing=false;try{au.pause();}catch(e){}updateMusicUI();
 mu.tried=new Set();mu.triedIdx=i;mu.altN=0;const hit=await resolveUrl(q[i],mu.tried);if(tok!==playTok)return;const url=hit?.url;
 if(!url){mu.loading=false;mu.msg='这首暂时播不了（所有音源都试过了，可能是会员歌曲）';updateMusicUI();window.toastr?.warning?.('这首暂时播不了，换一首试试','iwas');return;}
 au.dataset.real='1';au.src=url;loadedIdx=i;try{await au.play();}catch(e){mu.loading=false;mu.msg='点一下封面开始播放';updateMusicUI();}}
function toggleMusic(){const m=mstate();if(!m.queue.length){muRoot()?.querySelector('.iw-mu-q')?.focus();return;}unlock();
 if(au.dataset.real==='1'&&loadedIdx===m.idx&&au.src){if(au.paused)au.play().catch(()=>{});else au.pause();}else playIdx(m.idx);}
function stepMusic(d){const m=mstate(),n=m.queue.length;if(!n){mu.fb+=d;updateMusicUI();return;}unlock();let i=m.idx+d;
 if(m.mode===1&&n>1){do{i=Math.floor(Math.random()*n);}while(i===m.idx);}playIdx(i);}
function removeSong(i){const m=mstate(),was=i===m.idx;m.queue.splice(i,1);if(i<m.idx)m.idx--;if(m.idx>=m.queue.length)m.idx=Math.max(0,m.queue.length-1);
 if(was){playTok++;try{au.pause();}catch(e){}au.dataset.real='0';au.removeAttribute('src');loadedIdx=-1;mu.playing=false;mu.loading=false;mu.msg='';}else if(loadedIdx>i)loadedIdx--;
 saveSoon();updateMusicUI();renderMuPanels();}
function addFromResult(i){const r=mu.results[i];if(!r)return;const m=mstate();let k=m.queue.findIndex(x=>x.api===r.api&&String(x.id)===String(r.id));
 if(k<0){if(m.queue.length>=QCAP){window.toastr?.info?.(`歌单已满（${QCAP} 首），先移除几首吧`,'iwas');return;}m.queue.push({id:r.id,name:r.name,artist:r.artist,cover:safeUrl(r.cover),picId:r.picId||'',api:r.api});k=m.queue.length-1;fillCover(m.queue[k]);}
 saveSoon();unlock();mu.showRes=false;renderMuPanels();playIdx(k);}
/* ---------- v0.5.0 · 歌单切换 / 网易云导入 / 每日推荐 ---------- */
const QCAP=300,DAILY_CAP=30,MT_N='https://api.i-meto.com/meting/api?server=netease';
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());};
/* 自用版：没填接口时默认用自己的接口（登录、扫码也走它）。不要把这个版本发给别人 */
const DEF_API='https://yuuiwyy.vercel.app';
const nApi=()=>String(mstate().api||'').trim().replace(/\/+$/,'')||DEF_API;
const nCk=()=>{const c=String(mstate().cookie||'').trim();if(!c)return'';return /MUSIC_U=/.test(c)?c:'MUSIC_U='+c;};
const apiGet=(url,ms)=>{const ck=nCk(),own=nApi();return(ck&&own&&url.startsWith(own+'/'))?jpost(url,{cookie:ck},ms):jget(url,ms);};
const bigPic=u=>{u=String(u||'').replace(/^http:\/\//i,'https://');if(!safeUrl(u))return'';return /music\.126\.net/.test(u)&&!/[?&]param=/.test(u)?u+(u.includes('?')?'&':'?')+'param=300y300':u;};
const nSong=x=>({id:x.id,name:x.name,artist:nmOf(x.ar||x.artists||x.artist),cover:bigPic(x.al?.picUrl||x.album?.picUrl||x.picUrl),picId:'',api:'netease'});
const parsePlId=s=>{s=String(s||'');const m=s.match(/[?&#\/]id=(\d{4,})/)||s.match(/playlist\/(\d{4,})/)||s.match(/^\s*(\d{4,})\s*$/);return m?m[1]:'';};
const curList=()=>{const m=mstate();return m.lists.find(l=>l.id===m.active)||m.lists[0];};
const plIcon=l=>l&&l.daily?'cal':'list';
let muFocus=null;
function muKeepForm(q){if(!q)return;const g=s=>q.querySelector(s),a=g('.iw-mu-imp'),b=g('.iw-mu-fapi'),c=g('.iw-mu-fck'),ph=g('.iw-mu-fph'),cd=g('.iw-mu-fcd');if(ph)mu.fph=ph.value;if(cd)mu.fcd=cd.value;
 if(a)mu.imp=a.value;if(b)mu.fapi=b.value;if(c)mu.fck=c.value;
 const ae=document.activeElement;muFocus=null;if(ae&&q.contains(ae)&&ae.matches?.('.iw-mu-imp,.iw-mu-fapi,.iw-mu-fck,.iw-mu-fph,.iw-mu-fcd'))muFocus=['iw-mu-imp','iw-mu-fapi','iw-mu-fck','iw-mu-fph','iw-mu-fcd'].find(c2=>ae.classList.contains(c2))||null;}
function muRestoreForm(q){if(!muFocus||!q)return;const e=q.querySelector('.'+muFocus);muFocus=null;if(e){e.focus();try{const n=e.value.length;e.setSelectionRange(n,n);}catch(x){}}}
const LG={mode:'',key:'',img:'',url:'',msg:'',timer:0,busy:false};
function lgStop(){clearInterval(LG.timer);LG.timer=0;if(LG.vis){document.removeEventListener('visibilitychange',LG.vis);window.removeEventListener('focus',LG.vis);window.removeEventListener('pageshow',LG.vis);LG.vis=null;}}
async function lgj(url,params){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const r=await fetch(url,params?{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params).toString(),signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'}:{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});const x=await r.text();try{return JSON.parse(x);}catch(e){return null;}}finally{clearTimeout(t);}}
function lgDone(cookie){const m=String(cookie||'').match(/MUSIC_U=([^;\s]+)/),st=mstate();lgStop();LG.img='';LG.key='';
 if(m){st.cookie='MUSIC_U='+m[1];mu.fck=st.cookie;save();LG.msg='登录成功，凭证已保存。现在每日推荐会用你的账号。';window.toastr?.success?.('登录成功','iwas');}
 else LG.msg='登录成功，但接口没有返回凭证（接口版本可能太旧），请换用较新的接口';renderMuPanels();}
async function lgQr(){const b=nApi();if(!b){LG.msg='先填好上面的接口地址并保存';renderMuPanels();return;}lgStop();LG.mode='qr';LG.busy=true;LG.msg='正在生成二维码…';LG.img='';renderMuPanels();
 try{const k=await lgj(`${b}/login/qr/key?timestamp=${Date.now()}`),key=k?.data?.unikey||k?.unikey;if(!key)throw new Error('key');
  const c=await lgj(`${b}/login/qr/create?key=${encodeURIComponent(key)}&qrimg=true&timestamp=${Date.now()}`),img=String(c?.data?.qrimg||''),url=String(c?.data?.qrurl||'');
  if(!/^data:image\/(png|jpe?g);base64,[A-Za-z0-9+\/=]+$/.test(img))throw new Error('img');
  LG.key=key;LG.img=img;LG.url=/^https:\/\/music\.163\.com\//.test(url)?url:'';LG.busy=false;LG.msg='用网易云 App 扫描这个二维码，然后在手机上点确认登录';renderMuPanels();
  const t0=Date.now();let chk=false;
  const poll=async()=>{if(chk||LG.key!==key)return;chk=true;try{const r=await lgj(`${b}/login/qr/check?key=${encodeURIComponent(key)}&timestamp=${Date.now()}`),cd=r?.code;if(LG.key!==key)return;
    if(cd===803){lgDone(r.cookie);return;}
    if(cd===800||Date.now()-t0>300000){lgStop();LG.img='';LG.msg='二维码过期了，请重新生成';renderMuPanels();}
    else if(cd===802){const t='已扫码，请在手机上点确认';if(LG.msg!==t){LG.msg=t;renderMuPanels();}}
   }catch(e){}finally{chk=false;}};
  /* 切去网易云 App 确认再回来时，页面计时器可能被系统暂停，回来的第一时间立刻查一次结果 */
  const vis=()=>{if(!document.hidden)poll();};LG.vis=vis;
  document.addEventListener('visibilitychange',vis);window.addEventListener('focus',vis);window.addEventListener('pageshow',vis);
  LG.timer=setInterval(poll,2500);
 }catch(e){LG.busy=false;LG.img='';LG.msg='生成失败：接口地址不对，或接口没有部署好';renderMuPanels();}}
async function lgSend(q){const b=nApi(),ph=(q?.querySelector('.iw-mu-fph')?.value||'').trim();if(!b){LG.msg='先填好上面的接口地址并保存';renderMuPanels();return;}if(!/^\d{11}$/.test(ph)){LG.msg='请输入 11 位手机号';renderMuPanels();return;}
 LG.mode='sms';LG.msg='正在发送验证码…';renderMuPanels();
 try{const j=await lgj(`${b}/captcha/sent?timestamp=${Date.now()}`,{phone:ph});LG.msg=j?.code===200?'验证码已发送，请查看短信':'发送失败：'+(j?.message||j?.msg||'可能被网易云风控拦了，建议改用扫码登录');}catch(e){LG.msg='发送失败：接口没有响应';}renderMuPanels();}
async function lgSms(q){const b=nApi(),ph=(q?.querySelector('.iw-mu-fph')?.value||'').trim(),cd=(q?.querySelector('.iw-mu-fcd')?.value||'').trim();if(!b){LG.msg='先填好上面的接口地址并保存';renderMuPanels();return;}if(!/^\d{11}$/.test(ph)||!/^\d{4,6}$/.test(cd)){LG.msg='请填好手机号和验证码';renderMuPanels();return;}
 LG.msg='登录中…';renderMuPanels();
 try{const j=await lgj(`${b}/login/cellphone?timestamp=${Date.now()}`,{phone:ph,captcha:cd});if(j?.code===200){mu.fph='';mu.fcd='';lgDone(j.cookie);return;}LG.msg='登录失败：'+(j?.message||j?.msg||'验证码不对，或被风控拦了，可以改用扫码登录');}catch(e){LG.msg='登录失败：接口没有响应';}renderMuPanels();}
function lgHTML(){const on=mstate().cookie;
 const VU='https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fneteasecloudmusicapienhanced%2Fapi-enhanced';
 const helpOpen=mu.showHelp!==false;
 const help=nApi()?'':`<button class="iw-mu-fold" data-mu="lghelp" aria-expanded="${helpOpen}"><span>没有接口？手机上免费搭一个</span>${icon(helpOpen?'up':'down')}</button>${helpOpen?`<div class="iw-mu-note iw-mu-longnote"><b>① </b>点这个链接，用 GitHub 账号登录 Vercel：<br><a href="${VU}" target="_blank" rel="noopener noreferrer">一键部署到 Vercel</a><br><b>② </b>一路点创建 / Deploy，等一两分钟。<br><b>③ </b>部署好后复制网址（形如 https://xxx.vercel.app），粘到上面「接口地址」，点保存。<br><b>④ </b>回到这里点「扫码登录」。<br>这个接口是你自己的，登录信息只经过你自己的服务器，不经过别人。部署方式来自这个项目的官方说明，我没法替你实际试；网易云有可能限制海外服务器，如果扫码失败，把提示告诉我。</div>`:''}`;
 const tabs=`<div class="iw-mu-srcs"><button class="iw-mu-chip${LG.mode==='qr'?' on':''}" data-mu="lgqr">扫码登录</button><button class="iw-mu-chip${LG.mode==='sms'?' on':''}" data-mu="lgmode:sms">验证码登录</button></div>`;
 let body='';
 if(LG.mode==='qr'&&LG.img)body=`<div class="iw-mu-qr"><img src="${LG.img}" alt="登录二维码">${LG.url?`<a href="${esc(LG.url)}" target="_blank" rel="noopener noreferrer">在网易云打开</a>`:''}</div><p class="iw-mu-note" style="margin:2px 6px">手机上没法扫自己的屏幕？长按二维码保存图片，再到网易云 App 的「扫一扫」里选相册里的这张。</p>`;
 else if(LG.mode==='sms')body=`<input class="iw-mu-fld iw-mu-fph" type="tel" inputmode="numeric" maxlength="11" autocomplete="off" placeholder="手机号" value="${esc(mu.fph||'')}"><div class="iw-mu-fgrid"><input class="iw-mu-fld iw-mu-fcd" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="验证码" value="${esc(mu.fcd||'')}"><button class="iw-mu-chip" data-mu="lgsend">发验证码</button></div><button class="iw-mu-chip on" data-mu="lgsms">登录</button>`;
 return `${help}<label>登录（需要先填好上面的接口地址并保存）</label>${tabs}${body}${LG.msg?`<p class="iw-mu-note" style="text-align:left;margin:6px 4px">${esc(LG.msg)}</p>`:''}${on&&!LG.msg?'<p class="iw-mu-note" style="text-align:left;margin:6px 4px">当前已有登录凭证</p>':''}`;}
function muAccHTML(){const m=mstate(),open=mu.showAcc,ok=nApi()&&m.cookie;
 const head=`<button class="iw-mu-acc" data-mu="acc">${icon('user')}<span class="tx"><b>网易云账号 · 接口（可选）</b><small>${ok?'已设置 · 每日推荐用你的账号':'不用填 · 每日推荐自动用榜单精选'}</small></span>${icon(open?'up':'down')}</button>`;
 if(!open)return head;
 const note=mu.showNote?`<p class="iw-mu-note iw-mu-longnote">没有接口也不用填：没有接口和凭证时，每日推荐会自动混合新歌榜、飙升榜、原创榜，随机抽歌并避开最近推荐过的，不用登录。<br>登录必须有一个接口在中间帮忙，所以扫码和验证码登录只在填好自己的接口后才能用，它们的作用是省去去电脑上复制 MUSIC_U 的麻烦。<br>MUSIC_U 相当于你账号的登录令牌，会随请求发给你填的接口地址，所以只填自己部署或完全信任的接口，别填陌生人公开的。凭证只保存在这台设备的浏览器本地存储里：不会写进酒馆的设置文件，不会导出，也不会同步到别的设备。请求时凭证放在请求内容里，不会出现在网址中。不过同一个酒馆页面里的其他扩展脚本理论上能读到本地存储，所以别装来路不明的扩展。不想留着就点「清除凭证」。</p>`:'';
 return head+`<div class="iw-mu-accbody"><label>接口地址（自己部署的 NeteaseCloudMusicApi）</label><input class="iw-mu-fld iw-mu-fapi" type="text" autocomplete="off" spellcheck="false" placeholder="https://你的接口地址" value="${esc(mu.fapi??m.api)}"><label>登录凭证 MUSIC_U</label><input class="iw-mu-fld iw-mu-fck" type="password" autocomplete="new-password" spellcheck="false" placeholder="粘贴 MUSIC_U 的值" value="${esc(mu.fck??m.cookie)}"><button class="iw-mu-fold" data-mu="accnote" aria-expanded="${!!mu.showNote}"><span>说明与安全须知</span>${icon(mu.showNote?'up':'down')}</button>${note}<button class="iw-mu-chip on" data-mu="accsave">保存</button><button class="iw-mu-chip" data-mu="acccl">清除凭证</button>${lgHTML()}</div>`;}

function muListsHTML(){const m=mstate();
 const imp=`<div class="iw-mu-search sm">${icon('import')}<input class="iw-mu-imp" type="text" placeholder="粘贴网易云歌单链接或 ID" enterkeyhint="go" autocomplete="off" value="${esc(mu.imp||'')}"><button class="iw-mu-go" data-mu="import" aria-label="导入">${icon('chev')}</button></div>${mu.impMsg?`<p class="iw-mu-note">${esc(mu.impMsg)}</p>`:''}`;
 const rows=m.lists.map(l=>{const cv=safeUrl(l.cover),sub=l.daily?((l.mix||l.fallback?' · 榜单精选':'')+(l.date?' · '+l.date:'')):(l.src?' · 网易云':'');
  return `<div class="iw-mu-qrow iw-mu-lrow${l.id===m.active?' on':''}"><button class="iw-mu-qmain" data-mu="swl:${esc(l.id)}"><span class="cv" ${bgImg(cv)}>${cv?'':icon(plIcon(l))}</span><span class="tx"><b>${esc(l.name)}</b><small>${l.queue.length} 首${sub}</small></span></button><button class="iw-mu-x" data-mu="cover:${esc(l.id)}" aria-label="更换封面">${icon('image')}</button>${(l.src||l.daily)?`<button class="iw-mu-x" data-mu="refl:${esc(l.id)}" aria-label="刷新">${icon('refresh')}</button>`:''}${l.daily?`<button class="iw-mu-x" data-mu="cpall:${esc(l.id)}" aria-label="复制成新歌单">${icon('plus')}</button>`:`<button class="iw-mu-x" data-mu="ren:${esc(l.id)}" aria-label="改名">${icon('edit')}</button>`}<button class="iw-mu-x" data-mu="dell:${esc(l.id)}" aria-label="删除歌单">${icon('close')}</button></div>`;}).join('');
 return imp+`<div class="iw-mu-lhead"><span>PLAYLISTS · ${pad2(m.lists.length)}</span><button class="iw-mu-chip" data-mu="newl">新建</button></div>${rows}${muAccHTML()}`;}
function muQueueHTML(){const m=mstate(),v=mu.qView==='lists'?'lists':'songs',heartOn=m.dmode==='heart';
 const tabs=`<div class="iw-mu-srcs"><button class="iw-mu-chip${v==='songs'?' on':''}" data-mu="view:songs">歌曲 · ${m.queue.length}</button><button class="iw-mu-chip${v==='lists'?' on':''}" data-mu="view:lists">歌单 · ${m.lists.length}</button><button class="iw-mu-mode${heartOn?' on':''}" data-mu="dmode" aria-label="切换每日推荐 / 心动模式" title="点一下切换：每日推荐 / 心动模式"></button><button class="iw-mu-chip dl${mu.dailyBusy?' busy':''}" data-mu="daily">${icon('cal')}${heartOn?'心动模式':'每日推荐'}</button></div>`;
 return tabs+(v==='lists'?muListsHTML():muCpHTML()+muSongsHTML());}
function stopPlay(){playTok++;try{au.pause();}catch(e){}au.dataset.real='0';au.removeAttribute('src');loadedIdx=-1;mu.playing=false;mu.loading=false;mu.msg='';}
function switchList(id,tip){const m=mstate(),t=m.lists.find(l=>l.id===id);if(!t)return;
 if(t.id!==m.active){const cur=m.lists.find(l=>l.id===m.active);if(cur)cur.idx=m.idx;stopPlay();mu.cpIdx=null;m.active=t.id;Object.defineProperty(m,'queue',{value:t.queue,writable:true,enumerable:false,configurable:true});m.idx=(t.idx>=0&&t.idx<t.queue.length)?t.idx:0;saveSoon();}
 updateMusicUI();renderMuPanels();if(tip)window.toastr?.info?.(`已切换到「${t.name}」`,'iwas');}
function askText(msg,def){try{const v=window.prompt(msg,def||'');return v===null?null:String(v).trim();}catch(e){return null;}}
function newListPrompt(){const n=askText('新歌单名称','');if(!n)return;const m=mstate(),l={id:'l'+Date.now().toString(36),name:n.slice(0,24),cover:'',idx:0,queue:[]};m.lists.push(l);mu.qView='songs';switchList(l.id);saveSoon();}
function renameList(id){const l=mstate().lists.find(x=>x.id===id);if(!l)return;const n=askText('歌单名称',l.name);if(!n)return;l.name=n.slice(0,24);l.named=true;saveSoon();updateMusicUI();renderMuPanels();}
function delList(id){const m=mstate(),k=m.lists.findIndex(l=>l.id===id);if(k<0)return;
 if(m.lists.length<=1){window.toastr?.info?.('至少要保留一个歌单','iwas');return;}
 const l=m.lists[k];let ok=true;try{ok=window.confirm(`删除歌单「${l.name}」？里面的 ${l.queue.length} 首歌也会一起移除。`);}catch(e){}
 if(!ok)return;if(id===m.active)switchList(m.lists[k===0?1:0].id);
 m.lists.splice(m.lists.findIndex(x=>x.id===id),1);saveSoon();updateMusicUI();renderMuPanels();}
async function fetchPlaylist(pid){
 const base=nApi();
 if(base){try{const t=Date.now();
   const [d,tr]=await Promise.all([apiGet(`${base}/playlist/detail?id=${pid}&timestamp=${t}`,15000).catch(()=>null),apiGet(`${base}/playlist/track/all?id=${pid}&limit=${QCAP}&offset=0&timestamp=${t}`,20000)]);
   const songs=(tr?.songs||[]).map(nSong).filter(x=>x.id&&x.name);
   if(songs.length)return{name:d?.playlist?.name||'',cover:bigPic(d?.playlist?.coverImgUrl)||songs[0].cover||'',songs:songs.slice(0,QCAP)};
  }catch(e){console.warn('[iwas] playlist api',e);}}
 try{const j=await jget(`${MT_N}&type=playlist&id=${pid}`,20000);
  const songs=(Array.isArray(j)?j:[]).map(x=>{let id='';try{id=new URL(x.url,location.href).searchParams.get('id')||'';}catch(e){}return{id,name:x.name||x.title,artist:nmOf(x.artist||x.author),cover:safeUrl(x.pic),picId:'',api:'netease'};}).filter(x=>x.id&&x.name);
  if(songs.length)return{name:'',cover:songs[0].cover||'',songs:songs.slice(0,QCAP)};
 }catch(e){console.warn('[iwas] playlist meting',e);}
 return null;}
const DAILY_N=30,DAILY_SRCS=['3779629','19723756','2884035','3778678','2809513713','2809577409'];/* 新歌 / 飙升 / 原创 / 热歌 / 欧美热歌 / 欧美新歌 */
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
async function fetchHeart(){
 const b=nApi();if(!b||!nCk())return{songs:[],why:'心动模式需要先登录网易云账号'};
 const seen=new Set((mstate().seen||[]).map(String));let fresh=0;
 try{const T=()=>Date.now();
  const acc=await apiGet(`${b}/user/account?timestamp=${T()}`,12000),uid=acc?.profile?.userId||acc?.account?.id;
  if(!uid)return{songs:[],why:'登录可能已失效，请重新登录'};
  const [pl,ll]=await Promise.all([apiGet(`${b}/user/playlist?uid=${uid}&limit=10&timestamp=${T()}`,15000),apiGet(`${b}/likelist?uid=${uid}&timestamp=${T()}`,15000)]);
  const liked=(pl?.playlist||[]).find(p=>p.specialType===5)||pl?.playlist?.[0],ids=Array.isArray(ll?.ids)?ll.ids:[];
  if(!liked||!ids.length)return{songs:[],why:'没找到「我喜欢的音乐」，先在网易云里红心几首歌'};
  const out=[],have=new Set(),seeds=shuf(ids);let k=0,rounds=0;
  /* 每次请求只返回一两首，所以用不同的红心歌曲当起点，分批请求直到凑满 */
  while(fresh<DAILY_N&&rounds++<12&&k<seeds.length){const batch=seeds.slice(k,k+6);k+=6;
   const rs=await Promise.all(batch.map(sid=>apiGet(`${b}/playmode/intelligence/list?id=${sid}&pid=${liked.id}&sid=${sid}&timestamp=${T()}`,15000).catch(()=>null)));
   for(const r of rs)for(const it of (r?.data||[])){const x=it?.songInfo;if(!x||!x.id||have.has(String(x.id)))continue;have.add(String(x.id));const sg=nSong(x);if(sg.name){out.push(sg);if(!seen.has(String(sg.id)))fresh++;}}}
  if(!out.length)return{songs:[],why:'心动模式没有返回歌曲，接口可能不支持'};
  return{songs:out,mix:false};
 }catch(e){console.warn('[iwas] heart',e);return{songs:[],why:'心动模式获取失败：接口没有响应'};}}
async function chartPool(){const res=await Promise.all(DAILY_SRCS.map(id=>fetchPlaylist(id).catch(()=>null)));
 return shuf(res.flatMap(r=>r?r.songs:[]));}
/* 先用账号推荐 / 心动结果，跳过最近推过的；不够 30 首用榜单补满；还不够才用推过的（最久没出现的优先） */
async function fetchDaily(){
 const m=mstate();if(!Array.isArray(m.seen))m.seen=[];
 let main=[],why='';
 if(m.dmode==='heart'){const r=await fetchHeart();if(!r.songs.length)return r;main=r.songs;}
 else if(nApi()&&nCk()){try{const j=await apiGet(`${nApi()}/recommend/songs?timestamp=${Date.now()}`,15000);main=(j?.data?.dailySongs||j?.recommend||[]).map(nSong).filter(x=>x.id&&x.name);if(!main.length)why='登录可能已失效';}catch(e){console.warn('[iwas] daily',e);why='接口没有响应';}}
 const seenAt=new Map(m.seen.map((id,i)=>[String(id),i])),have=new Set(),picked=[],old=[];
 const take=list=>{for(const x of list){if(picked.length>=DAILY_N)break;const id=String(x.id),nm=normT(x.name)+'|'+normT(x.artist);if(have.has(id)||have.has(nm))continue;have.add(id);have.add(nm);if(seenAt.has(id))old.push(x);else picked.push(x);}};
 take(shuf(main));const own=picked.length;
 if(picked.length<DAILY_N)take(await chartPool());
 if(picked.length<DAILY_N){old.sort((a,b)=>seenAt.get(String(a.id))-seenAt.get(String(b.id)));picked.push(...old.slice(0,DAILY_N-picked.length));}
 const got=new Set(picked.map(x=>String(x.id)));
 m.seen=m.seen.map(String).filter(id=>!got.has(id)).concat([...got]).slice(-1500);
 return{songs:picked,mix:!own,own,why};}
async function dailyAction(){unlock();if(mu.dailyBusy)return;const m=mstate();let l=m.lists.find(x=>x.daily);const kind=m.dmode==='heart'?'heart':'daily',KN=kind==='heart'?'心动模式':'每日推荐';
 mu.dailyBusy=true;mu.msg='正在获取'+KN+'…';updateMusicUI();
 const r=await fetchDaily().catch(()=>null);mu.dailyBusy=false;mu.msg='';
 if(!r||!r.songs.length){updateMusicUI();window.toastr?.warning?.((r&&r.why)||('没取到'+KN+'，检查一下网络再试'),'iwas');return;}
 if(!l){l={id:'daily',name:'每日推荐',cover:'',idx:0,queue:[],daily:true};m.lists.unshift(l);}
 l.queue.length=0;l.queue.push(...r.songs);l.date=todayStr();l.kind=kind;if(!l.named)l.name=KN;l.mix=!!r.mix;l.fallback=false;l.idx=0;
 if(m.active===l.id){m.idx=0;stopPlay();}else switchList(l.id);
 mu.showQ=true;mu.qView='songs';saveSoon();updateMusicUI();renderMuPanels();playIdx(0);
 const extra=r.songs.length-r.own;
 window.toastr?.[r.why?'info':'success']?.(`${r.why?r.why+'，':''}已载入${KN} ${r.songs.length} 首${extra&&r.own?`（账号推荐 ${r.own} 首，榜单补充 ${extra} 首）`:r.mix?'（榜单精选）':''}`,'iwas');}
function importFrom(el){const root=el?.closest?.('.iw-mu'),inp=root?.querySelector('.iw-mu-imp');if(inp)mu.imp=inp.value;
 const pid=parsePlId(mu.imp);if(!pid){mu.impMsg='没认出歌单，请粘贴网易云的歌单链接或歌单 ID';renderMuPanels();return;}
 unlock();return importPlaylist(pid);}
async function importPlaylist(pid,intoId){if(mu.impBusy)return;mu.impBusy=true;mu.impMsg='导入中，歌多的话要等一会儿…';renderMuPanels();
 const r=await fetchPlaylist(pid).catch(()=>null);mu.impBusy=false;
 if(!r){mu.impMsg=nApi()?'导入失败：你的接口没有返回歌曲，检查地址是否可用，或歌单是否设为隐私':'导入失败：公共接口暂时不可用，可以在下面「网易云账号 · 接口」填你自己的接口地址再试';renderMuPanels();return;}
 const m=mstate();let l=intoId?m.lists.find(x=>x.id===intoId):m.lists.find(x=>x.src===pid&&!x.daily);
 if(!l){l={id:'l'+Date.now().toString(36),name:r.name||`网易云歌单 ${pid.slice(-4)}`,cover:r.cover||'',idx:0,queue:[],src:pid};m.lists.push(l);}
 else{if(r.name&&!l.named)l.name=r.name.slice(0,24);if(r.cover&&!l.coverCustom)l.cover=r.cover;l.src=pid;}
 l.queue.length=0;l.queue.push(...r.songs);l.idx=0;
 if(m.active===l.id){m.idx=0;stopPlay();}else switchList(l.id);
 mu.imp='';mu.impMsg=`已导入「${l.name}」· ${r.songs.length} 首`;saveSoon();updateMusicUI();renderMuPanels();
 window.toastr?.success?.(mu.impMsg,'iwas');}

/* ---------- v0.5.2 · 保活（独立重写） ---------- */
const KA_KEY='iwas_keepalive';
const KA_DESC={notice:'弹出提示，点一下就停止并重新生成（最稳，不会误伤慢速生成）',stop:'自动停止卡住的生成，保留已经出的内容',retry:'自动停止后重新生成（还没出字就重新发送）'};
const KP={logOpen:false,on:false,bound:false,actx:null,gain:null,sink:null,audioEl:null,clk:null,clkType:'',signalAt:0,reviveAt:0,lockOff:null,
 tickAt:0,savedAt:0,away:0,busyAway:false,since:0,poll:null,uiTimer:null,obs:null,obsEl:null,dirty:false,
 n:{freeze:0,reload:0,stuck:0},g:{live:false,began:0,lastMove:0,sig:'',first:false,doubt:0,handled:false,sendAt:0},logs:[]};
const kaCfg=()=>settings().keepAlive;
const kaClock=()=>{const d=new Date();return[d.getHours(),d.getMinutes(),d.getSeconds()].map(pad2).join(':');};
const kaFmt=ms=>{const s=Math.round(ms/1000);if(s<60)return s+'秒';const m=Math.floor(s/60);return m<60?m+'分'+(s%60)+'秒':Math.floor(m/60)+'小时'+(m%60)+'分';};
const kaSec=ms=>(ms/1000).toFixed(1)+'秒';
function kaLoad(){try{return JSON.parse(localStorage.getItem(KA_KEY))||{};}catch(e){return{};}}
function kaStore(o){try{localStorage.setItem(KA_KEY,JSON.stringify({...kaLoad(),...o}));}catch(e){}}
function kaLog(m){KP.logs.push(kaClock()+' '+m);if(KP.logs.length>40)KP.logs.shift();kaStore({logs:KP.logs});kaRender();}
const kpBusy=()=>{const b=document.getElementById('mes_stop');return !!b&&getComputedStyle(b).display!=='none';};
function kpSig(){const ch=document.getElementById('chat'),last=ch&&ch.lastElementChild,t=last&&last.querySelector('.mes_text');return(ch?ch.childElementCount:0)+':'+(t?t.textContent.length:0);}

/* 第一层：WebAudio 循环播放一段几乎听不见的音（可选再接一个播放器元素） */
function kpAudio(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 if(KP.actx&&KP.actx.state==='closed'){kpPlayerOff();KP.actx=KP.gain=KP.clk=null;KP.clkType='';}
 if(!KP.actx){try{const cx=new AC({latencyHint:'playback'});cx.__iw=1;const buf=cx.createBuffer(1,cx.sampleRate,cx.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.sin(i*0.0042)*0.0006;
  const src=cx.createBufferSource();src.buffer=buf;src.loop=true;const g=cx.createGain();src.connect(g);g.connect(cx.destination);src.start();
  KP.actx=cx;KP.gain=g;KP.signalAt=Date.now();kpClock();}catch(e){KP.actx=null;return;}}
 if(KP.actx.state!=='running'&&!document.hidden)KP.actx.resume().catch(()=>{});}
function kpAudioOff(){kpPlayerOff();try{if(KP.clk&&KP.clk.disconnect){KP.clk.onaudioprocess=null;if(KP.clk.port)KP.clk.port.onmessage=null;KP.clk.disconnect();}}catch(e){}try{KP.actx&&KP.actx.close();}catch(e){}KP.actx=KP.gain=KP.clk=null;KP.clkType='';}
function kpPlayer(){if(!KP.actx||!KP.actx.createMediaStreamDestination)return;
 if(!KP.audioEl){try{const sink=KP.actx.createMediaStreamDestination();KP.gain.connect(sink);const a=document.createElement('audio');a.__iw=1;a.setAttribute('playsinline','');a.style.cssText='position:fixed;width:0;height:0;opacity:0;pointer-events:none';a.srcObject=sink.stream;
  /* 只在前台时自己恢复播放，后台被别的 App 抢走音频时不去抢回来 */
  a.addEventListener('pause',()=>{if(KP.on&&KP.audioEl===a&&!document.hidden)setTimeout(()=>a.play().catch(()=>{}),500);});
  document.body.appendChild(a);KP.audioEl=a;KP.sink=sink;}catch(e){return;}}
 if(KP.audioEl.paused&&!document.hidden)KP.audioEl.play().catch(()=>{});}
function kpPlayerOff(){const a=KP.audioEl;if(!a)return;KP.audioEl=null;try{a.pause();a.srcObject=null;a.remove();}catch(e){}try{KP.gain&&KP.sink&&KP.gain.disconnect(KP.sink);}catch(e){}KP.sink=null;}

/* 第二层：用「声音节拍」当计时器——只要静音音频还在跑，系统就会按音频帧持续回调这里，不靠定时器，也不另开线程 */
function kpSignal(){KP.signalAt=Date.now();kpTick();}
function kpHook(n,type){if(!KP.actx||!KP.gain)return;KP.gain.connect(n);n.connect(KP.actx.destination);KP.clk=n;KP.clkType=type;}
function kpClockFallback(cx){if(KP.actx!==cx)return;
 try{const n=cx.createScriptProcessor(4096,1,1);let f=0;n.onaudioprocess=()=>{f+=4096;if(f>=cx.sampleRate){f=0;kpSignal();}};kpHook(n,'script');}catch(e){KP.clk=null;}}
function kpClock(){const cx=KP.actx;if(!cx||KP.clk)return;KP.clk=true;
 if(cx.audioWorklet&&window.AudioWorkletNode){
  try{const code='class C extends AudioWorkletProcessor{constructor(){super();this.f=0}process(){this.f+=128;if(this.f>=sampleRate){this.f=0;this.port.postMessage(1)}return true}}registerProcessor("iwas-clock",C)';
   const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
   cx.audioWorklet.addModule(u).then(()=>{URL.revokeObjectURL(u);if(KP.actx!==cx)return;const n=new AudioWorkletNode(cx,'iwas-clock');n.port.onmessage=kpSignal;kpHook(n,'worklet');},()=>{URL.revokeObjectURL(u);KP.clk=null;kpClockFallback(cx);});return;}catch(e){}}
 KP.clk=null;kpClockFallback(cx);}
/* 声音节拍很久没响，说明音频被系统掐掉了：整套重建一次（15 秒内最多一次） */
function kpRevive(){const now=Date.now();if(now-KP.reviveAt<15000)return;KP.reviveAt=now;kpAudioOff();kpAudio();kaLog('声音节拍中断，已重建');}

/* 第三层：持有一把共享的 Web Lock */
function kpLock(){const L=navigator.locks;if(!L||KP.lockOff)return;let off=null,quit=false;
 KP.lockOff=()=>{quit=true;if(off)off();};
 L.request('iwas-keepalive',{mode:'shared'},()=>new Promise(r=>{off=r;if(quit)r();})).catch(()=>{}).then(()=>{KP.lockOff=null;});}
const kpWantSound=()=>kaCfg().sound==='always'||(kaCfg().sound==='gen'&&kpBusy());
function kpEnsure(){if(!kpWantSound()){if(KP.actx)kpAudioOff();KP.signalAt=Date.now();kpLock();return;}kpAudio();if(kaCfg().useEl)kpPlayer();else kpPlayerOff();kpClock();if(KP.on&&KP.since&&Date.now()-KP.signalAt>8000&&Date.now()-KP.since>8000&&!document.hidden)kpRevive();kpLock();}

/* 卡死判断：生成中遇到冻结/切后台后，限时内聊天区没有任何新内容就算卡住 */
function kpDoubt(why){if(!kpBusy())return;const g=KP.g;g.doubt=Date.now();g.handled=false;kaLog('生成中遇到'+why+'，观察 '+kaCfg().graceSec+' 秒');}
function kpObserve(){const el=document.getElementById('chat');if(!el||KP.obsEl===el)return;
 try{KP.obs&&KP.obs.disconnect();KP.obs=new MutationObserver(()=>{KP.dirty=true;});KP.obs.observe(el,{childList:true,subtree:true,characterData:true});KP.obsEl=el;}catch(e){}}
function kpWatch(now){const g=KP.g,busy=kpBusy(),bg=document.hidden?'（后台）':'';
 if(KP.dirty){KP.dirty=false;const s=kpSig();if(s!==g.sig){g.sig=s;if(g.live)g.lastMove=now;}}
 if(!busy){if(g.live){kaLog('生成结束，共 '+kaSec(now-g.began)+bg+(g.sendAt&&now-g.sendAt<600000?'（点发送后 '+kaSec(now-g.sendAt)+'）':''));}g.live=false;g.doubt=0;kpNoticeOff();return;}
 if(!g.live){g.live=true;g.began=g.lastMove=now;g.first=false;g.doubt=0;g.handled=false;g.sig=kpSig();
  kaLog('开始等待回复'+(g.sendAt&&now-g.sendAt<30000?'（点发送后 '+kaSec(now-g.sendAt)+'）':'')+bg);return;}
 if(!g.first&&g.lastMove>g.began){g.first=true;kaLog('首次出字（开始后 '+kaSec(g.lastMove-g.began)+'）'+bg);}
 if(g.doubt){if(g.lastMove>g.doubt){kaLog('生成恢复，有新内容了');g.doubt=0;kpNoticeOff();}
  else if(!g.handled&&now-g.doubt>kaCfg().graceSec*1000){g.handled=true;kpStuck();}}}
function kpNoticeOff(){clearTimeout(KP.noteT);try{if(KP.toast)window.toastr?.clear?.(KP.toast);}catch(e){}KP.toast=null;const e=document.getElementById('iw-ka-notice');if(e)e.remove();}
function kpNoticeOn(msg,btn,ms){kpNoticeOff();const t=window.toastr;if(!t?.warning){kaLog('提示：'+msg);return;}
 KP.toast=t.warning(`${msg}（点这条提示：${btn}）`,'iwas',{timeOut:ms||12000,extendedTimeOut:4000,closeButton:true,onclick:()=>{kpNoticeOff();kpRecover(true);}});}
function kpStuck(){KP.n.stuck++;const c=kaCfg();kaLog('判定卡住：回来后 '+c.graceSec+' 秒没有新内容');
 if(c.action==='notice'){if(c.notify!==false)kpNoticeOn('生成好像卡住了','停止并重新生成',12000);else kaLog('提示弹窗已关闭，未弹出');}
 else kpRecover(c.action==='retry');}
function kpRecover(retry){const stop=document.getElementById('mes_stop');if(stop&&kpBusy()){stop.click();kaLog('已点击停止');}if(!retry)return;
 setTimeout(()=>{if(kpBusy()){kaLog('停止后仍在生成，不再重试');return;}
  const last=document.getElementById('chat')?.lastElementChild;if(!last||!last.classList.contains('mes'))return;
  const mine=last.getAttribute('is_user')==='true';
  if(mine){const ta=document.getElementById('send_textarea');if(ta&&ta.value.trim()){kaLog('输入框里有字，没有自动重发');return;}}
  const btn=document.getElementById(mine?'send_but':'option_regenerate');if(btn){btn.click();kaLog(mine?'已重新发送':'已重新生成');}},2500);}

function kpTick(){if(!KP.on)return;const now=Date.now(),gap=now-KP.tickAt;KP.tickAt=now;
 if(gap>6000){KP.n.freeze++;kaLog('页面被挂起了 '+kaFmt(gap));kpDoubt('冻结');}
 kpEnsure();kpObserve();kpWatch(now);
 if(now-KP.savedAt>5000){KP.savedAt=now;kaStore({lastAlive:now});}}
function kaStart(){KP.on=true;KP.since=KP.tickAt=Date.now();KP.signalAt=Date.now();kpBind();kpEnsure();kpObserve();clearInterval(KP.poll);KP.poll=setInterval(kpTick,3000);kaLog('保活已开启');}
function kaStop(keep){KP.on=false;clearInterval(KP.poll);kpNoticeOff();
 try{KP.obs&&KP.obs.disconnect();}catch(e){}KP.obs=KP.obsEl=null;kpAudioOff();try{KP.lockOff&&KP.lockOff();}catch(e){}KP.lockOff=null;
 if(!keep){kaStore({lastAlive:0});kaLog('保活已关闭');}}
function kpBind(){if(KP.bound)return;KP.bound=true;
 document.addEventListener('visibilitychange',()=>{if(!KP.on)return;
  if(document.hidden){KP.away=Date.now();KP.busyAway=kpBusy();return;}
  const away=KP.away?Date.now()-KP.away:0;KP.away=0;KP.tickAt=Date.now();kpEnsure();
  if(away<8000)return;kaLog('回到前台，在后台待了 '+kaFmt(away));
  if(kpBusy())kpDoubt('切到后台');
  else if(KP.busyAway){kaLog('后台期间生成已经结束了');if(kaCfg().notify!==false)kpNoticeOn('后台期间生成结束了，如果内容被截断可以重新生成','重新生成',10000);}});
 window.addEventListener('pageshow',e=>{if(e.persisted&&KP.on){kaLog('页面从缓存恢复');kpDoubt('页面缓存恢复');}});
 document.addEventListener('freeze',()=>{kaStore({lastAlive:Date.now()});});
 window.addEventListener('online',()=>{if(KP.on)kaLog('网络恢复');});
 const mark=()=>{if(KP.on)KP.g.sendAt=Date.now();};
 document.addEventListener('click',e=>{if(e.target?.closest?.('#send_but'))mark();},{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&e.target?.id==='send_textarea')mark();},{capture:true,passive:true});
 /* 系统要求用户操作后才允许出声，点一下屏幕就顺手恢复 */
 ['pointerdown','touchend'].forEach(t=>document.addEventListener(t,()=>{if(!KP.on||!kpWantSound())return;if(KP.actx&&KP.actx.state!=='running')KP.actx.resume().catch(()=>{});if(KP.audioEl&&KP.audioEl.paused)KP.audioEl.play().catch(()=>{});},{capture:true,passive:true}));}
/* ---- 楼层隐藏：用酒馆自己的 is_system 标记（和 /hide、柏宝砚一致），另在插件设置里记一份，重进后补回 ---- */
const HD={key:'',ready:false,busy:false,bound:false,ref:null,len:0,until:0};
function hdKey(){const c=ctx(),who=c.groupId?'g:'+c.groupId:c.characters?.[c.characterId]?.avatar;return who&&c.chatId?who+'|'+c.chatId:'';}
function hdStore(){const s=settings();if(!s.floorHide||typeof s.floorHide!=='object')s.floorHide={};return s.floorHide;}
function hdRec(key){const all=hdStore();return all[key]||(all[key]={keep:0,mem:true,ids:[]});}
const hdId=(m,i)=>(m.send_date?String(m.send_date):'#'+i)+'|'+(m.name||'');
const hdIds=chat=>chat.map((m,i)=>m.is_system?hdId(m,i):null).filter(Boolean);
function hdSet(m,i,hide){const el=$(`#chat .mes[mesid="${i}"]`);if(el&&el.getAttribute('is_system')!==String(hide))el.setAttribute('is_system',String(hide));if(!!m.is_system===hide)return false;m.is_system=hide;return true;}
/* 按记录补回隐藏，返回改动的层数 */
function hdApply(r,chat){let n=0;if(r.mem!==false){const want=new Set(r.ids),mine=new Set(r.mine);chat.forEach((m,i)=>{const id=hdId(m,i);if(want.has(id)){if(hdSet(m,i,true))n++;if(mine.has(id))(m.extra||={}).iwasKeep=1;}});}return n+hdKeep(chat,r.keep);}
/* 按「保留最近 N 层」处理。平时只放出本功能自己藏的；手动点保留层数时（force），最近 N 层里被别处藏掉的也一起放出 */
function hdKeep(chat,keep,force){let n=0;const cut=keep>0?chat.length-keep:0;chat.forEach((m,i)=>{const mine=m.extra?.iwasKeep;
  if(i<cut){if(!m.is_system&&hdSet(m,i,true)){(m.extra||={}).iwasKeep=1;n++;}}
  else if(mine){delete m.extra.iwasKeep;if(hdSet(m,i,false))n++;}
  else if(force&&keep>0&&!m.extra?.type&&hdSet(m,i,false))n++;});return n;}
async function hdWrite(key){if(HD.busy)return;HD.busy=true;try{const c=ctx();if(hdKey()===key&&c.chat?.length&&!kpBusy())await c.saveChat?.();}catch(e){console.warn('[iwas] hide save',e);window.toastr?.error?.('隐藏状态写入聊天文件失败（插件里仍记着，重进会补回）','iwas');}finally{HD.busy=false;}}
/* mine：哪些是“保留层数”藏的，取消限制时才能放出来 */
const hdMine=chat=>chat.map((m,i)=>m.is_system&&m.extra?.iwasKeep?hdId(m,i):null).filter(Boolean);
function hdSnap(r,chat){r.ids=hdIds(chat);r.mine=hdMine(chat);save();}
function hdRemember(key,chat){const r=hdRec(key);if(hdIds(chat).join('\n')===r.ids.join('\n'))return false;hdSnap(r,chat);return true;}
/* 打开聊天：先补回记住的隐藏，之后才开始记录，避免空状态把记录冲掉 */
async function hdLoad(){HD.ready=false;const key=hdKey(),chat=ctx().chat;HD.key=key;HD.ref=chat?.[0]||null;HD.len=chat?.length||0;if(!key||!chat?.length){hdRender();return;}
 const r=hdStore()[key],n=r?hdApply(r,chat):0;
 /* 刚打开的十几秒里，酒馆和别的脚本可能还在改聊天：这段时间只补回、不记录 */
 HD.until=Date.now()+12000;HD.ready=true;if(n)await hdWrite(key);hdRender();}
/* 在柏宝砚或 /hide 里手动隐藏 / 取消后，这里跟着记下来并立刻写进聊天文件 */
function hdWatch(){const key=hdKey(),chat=ctx().chat;if(!key||!chat?.length)return;/* 酒馆有时打开后又重新读一遍聊天（不发通知）：发现内容换了就重新补一次 */
 if(key!==HD.key||!HD.ready||chat[0]!==HD.ref||chat.length>HD.len+3){hdLoad();return;}
 HD.len=chat.length;const rule=hdStore()[key];
 if(rule&&Date.now()<HD.until){if(!kpBusy()&&hdApply(rule,chat)){hdWrite(key);hdRender();}return;}
 /* 设了保留层数却一层都没藏，说明隐藏被冲掉了 */
 if(rule?.keep>0&&chat.length>rule.keep&&!chat.some(m=>m.is_system)){if(!kpBusy()&&hdKeep(chat,rule.keep)){hdSnap(rule,chat);hdWrite(key);hdRender();}return;}
 if(document.hidden||kpBusy())return;const known=hdStore()[key];if(known?.mem===false||(!known&&!chat.some(m=>m.is_system)))return;
 if(hdRemember(key,chat)){hdWrite(key);hdRender();}}
function hdRender(){const status=$('#iw-hd-status');if(!status)return;const key=hdKey(),chat=ctx().chat||[],r=key?hdStore()[key]:null,hidden=chat.filter(m=>m.is_system).length;
 status.textContent=`已隐藏 ${hidden} / 共 ${chat.length} 层`;
 $$('[data-hd^="keep:"]').forEach(b=>b.classList.toggle('active',b.dataset.hd==='keep:'+(r?.keep||0)));
 const i=$('#iw-hd-n');if(i&&document.activeElement!==i)i.value=r?.keep||'';
 const sw=$('#iw-hd-mem'),on=r?.mem!==false;if(sw){sw.classList.toggle('on',on);sw.setAttribute('aria-checked',on);}}
async function hdAction(a){const key=hdKey(),chat=ctx().chat;if(!key||!chat?.length){window.toastr?.info?.('请先打开一个聊天','iwas');return;}
 if(kpBusy()){window.toastr?.info?.('正在生成回复，等完成后再调整','iwas');return;}
 if(!HD.ready||HD.key!==key)await hdLoad();const r=hdRec(key);
 if(a.startsWith('keep:')||a==='apply'){const n=a==='apply'?Math.floor(Number($('#iw-hd-n')?.value)):Number(a.slice(5));if(!(n>=0)||(a==='apply'&&n<1)){window.toastr?.info?.('请输入要保留的层数','iwas');return;}r.keep=n;hdKeep(chat,n,true);}
 else if(a==='mem')r.mem=r.mem===false;
 else if(a==='showall'){r.keep=0;chat.forEach((m,i)=>{if(m.extra?.iwasKeep)delete m.extra.iwasKeep;if(m.is_system&&!m.extra?.type)hdSet(m,i,false);});}
 HD.until=0;hdSnap(r,chat);await hdWrite(key);hdRender();}
function hideBoot(){if(HD.bound)return;const c=ctx(),ev=c.eventTypes||c.event_types;if(!c.eventSource||!ev)return;HD.bound=true;
 if(ev.CHAT_CHANGED)c.eventSource.on(ev.CHAT_CHANGED,()=>{HD.ready=false;setTimeout(hdLoad,300);});
 /* 发送前把新超出范围的楼层藏好（酒馆会等这里做完再组装提示词） */
 if(ev.GENERATION_STARTED)c.eventSource.on(ev.GENERATION_STARTED,(type,_o,dry)=>{if(dry||type==='quiet')return;const key=hdKey(),chat=ctx().chat,r=key&&hdStore()[key];if(!r||!chat?.length)return;if(!HD.ready||Date.now()<HD.until?hdApply(r,chat):r.keep>0&&hdKeep(chat,r.keep)){hdSnap(r,chat);hdRender();}});
 setTimeout(hdLoad,1500);setInterval(hdWatch,2000);}
/* ---- 阅读定位：回复生成完后回到正文开头 ---- */
const RD={live:false,timers:[],bound:false};
function readRender(){const sw=(id,b)=>{const e=$('#'+id);if(e){e.classList.toggle('on',b);e.setAttribute('aria-checked',b);}};sw('iw-read-on',settings().autoTop!==false);sw('iw-awake-on',settings().awake===true);const p=perfCfg();['lazy','noblur','noanim','noframe','fastload'].forEach(k=>sw('iw-pf-'+k,p[k]===true));sw('iw-pf-norefresh',p.norefresh!==false);
 const now=$('#chat_truncation')?.value;$$('[data-perf^="load:"]').forEach(b=>b.classList.toggle('active',b.dataset.perf==='load:'+now));}
/* ---- 流畅优化 ---- */
function perfCfg(){const s=settings();if(!s.perf||typeof s.perf!=='object')s.perf={lazy:false,noblur:false,noanim:false};return s.perf;}
let perfMediaObs=null;
function perfLazy(root){root.querySelectorAll('img,iframe').forEach(el=>{if(el.tagName==='IMG'){el.decoding='async';if(!el.complete)el.loading='lazy';}else if(el.getAttribute('src')&&!el.hasAttribute('loading'))el.loading='lazy';});}
function perfMedia(){const p=perfCfg(),chat=$('#chat');if(!(p.fastload||p.lazy)||!chat){perfMediaObs?.disconnect();perfMediaObs=null;return;}if(perfMediaObs)return;
 perfLazy(chat);perfMediaObs=new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes)if(n.nodeType===1)perfLazy(n.parentElement||n);});perfMediaObs.observe(chat,{childList:true,subtree:true});}
function perfApply(){const p=perfCfg();let css='';
 if(p.lazy||p.fastload)css+='#chat>.mes:nth-last-child(n+3){content-visibility:auto;contain-intrinsic-size:auto 500px}';
 if(p.lazy)css+='#chat{scroll-behavior:auto!important}#chat,#chat *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;text-shadow:none!important}body,#bg1{background-attachment:scroll!important}';
 if(p.norefresh!==false)css+='html,body{overscroll-behavior-y:none!important}#chat{overscroll-behavior-y:contain!important}';
 perfMedia();
 if(p.noblur)css+='*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;text-shadow:none!important}';
 if(p.noanim)css+='*,*::before,*::after{transition-duration:.001s!important;transition-delay:0s!important;animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important;scroll-behavior:auto!important}';
 if(p.noframe)css+='#chat>.mes:nth-last-child(n+3) .mes_text iframe{display:none!important}';
 let st=$('#iwas-perf-style');if(!st){st=document.createElement('style');st.id='iwas-perf-style';document.head.append(st);}if(st.textContent!==css)st.textContent=css;}
async function perfLoad(n){const input=$('#chat_truncation');if(!input){window.toastr?.warning?.('没找到酒馆的楼层设置，请到酒馆「用户设置」里改加载消息数量','iwas');return;}
 input.value=String(n);if(window.jQuery)window.jQuery(input).trigger('input');else input.dispatchEvent(new Event('input',{bubbles:true}));readRender();
 if(kpBusy()){window.toastr?.info?.('已保存，下次打开聊天生效','iwas');return;}
 try{await ctx().reloadCurrentChat?.();window.toastr?.success?.(n?`现在只加载最近 ${n} 层`:'现在加载全部楼层','iwas');}catch(e){window.toastr?.info?.('已保存，下次打开聊天生效','iwas');}}
/* 一键极速：同时调整酒馆自带的性能设置，原值记下来以便恢复 */
const TURBO_ST=[['#fast_ui_mode',true],['#reduced_motion',true],['#streaming_fps',10]];
function stSet(sel,v){const el=$(sel);if(!el)return false;if(el.type==='checkbox')el.checked=!!v;else el.value=String(v);
 if(window.jQuery)window.jQuery(el).trigger('input').trigger('change');else{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}return true;}
function stGet(sel){const el=$(sel);return el?(el.type==='checkbox'?el.checked:el.value):null;}
async function perfTurbo(on){const s=settings(),p=perfCfg();
 if(on){if(!s.perfBefore)s.perfBefore={perf:{...p},load:stGet('#chat_truncation'),st:TURBO_ST.map(([sel])=>[sel,stGet(sel)])};
  Object.assign(p,{noblur:true,noanim:true,noframe:true,lazy:true,fastload:true});TURBO_ST.forEach(([sel,v])=>stSet(sel,v));}
 else{const b=s.perfBefore;if(!b){window.toastr?.info?.('还没有开过极速模式','iwas');return;}Object.assign(p,{lazy:false,noblur:false,noanim:false,noframe:false,fastload:false},b.perf);b.st.forEach(([sel,v])=>{if(v!==null)stSet(sel,v);});}
 const load=on?10:s.perfBefore.load;if(!on)delete s.perfBefore;save();perfApply();readRender();
 if(load!==null)await perfLoad(Number(load));}
/* 录制卡顿：记录 20 秒内每一次超过 50 毫秒的停顿，以及是哪个脚本造成的 */
let perfRec=null;
function perfName(u){if(!u)return'酒馆页面内联脚本 / 脚本框架';const m=u.match(/extensions\/(?:third-party\/)?([^/]+)\//);if(m)return'插件 '+decodeURIComponent(m[1]);if(u.startsWith('blob:')||u.startsWith('about:'))return'脚本框架';return decodeURIComponent(u.split(/[?#]/)[0].split('/').pop()||u);}
function perfReport(list){if(!list.length)return'这 20 秒没有录到明显停顿。请在最卡的时候再录一次。';
 let total=0,worst=0,draw=0;const by=new Map();
 for(const e of list){total+=e.duration;worst=Math.max(worst,e.duration);if(e.styleAndLayoutStart)draw+=Math.max(0,e.startTime+e.duration-e.styleAndLayoutStart);
  for(const x of e.scripts||[]){const k=perfName(x.sourceURL);by.set(k,(by.get(k)||0)+x.duration);}}
 const sec=v=>(v/1000).toFixed(1)+' 秒',top=[...by].sort((a,b)=>b[1]-a[1]).slice(0,5);
 return `停顿 ${list.length} 次，共 ${sec(total)}，最长 ${sec(worst)}\n排版和绘制：${sec(draw)}${draw>total*.5?'（主要卡在画面上：减少楼层、内嵌界面和美化）':''}\n${top.length?'\n耗时最多的脚本：\n'+top.map(([k,v],i)=>`${i+1}. ${k}　${sec(v)}`).join('\n'):'\n没有拿到脚本来源。'}`;}
function perfRecord(){const out=t=>{const e=$('#iw-pf-rec');if(e)e.textContent=t;};if(perfRec)return;
 const types=window.PerformanceObserver?.supportedEntryTypes||[],type=['long-animation-frame','longtask'].find(t=>types.includes(t));
 if(!type){out('这个浏览器不支持卡顿录制，请换新版 Chrome 内核的浏览器。');return;}
 const list=[],ob=new PerformanceObserver(l=>list.push(...l.getEntries()));ob.observe({type});out('录制中… 关掉侧边栏，照常滑动和点按。');
 perfRec=setTimeout(()=>{list.push(...ob.takeRecords());ob.disconnect();perfRec=null;out(perfReport(list));window.toastr?.success?.('卡顿录完了，回「阅读定位」页看结果','iwas');},20000);}
function perfCheck(){const floors=$$('#chat>.mes').length,nodes=document.getElementsByTagName('*').length,frames=$$('iframe').length,styles=$$('style').length;
 const tips=[];if(floors>50)tips.push('加载的楼层偏多：把加载楼层调到 20 或 50。');if(frames>3)tips.push('内嵌界面（状态栏 / 脚本）偏多：它们很吃性能，可以停掉不用的脚本，或用正则只渲染最近几层。');if(nodes>15000)tips.push('页面元素很多：开「长聊天优化」，减少加载楼层。');if(styles>80)tips.push('样式表很多：可以停掉不用的美化和插件。');
 const r=$('#iw-pf-report');if(r)r.textContent=`已加载楼层：${floors}\n页面元素：${nodes}\n内嵌界面：${frames}\n样式表：${styles}\n\n${tips.join('\n')||'这几项看起来正常。可以逐个停用插件 / 脚本，找出是哪个在拖慢。'}`;}
function readTarget(mes){const body=mes.querySelector('.mes_text');if(!body)return mes;
 const content=body.querySelector('content, .custom-content');if(content&&content.getClientRects().length)return content;
 /* 跳过开头的思考 / 折叠栏 / 不显示的元素 */
 for(const n of body.childNodes){if(n.nodeType===3){if(n.textContent.trim())return body;continue;}
  if(n.nodeType!==1||/^(DETAILS|STYLE|SCRIPT|BR|HR|THINK|THINKING)$/.test(n.tagName)||!n.getClientRects().length)continue;return n;}
 return body;}
function readJump(){const chat=$('#chat');if(!chat)return false;const mes=[...chat.querySelectorAll(':scope > .mes')].pop();if(!mes||mes.getAttribute('is_user')==='true'||mes.getAttribute('is_system')==='true')return false;
 const box=chat.getBoundingClientRect(),dock=$('#iwas-top-dock')?.getBoundingClientRect(),cover=dock&&dock.height?Math.max(0,dock.bottom-box.top):0;
 jumpAllow();chat.scrollTo({top:chat.scrollTop+readTarget(mes).getBoundingClientRect().top-box.top-cover-8,behavior:'auto'});return true;}
/* ---- 生成中不息屏 ---- */
let awakeLock=null,awakeTimer=0,awakeAsking=false;
async function awakeSync(){const want=settings().awake===true&&kpBusy()&&!document.hidden;
 if(!want){const l=awakeLock;awakeLock=null;l?.release().catch(()=>{});return;}
 if((awakeLock&&!awakeLock.released)||awakeAsking||!navigator.wakeLock)return;awakeAsking=true;
 try{awakeLock=await navigator.wakeLock.request('screen');}catch(e){console.warn('[iwas] wake lock',e);}finally{awakeAsking=false;}}
function awakeStart(){clearInterval(awakeTimer);if(settings().awake===true)awakeTimer=setInterval(awakeSync,1500);awakeSync();}
function awakeToggle(){const s=settings(),on=s.awake!==true;
 if(on&&!navigator.wakeLock){window.toastr?.warning?.('当前打开酒馆的方式不支持常亮（需要 https 或 127.0.0.1 地址）','iwas');return;}
 s.awake=on;save();awakeStart();readRender();}
function readCancel(){RD.timers.forEach(clearTimeout);RD.timers=[];}
/* 防跳顶：不是自己划的，却从下面一下子跳到最顶上，就放回原来的位置 */
const JG={chat:'',pos:null,userAt:0,allowUntil:0,raf:0};
const jumpAllow=()=>{JG.allowUntil=Date.now()+1500;};
function jumpCheck(){const chat=$('#chat');if(!chat)return;const id=String(ctx().chatId||''),h=chat.clientHeight,top=chat.scrollTop,dist=chat.scrollHeight-h-top;
 if(id!==JG.chat){JG.chat=id;JG.pos=null;}
 if(!h||chat.scrollHeight<h*2)return;/* 聊天正在清空 / 重画时先不记 */
 const p=JG.pos,now=Date.now();
 if(p&&top<80&&p.top>h&&now>JG.allowUntil&&now-JG.userAt>600){chat.scrollTo({top:p.dist<200?chat.scrollHeight:p.top,behavior:'instant'});return;}
 JG.pos={top,dist};}
function jumpSoon(){if(!JG.raf)JG.raf=requestAnimationFrame(()=>{JG.raf=0;jumpCheck();});}
function jumpBoot(){const chat=$('#chat');if(!chat){setTimeout(jumpBoot,1000);return;}
 chat.addEventListener('scroll',jumpCheck,{passive:true});new MutationObserver(jumpSoon).observe(chat,{childList:true,subtree:true});
 ['touchmove','wheel'].forEach(k=>chat.addEventListener(k,()=>{JG.userAt=Date.now();},{capture:true,passive:true}));
 /* 电脑上拖滚动条、按 Home / PageUp 也算自己划的 */
 chat.addEventListener('pointerdown',e=>{if(e.target===chat)jumpAllow();},{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(e.key==='Home'||e.key==='PageUp')jumpAllow();},true);}
/* 点发送到自己的消息出来之前，聊天停在底部不让它往上跳；手一碰屏幕就放开 */
const SP={raf:0,until:0};
function sendPinStop(){cancelAnimationFrame(SP.raf);SP.raf=0;}
function sendPin(){const chat=$('#chat');if(!chat||SP.raf||chat.scrollHeight-chat.scrollTop-chat.clientHeight>200)return;SP.until=Date.now()+3000;
 const tick=()=>{if(Date.now()>SP.until){SP.raf=0;return;}const end=chat.scrollHeight-chat.clientHeight;if(Math.abs(end-chat.scrollTop)>1)chat.scrollTop=end;SP.raf=requestAnimationFrame(tick);};tick();}
function sendPinBoot(){const c=ctx(),ev=c.eventTypes||c.event_types;
 document.addEventListener('click',e=>{if(e.target?.closest?.('#send_but'))sendPin();},true);
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.target?.id==='send_textarea')sendPin();},true);
 ['touchstart','wheel'].forEach(t=>document.addEventListener(t,e=>{if(!e.target?.closest?.('#send_but'))sendPinStop();},{capture:true,passive:true}));
 if(c.eventSource&&ev?.USER_MESSAGE_RENDERED)c.eventSource.on(ev.USER_MESSAGE_RENDERED,()=>{if(SP.raf)SP.until=Math.min(SP.until,Date.now()+500);});
 if(c.eventSource&&ev?.CHAT_CHANGED)c.eventSource.on(ev.CHAT_CHANGED,sendPinStop);}
/* 最后一条没变化（生成失败 / 空回复）就不定位 */
const readSig=()=>{const a=currentChat(),m=a[a.length-1];return a.length+'|'+msgText(m);};
function readBoot(){if(RD.bound)return;const c=ctx(),ev=c.eventTypes||c.event_types;if(!c.eventSource||!ev?.GENERATION_ENDED)return;RD.bound=true;
 c.eventSource.on(ev.GENERATION_STARTED,(type,_o,dry)=>{if(dry||type==='quiet'||type==='impersonate')return;readCancel();RD.live=true;RD.sig=readSig();});
 /* 手动暂停不定位，停在原地 */
 if(ev.GENERATION_STOPPED)c.eventSource.on(ev.GENERATION_STOPPED,()=>{RD.live=false;readCancel();});
 c.eventSource.on(ev.GENERATION_ENDED,()=>{if(!RD.live)return;RD.live=false;readCancel();if(settings().autoTop===false||readSig()===RD.sig)return;
  /* 酒馆和其他脚本在结束后还会滚到底 / 改内容，所以分几次定位 */
  RD.timers=[300,900,1800].map(ms=>setTimeout(readJump,ms));});
 ['touchstart','wheel','pointerdown'].forEach(t=>document.addEventListener(t,readCancel,{capture:true,passive:true}));
 c.eventSource.on(ev.CHAT_CHANGED,()=>{RD.live=false;readCancel();});}
/* ---- 声音排查：记录是谁在出声；打开拦截后，别的脚本 / 插件的声音一律静音（iwas 的音乐播放器除外） ---- */
const SND={wins:new WeakSet(),els:new Set(),ctxs:new Set(),held:new Set(),muted:new Set(),seen:new Map(),timer:0};
const sndBlock=()=>{try{return kaCfg().blockSound===true;}catch(e){return false;}};
function sndWho(win,el){let who='';try{const urls=(new Error().stack||'').match(/(?:https?|blob|file):[^\s()]+/g)||[],clean=u=>u.replace(/(:\d+){1,2}$/,''),own=urls[0]&&clean(urls[0]),u=urls.map(clean).find(x=>x!==own);
  if(u){const m=u.match(/extensions\/(?:third-party\/)?([^/]+)\//);who=m?'插件 '+decodeURIComponent(m[1]):decodeURIComponent(u.split(/[?#]/)[0].split('/').pop()||'');}
  const fr=win!==window&&win.frameElement;if(fr)who='脚本框架 '+(fr.getAttribute('script_id')||fr.id||fr.name||fr.title||'未命名')+(who?' · '+who:'');
  const src=el&&(el.currentSrc||el.src);if(src&&!/^(data|blob):/.test(src))who+=(who?' · ':'')+'文件 '+decodeURIComponent(src.split(/[?#]/)[0].split('/').pop());}catch(e){}return who||'来源不明';}
function sndNote(kind,who){const k=kind+who,now=Date.now();if(now-(SND.seen.get(k)||0)<30000)return;SND.seen.set(k,now);kaLog((sndBlock()?'拦下':'发现')+kind+'：'+who);}
function sndElement(win,el){if(!el||el.__iw)return;SND.els.add(el);if(el.muted)return;sndNote('声音播放',sndWho(win,el));if(sndBlock()){el.muted=true;SND.muted.add(el);}}
function sndCtx(win,cx,started){if(!cx||cx.__iw||typeof cx.startRendering==='function')return false;SND.ctxs.add(cx);if(started)sndNote('网页音效',sndWho(win));return sndBlock();}
function sndHook(win){try{if(SND.wins.has(win.document))return;SND.wins.add(win.document);
  const wrap=(proto,key,make)=>{if(proto&&typeof proto[key]==='function')proto[key]=make(proto[key]);};
  wrap(win.HTMLMediaElement?.prototype,'play',o=>function(...a){sndElement(win,this);return o.apply(this,a);});
  wrap(win.AudioScheduledSourceNode?.prototype,'start',o=>function(...a){const r=o.apply(this,a),cx=this.context;if(sndCtx(win,cx,true)){SND.held.add(cx);cx.suspend().catch(()=>{});}return r;});
  wrap(win.AudioContext?.prototype,'resume',o=>function(...a){if(sndCtx(win,this,false)){SND.held.add(this);return win.Promise.resolve();}return o.apply(this,a);});
  wrap(win.speechSynthesis&&Object.getPrototypeOf(win.speechSynthesis),'speak',o=>function(...a){sndNote('语音朗读',sndWho(win));if(!sndBlock())return o.apply(this,a);});
  win.document.addEventListener('play',e=>sndElement(win,e.target),true);
  win.document.addEventListener('load',e=>{if(e.target?.tagName==='IFRAME')sndFrame(e.target);},true);}catch(e){}}
function sndFrame(fr){try{if(fr.contentDocument){sndHook(fr.contentWindow);sndScan(fr.contentDocument);}}catch(e){}}
function sndScan(doc){doc.querySelectorAll('iframe').forEach(sndFrame);doc.querySelectorAll('audio,video').forEach(el=>{if(el.__iw)return;SND.els.add(el);if(!el.paused&&!el.muted)sndElement(doc.defaultView,el);});}
function sndApply(){if(sndBlock()){SND.els.forEach(el=>{if(!el.paused&&!el.muted){el.muted=true;SND.muted.add(el);}});SND.ctxs.forEach(cx=>{if(cx.state==='running'){SND.held.add(cx);cx.suspend().catch(()=>{});}});}
 else{SND.muted.forEach(el=>{el.muted=false;});SND.muted.clear();SND.held.forEach(cx=>cx.resume().catch(()=>{}));SND.held.clear();}}
function sndCheck(){sndScan(document);const list=[];
 SND.els.forEach(el=>{if(!el.paused&&!el.muted&&!el.ended)list.push((el.currentSrc||el.src||'').replace(/^(data|blob):.*/,'内嵌音频').split('/').pop()||'音频 / 视频元素');});
 SND.ctxs.forEach(cx=>{if(cx.state==='running')list.push('一个脚本的网页音效通道');else if(cx.state==='closed')SND.ctxs.delete(cx);});
 if(KP.actx&&KP.actx.state==='running')list.push('iwas 保活声音');if(!au.paused&&!au.muted)list.push('iwas 音乐播放器');
 KP.logOpen=true;kaLog(list.length?'现在占着声音的：'+list.join('、'):'现在没查到正在出声的东西');}
function sndBoot(){sndHook(window);sndScan(document);if(!SND.timer)SND.timer=setInterval(()=>sndScan(document),3000);}
/* ---- 输入栏键盘修复：键盘弹出/收起期间，暂停 iwas 自己的后台排版计算，并在收起后把页面偏移复位 ---- */
const KB={bound:false,tapAt:0};
function kbOn(){try{return kaCfg().fixKb!==false;}catch(e){return false;}}
function kbBusy(){return kbOn()&&(document.activeElement?.id==='send_textarea'||Date.now()-KB.tapAt<2500);}
function kbBind(){if(KB.bound)return;KB.bound=true;
 document.addEventListener('pointerdown',e=>{if(e.target?.id==='send_textarea')KB.tapAt=Date.now();},{capture:true,passive:true});
 document.addEventListener('focusout',e=>{if(e.target?.id!=='send_textarea'||!kbOn())return;
  /* iOS：键盘收起后页面有时停在被顶起的位置，留下一大块空白 */
  [120,450].forEach(ms=>setTimeout(()=>{if(document.activeElement?.id==='send_textarea')return;try{if(window.scrollY||document.documentElement.scrollTop||document.body.scrollTop){window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0;}}catch(_){}},ms));},true);}
function kaBoot(){kbBind();sndBoot();try{const st=kaLoad();KP.logs=Array.isArray(st.logs)?st.logs.slice(-40):[];
 if(kaCfg().enabled){if(st.lastAlive&&Date.now()-st.lastAlive>20000){KP.n.reload++;KP.logs.push(kaClock()+' 页面被重载，中间断了 '+kaFmt(Date.now()-st.lastAlive));}kaStart();}}catch(e){console.warn('[iwas] keepalive',e);}}

/* ---- 面板 ---- */
function kaViewTimer(on){clearInterval(KP.uiTimer);KP.uiTimer=on?setInterval(kaRender,1000):null;if(on)kaRender();}
function kaRender(){const v=$('[data-view="keepalive"]');if(!v||v.hidden)return;const c=kaCfg(),on=KP.on;
 const put=(id,t)=>{const e=$('#'+id);if(e&&e.textContent!==t)e.textContent=t;};
 const sw=(id,b)=>{const e=$('#'+id);if(e){e.classList.toggle('on',b);e.setAttribute('aria-checked',b);}};
 sw('iw-ka-on',on);sw('iw-ka-el',c.useEl);sw('iw-ka-nt',c.notify!==false);sw('iw-ka-kb',c.fixKb!==false);sw('iw-ka-blk',c.blockSound);['off','gen','always'].forEach(k=>$('#iw-ka-s-'+k)?.classList.toggle('active',c.sound===k));
 const age=Date.now()-KP.signalAt,signalOk=on&&!!KP.clk&&age<5000,audOk=(KP.actx&&KP.actx.state==='running')||(c.useEl&&KP.audioEl&&!KP.audioEl.paused);
 const quiet=on&&!kpWantSound();
 put('iw-ka-sub',!on?'已关闭':(quiet||(signalOk&&audOk)?'运行中 · '+kaFmt(Date.now()-KP.since):'正在恢复…'));
 put('iw-ka-a',!on?'未开启':quiet?'未占用声音':(c.useEl?(KP.audioEl?(KP.audioEl.paused?'播放器暂停':'播放器播放'):'播放器未开')+' · ':'')+(KP.actx?({running:'breathing',suspended:'resting',closed:'off',interrupted:'interrupted'}[KP.actx.state]||KP.actx.state):'not started'));
 put('iw-ka-w',on?'still glowing':'asleep');
 put('iw-ka-c',KP.n.freeze+' / '+KP.n.reload+' / '+KP.n.stuck);
 put('iw-ka-g',c.graceSec+' 秒');
 Object.keys(KA_DESC).forEach(k=>$('#iw-ka-a-'+k)?.classList.toggle('active',c.action===k));
 put('iw-ka-desc',KA_DESC[c.action]||'');
 const box=$('#iw-ka-log');if(box){const L=KP.logs,t=!L.length?'（暂无记录）':KP.logOpen?L.join('\n'):L[L.length-1];box.classList.toggle('open',KP.logOpen);if(box.textContent!==t){const atEnd=box.scrollTop+box.clientHeight>=box.scrollHeight-8;box.textContent=t;if(atEnd||!KP.logOpen)box.scrollTop=box.scrollHeight;}}
 const lt=$('#iw-ka-lt');if(lt){lt.classList.toggle('open',KP.logOpen);lt.setAttribute('aria-expanded',KP.logOpen);put('iw-ka-lt-t',KP.logOpen?'收起':'展开');}}
function kaCopy(){const text=KP.logs.join('\n'),ok=()=>window.toastr?.success?.('日志已复制','iwas'),
 fb=()=>{try{const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();ok();}catch(e){}};
 try{navigator.clipboard.writeText(text).then(ok,fb);}catch(e){fb();}}
function kaAction(a){const c=kaCfg();
 if(a==='toggle'){c.enabled=!c.enabled;save();c.enabled?kaStart():kaStop(false);}
 else if(a==='notify'){c.notify=!c.notify;save();if(!c.notify)kpNoticeOff();}
 else if(a==='fixkb'){c.fixKb=!c.fixKb;save();kaLog('输入栏键盘修复'+(c.fixKb?'已开':'已关'));}
 else if(a.startsWith('snd:')){c.sound=a.slice(4);save();if(KP.on)kpEnsure();kaLog('保活声音：'+{off:'不用声音',gen:'仅生成时',always:'一直播放'}[c.sound]);}
 else if(a==='block'){c.blockSound=!c.blockSound;save();sndApply();kaLog('拦截其他声音'+(c.blockSound?'已开':'已关'));}
 else if(a==='sndcheck')sndCheck();
 else if(a==='useel'){c.useEl=!c.useEl;save();if(KP.on){kpEnsure();kaLog('隐藏播放器'+(c.useEl?'已开':'已关'));}}
 else if(a.startsWith('act:')){const k=a.slice(4);if(KA_DESC[k]){c.action=k;save();}}
 else if(a==='g-'){c.graceSec=Math.max(10,c.graceSec-5);save();}
 else if(a==='g+'){c.graceSec=Math.min(120,c.graceSec+5);save();}
 else if(a==='logtoggle')KP.logOpen=!KP.logOpen;
 else if(a==='copy')kaCopy();
 else if(a==='clear'){KP.logs=[];kaStore({logs:[]});}
 else if(a==='restart'){kaStop(true);kaStart();kaLog('手动重启');}
 kaRender();}

/* ---------- v0.5.1 · 把歌曲放进自己的歌单 ---------- */
function muCpHTML(){const m=mstate();if(mu.cpIdx==null)return'';const s=m.queue[mu.cpIdx];if(!s)return'';
 const targets=m.lists.filter(l=>l.id!==m.active&&!l.daily);
 return `<div class="iw-mu-cp"><p class="iw-mu-note" style="text-align:left;margin:2px 6px 8px">把「${esc(s.name)}」加入…</p><div class="iw-mu-srcs">${targets.map(l=>`<button class="iw-mu-chip" data-mu="cpto:${esc(l.id)}">${esc(l.name)}</button>`).join('')}<button class="iw-mu-chip" data-mu="cpnew">新歌单</button><button class="iw-mu-chip" data-mu="cpx">取消</button></div></div>`;}
function copySong(i,toId){const m=mstate(),s=m.queue[i],t=m.lists.find(l=>l.id===toId);if(!s||!t)return;
 if(t.queue.some(x=>String(x.id)===String(s.id)&&x.name===s.name))window.toastr?.info?.(`「${t.name}」里已经有这首了`,'iwas');
 else if(t.queue.length>=QCAP)window.toastr?.info?.(`「${t.name}」已满（${QCAP} 首）`,'iwas');
 else{t.queue.push(Object.assign({},s));saveSoon();window.toastr?.success?.(`已加入「${t.name}」`,'iwas');}
 mu.cpIdx=null;renderMuPanels();}
function copyWholeList(id){const m=mstate(),l=m.lists.find(x=>x.id===id);if(!l||!l.queue.length)return;
 const nm=askText('存成新歌单，名称',l.daily?`${l.kind==='heart'?'心动模式':'每日推荐'} ${todayStr().slice(5)}`:l.name+' 副本');if(!nm)return;
 const n={id:'l'+Date.now().toString(36),name:nm.slice(0,24),cover:l.cover||'',idx:0,queue:l.queue.map(x=>Object.assign({},x)).slice(0,QCAP),named:true};
 m.lists.push(n);saveSoon();renderMuPanels();window.toastr?.success?.(`已存为「${n.name}」· ${n.queue.length} 首`,'iwas');}

function musicAction(act,el){const k=act.split(':')[0],v=act.split(':').slice(1).join(':');
 switch(k){
  case 'search':musicSearch(el.closest('.iw-mu')?.querySelector('.iw-mu-q')?.value);break;
  case 'src':mstate().src=v;saveSoon();if(mu.q)musicSearch(mu.q);else renderMuPanels();break;
  case 'closeRes':mu.showRes=false;renderMuPanels();break;
  case 'add':addFromResult(Number(v));break;
  case 'play':unlock();playIdx(Number(v));break;
  case 'del':removeSong(Number(v));break;
  case 'toggle':toggleMusic();break;
  case 'prev':stepMusic(-1);break;
  case 'next':stepMusic(1);break;
  case 'mode':{const m=mstate();m.mode=((m.mode||0)+1)%4;saveSoon();updateMusicUI();window.toastr?.info?.(MODES[m.mode],'iwas');break;}
  case 'queue':mu.showQ=!mu.showQ;if(mu.showQ){mu.showRes=false;mu.qView='songs';}renderMuPanels();break;
  case 'lists':{if(mu.showQ&&mu.qView==='lists')mu.showQ=false;else{mu.showQ=true;mu.qView='lists';mu.showRes=false;}renderMuPanels();if(mu.showQ)setTimeout(()=>muRoot()?.querySelector('.iw-mu-queue')?.scrollIntoView({block:'center',behavior:'smooth'}),30);break;}
  case 'view':mu.qView=v==='lists'?'lists':'songs';renderMuPanels();break;
  case 'dmode':{const m=mstate();if(m.dmode!=='heart'&&!(nApi()&&nCk())){window.toastr?.info?.('心动模式需要先登录网易云账号','iwas');break;}m.dmode=m.dmode==='heart'?'daily':'heart';save();renderMuPanels();window.toastr?.info?.(m.dmode==='heart'?'已切换到心动模式，点右边按钮载入':'已切换到每日推荐，点右边按钮载入','iwas');break;}
  case 'daily':dailyAction();break;
  case 'import':importFrom(el);break;
  case 'swl':switchList(v,true);break;
  case 'cover':pickImage('plist:'+v);break;
  case 'ren':renameList(v);break;
  case 'dell':delList(v);break;
  case 'newl':newListPrompt();break;
  case 'cp':mu.cpIdx=Number(v);renderMuPanels();break;
  case 'cpx':mu.cpIdx=null;renderMuPanels();break;
  case 'cpto':copySong(mu.cpIdx,v);break;
  case 'cpnew':{const n=askText('新歌单名称','');if(!n)break;const m=mstate(),l={id:'l'+Date.now().toString(36),name:n.slice(0,24),cover:'',idx:0,queue:[]};m.lists.push(l);copySong(mu.cpIdx,l.id);break;}
  case 'cpall':copyWholeList(v);break;
  case 'refl':{const l=mstate().lists.find(x=>x.id===v);if(!l)break;if(l.daily)dailyAction();else if(l.src)importPlaylist(l.src,l.id);break;}
  case 'acc':muKeepForm(el.closest('.iw-mu-queue'));mu.showAcc=!mu.showAcc;if(!mu.showAcc)lgStop();renderMuPanels();break;
  case 'lgqr':muKeepForm(el.closest('.iw-mu-queue'));lgQr();break;
  case 'lgmode':muKeepForm(el.closest('.iw-mu-queue'));lgStop();LG.mode=v;LG.img='';LG.msg='';renderMuPanels();break;
  case 'lgsend':muKeepForm(el.closest('.iw-mu-queue'));lgSend(el.closest('.iw-mu-queue'));break;
  case 'lgsms':muKeepForm(el.closest('.iw-mu-queue'));lgSms(el.closest('.iw-mu-queue'));break;
  case 'lghelp':muKeepForm(el.closest('.iw-mu-queue'));mu.showHelp=!(mu.showHelp!==false);renderMuPanels();break;
  case 'accnote':muKeepForm(el.closest('.iw-mu-queue'));mu.showNote=!mu.showNote;renderMuPanels();break;
  case 'acccl':{const m=mstate();m.cookie='';mu.fck='';save();renderMuPanels();window.toastr?.success?.('已清除登录凭证','iwas');break;}
  case 'accsave':{const q=el.closest('.iw-mu-queue'),a=q?.querySelector('.iw-mu-fapi'),c=q?.querySelector('.iw-mu-fck'),m=mstate();m.api=(a?.value||'').trim().replace(/\/+$/,'');m.cookie=(c?.value||'').trim();mu.fapi=m.api;mu.fck=m.cookie;save();renderMuPanels();window.toastr?.success?.('已保存','iwas');break;}
 }}
async function retryAlt(){const m=mstate(),i=m.idx,song=m.queue[i],tok=playTok;if(!song||!mu.tried||mu.triedIdx!==i||mu.altN>=8)return false;mu.altN++;mu.loading=true;mu.msg='换个音源试试…';updateMusicUI();
 const r=await resolveUrl(song,mu.tried);if(tok!==playTok)return true;if(!r)return false;au.dataset.real='1';au.src=r.url;loadedIdx=i;try{await au.play();}catch(e){}return true;}
function onMusicFail(){retryAlt().then(ok=>{if(!ok)musicFailNext();}).catch(()=>musicFailNext());}
function musicFailNext(){mu.fails++;mu.loading=false;mu.playing=false;mu.msg='播放失败';updateMusicUI();if(mu.fails<3&&mstate().queue.length>1)setTimeout(()=>stepMusic(1),600);}
/* 以播放器真实状态为准补齐界面：不再只依赖事件，回到前台、定时都会校正 */
let msKey='';
function muSession(s){try{const ms=navigator.mediaSession;if(!ms||!s)return;const k=s.id+'|'+s.name;if(k===msKey)return;msKey=k;
 const cv=safeUrl(s.cover);ms.metadata=new MediaMetadata({title:String(s.name||''),artist:String(s.artist||''),artwork:cv?[{src:cv,sizes:'300x300'}]:[]});
 if(!muSession.h){muSession.h=1;ms.setActionHandler('previoustrack',()=>stepMusic(-1));ms.setActionHandler('nexttrack',()=>stepMusic(1));}}catch(e){}}
function muTick(force){const r=muRoot();if(!r)return;const m=mstate(),q=m.queue,key=m.idx+'|'+(q[m.idx]?q[m.idx].id:'')+'|'+q.length;
 if(au.dataset.real==='1'&&au.getAttribute('src')){const act=!au.paused&&!au.ended;
  if(act&&!mu.playing)mu.playing=true;
  if(act&&mu.loading&&au.readyState>=3){mu.loading=false;mu.msg='';}
  if(!act&&mu.playing&&!mu.loading&&!au.seeking)mu.playing=false;
  if(au.ended&&mu.endFor!==playTok+':'+loadedIdx&&!mu.loading){mu.endFor=playTok+':'+loadedIdx;muEnded();}}
 const on=r.classList.contains('playing');
 if(force||key!==mu.shownKey||on!==mu.playing||r.classList.contains('loading')!==mu.loading)updateMusicUI();else updateProgress();}
function muEnded(){if(au.dataset.real!=='1')return;const m=mstate();if(m.mode===2){au.currentTime=0;au.play().catch(()=>{});return;}if(m.mode===3){mu.playing=false;updateMusicUI();return;}stepMusic(1);}
function muBack(){mu.seeking=false;muTick(true);setTimeout(()=>muTick(true),400);setTimeout(()=>muTick(true),1500);}
function initMusic(){
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)muBack();});window.addEventListener('pageshow',muBack);window.addEventListener('focus',muBack);
 document.addEventListener('pointerup',()=>{if(mu.seeking)setTimeout(()=>{mu.seeking=false;},500);},true);
 setInterval(()=>{if(idleScroll())muTick(false);},1000);
 let sx=null,moved=false;
 document.addEventListener('pointerdown',e=>{const c=e.target.closest('#iw-home-grid .iw-mu-card');if(c){sx=e.clientX;moved=c.classList.contains('l')?-1:c.classList.contains('r')?1:0;}else sx=null;},true);
  document.addEventListener('pointercancel',()=>{sx=null;},true);
  document.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx,k=moved;sx=null;if(Math.abs(dx)>36)stepMusic(dx<0?1:-1);else if(k)stepMusic(k);else toggleMusic();},true);
 ['timeupdate','durationchange','loadedmetadata'].forEach(ev=>au.addEventListener(ev,updateProgress));
 au.addEventListener('play',()=>{if(au.dataset.real!=='1')return;mu.playing=true;updateMusicUI();});
 au.addEventListener('playing',()=>{if(au.dataset.real!=='1')return;mu.loading=false;mu.playing=true;mu.msg='';mu.fails=0;updateMusicUI();});
 au.addEventListener('pause',()=>{if(au.dataset.real!=='1')return;mu.playing=false;updateMusicUI();});
 au.addEventListener('waiting',()=>{if(au.dataset.real!=='1')return;mu.loading=true;updateMusicUI();});
 au.addEventListener('ended',()=>{mu.endFor=playTok+':'+loadedIdx;muEnded();});
 au.addEventListener('error',()=>{if(au.dataset.real!=='1'||!au.getAttribute('src'))return;onMusicFail();});}
function bind(){
 document.addEventListener('click',e=>{
  const ucp=e.target.closest('[data-ucprof]');if(ucp){ucProfAct(ucp.dataset.ucprof);return;}
   const ucr=e.target.closest('[data-ucreg]');if(ucr){ucPick(ucr.dataset.ucreg);return;}
   const ucz=e.target.closest('[data-ucreset]');if(ucz){ucReset([ucz.dataset.ucreset]);return;}
   if(e.target.closest('[data-ucregreset]')){ucReset(ucSel==='base'?UC_BASEIDS:(UC_ITEMS[ucSel]||[]).map(x=>x[0]));return;}
   if(e.target.closest('[data-ucall]')){if(window.confirm('把当前模式下所有自定义配色恢复默认？')){const st=ucStore();Object.keys(st).forEach(k=>delete st[k]);applyUiColors();save();renderUiColor();}return;}
   const open=e.target.closest('[data-open]');if(open){panel(open.dataset.open,true);if(open.dataset.open==='manager')renderMgr();return;}
  const cr=e.target.closest('[data-car]');if(cr&&!e.target.closest('#iw-editor')){const [id,d]=cr.dataset.car.split(':');car[id]=(car[id]||0)+Number(d);renderHome();return;}
  const swp=e.target.closest('[data-sw-pick]');if(swp){const [t,...r]=swp.dataset.swPick.split(':');swSel=recentList().find(x=>x.type===t&&String(x.id)===r.join(':'))||swSel;renderSwitcher();return;}
  const oc=e.target.closest('[data-open-chat]');if(oc){const [t,...r]=oc.dataset.chatRef.split(':');openChat(oc.dataset.openChat,t,r.join(':'));return;}
  if(e.target.closest('[data-mask-add]')){maskCfg().names.push('');save();renderMaskUI();const inputs=$$('#iw-mask-name-list [data-mask-name]');inputs[inputs.length-1]?.focus();return;}
  const maskRemove=e.target.closest('[data-mask-remove]');if(maskRemove){maskCfg().names.splice(Number(maskRemove.dataset.maskRemove),1);save();renderMaskUI();return;}
  if(e.target.closest('[data-ce-toggle]')){const on=!ceCfg().enabled;ceCfg().enabled=on;save();ceSync();renderCeUI();return;}
  if(e.target.closest('[data-mask-toggle],#iw-mask-enabled')){const on=!maskCfg().enabled;maskCfg().enabled=on;save();maskApply();renderMaskUI();return;}
  if(e.target.closest('[data-mask-open]')){$('#iw-chat-main').hidden=true;$('#iw-mask-page').hidden=false;renderMaskUI();return;}
  if(e.target.closest('[data-mask-back]')){$('#iw-mask-page').hidden=true;$('#iw-chat-main').hidden=false;renderMaskUI();return;}
  const mm=e.target.closest('[data-mask-mode]');if(mm){$$('[data-mask-mode]').forEach(b=>b.classList.toggle('on',b===mm));maskCfg().mode=mm.dataset.maskMode;renderMaskUI();return;}
  if(e.target.closest('[data-mask-upload]')){$('#iw-mask-file')?.click();return;}
  if(e.target.closest('[data-mask-save]')){maskSaveFromUI();return;}
  if(e.target.closest('[data-mask-reset]')){maskCfg().enabled=false;save();maskApply();renderMaskUI();return;}
  if(e.target.closest('[data-new-chat]')){newChat();return;}
  if(e.target.id===BACK){panel('sidebar',false);panel('manager',false);return;}
  const close=e.target.closest('[data-close]');if(close){panel(close.dataset.close,false);return;}
  /* layout editor: select first, then image click imports */
  const ed=e.target.closest('#iw-editor');
  if(ed){const imgEl=e.target.closest('[data-img]');if(e.target.closest('[data-handle]'))return;const blk=e.target.closest('.iw-block');
   if(blk){if(imgEl&&selId===blk.dataset.block){pickImage(imgEl.dataset.img);return;}select(blk.dataset.block);return;}
   if(e.target.closest('[data-docksel]')){select('dock');return;}
    if(e.target.closest('[data-modsel]')){select('mod');return;}
   if(e.target.closest('[data-headsel]')){if(imgEl&&selId==='head'){pickImage('head');return;}select('head');return;}return;}
  const mua=e.target.closest('[data-mu]');if(mua){musicAction(mua.dataset.mu,mua);return;}
  if(e.target.closest('[data-fitauto]')){const f=settings().dockFit;f.auto=f.auto===false;save();fitDock();renderPanel();return;}
  if(e.target.closest('[data-fitnow]')){fitDock();window.toastr?.info?.(fitText(),'iwas');return;}
  const bks=e.target.closest('[data-bks]');if(bks){const id=bks.dataset.bks;bkSel[id]=bkSel[id]?0:1;bks.classList.toggle('on',!!bkSel[id]);bks.setAttribute('aria-checked',!!bkSel[id]);return;}
  const bka=e.target.closest('[data-bk]');if(bka){backupAction(bka.dataset.bk);return;}
  const wpk=e.target.closest('[data-wgpick]');if(wpk){const b=findBlock(selId);if(b){b.wg=wpk.dataset.wgpick==='live'?'':wpk.dataset.wgpick;touched();renderPanel();}return;}
  const wga=e.target.closest('[data-wga]');if(wga){widgetAction(wga.dataset.wga);return;}
  const hb=e.target.closest('[data-hb]');if(hb){const h=settings().hide,k=hb.dataset.hb+'Btn';h[k]=!h[k];save();applyHide();hb.classList.toggle('on',h[k]);hb.setAttribute('aria-checked',h[k]);return;}
  const hk=e.target.closest('[data-hk]');if(hk){const arr=settings().hide[hk.dataset.hg],key=hk.dataset.hk,i=arr.indexOf(key);if(i<0)arr.push(key);else arr.splice(i,1);save();applyHide();hk.classList.toggle('on',i<0);hk.setAttribute('aria-checked',i<0);return;}
  const pf=e.target.closest('[data-perf]')?.dataset.perf;if(pf){if(pf==='check')perfCheck();else if(pf==='record')perfRecord();else if(pf==='turbo')perfTurbo(true);else if(pf==='restore')perfTurbo(false);else if(pf.startsWith('load:'))perfLoad(Number(pf.slice(5)));else{const p=perfCfg();p[pf]=pf==='norefresh'?p[pf]===false:!p[pf];save();perfApply();readRender();}return;}
  if(e.target.closest('[data-list-toggle]')){const st=settings();st.listFold=st.listFold!==true;save();listRender();return;}
  const hd=e.target.closest('[data-hd]');if(hd){hdAction(hd.dataset.hd);return;}
  if(e.target.closest('[data-awake]')){awakeToggle();return;}
  const rd=e.target.closest('[data-read]');if(rd){if(rd.dataset.read==='now'){if(readJump())panel('sidebar',false);else window.toastr?.info?.('还没有角色回复','iwas');}else{const st=settings();st.autoTop=st.autoTop===false;save();readRender();}return;}
  const kaB=e.target.closest('[data-ka]');if(kaB){kaAction(kaB.dataset.ka);return;}
  const hf=e.target.closest('[data-hfold]');if(hf){const s=settings();s.hideOpen[hf.dataset.hfold]=!s.hideOpen[hf.dataset.hfold];save();renderHide();return;}
  const hall=e.target.closest('[data-hall]');if(hall){const [g,m]=hall.dataset.hall.split(':');settings().hide[g]=m==='1'?hideItems(g).map(x=>x.key):[];save();applyHide();renderHide();return;}
  if(e.target.closest('[data-hreset]')){const h=settings().hide;h.wandBtn=false;h.optBtn=false;h.wand=[];h.opt=[];save();applyHide();renderHide();window.toastr?.success?.('已全部恢复显示','iwas');return;}
  const swt=e.target.closest('[data-sw-toggle]');if(swt){toggleSw(swt.dataset.swToggle==='foot');return;}
  const v=e.target.closest('[data-view-open]');if(v){view(v.dataset.viewOpen);return;}
  const back=e.target.closest('[data-back]');if(back){view(back.dataset.back||'home');return;}
  const im=e.target.closest('[data-img]');if(im){pickImage(im.dataset.img);return;}
  const res=e.target.closest('[data-result]');if(res){jump(Number(res.dataset.result));resDismissed=true;renderResults();$('#iw-search-input')?.blur();return;}
  const native=e.target.closest('[data-open-native-chats]');if(native){const el=$('#past_chat')||$('#past_chat_button')||$('#chat-history-button');if(el)el.click();else window.toastr?.info?.('请从酒馆原生聊天记录入口切换聊天。','iwas');return;}
  const pick=e.target.closest('[data-pick-type]');if(pick){clickNativeCharacter(pick.dataset.pickType,pick.dataset.pickId);setTimeout(()=>{rememberCurrent();renderSwitcher();},650);return;}
  const chatPick=e.target.closest('[data-chat-value]');if(chatPick){const nat=$('#past_chat');if(nat?.tagName==='SELECT'){nat.value=chatPick.dataset.chatValue;nat.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(renderSwitcher,500);}return;}
  const profile=e.target.closest('[data-profile]');if(profile){avLook(profile.dataset.profile);avAdjSide='';renderAvatars();return;}
  const slot=e.target.closest('[data-avatar-slot]');if(slot){pickImage('avatar:'+slot.dataset.avatarSlot);return;}
  const side=e.target.closest('[data-adj-side]');if(side){avAdjSide=avAdjSide===side.dataset.adjSide?'':side.dataset.adjSide;renderAvatars();return;}
  const aa=e.target.closest('[data-avatar-action]')?.dataset.avatarAction;if(aa){const lib=avLib(),cur=avView(),input=$('#iw-profile-name'),name=input.value.trim();
  if(aa==='new'){const p={...structuredClone(cur),id:avNewId(),name:name||`存档 ${lib.length}`};lib.push(p);input.value='';avLook(p.id);save();avRefresh();}
  if(aa==='rename'){if(!name){window.toastr?.info?.('先在输入框里写好新名字，再点改名','iwas');return;}if(cur.id==='orig')return;cur.name=name;input.value='';save();avRefresh();}
  if(aa==='apply')persistAvatar();
  if(aa==='clear-orig'&&cur.id==='orig'){cur.char='';cur.user='';delete cur.adj;save();avRefresh();window.toastr?.success?.('已恢复用角色卡和用户原本的头像','iwas',{timeOut:1500});}
  if(aa==='adj-reset'&&cur.adj){delete cur.adj[avAdjSide];save();avRefresh();}
  if(aa==='delete'&&cur.id!=='orig'&&confirm(`从头像库删除「${cur.name}」？所有聊天都会看不到它。`)){const st=settings(),used=avCur()===cur;st.avatarGone ||= [];st.avatarGone.push(avKey(cur));lib.splice(lib.indexOf(cur),1);if(used)avSelect('orig');avLook('');save();avRefresh();}
  return;}
  if(e.target.closest('#iw-quote-on')){const k=$('#iw-quote-on');k.classList.toggle('on');const on=k.classList.contains('on');k.setAttribute('aria-checked',on);chatData().quote.enabled=on;quoteMirrorSet(on);saveChat();applyQuoteToMessages();return;}
  if(e.target.closest('#iw-quote-keep')){const k=$('#iw-quote-keep');k.classList.toggle('on');k.setAttribute('aria-checked',k.classList.contains('on'));chatData().quote.keepDeco=k.classList.contains('on');saveChat();applyQuoteToMessages();renderQuoteProfiles();return;}
  if(e.target.closest('#iw-status-font')){const f=bodyFontCfg();f.statusFont=f.statusFont===false;save();renderBodyFont();applyBodyFont();return;}
  if(e.target.closest('#iw-qfont-enabled')){const k=$('#iw-qfont-enabled'),q=chatData().quote;k.classList.toggle('on');q.fontEnabled=k.classList.contains('on');k.setAttribute('aria-checked',String(q.fontEnabled));saveChat();applyQuoteTypography();updateQFontPreview();return;}
  const stp=e.target.closest('.iw-step[data-step]');if(stp){const r=stp.closest('.iw-font-range')?.querySelector('input[type=range]');if(r){const st=Number(r.step)||1,dec=(String(r.step).split('.')[1]||'').length;let v=Number(r.value)+st*Number(stp.dataset.step);v=Math.min(Number(r.max),Math.max(Number(r.min),v));r.value=v.toFixed(dec);r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));}return;}
  const ftab=e.target.closest('[data-ftab]');if(ftab){setFontTab(ftab.dataset.ftab);return;}
  if(e.target.closest('[data-body-color-save]')){const f=bodyFontCfg(),c=f.globalFontColor||$('#iw-body-font-color')?.value;if(c&&!f.savedColors.includes(c))f.savedColors.unshift(c);f.savedColors=f.savedColors.slice(0,24);save();renderBodyFont();return;}
  const bcp=e.target.closest('[data-body-color-pick]');if(bcp){bodyFontCfg().globalFontColor=bcp.dataset.bodyColorPick;save();renderBodyFont();applyBodyFont();return;}
  if(e.target.closest('[data-body-font-save]')){applyBodyFont();save();window.toastr?.success?.('正文字体设置已应用','iwas');return;}
  if(e.target.closest('[data-body-font-reset]')){settings().bodyFont={family:'',globalFontSize:null,chatFontSize:null,fontWeight:null,letterSpacing:null,lineHeight:null,globalFontColor:'',savedColors:[]};save();renderBodyFont();applyBodyFont();return;}
  const bfd=e.target.closest('[data-body-font-default]');if(bfd){bodyFontCfg()[bfd.dataset.bodyFontDefault]=null;save();renderBodyFont();applyBodyFont();return;}
  if(e.target.closest('[data-qfont-save]')){saveQFontFromUI();return;}
  if(e.target.closest('[data-qfont-reset]')){const q=chatData().quote;q.fontFamily='';q.fontSize=null;q.fontWeight=null;q.letterSpacing=null;q.lineHeight=null;q.fontEnabled=false;saveChat();renderQFont();applyQuoteTypography();window.toastr?.success?.('引用字体已恢复默认','iwas');return;}
  const qfd=e.target.closest('[data-qfont-default]');if(qfd){const k=qfd.dataset.qfontDefault,q=chatData().quote; q[k]=null;const r=$(`[data-qfont-range="${k}"]`);if(r)r.value=({fontSize:15,fontWeight:600,letterSpacing:0,lineHeight:1.5})[k];const v=$(`[data-qfont-value="${k}"]`);if(v)v.textContent='默认';updateQFontPreview();applyQuoteTypography();saveChat();return;}
  const atg=e.target.closest('[data-adj-toggle]');if(atg){const c=$('#iw-colors');c.classList.toggle('adj-open');atg.classList.toggle('open',c.classList.contains('adj-open'));return;}
  if(e.target.closest('[data-quote-gen]')){const c=qCols();if(c.length===3){const t=tints(c[0].value);c[1].value=t[0];c[2].value=t[1];$$('#iw-colors input[type=range]').forEach(r=>r.value=0);previewQuote();}return;}
  const qp=e.target.closest('[data-qp]');if(qp){const [k,...r]=qp.dataset.qp.split(':'),v=r.join(':'),list=qProfiles();
   if(k==='save'){if(list.length>=30){window.toastr?.info?.('存档已满（30 个）','iwas');return;}const nm=$('#iw-quote-pname');list.push({name:nm.value.trim()||`配色 ${list.length+1}`,...quoteUI()});nm.value='';save();renderQuoteProfiles();window.toastr?.success?.('配色已存档','iwas');}
   else if(k==='use'){const pr=list[Number(v)];if(pr){const d=chatData();d.quote={mode:pr.mode,colors:[...pr.colors],keepDeco:pr.keepDeco!==false,enabled:d.quote?.enabled!==false};saveChat();renderQuote();applyQuoteToMessages();renderHome();}}
   else if(k==='del'){list.splice(Number(v),1);save();renderQuoteProfiles();}
   return;}
  if(e.target.closest('[data-quote-reset]')){const d=chatData();const was=d.quote?.enabled!==false;d.quote=structuredClone(defaults.quote);d.quote.enabled=was;saveChat();renderQuote();applyQuoteToMessages();renderHome();window.toastr?.success?.('已恢复默认字体颜色','iwas');return;}
  if(e.target.closest('[data-quote-save]')){applyQuote();renderHome();return;}
  const bt=e.target.closest('[data-beauty]')?.dataset.beauty;if(bt){if(bt==='pick')$('#iw-beauty-file').click();if(bt==='shuffle')beautyShuffle();if(bt==='color')beautyRecolor();if(bt==='undo')beautyUndo();return;}
  const ca=e.target.closest('[data-css-action]')?.dataset.cssAction;if(ca){const s=settings();if(ca==='save'){const name=$('#iw-css-name').value.trim()||`样式 ${s.cssProfiles.length+1}`;s.cssProfiles.push({name,css:$('#iw-css-editor').value});s.activeCss=s.cssProfiles.length-1;save();renderCss();}if(ca==='apply'){const p=s.cssProfiles[Number($('#iw-css-select').value)];if(p){s.activeCss=Number($('#iw-css-select').value);s.customCss=p.css;$('#iw-css-editor').value=p.css;applyCss(p.css);save();}}if(ca==='delete'){s.cssProfiles.splice(Number($('#iw-css-select').value),1);save();renderCss();}if(ca==='apply-editor'){s.customCss=$('#iw-css-editor').value;applyCss(s.customCss);save();}return;}
  if(e.target.closest('[data-widget-save]')){const s=settings();s.widgetText=$('#iw-widget-text').value;s.widgetCss=$('#iw-widget-css').value;save();renderWidgetStyle();renderHome();window.toastr?.success?.('小组件已保存','iwas');return;}
  if(e.target.closest('[data-dockfollowpanels]')){const d=dockCfg();d.followPanels=d.followPanels!==true;save();applyFollow(true);renderPanel();return;}
  if(e.target.closest('[data-dockfollow]')){const d=dockCfg();d.followTheme=d.followTheme===false;save();applyDock();applyFollow(true);renderPanel();return;}
  const dki=e.target.closest('[data-dockicon]');if(dki){const [sd,nm]=dki.dataset.dockicon.split(':');const d=dockCfg();d['icon'+sd]=nm;d['img'+sd]='';save();applyDock();renderEditor();return;}
  const dkc=e.target.closest('[data-dockclear]');if(dkc){dockCfg()['img'+dkc.dataset.dockclear]='';save();applyDock();renderEditor();return;}
  if(e.target.closest('[data-modreset]')){settings().modBox={};save();applyModBox();renderEditor();return;}
  if(e.target.closest('[data-dockreset]')){settings().dock=structuredClone(defaults.dock);settings().dockFit=structuredClone(defaults.dockFit);save();applyDock();renderEditor();return;}
  const sk=e.target.closest('[data-skin]');if(sk){const s=settings(),was=s.skin,nv=was===sk.dataset.skin?'':sk.dataset.skin;s.skin=nv;skinApply(nv||(s.theme==='dark'?'__dark':''));lookStore();applyTheme();renderSettings();renderHome();return;}
  const th=e.target.closest('[data-theme]');if(th){const s=settings(),was=s.skin;s.theme=th.dataset.theme;s.skin='';skinApply(s.theme==='dark'?'__dark':'');lookStore();applyTheme();renderSettings();renderHome();return;}
  const lsb=e.target.closest('[data-ls]');if(lsb){lsAction(lsb.dataset.ls);return;}
  if(e.target.closest('[data-layout-reset]')){if(confirm('恢复默认布局？自定义卡片会被清除。')){const s=settings();s.layout=defaultLayout();s.skinBackup=null;if(s.skin)skinApply(s.skin);else if(s.theme==='dark')skinApply('__dark');save();selId=null;renderHome();}return;}
  const add=e.target.closest('[data-add]');if(add){addBlock(add.dataset.add);return;}
  const txr=e.target.closest('[data-txreset]');if(txr){const [sc,c]=txr.dataset.txreset.split(':'),o=txOf(sc,false);if(o){delete o[c+'S'];delete o[c+'C'];}save();if(sc==='head')applyHeadTx();else{renderEditorFrame();renderHome();}renderPanel();return;}
  const mkr=e.target.closest('[data-bmaskreset]');if(mkr){const b=findBlock(selId);if(b){delete b.mask;save();renderEditorFrame();renderHome();renderPanel();}return;}
  const bsc=e.target.closest('[data-bscale]');if(bsc){const b=findBlock(selId);if(b){const v=Number(bsc.dataset.bscale);b.scale=v?Math.min(1.5,Math.max(.5,Math.round(((Number(b.scale)||1)+v*.1)*10)/10)):1;touched();renderPanel();}return;}
   const hsc=e.target.closest('[data-hscale]');if(hsc){const [k,d]=hsc.dataset.hscale.split(':');const s=settings(),key=k+'Scale',v=Number(d);s[key]=v?Math.min(1.5,Math.max(.5,Math.round(((Number(s[key])||1)+v*.1)*10)/10)):1;save();applyScales();renderEditorFrame();renderPanel();return;}
   const bs=e.target.closest('[data-bsize]');if(bs){const b=findBlock(selId);if(b){b.size=bs.dataset.bsize;touched();renderPanel();}return;}
  const bm=e.target.closest('[data-bmove]');if(bm){moveBlock(selId,Number(bm.dataset.bmove));return;}
  if(e.target.closest('[data-bdel]')){const s=settings();s.layout=s.layout.filter(b=>b.id!==selId);selId=null;save();renderEditor();renderHome();return;}
  const cfb=e.target.closest('[data-cfirst]');if(cfb){const b=findBlock(selId);if(b){b.customFirst=cfb.dataset.cfirst==='1';touched();renderPanel();}return;}
   const br=e.target.closest('[data-btnreset]');if(br){const b=findBlock(selId);if(b){delete b.btnImgs;touched();renderPanel();}return;}
   const bc=e.target.closest('[data-bclear]');if(bc){const b=findBlock(selId);if(b){b[bc.dataset.bclear]='';touched();renderPanel();}return;}
  const bd=e.target.closest('[data-bimgdel]');if(bd){const b=findBlock(selId);if(b){b.imgs.splice(Number(bd.dataset.bimgdel),1);touched();renderPanel();}return;}
  const manager=e.target.closest('[data-manager]')?.dataset.manager;if(manager==='refresh')renderMgr();if(manager==='top')jumpAllow(),$('#chat')?.scrollTo({top:0,behavior:'smooth'});if(manager==='bottom'){const c=$('#chat');c?.scrollTo({top:c.scrollHeight,behavior:'smooth'});}
 });
 document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset?.maskName!==undefined){maskCfg().names[Number(t.dataset.maskName)]=t.value;saveSoon();return;}
  if(t.id==='iw-mask-width'){const v=$('#iw-mask-width-v');if(v)v.textContent=t.value;const pv=$('#iw-mask-preview'),c=maskCfg();if(pv&&c.image)pv.innerHTML=`<img src="${c.image}" style="width:${t.value}px;height:auto;max-width:100%">`;c.width=Number(t.value);saveSoon();return;}

  if(t.dataset?.uc!==undefined){const st=ucStore();st[t.dataset.uc]=t.value;applyUiColors();saveSoon();$(`[data-ucreset="${t.dataset.uc}"]`)?.classList.remove('dim');return;}
  if(t.id==='iw-search-input'){resDismissed=false;clearTimeout(timer);timer=setTimeout(()=>search(t.value),120);}
  if(t.classList?.contains('iw-mu-q'))mu.q=t.value;
  if(t.classList?.contains('iw-mu-range')){mu.seeking=true;const dur=isFinite(au.duration)?au.duration:0;t.style.setProperty('--p',(t.value/10)+'%');const c=t.closest('.iw-mu')?.querySelector('.cur');if(c)c.textContent=ft(dur*t.value/1000);}
  if(t.dataset?.adj){const i=Number(t.dataset.adj.split(':')[0]),row=t.closest('.iw-color'),c=qCols();if(i>0&&c[i]&&c[i-1]){c[i].value=shiftHex(c[i-1].value,Number(row.querySelector('[data-adj$=":h"]').value),Number(row.querySelector('[data-adj$=":l"]').value));}}
  if(t.dataset?.hex){let v=t.value.trim().replace(/^[#＃]/,'');if(/^[0-9a-f]{3}$/i.test(v))v=v.replace(/./g,'$&$&');const c=qCols()[Number(t.dataset.hex)];if(c&&/^[0-9a-f]{6}$/i.test(v))c.value='#'+v.toLowerCase();}
  if(t.id==='iw-quote-mode'||t.closest?.('#iw-colors'))previewQuote();
  if(t.dataset?.bodyFontRange){const k=t.dataset.bodyFontRange,v=Number(t.value),f=bodyFontCfg();f[k]=v;const o=$(`[data-body-font-value="${k}"]`);if(o)o.textContent=v+(k==='chatFontSize'||k==='globalFontSize'||k==='letterSpacing'?'px':k==='lineHeight'?'倍':'');applyBodyFontSoon();saveSoon();}
  if(t.id==='iw-body-font-family'){bodyFontCfg().family=t.value||'';applyBodyFont();saveSoon();}
  if(t.id==='iw-body-font-color-text'){bodyFontCfg().globalFontColor=/^#[0-9a-f]{6}$/i.test(t.value.trim())?t.value.trim():'';applyBodyFontSoon();saveSoon();}
  if(t.id==='iw-body-font-color'){bodyFontCfg().globalFontColor=t.value;$('#iw-body-font-color-text').value=t.value;applyBodyFontSoon();saveSoon();}
  if(t.dataset?.avAdj){const p=avView(),k=t.dataset.avAdj;p.adj ||= {};p.adj[avAdjSide]={...avAdj(p,avAdjSide),[k]:Number(t.value)};const o=$(`[data-av-value="${k}"]`);if(o)o.textContent=t.value+'%';const im=$(`.iw-slot-img img[data-side="${avAdjSide}"]`);if(im)avStyle(im,avAdj(p,avAdjSide));applyAvatars();}
  if(t.dataset?.qfontRange){const q=chatData().quote,k=t.dataset.qfontRange,v=Number(t.value);q[k]=v;const out=$(`[data-qfont-value="${k}"]`);if(out)out.textContent=v+(k==='fontSize'||k==='letterSpacing'?'px':k==='lineHeight'?'倍':'');applyQuoteTypography();}
  if(t.id==='iw-qfont-family'){chatData().quote.fontFamily=t.value||'';applyQuoteTypography();}
  

  if(t.dataset?.bf){const b=findBlock(selId);if(b){b[t.dataset.bf]=t.dataset.bf==='img'?safeUrl(t.value):t.value;touched();}}
  if(t.dataset?.df){dockCfg()[t.dataset.df]=t.value;saveSoon();applyDock();renderEditorFrame();}
  if(t.dataset?.tx){const [sc,k]=t.dataset.tx.split(':'),o=txOf(sc,true);if(o){let v=t.value;if(k.endsWith('S')){v=Number(v);if(v<8)v=0;const lb=$(`[data-txv="${t.dataset.tx}"]`);if(lb)lb.textContent=v?v+'px':'默认';}
   if(v)o[k]=v;else delete o[k];const rb=$(`[data-txreset="${sc}:${k[0]}"]`);if(rb)rb.classList.remove('dim');
   if(sc==='head'){saveSoon();applyHeadTx();}else{saveSoon();renderEditorFrame();renderHome();}}}
  if(t.dataset?.bmask!==undefined){const b=findBlock(selId);if(b){const v=Number(t.value);b.mask=v/100;const lb=$('[data-maskv]');if(lb)lb.textContent=v;saveSoon();renderEditorFrame();renderHome();}}
  if(t.dataset?.mr){const m=modCfg();m[t.dataset.mr]=Number(t.value);const o=$(`[data-mv="${t.dataset.mr}"]`);if(o)o.textContent=t.value;saveSoon();applyModBox();renderEditorFrame();}
  if(t.dataset?.dr){const v=Number(t.value);dockCfg()[t.dataset.dr]=v;const o=$(`[data-dv="${t.dataset.dr}"]`);if(o)o.textContent=v;saveSoon();applyDock();renderEditorFrame();}
  if(t.dataset?.fr){const v=Number(t.value);settings().dockFit.extra=v;const o=$('[data-fv]');if(o)o.textContent=v;saveSoon();fitDock();}
  if(t.dataset?.ff){settings().dockFit.sel=t.value;saveSoon();fitDock();}
  if(t.dataset?.hf){settings()[t.dataset.hf]=t.value;saveSoon();applyHead();renderEditorFrame();}});
 document.addEventListener('change',e=>{if(e.target.id==='iw-beauty-file'){const fs=Array.from(e.target.files||[]);e.target.value='';beautyRun(fs);return;}if(e.target.dataset?.avAdj){save();return;}if(e.target.id==='iw-body-font-file'){const f=e.target.files?.[0];e.target.value='';if(f)importBodyFontFile(f);return;}if(e.target.id==='iw-qfont-file'){const f=e.target.files?.[0];e.target.value='';if(f)importQFontFile(f);return;}if(e.target.dataset?.qfontRange){saveChat();return;}if(e.target.id==='iw-qfont-family'){saveChat();return;}if(e.target.id==='iw-mask-file'){const f=e.target.files?.[0];e.target.value='';if(f){if(f.size>3*1024*1024){window.toastr?.warning?.('图片请控制在 3MB 以内','iwas');return;}const r=new FileReader();r.onload=()=>{maskCfg().image=String(r.result||'');maskCfg().mode='image';save();renderMaskUI();};r.readAsDataURL(f);}return;}if(e.target.id==='iw-bk-file'){const f=e.target.files?.[0];e.target.value='';if(f)f.text().then(bkImport).catch(()=>window.toastr?.error?.('文件读取失败','iwas'));return;}if(e.target.id==='iw-wg-file'){const f=e.target.files?.[0];e.target.value='';if(f)f.text().then(importWidgets).catch(()=>window.toastr?.error?.('文件读取失败','iwas'));return;}if(e.target.id==='iw-image-input'){handleImage(e.target.files?.[0]);e.target.value='';}if(e.target.classList?.contains('iw-mu-range')){const dur=isFinite(au.duration)?au.duration:0;if(dur&&au.dataset.real==='1')au.currentTime=dur*e.target.value/1000;mu.seeking=false;updateProgress();}});
 document.addEventListener('keydown',e=>{if(e.target.classList?.contains('iw-mu-q')&&e.key==='Enter'){e.preventDefault();musicSearch(e.target.value);return;}if(e.target.classList?.contains('iw-mu-imp')&&e.key==='Enter'){e.preventDefault();importFrom(e.target);return;}if(e.target.id==='iw-search-input'&&e.key==='Enter'){e.preventDefault();if(results.length)jump(e.shiftKey?active-1:active+1);}if(e.key==='Escape'){panel('sidebar',false);panel('manager',false);}});
 document.addEventListener('focusin',e=>{if(e.target.id==='iw-search-input'&&resDismissed){resDismissed=false;renderResults();}});
 document.addEventListener('pointerdown',dragStart,{passive:false});
 document.addEventListener('pointermove',dragMove,{passive:false});
 document.addEventListener('pointerup',dragEnd);document.addEventListener('pointercancel',dragEnd);
}
/* ===== 角色聊天展开：角色列表每张卡右侧小圆点，点击展开该角色全部聊天（可在聊天记录抽屉里开关） ===== */
function ceCfg(){const s=settings();if(!s.charExpand||typeof s.charExpand!=='object')s.charExpand={};if(typeof s.charExpand.enabled!=='boolean')s.charExpand.enabled=true;return s.charExpand;}
const CE_CSS=`
#rm_print_characters_block .character_select{position:relative;padding-right:44px!important}
.cce-btn{position:absolute;right:0;top:0;width:44px;height:100%;z-index:5;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.cce-btn::after{content:'';width:7px;height:7px;border-radius:50%;background:color-mix(in srgb,var(--cce-fg,var(--SmartThemeBodyColor,#888)) 42%,transparent);transition:all .2s;pointer-events:none}
.cce-btn.open::after{background:var(--cce-accent,var(--SmartThemeQuoteColor,currentColor));box-shadow:0 0 0 3px color-mix(in srgb,var(--cce-accent,var(--SmartThemeQuoteColor,currentColor)) 25%,transparent)}
.cce-panel{display:block!important;box-sizing:border-box;flex:0 0 auto!important;max-width:calc(100% - 28px)!important;width:calc(100% - 28px);grid-column:1 / -1;align-self:flex-start!important;flex-shrink:0!important;height:auto;min-height:0!important;max-height:none!important;overflow:visible!important;position:relative;margin:0 8px 8px 20px;padding:4px 0 4px 18px;color:var(--SmartThemeBodyColor,inherit)}
.cce-inner{display:block!important}
.cce-row{position:relative;display:block!important;box-sizing:border-box;width:100%;height:auto!important;min-height:46px;flex:none!important;margin:0!important;padding:6px 4px 6px 42px;cursor:pointer;border-radius:8px;color:var(--cce-fg,var(--SmartThemeBodyColor,inherit))}
.cce-row:hover,.cce-row:active{background:color-mix(in srgb,var(--cce-accent,var(--SmartThemeQuoteColor,#888)) 16%,transparent)}
.cce-row::before{content:'';position:absolute;left:-23px;top:50%;transform:translateY(-50%);width:8px;height:8px;border-radius:50%;background:var(--cce-accent,var(--SmartThemeQuoteColor,#888));z-index:1}
.cce-row:not(:last-child)::after{content:'';position:absolute;left:-20px;top:50%;height:100%;width:2px;background:color-mix(in srgb,var(--cce-accent,var(--SmartThemeQuoteColor,#888)) 38%,transparent)}
.cce-row img{position:absolute;left:4px;top:50%;transform:translateY(-50%);width:30px;height:30px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1.5px var(--cce-line,var(--SmartThemeBorderColor,transparent))}
.cce-top{display:flex!important;align-items:center;gap:6px;min-width:0;white-space:nowrap;overflow:hidden;line-height:1.6}
.cce-time{flex:none;margin-left:auto;padding-left:6px;color:color-mix(in srgb,var(--cce-fg,var(--SmartThemeBodyColor,#888)) 55%,transparent);font-size:.7em;line-height:1.6;white-space:nowrap}
.cce-name{display:block;flex:0 1 auto;min-width:0;font-weight:700;font-size:.9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cce-badge{display:block;flex:none;margin-left:0;white-space:nowrap;background:color-mix(in srgb,var(--cce-accent,var(--SmartThemeQuoteColor,#888)) 24%,transparent)!important;color:var(--cce-fg,var(--SmartThemeBodyColor,inherit))!important;border-radius:999px;padding:0 8px;font-size:.72em;line-height:1.7;opacity:1!important}
.cce-prev{display:block;color:color-mix(in srgb,var(--cce-fg,var(--SmartThemeBodyColor,#888)) 62%,transparent);font-size:.78em;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cce-tip{padding:10px 6px;color:color-mix(in srgb,var(--cce-fg,var(--SmartThemeBodyColor,#888)) 60%,transparent)}
`;
let ceObs=null,ceStyle=null,ceRetry=0;
const ceStrip=f=>String(f).replace(/\.jsonl$/i,'');
function ceFindChar(entity){
 const chars=ctx().characters||[];
 const id=entity.getAttribute('chid')??entity.getAttribute('data-chid')??entity.dataset?.chid??entity.querySelector('[chid]')?.getAttribute('chid')??entity.querySelector('[data-chid]')?.getAttribute('data-chid');
 if(id!=null&&chars[id])return{chid:String(id),ch:chars[id]};
 const src=decodeURIComponent(entity.querySelector('img')?.getAttribute('src')||'');
 let i=chars.findIndex(c=>c.avatar&&src.includes(c.avatar));
 if(i>=0)return{chid:String(i),ch:chars[i]};
 const txt=entity.innerText||'';
 i=chars.findIndex(c=>c.name&&txt.trim().startsWith(c.name));
 if(i>=0)return{chid:String(i),ch:chars[i]};
 return null;}
/* 聊天文件名不是默认格式「角色名 - 日期@时分秒」，就当作备注显示 */
function ceTitle(ch,file){const s=ceStrip(file);const al=aliasGet(ch.avatar,s);if(al)return al;return /^(.+ - )?\d{4}-\d{1,2}-\d{1,2}\s*@\s*\d+h\s*\d+m\s*\d+s(\s*\d+ms)?$/.test(s)?ch.name:s;}
function ceTime(t){let d=new Date(t);const p=n=>String(n).padStart(2,'0');
 if(isNaN(d)&&typeof t==='string'){/* 兼容 "December 28, 2025 1:55am" 这类英文日期 */const m=t.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*([ap]m)?/i);if(m){const mon=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m[1].slice(0,3).toLowerCase());if(mon>=0){let h=+m[4];const ap=(m[6]||'').toLowerCase();if(ap==='pm'&&h<12)h+=12;if(ap==='am'&&h===12)h=0;d=new Date(+m[3],mon,+m[2],h,+m[5]);}}}
 if(isNaN(d))return String(t||'').slice(0,16);
 const yr=d.getFullYear()!==new Date().getFullYear()?String(d.getFullYear()).slice(2)+'-':'';
 return`${yr}${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;}
async function ceFetchChats(ch){
 const c=ctx();
 const headers=typeof c.getRequestHeaders==='function'?c.getRequestHeaders():{'Content-Type':'application/json'};
 const r=await fetch('/api/characters/chats',{method:'POST',headers,body:JSON.stringify({avatar_url:ch.avatar})});
 if(!r.ok)throw new Error('HTTP '+r.status);
 const d=await r.json();
 if(d&&d.error)return[];
 const list=Array.isArray(d)?d:Object.values(d);
 return list.sort((a,b)=>String(b.last_mes||'').localeCompare(String(a.last_mes||'')));}
function ceCloseDrawer(){const p=$('#right-nav-panel'),pinned=$('#rm_button_panel_pin')?.checked;if(p&&p.classList.contains('openDrawer')&&!pinned)$('#rightNavDrawerIcon')?.click();}
async function ceOpenChat(chid,file,row){
 const c=ctx(),name=ceStrip(file);
 if(row)row.style.opacity='.5';
 window.toastr?.info?.('正在打开…','',{timeOut:1200});
 try{
  if(typeof c.openCharacterChat!=='function'){$('#option_select_chat')?.click();}
  else if(!c.groupId&&String(c.characterId)===String(chid))await c.openCharacterChat(name);
  else await openCharChat(chid,name);
  ceCloseDrawer();
 }catch(e){console.error('[iwas] 角色聊天展开',e);window.toastr?.error?.('打开聊天失败：'+e.message);}
 finally{if(row)row.style.opacity='';}}
async function ceTogglePanel(entity,btn){
 const ex=entity.nextElementSibling;
 if(ex&&ex.classList.contains('cce-panel')){ex.remove();btn.classList.remove('open');return;}
 const panel=document.createElement('div');panel.className='cce-panel';
 const inner=document.createElement('div');inner.className='cce-inner';panel.append(inner);
 /* 用内容实际高度定高，避免被外层列表布局撑出空白 */
 const fit=()=>{['height','min-height','max-height'].forEach(k=>panel.style.removeProperty(k));};
 try{const ro=new ResizeObserver(fit);ro.observe(inner);ro.observe(panel);}catch(_){}
 [80,300,900,2000].forEach(ms=>setTimeout(fit,ms));window.addEventListener('resize',fit);try{document.fonts?.ready?.then(fit);}catch(_){}
 inner.addEventListener('load',fit,true);panel._cceFit=fit;
 inner.innerHTML='<div class="cce-tip">加载中…</div>';
 entity.after(panel);btn.classList.add('open');
 try{
  const found=ceFindChar(entity);
  if(!found)throw new Error('找不到这张卡对应的角色');
  const{chid,ch}=found;
  const chats=await ceFetchChats(ch);
  if(!chats.length){inner.innerHTML='<div class="cce-tip">这个角色还没有聊天记录</div>';return;}
  const av=`/thumbnail?type=avatar&file=${encodeURIComponent(ch.avatar)}`;
  inner.innerHTML=chats.map(it=>`<div class="cce-row" data-file="${esc(it.file_name)}"><img src="${av}" loading="lazy"><div class="cce-top"><span class="cce-name">${esc(ceTitle(ch,it.file_name))}</span><span class="cce-badge">${it.chat_items??0} 楼</span><span class="cce-time">${esc(ceTime(it.last_mes))}</span></div><div class="cce-prev">${esc(String(it.mes||'').replace(/\s+/g,' ').slice(0,60))}</div></div>`).join('');
  panel.querySelectorAll('.cce-row').forEach(row=>row.addEventListener('click',e=>{e.stopPropagation();ceOpenChat(chid,row.dataset.file,row);}));
 }catch(e){console.error('[iwas] 角色聊天展开',e);inner.innerHTML=`<div class="cce-tip">加载失败：${esc(e.message)}</div>`;}}
function ceOnClick(e){
 const btn=e.target.closest&&e.target.closest('.cce-btn');if(!btn)return;
 e.stopImmediatePropagation();e.preventDefault();
 const entity=btn.closest('.character_select');if(entity)ceTogglePanel(entity,btn);}
function ceInject(){
 $$('#rm_print_characters_block .character_select:not([data-cce])').forEach(entity=>{
  entity.setAttribute('data-cce','1');
  const btn=document.createElement('div');btn.className='cce-btn';btn.title='展开聊天记录';entity.append(btn);});}
function ceStart(){
 if(ceObs||ceStyle)return;
 const block=$('#rm_print_characters_block');
 if(!block){if(ceRetry++<10)setTimeout(()=>{if(ceCfg().enabled)ceStart();},1500);return;}
 ceStyle=document.createElement('style');ceStyle.id='iw-ce-style';ceStyle.textContent=CE_CSS;document.head.append(ceStyle);
 document.addEventListener('click',ceOnClick,true);
 ceObs=new MutationObserver(ceInject);ceObs.observe(block,{childList:true,subtree:true});
 ceInject();}
function ceStop(){
 ceObs?.disconnect();ceObs=null;ceStyle?.remove();ceStyle=null;
 document.removeEventListener('click',ceOnClick,true);
 $$('.cce-btn,.cce-panel').forEach(n=>n.remove());
 $$('[data-cce]').forEach(n=>n.removeAttribute('data-cce'));}
function ceSync(){try{ceCfg().enabled?ceStart():ceStop();}catch(e){console.warn('[iwas] 角色聊天展开',e);}}
function renderCeUI(){
 const on=!!ceCfg().enabled,q=$('#iw-ce-quick');
 if(q){q.classList.toggle('on',on);q.setAttribute('aria-checked',on);}
 const st=$('#iw-ce-status');if(st)st.textContent=on?'已开启':'已关闭';}
/* ===== 聊天备注名：每个聊天窗口单独设置，互不影响 ===== */
function aliasMap(){const s=settings();if(!s.chatAlias||typeof s.chatAlias!=='object')s.chatAlias={};return s.chatAlias;}
function aliasKey(avatar,chat){return avatar&&chat?String(avatar)+'|'+String(chat).replace(/\.jsonl$/i,''):'';}
function aliasGet(avatar,chat){const k=aliasKey(avatar,chat);return k?String(aliasMap()[k]||''):'';}
function aliasCurChar(){const c=ctx();if(c.groupId)return null;return c.characters?.[c.characterId]||null;}
function aliasCurKey(){const c=ctx(),ch=aliasCurChar();return ch?aliasKey(ch.avatar,c.chatId):'';}
function aliasCur(){const k=aliasCurKey();return k?String(aliasMap()[k]||''):'';}
function aliasNameText(n){let t='';n.childNodes.forEach(x=>{t+=(x.nodeType===1&&x.classList?.contains('iw-mask-node'))?(x.dataset.original||x.textContent):x.textContent;});return t;}
function aliasApply(){
 const root=$('#chat');if(!root)return;
 const ch=aliasCurChar(),al=ch?aliasCur():'',base=ch?.name||ctx().name2||'';
 $$('.mes',root).forEach(m=>{
  if(m.getAttribute('is_user')==='true'||m.getAttribute('is_system')==='true')return;
  const n=m.querySelector('.name_text');if(!n)return;
  const orig=m.getAttribute('ch_name')||base;
  if(al&&(n.dataset.iwAlias||!orig||orig===base)){
   if(aliasNameText(n)!==al){n.textContent=al;}
   n.dataset.iwAlias='1';
  }else if(n.dataset.iwAlias){
   delete n.dataset.iwAlias;if(aliasNameText(n)!==orig)n.textContent=orig;
  }});
 if(typeof maskSchedule==='function'&&maskCfg().enabled)maskSchedule();}
let aliasTimer=0,aliasObs=null,aliasBound=false;
function aliasSchedule(){clearTimeout(aliasTimer);aliasTimer=setTimeout(()=>{try{aliasApply();}catch(e){console.warn('[iwas] alias apply',e);}},120);}
function aliasRenderUI(){
 const inp=$('#iw-alias-input'),hint=$('#iw-alias-hint'),card=$('#iw-alias-card');if(!inp)return;
 const ch=aliasCurChar(),c=ctx(),k=aliasCurKey();
 const ok=!!k;card?.classList.toggle('off',!ok);inp.disabled=!ok;
 inp.placeholder=ok?`当前角色：${ch.name}`:'请先打开一个角色聊天';
 if(document.activeElement!==inp)inp.value=ok?aliasCur():'';
 if(hint)hint.textContent=ok?'仅对当前聊天窗口生效，切换到其他聊天不会自动应用':(c.groupId?'群聊暂不支持备注名':'未打开聊天');}
function aliasSave(v){
 const k=aliasCurKey();if(!k){window.toastr?.warning?.('请先打开一个角色聊天','iwas');return;}
 const m=aliasMap();v=String(v||'').trim().slice(0,40);
 if(v)m[k]=v;else delete m[k];
 const ks=Object.keys(m);if(ks.length>2000)ks.slice(0,ks.length-2000).forEach(x=>delete m[x]);
 save();aliasApply();aliasRenderUI();try{updateFoot();}catch(_){}
 try{swCache={key:'',t:0,list:null};}catch(_){}
 try{renderMgr();}catch(_){}try{if(typeof renderSwitcher==='function')renderSwitcher(true);}catch(_){}
 $$('.cce-btn.open').forEach(b=>{const en=b.closest('.character_select');if(en){b.classList.remove('open');en.nextElementSibling?.classList?.contains('cce-panel')&&en.nextElementSibling.remove();}});
 window.toastr?.success?.(v?'备注名已保存（仅当前聊天窗口）':'已清除备注名','iwas');}
function aliasStart(){
 if(aliasBound)return;aliasBound=true;
 document.addEventListener('click',e=>{
  if(e.target.closest?.('[data-alias-save]')){e.preventDefault();aliasSave($('#iw-alias-input')?.value);return;}
  if(e.target.closest?.('[data-alias-clear]')){e.preventDefault();const i=$('#iw-alias-input');if(i)i.value='';aliasSave('');}});
 document.addEventListener('keydown',e=>{if(e.target?.id==='iw-alias-input'&&e.key==='Enter'){e.preventDefault();aliasSave(e.target.value);}});
 const c=ctx(),ev=c.event_types||c.eventTypes;
 if(c.eventSource&&ev)['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SENT','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED','CHARACTER_MESSAGE_RENDERED','USER_MESSAGE_RENDERED','APP_READY'].forEach(k=>{if(ev[k])c.eventSource.on(ev[k],()=>{aliasSchedule();if(k==='CHAT_CHANGED'){setTimeout(aliasRenderUI,200);setTimeout(()=>{try{updateFoot();}catch(_){}},250);}});});
 const hook=()=>{const chat=$('#chat');if(!chat)return false;aliasObs?.disconnect();aliasObs=new MutationObserver(aliasSchedule);aliasObs.observe(chat,{childList:true,subtree:true});return true;};
 if(!hook()){let n=0;const t=setInterval(()=>{if(hook()||++n>20)clearInterval(t);},1000);}
 aliasSchedule();aliasRenderUI();try{updateFoot();}catch(_){}}
/* ===== 生图记录：当前聊天生成的图片 + 用的是哪个串（只存在本机） ===== */
let genDbP=null,genChatAt=Date.now(),genTimer=0,genScanning=false,genAgain=false,genObs=null,genUrls=[];
const genSeen=new Map();
function genDb(){return genDbP||=new Promise((res,rej)=>{const q=indexedDB.open('iwas_gen',1);q.onupgradeneeded=()=>q.result.createObjectStore('img',{keyPath:'id'}).createIndex('chat','chat');q.onsuccess=()=>res(q.result);q.onerror=()=>{genDbP=null;rej(q.error);};});}
async function genTx(mode,fn){const db=await genDb();return new Promise((res,rej)=>{const t=db.transaction('img',mode),r=fn(t.objectStore('img'));t.oncomplete=()=>res(r?.result);t.onerror=()=>rej(t.error);});}
const genChu=()=>ctx().extensionSettings?.['st-chatu8']||null;
const genNorm=t=>String(t||'').toLowerCase().replace(/[{}\[\]]/g,'').split(/[,，\n]/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
/* 拿图片里写的提示词和每个串比：串里的词至少九成都出现才算，重合越多越优先 */
function genMatch(meta,yushe){if(!meta?.positive)return'';const pos=new Set(genNorm(meta.positive)),neg=new Set(genNorm(meta.negative));let best=[],top=0;
 for(const [name,v] of Object.entries(yushe||{})){const tags=genNorm([v?.fixedPrompt,v?.fixedPrompt_end].filter(Boolean).join(','));if(!tags.length)continue;
  const hit=tags.filter(t=>pos.has(t)).length;if(hit/tags.length<.9)continue;
  const nt=genNorm(v?.negativePrompt),nr=nt.length?nt.filter(t=>neg.has(t)).length/nt.length:0,score=hit+nr;
  if(score>top){top=score;best=[name];}else if(score===top)best.push(name);}
 return best.join(' / ');}
function genComment(o){try{const c=typeof o==='string'?JSON.parse(o):o;const positive=c.v4_prompt?.caption?.base_caption||c.prompt||'',negative=c.v4_negative_prompt?.caption?.base_caption||c.uc||'';return positive?{positive,negative}:null;}catch(e){return null;}}
/* 读 PNG 文字信息；没有就读藏在透明通道里的那份（NovelAI） */
async function genMeta(blob){try{const b=new Uint8Array(await blob.arrayBuffer());if(b[0]!==137||b[1]!==80)return null;const dv=new DataView(b.buffer),dec=new TextDecoder();
  for(let i=8;i+8<=b.length;){const len=dv.getUint32(i),type=dec.decode(b.subarray(i+4,i+8)),d=b.subarray(i+8,i+8+len);
   if(type==='tEXt'){const z=d.indexOf(0);if(dec.decode(d.subarray(0,z))==='Comment'){const m=genComment(dec.decode(d.subarray(z+1)));if(m)return m;}}
   if(type==='IEND')break;i+=len+12;}
  const bm=await createImageBitmap(blob,{premultiplyAlpha:'none'}),w=bm.width,h=bm.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);bm.close?.();
  const px=g.getImageData(0,0,w,h).data;let n=0;const bit=()=>{const x=Math.floor(n/h),y=n%h;n++;return px[(y*w+x)*4+3]&1;},num=k=>{let v=0;for(let i=0;i<k;i++)v=v*2+bit();return v;},bytes=k=>{const a=new Uint8Array(k);for(let i=0;i<k;i++)a[i]=num(8);return a;};
  const sig=dec.decode(bytes(15));if(sig!=='stealth_pnginfo'&&sig!=='stealth_pngcomp')return null;
  const bits=num(32);if(bits<=0||bits>w*h)return null;let data=bytes(Math.floor(bits/8));
  if(sig==='stealth_pngcomp')data=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const j=JSON.parse(dec.decode(data));return genComment(j.Comment||j);
 }catch(e){return null;}}
function genHash(b){let h=2166136261;for(let i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619);return(h>>>0).toString(36)+'-'+b.length;}
function genThumb(blob){return createImageBitmap(blob).then(bm=>{const k=Math.min(1,360/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);bm.close?.();return c.toDataURL('image/jpeg',.8);});}
async function genAdd(img){const chat=hdKey(),src=img.currentSrc||img.src;if(!chat||!src||genSeen.get(src)===chat)return;
 if(img.naturalWidth<512&&img.naturalHeight<512)return;/* 表情、图标不记 */
 const mes=Number(img.closest('.mes')?.getAttribute('mesid')),live=Date.now()-genChatAt>8000;
 const blob=await(await fetch(src)).blob();if(!/^image\//.test(blob.type))return;
 const id=chat+'#'+genHash(new Uint8Array(await blob.arrayBuffer()));genSeen.set(src,chat);
 if(await genTx('readonly',st=>st.get(id)))return;
 const chu=genChu();let preset=genMatch(await genMeta(blob),chu?.yushe),how='meta';
 /* 图里读不到时：只有聊天打开一阵子后新出现的图，才按当前串推测 */
 if(!preset){preset=live&&mes>=currentChat().length-1?chu?.yusheid_novelai||'':'';how=preset?'guess':'none';}
 await genTx('readwrite',st=>{st.put({id,chat,mes:isNaN(mes)?-1:mes,preset,how,blob,thumb:'',t:Date.now()});});
 const thumb=await genThumb(blob);await genTx('readwrite',st=>{st.put({id,chat,mes:isNaN(mes)?-1:mes,preset,how,blob,thumb,t:Date.now()});});
 /* 最多留 200 张，删最早的 */
 const all=await genTx('readonly',st=>st.getAllKeys());if(all.length>200){const rows=await genTx('readonly',st=>st.getAll());rows.sort((a,b)=>a.t-b.t);await genTx('readwrite',st=>{rows.slice(0,rows.length-200).forEach(x=>st.delete(x.id));});}}
async function genScan(){if(genScanning){genAgain=true;return;}genScanning=true;
 try{for(const img of $$('#chat .mes .mes_text img')){if(!img.complete){img.addEventListener('load',genLater,{once:true});continue;}try{await genAdd(img);}catch(e){console.warn('[iwas] gen image',e);}}}
 finally{genScanning=false;if(genAgain){genAgain=false;genLater();}}}
function genLater(){clearTimeout(genTimer);genTimer=setTimeout(genScan,900);}
function genStart(){const chat=$('#chat');if(!chat||!window.indexedDB)return;genObs=new MutationObserver(genLater);genObs.observe(chat,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 const c=ctx(),ev=c.event_types||c.eventTypes;if(c.eventSource&&ev?.CHAT_CHANGED)c.eventSource.on(ev.CHAT_CHANGED,()=>{genChatAt=Date.now();genLater();});genLater();}
const genName=x=>x.preset?(x.how==='guess'?'推测：':'')+x.preset:'没认出是哪个串';
/* ===== 全部图片：直接读智绘姬自己存的图库（只读，不改它的数据） ===== */
let genTab='chat',genShown=30,genSeq=0;
function genChuDb(){return new Promise(res=>{let q;try{q=indexedDB.open('chatu8_gallery');}catch(e){res(null);return;}
 q.onupgradeneeded=()=>q.transaction.abort();/* 库不存在就别建 */
 q.onsuccess=()=>{const db=q.result;db.onversionchange=()=>db.close();res(db);};q.onerror=e=>{e.preventDefault();res(null);};q.onblocked=()=>res(null);});}
function genChuGet(db,id){return new Promise(res=>{try{const r=db.transaction('tupianhuancun','readonly').objectStore('tupianhuancun').get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(e){res(null);}});}
/* 智绘姬按提示词分组：重新生成的图都在同一组里，index 是聊天里现在放的那张 */
async function genLibrary(db){let meta={};if(db){try{const row=await genChuGet(db,'tupianshuju');meta=JSON.parse(row?.shuju||'{}');}catch(e){console.warn('[iwas] chatu8 library',e);}}
 const chu=genChu(),store=chu?.jiuguanStorage||{},groups=new Map();
 for(const key of new Set([...Object.keys(store),...Object.keys(meta)])){const se=store[key],de=meta[key],list=[],seen=new Set();
  const add=(entry,server)=>{for(const m of entry?.images||[]){if(!m)continue;const k=m.uuid||m.path;if((server?!m.path:!m.uuid)||seen.has(k))continue;seen.add(k);
    list.push({lib:true,server,video:!!m.isVideo,path:m.path,tpath:m.thumbnail_path,uuid:m.uuid,tuuid:m.thumbnail_uuid,format:m.format,t:Number(m.date)||0,params:m.genParams});}};
  add(se,true);add(de,false);if(!list.length)continue;list.sort((a,b)=>a.t-b.t);
  let i=se?.images?.length?se.index||0:de?.index||0;if(se?.images?.length&&chu?.jiuguanchucun!=='true'&&typeof de?.index==='number')i=de.index;
  const cur=list[Math.min(Math.max(i|0,0),list.length-1)],versions=list.filter(x=>!x.video).sort((a,b)=>b.t-a.t);if(!versions.length)continue;
  const cover=cur.video?versions[0]:cur;groups.set(key,{cover,others:versions.filter(x=>x!==cover),t:versions[0].t});}
 return groups;}
/* 本聊天用到的提示词：聊天原文（含没加载出来的楼层）+ 页面上智绘姬的按钮 */
function genChatGroups(groups){const md5=(window.stChatu8CryptoJS||window.CryptoJS)?.MD5,out=[],used=new Set();if(!md5)return out;
 const chu=genChu(),q=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),re=new RegExp(q(chu?.startTag||'image###')+'([\\s\\S]*?)'+q(chu?.endTag||'###'),'g');
 const norm=t=>{if(t.includes('{{'))t=ctx().substituteParams?.(t)??t;return t.trim().replace(/[\r\n]/g,'').replace(/《/g,'<').replace(/》/g,'>').replace(/，/g,',').replace(/；/g,';').replace(/：/g,':');};
 const add=(tag,mes)=>{const key=md5(tag).toString(),g=groups.get(key);if(g&&!used.has(key)){used.add(key);out.push({...g,mes});}};
 currentChat().forEach((m,i)=>{for(const x of String(m?.mes||'').matchAll(re))add(norm(x[1]),i);});
 $$('#chat .mes .st-chatu8-image-button[data-link]').forEach(el=>add(el.dataset.link,Number(el.closest('.mes')?.getAttribute('mesid'))));
 return out.sort((a,b)=>b.mes-a.mes);}
const genUrlOf=p=>/^(https?:|data:|blob:|\/)/.test(p)?p:'/'+p;
const genMime=f=>'image/'+(f==='jpg'?'jpeg':f||'png');
async function genLibThumb(x,db){if(x.server)return genUrlOf(x.tpath||x.path);if(!db)return'';
 const r=(x.tuuid&&await genChuGet(db,x.tuuid))||await genChuGet(db,x.uuid);if(!r?.data)return'';const u=URL.createObjectURL(new Blob([r.data]));genUrls.push(u);return u;}
async function genLibOpen(x){try{let blob;
  if(x.server){const r=await fetch(genUrlOf(x.path));if(!r.ok)throw new Error(r.status);blob=await r.blob();}
  else{const db=await genChuDb(),r=db&&await genChuGet(db,x.uuid);db?.close();if(!r?.data)throw new Error('missing');blob=new Blob([r.data],{type:genMime(x.format)});}
  genOpen({...x,blob});
 }catch(e){console.warn('[iwas] gen open',e);window.toastr?.warning?.('这张图的原文件找不到了','iwas');}}
function genLibName(x){const p=x.params?.resolvedPrompt;return p?genMatch({positive:p,negative:x.params.negativePrompt},genChu()?.yushe):'';}
const genDate=t=>t?new Date(t).toLocaleDateString('zh-CN'):'';
async function genCard(x,db,i){const src=x.lib?await genLibThumb(x,db):x.thumb||'',name=x.lib?genLibName(x):genName(x),sub=x.mes>=0?'#'+x.mes+' 楼':genDate(x.t);
 return`<button class="iw-gen-item" data-gen="${i}"><img src="${esc(src)}" alt="" loading="lazy">${name?`<b>${esc(name)}</b>`:''}<small>${sub}</small></button>`;}
/* 点圆点：在这张卡下面展开其它几次生成 */
async function genToggle(dot,cell,group){const open=cell.nextElementSibling;if(dot.classList.contains('open')){dot.classList.remove('open');if(open?.classList.contains('iw-gen-more-row'))open.remove();return;}
 dot.classList.add('open');const row=document.createElement('div');row.className='iw-gen-more-row';row.innerHTML='<p class="iw-hint">读取中…</p>';cell.after(row);
 const db=await genChuDb();try{const cards=[];for(let i=0;i<group.others.length;i++)cards.push(await genCard({...group.others[i],mes:-1},db,i));
  row.innerHTML=cards.join('');$$('[data-gen]',row).forEach(el=>el.onclick=()=>genLibOpen(group.others[Number(el.dataset.gen)]));
 }finally{db?.close();}}
/* 切换按钮只建一次，之后只换它下面的内容，不会闪 */
function genShell(root){if(!$('[data-gen-tab]',root)){root.innerHTML='<div class="iw-seg"><button data-gen-tab="chat">本聊天</button><button data-gen-tab="all">全部图片</button></div><div id="iw-gen-body"></div>';
  $$('[data-gen-tab]',root).forEach(el=>el.onclick=()=>{genTab=el.dataset.genTab;genShown=30;renderGen();});}
 $$('[data-gen-tab]',root).forEach(el=>el.classList.toggle('active',el.dataset.genTab===genTab));return $('#iw-gen-body',root);}
async function renderGen(keep){const root=$('#iw-gen');if(!root)return;const box=genShell(root),seq=++genSeq;if(!keep)box.innerHTML='<p class="iw-hint">读取中…</p>';
 let db=null;
 try{await genScan();const all=genTab==='all';db=await genChuDb();const groups=await genLibrary(db);let rows;
  if(all)rows=[...groups.values()].sort((a,b)=>b.t-a.t);
  else{const found=genChatGroups(groups),covered=new Set(found.map(g=>g.mes));
   /* 智绘姬里对不上号的图，用自己记的补上 */
   const own=(await genTx('readonly',st=>st.index('chat').getAll(hdKey()))||[]).filter(x=>!covered.has(x.mes));
   rows=[...found,...own.map(x=>({cover:x,others:[],mes:x.mes}))].sort((a,b)=>b.mes-a.mes);}
  const page=rows.slice(0,genShown);
  genUrls.forEach(u=>URL.revokeObjectURL(u));genUrls=[];
  const cards=[];for(let i=0;i<page.length;i++){const g=page[i];
   cards.push(`<div class="iw-gen-cell">${await genCard({...g.cover,mes:g.mes??-1},db,i)}${g.others.length?`<button class="iw-gen-dot" data-gen-dot="${i}" aria-label="展开其它 ${g.others.length} 次生成">${g.others.length}</button>`:''}</div>`);}
  if(seq!==genSeq)return;
  box.innerHTML=(rows.length?`<div class="iw-gen-grid">${cards.join('')}</div>`:`<p class="iw-hint">${all?'没有在智绘姬图库里找到图片。':'这个聊天还没有记录。'}</p>`)
   +(page.length<rows.length?'<div class="iw-seg iw-gen-more"><button data-gen-more>加载更多</button></div>':'');
  const more=$('[data-gen-more]',box);if(more)more.onclick=()=>{const sc=$('.iw-side-scroll'),y=sc?.scrollTop||0;genShown+=30;renderGen(true).then(()=>{if(sc)sc.scrollTop=y;});};
  $$('.iw-gen-cell [data-gen]',box).forEach(el=>el.onclick=()=>{const x=page[Number(el.dataset.gen)].cover;x.lib?genLibOpen(x):genOpen(x);});
  $$('[data-gen-dot]',box).forEach(el=>el.onclick=()=>genToggle(el,el.parentElement,page[Number(el.dataset.genDot)]));
 }catch(e){console.warn('[iwas] gen list',e);box.innerHTML='<p class="iw-hint">读取记录失败。</p>';}
 finally{db?.close();}}
/* 去掉提示词：重新画一遍存成 PNG，文字信息和藏在像素里的信息都会丢掉 */
async function genClean(blob){const bm=await createImageBitmap(blob),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bm,0,0);bm.close?.();
 /* 颜色最低位也抹掉（有些工具把提示词藏在这里），肉眼看不出 */
 const d=g.getImageData(0,0,c.width,c.height),px=d.data;for(let i=0;i<px.length;i+=4){px[i]&=254;px[i+1]&=254;px[i+2]&=254;px[i+3]=255;}g.putImageData(d,0,0);
 return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('encode')),'image/png'));}
/* 大图和下载都只用去掉提示词的版本，长按保存拿到的也是它 */
async function genOpen(x){let clean;try{clean=await genClean(x.blob);}catch(e){console.warn('[iwas] gen clean',e);window.toastr?.warning?.('这张图处理失败了，没有打开原图','iwas');return;}
 $('#iw-gen-view')?.remove();const url=URL.createObjectURL(clean),names=Object.keys(genChu()?.yushe||{}),v=document.createElement('div');v.id='iw-gen-view';
 v.innerHTML=`<div class="iw-gen-stage"><img src="${url}" alt=""></div><div class="iw-gen-bar"><b>${esc(genName(x))}</b><select><option value="">手动改串名…</option>${names.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select><div><button data-g="dl">下载</button><button data-g="close">关闭</button></div></div>`;
 const close=()=>{v.remove();URL.revokeObjectURL(url);};
 ['click','touchstart','touchend','mousedown','pointerdown'].forEach(k=>v.addEventListener(k,e=>e.stopPropagation()));
 v.addEventListener('click',e=>{const g=e.target.dataset?.g;if(e.target.tagName==='IMG'){v.classList.toggle('zoom');return;}
  if(g==='close')close();if(g==='dl'){const a=document.createElement('a');a.href=url;a.download=`iwas-${x.t||Date.now()}.png`;document.body.append(a);a.click();a.remove();}});
 v.querySelector('select').onchange=async e=>{if(!e.target.value)return;x.preset=e.target.value;x.how='manual';await genTx('readwrite',st=>{st.put(x);});v.querySelector('b').textContent=genName(x);renderGen();};
 if(x.lib){v.querySelector('select').remove();v.querySelector('b').textContent=genLibName(x)||genDate(x.t);}
 document.body.append(v);}
/* ===== 头像存档：图片存成服务器文件（user/files），聊天和设置里只记一个很短的地址 ===== */
const avUpCache=new Map();
async function avatarUpload(dataUrl){
 try{const m=/^data:image\/(\w+);base64,(.+)$/.exec(String(dataUrl||''));if(!m)return null;
  if(avUpCache.has(dataUrl))return avUpCache.get(dataUrl);
  const ext=m[1]==='jpeg'?'jpg':m[1],name='iwas-av-'+fontHash(m[2])+'.'+ext,c=ctx();
  const headers=c.getRequestHeaders?c.getRequestHeaders():{'Content-Type':'application/json'};
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),10000);let r;
  try{r=await fetch('/api/files/upload',{method:'POST',headers,body:JSON.stringify({name,data:m[2]}),signal:ac.signal});}finally{clearTimeout(to);}
  if(!r.ok)return null;let path='user/files/'+name;try{const j=await r.json();if(j&&j.path)path=String(j.path);}catch(e){}
  const url=path.startsWith('/')?path:'/'+path;
  const chk=await fetch(url,{cache:'no-store'});if(!chk.ok)return null;const b=await chk.blob();if(!b.size)return null;
  avUpCache.set(dataUrl,url);if(!avBlob.has(url))avBlob.set(url,URL.createObjectURL(b));return url;
 }catch(e){console.warn('[iwas] avatar upload',e);return null;}}
function avatarSetImage(key,data){
 const c=ctx();if('chatId' in c&&!c.chatId){window.toastr?.warning?.('聊天还没加载好，请稍后再上传头像','iwas');return;}
 const lib=avLib();let p=avView();
 if(p.id==='orig'||p[key]){const other=key==='char'?'user':'char';p={id:avNewId(),name:`存档 ${lib.length}`,char:'',user:'',[other]:p[other]||''};const a=avView().adj?.[other];if(a)p.adj={[other]:structuredClone(a)};lib.push(p);}
 p[key]=data;avLook(p.id);save();avRefresh();
 (async()=>{
  const url=await avatarUpload(data);
  if(url&&p[key]===data){p[key]=url;save();preloadAvatars(p);avRefresh();}
  window.toastr?.success?.(p===avCur()?'头像已存进头像库':'已存进头像库，点「应用」才会换上','iwas',{timeOut:2000});
 })();}
let avMigrating=false;
async function avatarMigrate(){
 if(avMigrating||!chatKeyId())return;avMigrating=true;
 try{chatData();let changed=false;
  for(const p of avLib())for(const key of ['char','user']){const v=p[key];if(typeof v==='string'&&/^data:image\//i.test(v)){const u=await avatarUpload(v);if(u&&p[key]===v){p[key]=u;changed=true;}}}
  if(changed){save();avRefresh();}
 }catch(e){console.warn('[iwas] avatar migrate',e);}finally{avMigrating=false;}}
function avatarStart(){
 setTimeout(avatarMigrate,5000);
 setTimeout(lsWarm,4000);
 setTimeout(()=>{const cur=avCur();[cur,...avLib()].forEach(p=>{avLoad(p.char);avLoad(p.user);});},1500);
 const c=ctx(),ev=c.event_types||c.eventTypes;
 if(c.eventSource&&ev&&ev.CHAT_CHANGED)c.eventSource.on(ev.CHAT_CHANGED,()=>setTimeout(avatarMigrate,4000));}
function init(){if(initialized)return;initialized=true;migrateLegacyFontFiles();try{applyBodyFont();}catch(e){console.warn('[iwas] body font',e);}skinLoadCache();injectSkinCss();patchCss();initMusic();kaBoot();readBoot();sendPinBoot();jumpBoot();awakeStart();perfApply();hideBoot();ensure();mount();bind();applyTheme();applyHead();renderHome();rememberCurrent();applyUiColors();applyCss(settings().customCss);renderWidgetStyle();startFit();applyHide();watchHide();setTimeout(()=>{applyHide();watchHide();},2500);setTimeout(()=>{applyHide();watchHide();},7000);renderManager();applyAvatars();applyQuoteToMessages();
 reapplyLook();watchLook();[1200,3500,8000].forEach(ms=>setTimeout(()=>{reapplyLook();applyUiColors();applyAvatars();},ms));
 const c=ctx();const ev=c.event_types||c.eventTypes;
 if(c.eventSource&&ev)['APP_READY','SETTINGS_UPDATED','CHAT_CHANGED','CHARACTER_PAGE_LOADED'].forEach(k=>{if(ev[k])c.eventSource.on(ev[k],()=>{reapplyLook();setTimeout(reapplyLook,500);if(k!=='CHAT_CHANGED'){applyUiColors();renderHome();}});});if(c.eventSource&&ev){['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SENT','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED'].forEach(k=>{if(ev[k])c.eventSource.on(ev[k],()=>{if(k==='CHAT_CHANGED'){rememberCurrent();renderHome();setTimeout(applyQuoteToMessages,600);if($('[data-view="quote"]')?.hidden===false)renderQuote();}renderManager();applyAvatars();applyQuoteToMessages();if($('#iw-search-input')?.value)search($('#iw-search-input').value);});});}
 try{watchAvatars();}catch(e){console.warn('[iwas] watchAvatars',e);}
 if(observer)observer.disconnect();
 const chat=$('#chat');
 if(chat){let t=null;observer=new MutationObserver(()=>{if(t)clearTimeout(t);t=setTimeout(()=>{if(!chat.isConnected)return;observer.disconnect();try{applyAvatars();applyQuoteToMessages();}catch(error){console.warn('[iwas] chat decoration skipped',error);}finally{if(chat.isConnected)observer.observe(chat,{childList:true,subtree:true});}},450);});observer.observe(chat,{childList:true,subtree:true});}
 maskObserve();maskSchedule();ceSync();renderCeUI();try{aliasStart();}catch(e){console.warn('[iwas] alias',e);}try{genStart();}catch(e){console.warn('[iwas] gen',e);}try{avatarStart();}catch(e){console.warn('[iwas] avatar',e);}try{document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;const f=bodyFontCfg().family;if(f&&!fontMem.has(f)){fontTry[f]=0;loadFontRuntime(f);}const q=chatData?.().quote?.fontFamily;if(q&&!fontMem.has(q)){fontTry[q]=0;loadFontRuntime(q);}});}catch(e){}console.log('[iwas] v0.6.77 loaded');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
