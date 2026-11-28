(() => {
'use strict';
if (window.__iwasV030Loaded) return;
window.__iwasV030Loaded = true;
const ID='iwas', ROOT='iwas-top-dock', SIDE='iwas-sidebar', MANAGER='iwas-manager', BACK='iwas-backdrop';
const META='iwas_chat_data_v1';
const IMGS=['https://i.postimg.cc/hvv9G2rt/Screenshot-20261126-123603.jpg','https://i.postimg.cc/prrDdsZt/Screenshot-20261126-123619.jpg','https://i.postimg.cc/4yyz3W5R/Screenshot-20261126-123659.jpg','https://i.postimg.cc/rmQ1cBSV/Screenshot-20261126-123712.jpg','https://i.postimg.cc/mD8YRvQr/Screenshot-20261126-123724.jpg','https://i.postimg.cc/Px2Whgmd/Screenshot-20261126-123740.jpg'];
const FIXED=['switcher','avatars','quote'];
let timer=null, results=[], active=-1, initialized=false, observer=null, selId=null, saveT=null;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const ctx=()=>{try{return window.SillyTavern?.getContext?.()||{};}catch(e){return{};}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>/^https?:|^data:image\//i.test(String(s||''))?String(s):'';
const uid=()=>'b'+Math.random().toString(36).slice(2,8);
function defaultLayout(){return [
 {id:'hero',type:'image',title:'東京は大雨が降って',sub:'RAINY ARCHIVE',img:IMGS[0],size:'full'},
 {id:'switcher',type:'switcher',title:'切换角色',sub:'RECENT',size:'full'},
 {id:'avatars',type:'avatars',title:'头像存档',sub:'AVATARS',img:IMGS[1],size:'half'},
 {id:'quote',type:'quote',title:'引号颜色',sub:'COLOR',img:IMGS[2],size:'half'},
 {id:'note',type:'text',title:'Soft light spilling',sub:'01 · MONO',text:'Grey morning, quiet hours in the city.',img:IMGS[3],size:'full'},
 {id:'gallery',type:'gallery',title:'FRAGMENTS',imgs:[IMGS[3],IMGS[4],IMGS[5]],size:'full'},
 {id:'widget',type:'widget',title:'WIDGET',size:'full'}
];}
const defaults={headerAvatar:'',headerTitle:'𝗹𝗼𝘃𝗲 𝘂 - ⩊ - 𝗮𝗻𝘆𝘂𝗲',headerSub:'★ :☆あぃしてる :★',recentPeople:[],avatarProfiles:[{name:'默认',char:'',user:''}],activeAvatar:0,quote:{mode:'three',colors:['#d58ca7','#a58acb','#83a9c5']},cssProfiles:[],activeCss:0,customCss:'',widgetText:'',widgetCss:'',theme:'light'};
function settings(){const c=ctx();c.extensionSettings ||= {};c.extensionSettings[ID] ||= {};const s=c.extensionSettings[ID];for(const [k,v] of Object.entries(defaults))if(s[k]===undefined)s[k]=structuredClone(v);if(!Array.isArray(s.layout)||!s.layout.length)s.layout=defaultLayout();return s;}
function save(){try{ctx().saveSettingsDebounced?.();}catch(e){console.warn('[iwas] save settings',e);}}
function saveSoon(){clearTimeout(saveT);saveT=setTimeout(save,400);}
function chatData(){const c=ctx();c.chatMetadata ||= {};c.chatMetadata[META] ||= structuredClone({avatarProfiles:defaults.avatarProfiles,activeAvatar:0,quote:defaults.quote});const d=c.chatMetadata[META];for(const k of ['avatarProfiles','activeAvatar','quote'])if(d[k]===undefined)d[k]=structuredClone(defaults[k]);return d;}
function saveChat(){try{ctx().saveMetadata?.();}catch(e){console.warn('[iwas] save chat metadata',e);}}
function currentChat(){const a=ctx().chat;return Array.isArray(a)?a:[];}
function msgText(m){return String(m?.mes??m?.message??'');}
const IC={
panel:'<rect x="3.5" y="4.5" width="17" height="15" rx="4"/><path d="M9.5 4.5v15"/>',
history:'<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.4l3 1.8"/>',
search:'<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/>',
close:'<path d="m6 6 12 12M18 6 6 18"/>',chev:'<path d="m9 18 6-6-6-6"/>',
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
image:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="9" cy="9" r="1.4"/><path d="m20 15-4.5-4.5L6 20"/>'
};
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]||IC.plus}</svg>`;}
function avatarOf(ch){const file=ch?.avatar||ch?.avatar_url||'';return file?('/characters/'+encodeURIComponent(file)):'';}
function characterItems(){const c=ctx();const arr=Array.isArray(c.characters)?c.characters:[];return arr.map((x,i)=>({name:x.name||x.avatar||`角色 ${i+1}`,avatar:avatarOf(x),id:i,type:'char'}));}
function groupItems(){const c=ctx();const arr=Array.isArray(c.groups)?c.groups:Object.values(c.groups||{});return arr.map((x,i)=>({name:x.name||`群组 ${i+1}`,avatar:x.avatar?('/characters/'+encodeURIComponent(x.avatar)):'',id:x.id??i,type:'group'}));}
function recentList(){const rem=settings().recentPeople||[];const all=[...groupItems(),...characterItems()];return [...rem,...all.filter(x=>!rem.some(r=>r.type===x.type&&String(r.id)===String(x.id)))];}
function currentItem(){const c=ctx();if(c.groupId!==undefined&&c.groupId!==null&&c.groupId!==''){const g=groupItems().find(x=>String(x.id)===String(c.groupId));if(g)return g;}return characterItems()[Number(c.characterId)]||null;}
const bgImg=u=>safeUrl(u)?`style="background-image:url('${esc(u)}')"`:'';
function sub(name,title,back){return `<div class="iw-subhead"><button data-back="${back||'home'}">${icon('chev')}</button><b>${title}</b></div>`;}
function ensure(){
 if(!$('#'+BACK)){const b=document.createElement('div');b.id=BACK;document.body.append(b);}
 if(!$('#'+SIDE)){const p=document.createElement('aside');p.id=SIDE;p.innerHTML=`
 <div class="iw-head" id="iw-head"><div class="iw-brand-avatar" data-img="head"><img alt=""><span>＋</span></div><div class="iw-brand-copy"><b id="iw-head-title"></b><small id="iw-head-sub"></small></div><button class="iw-collapse" data-close="sidebar" aria-label="收起">${icon('close')}</button></div>
 <div class="iw-side-scroll">
  <section class="iw-view" data-view="home"><div class="iw-grid" id="iw-home-grid"></div></section>
  <section class="iw-view" data-view="switcher" hidden>${sub('', '切换角色')}<div class="iw-label-s">RECENT · 最近角色</div><div class="iw-recent" id="iw-recent"></div><div class="iw-label-s">CHATS · 聊天记录</div><div class="iw-chat-list" id="iw-chat-list"></div></section>
  <section class="iw-view" data-view="avatars" hidden>${sub('', '头像存档')}<p class="iw-hint">头像保存在当前聊天记录中，切换到其他聊天不会覆盖。点击图片可从相册导入。</p><div id="iw-avatar-profiles"></div><div class="iw-row"><input id="iw-profile-name" placeholder="新存档名称"><button data-avatar-action="new">${icon('plus')}新建</button></div></section>
  <section class="iw-view" data-view="quote" hidden>${sub('', '引号文字颜色')}<div class="iw-quote-preview-wrap"><div class="iw-bubble iw-quote-preview">「这是一段聊天正文引号效果预览」</div></div><div class="iw-field"><label>渐变方式</label><select id="iw-quote-mode"><option value="single">单色</option><option value="two">双色渐变</option><option value="three">三色渐变</option></select></div><div class="iw-color-row" id="iw-colors"></div><button class="iw-primary" data-quote-save>保存并应用到聊天</button></section>
  <section class="iw-view" data-view="settings" hidden>${sub('', '设置')}
   <div class="iw-module-list">
    <button class="iw-module" data-view-open="layout"><span class="iw-module-icon">${icon('layers')}</span><span><b>装饰与布局</b><small>完整预览 · 拖动卡片 · 文案与图片</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="css"><span class="iw-module-icon">${icon('code')}</span><span><b>界面 CSS</b><small>编辑 · 保存 · 切换</small></span>${icon('chev')}</button>
    <button class="iw-module" data-view-open="widget"><span class="iw-module-icon">${icon('grid')}</span><span><b>自定义小组件</b><small>文字内容与小组件 CSS</small></span>${icon('chev')}</button>
   </div>
   <div class="iw-label-s" style="margin-top:18px">THEME · 外观</div>
   <div class="iw-seg"><button data-theme="light">${icon('sun')}浅色</button><button data-theme="dark">${icon('moon')}深色</button></div>
   <button class="iw-danger" data-layout-reset>恢复默认布局</button></section>
  <section class="iw-view" data-view="css" hidden>${sub('', '界面样式 CSS','settings')}<div class="iw-row"><input id="iw-css-name" placeholder="样式名称"><button data-css-action="save">保存</button></div><div class="iw-row"><select id="iw-css-select"></select><button data-css-action="apply">切换</button><button data-css-action="delete">删除</button></div><textarea id="iw-css-editor" spellcheck="false" placeholder="在这里编写界面 CSS…"></textarea><button class="iw-primary" data-css-action="apply-editor">应用当前编辑内容</button></section>
  <section class="iw-view" data-view="widget" hidden>${sub('', '自定义小组件','settings')}<label class="iw-label">小组件文字 / 内容</label><textarea id="iw-widget-text" placeholder="写一点想放在侧边栏里的内容…"></textarea><label class="iw-label">小组件 CSS（作用于 .iw-widget-box）</label><textarea id="iw-widget-css" placeholder=".iw-widget-box{ ... }"></textarea><button class="iw-primary" data-widget-save>保存小组件</button><p class="iw-hint">小组件在「装饰与布局」里放置位置。</p></section>
  <section class="iw-view" data-view="layout" hidden>${sub('', '装饰与布局','settings')}<p class="iw-hint">下方就是侧边栏的完整样子。点卡片选中并编辑文案/图片；拖动卡片右上角的 ⠿ 调整位置，半行卡片会两两并排。</p><div class="iw-editor-frame" id="iw-editor"></div><div class="iw-add-row"><button data-add="text">${icon('plus')}文字卡</button><button data-add="image">${icon('plus')}图片卡</button><button data-add="gallery">${icon('plus')}图集</button><button data-add="widget">${icon('plus')}小组件</button></div><div id="iw-block-panel"></div></section>
 </div>
 <div class="iw-foot"><button class="iw-now" data-view-open="switcher"><img alt=""><span><b id="iw-now-name">—</b><small>当前聊天</small></span></button><button class="iw-gear" data-view-open="settings" aria-label="设置">${icon('sliders')}</button></div>
 <input id="iw-image-input" type="file" accept="image/*" hidden></aside>`;document.body.append(p);}
 if(!$('#'+MANAGER)){const p=document.createElement('aside');p.id=MANAGER;p.innerHTML=`<div class="iw-manager-head"><div><small>CHAT LIBRARY</small><b>聊天记录管理</b></div><button data-close="manager" aria-label="关闭">${icon('close')}</button></div><div class="iw-manager-body"><div class="iw-stat"><span>当前聊天消息</span><b id="iw-message-count">0</b></div><button data-manager="refresh">刷新聊天统计</button><button data-manager="top">回到聊天顶部</button><p class="iw-hint">这里不会自动删除或改名聊天记录。</p></div>`;document.body.append(p);}
}
function mount(){if($('#'+ROOT))return;const bar=document.createElement('section');bar.id=ROOT;bar.innerHTML=`<button class="iw-tool" data-open="sidebar" aria-label="侧边栏">${icon('panel')}</button><label class="iw-search">${icon('search')}<input id="iw-search-input" type="search" placeholder="搜索正文聊天记录…" autocomplete="off"></label><button class="iw-tool" data-open="manager" aria-label="聊天记录管理">${icon('history')}</button><div id="iw-search-results" hidden></div>`;const chat=$('#chat');if(chat?.parentElement)chat.parentElement.insertBefore(bar,chat);else document.body.prepend(bar);}
function panel(which,on){const target=which==='sidebar'?$('#'+SIDE):$('#'+MANAGER);const other=which==='sidebar'?$('#'+MANAGER):$('#'+SIDE);other?.classList.remove('open');target?.classList.toggle('open',on);const visible=!!$('#'+SIDE+'.open')||!!$('#'+MANAGER+'.open');$('#'+BACK)?.classList.toggle('visible',visible);document.body.classList.toggle('iw-panel-open',visible);}
function view(name){$$('.iw-view').forEach(v=>v.hidden=v.dataset.view!==name);$('.iw-side-scroll')?.scrollTo({top:0});if(name==='home')renderHome();if(name==='switcher')renderSwitcher();if(name==='avatars')renderAvatars();if(name==='quote')renderQuote();if(name==='css')renderCss();if(name==='widget')renderWidget();if(name==='layout')renderEditor();if(name==='settings')renderSettings();}
function applyTheme(){const dark=settings().theme==='dark';document.body.classList.toggle('iwas-dark',dark);}
function renderSettings(){const t=settings().theme;$$('[data-theme]').forEach(b=>b.classList.toggle('active',b.dataset.theme===t));}
function applyHead(){const s=settings();const t=$('#iw-head-title'),u=$('#iw-head-sub');if(t)t.textContent=s.headerTitle||'';if(u)u.textContent=s.headerSub||'';applyHeaderAvatar();}
function updateFoot(){const it=currentItem();const n=$('#iw-now-name');if(n)n.textContent=it?.name||ctx().name2||'未选择角色';const im=$('.iw-now img');if(im){if(it?.avatar){im.src=it.avatar;im.style.display='block';}else im.style.display='none';}}
/* ---------- blocks ---------- */
function stackHTML(list,n){return list.slice(0,n).map(x=>`<img src="${esc(x.avatar)}" alt="" onerror="this.style.opacity='.2'">`).join('');}
function blockHTML(b,edit){
 const size=b.size==='half'?'half':'full';const s=settings();let inner='',attr='';
 const im=(key,url)=>edit?`data-img="block:${b.id}:${key}"`:'';
 if(b.type==='switcher'){const r=recentList();const more=Math.max(0,r.length-5);inner=`<div class="iw-card-label">${esc(b.sub||'RECENT')}</div><div class="iw-card-title">${esc(b.title)}</div><div class="iw-pill"><div class="iw-stack">${stackHTML(r,5)}</div>${more?`<em>${more>99?'99+':'+'+more}</em>`:''}<span class="iw-online"><i></i>Online</span></div>`;if(!edit)attr='data-view-open="switcher"';}
 else if(b.type==='avatars'){const d=chatData();const p=d.avatarProfiles[d.activeAvatar]||{};inner=`<div class="iw-card-img" ${bgImg(b.img)} ${im('img')}></div><div class="iw-card-cap"><small>${esc(b.sub||'AVATARS')}</small><b>${esc(b.title)}</b><span>${d.avatarProfiles.length} 套 · ${esc(p.name||'默认')}</span></div>`;if(!edit)attr='data-view-open="avatars"';}
 else if(b.type==='quote'){const q=chatData().quote||{};const c=(q.colors||['#999']).slice(0,q.mode==='single'?1:q.mode==='two'?2:3);const st=c.length>1?`background-image:linear-gradient(90deg,${c.join(',')});-webkit-background-clip:text;background-clip:text;color:transparent`:`color:${c[0]}`;inner=`<div class="iw-card-img" ${bgImg(b.img)} ${im('img')}></div><div class="iw-card-cap"><small>${esc(b.sub||'COLOR')}</small><b>${esc(b.title)}</b><span style="${esc(st)};font-weight:700">「Aa」</span></div>`;if(!edit)attr='data-view-open="quote"';}
 else if(b.type==='image'){inner=`<div class="iw-hero" ${bgImg(b.img)} ${im('img')}><div class="iw-hero-cap"><small>${esc(b.sub||'')}</small><b>${esc(b.title||'')}</b></div></div>`;}
 else if(b.type==='gallery'){inner=`<div class="iw-card-label">${esc(b.title||'')}</div><div class="iw-gal">${(b.imgs||[]).map((u,i)=>`<div class="iw-gal-i" ${bgImg(u)} ${im('imgs:'+i)}></div>`).join('')||'<span class="iw-hint">还没有图片</span>'}</div>`;}
 else if(b.type==='widget'){inner=`<div class="iw-card-label">${esc(b.title||'WIDGET')}</div><div class="iw-widget-box">${esc(s.widgetText||'在「设置 › 自定义小组件」里编辑内容')}</div>`;}
 else {inner=`<div class="iw-text-wrap"><div class="iw-text-main"><div class="iw-card-label">${esc(b.sub||'')}</div><div class="iw-card-title">${esc(b.title||'')}</div><p>${esc(b.text||'')}</p></div>${b.img?`<div class="iw-text-img" ${bgImg(b.img)} ${im('img')}></div>`:''}</div>`;}
 const handle=edit?`<span class="iw-handle" data-handle="${b.id}">${icon('grip')}</span>`:'';
 return `<div class="iw-block iw-${size} iw-t-${b.type}${edit&&selId===b.id?' selected':''}" data-block="${b.id}" ${attr}>${handle}${inner}</div>`;
}
function renderHome(){const g=$('#iw-home-grid');if(!g)return;g.innerHTML=settings().layout.map(b=>blockHTML(b,false)).join('');}
/* ---------- layout editor ---------- */
function findBlock(id){return settings().layout.find(b=>b.id===id);}
function renderEditorFrame(){const f=$('#iw-editor');if(!f)return;const s=settings();f.innerHTML=`<div class="iw-head iw-edit-head${selId==='head'?' selected':''}" data-headsel><div class="iw-brand-avatar" ${bgImg(s.headerAvatar)} ${selId==='head'?'data-img="head"':''}>${s.headerAvatar?'':'<span>＋</span>'}</div><div class="iw-brand-copy"><b>${esc(s.headerTitle)}</b><small>${esc(s.headerSub)}</small></div></div><div class="iw-grid iw-editing">${s.layout.map(b=>blockHTML(b,true)).join('')}</div><div class="iw-edit-foot"><span>当前角色</span><i>${icon('sliders')}</i></div>`;}
function renderPanel(){const box=$('#iw-block-panel');if(!box)return;
 if(!selId){box.innerHTML='<p class="iw-hint">点击上方任意卡片进行编辑。</p>';return;}
 if(selId==='head'){const s=settings();box.innerHTML=`<div class="iw-panel"><b>顶部名片</b><label class="iw-label">主标题</label><input data-hf="headerTitle" value="${esc(s.headerTitle)}"><label class="iw-label">副标题</label><input data-hf="headerSub" value="${esc(s.headerSub)}"><button class="iw-slot-btn" data-img="head">${icon('image')}从相册更换头像</button></div>`;return;}
 const b=findBlock(selId);if(!b){box.innerHTML='';return;}
 const fixed=FIXED.includes(b.type);const hasImg=['image','text','avatars','quote'].includes(b.type);
 let h=`<div class="iw-panel"><b>编辑卡片</b><label class="iw-label">标题</label><input data-bf="title" value="${esc(b.title||'')}">`;
 if(b.type!=='gallery'&&b.type!=='widget')h+=`<label class="iw-label">小字 / 英文标签</label><input data-bf="sub" value="${esc(b.sub||'')}">`;
 if(b.type==='text')h+=`<label class="iw-label">正文文案</label><textarea data-bf="text">${esc(b.text||'')}</textarea>`;
 if(hasImg)h+=`<label class="iw-label">图片</label><div class="iw-slot-row"><button class="iw-slot-thumb" data-img="block:${b.id}:img" ${bgImg(b.img)}>${b.img?'':icon('image')}</button><input data-bf="img" placeholder="或粘贴图片链接" value="${esc(String(b.img||'').startsWith('data:')?'':b.img||'')}"></div><button class="iw-slot-btn" data-bclear="img">清除图片</button>`;
 if(b.type==='gallery'){h+=`<label class="iw-label">图集（点击更换）</label><div class="iw-slot-row wrap">${(b.imgs||[]).map((u,i)=>`<span class="iw-gal-edit"><button class="iw-slot-thumb" data-img="block:${b.id}:imgs:${i}" ${bgImg(u)}></button><button class="iw-x" data-bimgdel="${i}">×</button></span>`).join('')}${(b.imgs||[]).length<9?`<button class="iw-slot-thumb" data-img="block:${b.id}:imgs:new">${icon('plus')}</button>`:''}</div>`;}
 h+=`<div class="iw-seg" style="margin-top:12px"><button data-bsize="full" class="${b.size!=='half'?'active':''}">整行</button><button data-bsize="half" class="${b.size==='half'?'active':''}">半行</button></div><div class="iw-seg" style="margin-top:8px"><button data-bmove="-1">${icon('up')}上移</button><button data-bmove="1">${icon('down')}下移</button></div>`;
 if(!fixed)h+=`<button class="iw-danger" data-bdel>${icon('trash')}删除此卡片</button>`;
 box.innerHTML=h+'</div>';}
function renderEditor(){renderEditorFrame();renderPanel();}
function select(id){selId=id;renderEditor();setTimeout(()=>$('#iw-block-panel')?.scrollIntoView({block:'nearest',behavior:'smooth'}),30);}
function touched(){saveSoon();renderEditorFrame();renderHome();}
function addBlock(type){const s=settings();const b={id:uid(),type,size:'full',title:type==='text'?'新的文字':type==='image'?'新的图片':type==='gallery'?'GALLERY':'WIDGET',sub:'',text:'',img:'',imgs:[]};if(type==='text')b.text='在这里写点什么…';s.layout.push(b);save();selId=b.id;renderEditor();renderHome();setTimeout(()=>$('#iw-block-panel')?.scrollIntoView({block:'nearest',behavior:'smooth'}),30);}
function moveBlock(id,delta){const a=settings().layout,i=a.findIndex(b=>b.id===id),j=i+delta;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];touched();}
/* drag to reorder (handle only, so page scrolling still works) */
let drag=null;
function dragStart(e){const h=e.target.closest('[data-handle]');if(!h)return;e.preventDefault();const el=h.closest('.iw-block');const r=el.getBoundingClientRect();const ghost=el.cloneNode(true);ghost.classList.add('iw-ghost');ghost.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:13000;pointer-events:none`;document.body.append(ghost);el.classList.add('dragging');drag={id:h.dataset.handle,el,ghost,dx:e.clientX-r.left,dy:e.clientY-r.top,target:null,after:false};}
function dragMove(e){if(!drag)return;e.preventDefault();drag.ghost.style.left=(e.clientX-drag.dx)+'px';drag.ghost.style.top=(e.clientY-drag.dy)+'px';
 const sc=$('.iw-side-scroll');if(sc){const r=sc.getBoundingClientRect();if(e.clientY<r.top+60)sc.scrollTop-=12;else if(e.clientY>r.bottom-60)sc.scrollTop+=12;}
 $$('.iw-drop-before,.iw-drop-after').forEach(x=>x.classList.remove('iw-drop-before','iw-drop-after'));
 const t=document.elementFromPoint(e.clientX,e.clientY)?.closest('#iw-editor .iw-block');
 if(t&&t!==drag.el){const a=settings().layout;const ti=a.findIndex(b=>b.id===t.dataset.block),di=a.findIndex(b=>b.id===drag.id);drag.target=t.dataset.block;drag.after=di<ti;t.classList.add(drag.after?'iw-drop-after':'iw-drop-before');}else drag.target=null;}
function dragEnd(){if(!drag)return;const d=drag;drag=null;d.ghost.remove();d.el.classList.remove('dragging');$$('.iw-drop-before,.iw-drop-after').forEach(x=>x.classList.remove('iw-drop-before','iw-drop-after'));
 if(d.target){const a=settings().layout;const di=a.findIndex(b=>b.id===d.id);const [item]=a.splice(di,1);let ti=a.findIndex(b=>b.id===d.target);if(d.after)ti++;a.splice(ti,0,item);save();renderHome();}
 renderEditorFrame();}
/* ---------- switcher ---------- */
function renderSwitcher(){const recent=$('#iw-recent'),list=$('#iw-chat-list');if(!recent||!list)return;const picks=recentList().slice(0,14);const cur=currentItem();
 recent.innerHTML=picks.map(x=>`<button class="iw-person${cur&&cur.type===x.type&&String(cur.id)===String(x.id)?' on':''}" data-pick-type="${x.type}" data-pick-id="${esc(x.id)}"><img src="${esc(x.avatar)}" onerror="this.style.opacity='.15'"><span>${esc(x.name)}</span></button>`).join('')||'<p class="iw-hint">当前没有可读取的角色列表</p>';
 const native=$('#past_chat');let entries='';const av=cur?.avatar?`<img class="iw-tl-av" src="${esc(cur.avatar)}" onerror="this.style.opacity='.15'">`:'<span class="iw-tl-av"></span>';
 if(native?.tagName==='SELECT'){entries=$$('option',native).filter(o=>o.value).map(o=>`<button class="iw-tl-item${o.selected?' on':''}" data-chat-value="${esc(o.value)}"><i class="iw-dot"></i>${av}<span><b>${esc(o.textContent.trim())}${o.selected?'<em class="iw-tag">Now</em>':'<em class="iw-tag">Chat</em>'}</b><small>点击切换到这条聊天</small></span></button>`).join('');}
 list.innerHTML=entries?`<div class="iw-timeline">${entries}</div>`:`<div class="iw-timeline"><button class="iw-tl-item" data-open-native-chats><i class="iw-dot"></i>${av}<span><b>打开聊天记录列表<em class="iw-tag">Open</em></b><small>在酒馆原生列表中选择并切换</small></span></button></div>`;}
function rememberCurrent(){const s=settings();const item=currentItem();if(item){s.recentPeople=(s.recentPeople||[]).filter(x=>!(x.type===item.type&&String(x.id)===String(item.id)));s.recentPeople.unshift(item);s.recentPeople=s.recentPeople.slice(0,12);save();}updateFoot();renderHome();}
function clickNativeCharacter(type,id){const selectors=type==='group'?[`#group_list [data-group-id="${CSS.escape(String(id))}"]`,`#group_list .group_select[data-id="${CSS.escape(String(id))}"]`]:[`#rm_print [data-chid="${CSS.escape(String(id))}"]`,`#rm_print .character_select[data-chid="${CSS.escape(String(id))}"]`,`#character-list [data-chid="${CSS.escape(String(id))}"]`];for(const sel of selectors){const el=$(sel);if(el){el.click();return true;}}const opener=$('#rm_button');if(opener)opener.click();window.toastr?.info?.('已打开酒馆角色列表，请在原生列表中选择角色。','iwas');return false;}
function renderManager(){const el=$('#iw-message-count');if(el)el.textContent=String(currentChat().length);}
function renderResults(){const box=$('#iw-search-results');if(!box)return;const input=$('#iw-search-input');if(!results.length){box.hidden=!(input?.value.trim());box.innerHTML=input?.value.trim()?'<div class="iw-no-result">没有找到匹配内容</div>':'';return;}box.hidden=false;box.innerHTML=results.slice(0,80).map((r,i)=>`<button data-result="${i}"><b>${esc(r.name)}</b><small>第 ${r.index+1} 楼</small><span>${esc(r.preview)}</span></button>`).join('');}
function search(q){const v=String(q||'').trim().toLowerCase();results=[];active=-1;if(v)currentChat().forEach((m,i)=>{const t=msgText(m);if(t.toLowerCase().includes(v))results.push({index:i,name:m.name||(m.is_user?'我':'角色'),preview:t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,100)});});active=results.length?0:-1;renderResults();}
function jump(i){if(!results.length)return;active=(i+results.length)%results.length;const r=results[active];const el=$(`#chat .mes[mesid="${r.index}"]`)||$(`#chat .mes[data-mesid="${r.index}"]`);renderResults();if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('iw-flash');setTimeout(()=>el.classList.remove('iw-flash'),1500);}else window.toastr?.info?.(`第 ${r.index+1} 楼暂未加载到页面中。`,'iwas');}
function renderQuote(){const q=chatData().quote;$('#iw-quote-mode').value=q.mode;$('#iw-colors').innerHTML=[0,1,2].map(i=>`<label class="iw-color" data-color-index="${i}">颜色 ${i+1}<input type="color" value="${esc(q.colors[i]||'#aaaaaa')}"></label>`).join('');previewQuote();}
function previewQuote(){const q=chatData().quote;const mode=$('#iw-quote-mode')?.value||q.mode;const vals=$$('#iw-colors input').map(x=>x.value);const c=vals.slice(0,mode==='single'?1:mode==='two'?2:3);const p=$('.iw-quote-preview');if(p)p.style.backgroundImage=`linear-gradient(90deg,${c.join(',')})`;if(p)p.style.webkitBackgroundClip='text';if(p)p.style.color='transparent';}
function applyQuote(){const d=chatData();d.quote.mode=$('#iw-quote-mode').value;d.quote.colors=$$('#iw-colors input').map(x=>x.value);saveChat();applyQuoteToMessages();}
function applyQuoteToMessages(){
 const q=chatData().quote||{};
 const colors=Array.isArray(q.colors)?q.colors:['#d58ca7'];
 const c=colors.slice(0,q.mode==='single'?1:q.mode==='two'?2:3);
 if(!c.length)return;
 const gradient=`linear-gradient(90deg,${c.join(',')})`;
 const chat=$('#chat');if(!chat)return;
 // Limit work to the most recent rendered messages; never rewrite a whole message container.
 $$('.mes',chat).slice(-80).forEach(message=>{
  const root=$('.mes_text',message);if(!root)return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const nodes=[];while(walker.nextNode()){const n=walker.currentNode;if(n.parentElement?.closest('.iw-quoted'))continue;if(/[“「『\"][^”」』\"]+[”」』\"]/.test(n.nodeValue||''))nodes.push(n);}
  nodes.forEach(node=>{
   const raw=node.nodeValue||'';const re=/([“「『\"])([^”」』\"]+)([”」』\"])/g;
   if(!re.test(raw))return;re.lastIndex=0;
   const frag=document.createDocumentFragment();let last=0,match;
   while((match=re.exec(raw))){frag.append(document.createTextNode(raw.slice(last,match.index)));const span=document.createElement('span');span.className='iw-quoted';span.textContent=match[0];if(c.length===1)span.style.color=c[0];else{span.style.backgroundImage=gradient;span.style.webkitBackgroundClip='text';span.style.backgroundClip='text';span.style.color='transparent';}frag.append(span);last=re.lastIndex;}
   frag.append(document.createTextNode(raw.slice(last)));node.parentNode?.replaceChild(frag,node);
  });
 });
}
function applyAvatars(){const d=chatData(),p=d.avatarProfiles[d.activeAvatar]||{};const chat=$('#chat');if(!chat)return;const messages=$$('.mes',chat).slice(-80);messages.forEach(m=>{const user=m.classList.contains(' is_user')||m.classList.contains('is_user')||m.dataset.isUser==='true';const src=user?p.user:p.char;if(!src)return;const img=$('.mesAvatarWrapper img, .avatar img, img.mesAvatar',m);if(img&&img.getAttribute('src')!==src)img.setAttribute('src',src);});}
function renderAvatars(){const d=chatData(),wrap=$('#iw-avatar-profiles');if(!wrap)return;const idx=Math.max(0,Math.min(d.avatarProfiles.length-1,Number(d.activeAvatar)||0));const cur=d.avatarProfiles[idx]||{};
 wrap.innerHTML=`<div class="iw-post"><div class="iw-post-head"><span class="iw-post-av" ${bgImg(cur.char)}></span><span><b>${esc(cur.name||'存档')}</b><small>@当前聊天 · ${idx+1}/${d.avatarProfiles.length}</small></span></div><div class="iw-avatar-edit"><button class="iw-avatar-slot" data-avatar-slot="char"><span class="iw-slot-img" ${bgImg(cur.char)}>${cur.char?'':icon('image')}</span><b>角色头像</b><small>点击从相册导入</small></button><button class="iw-avatar-slot" data-avatar-slot="user"><span class="iw-slot-img" ${bgImg(cur.user)}>${cur.user?'':icon('image')}</span><b>我的头像</b><small>点击从相册导入</small></button></div><div class="iw-thumbs">${d.avatarProfiles.map((p,i)=>`<button class="iw-thumb${i===idx?' active':''}" data-profile="${i}" title="${esc(p.name)}" ${bgImg(p.char||p.user)}>${p.char||p.user?'':esc((p.name||'?').slice(0,1))}</button>`).join('')}</div></div><button class="iw-primary" data-avatar-action="apply">应用到当前聊天</button><button class="iw-danger" data-avatar-action="delete">删除当前存档</button>`;}
function renderCss(){const d=settings();$('#iw-css-editor').value=d.customCss||'';const sel=$('#iw-css-select');sel.innerHTML=(d.cssProfiles||[]).map((p,i)=>`<option value="${i}">${esc(p.name||'样式 '+(i+1))}</option>`).join('');if(sel.options.length)sel.value=String(d.activeCss||0);}
function applyCss(css){let style=$('#iwas-user-css');if(!style){style=document.createElement('style');style.id='iwas-user-css';document.head.append(style);}style.textContent=String(css||'');}
function renderWidget(){const s=settings();$('#iw-widget-text').value=s.widgetText||'';$('#iw-widget-css').value=s.widgetCss||'';}
function renderWidgetStyle(){const s=settings();let st=$('#iw-widget-style');if(!st){st=document.createElement('style');st.id='iw-widget-style';document.head.append(st);}st.textContent=s.widgetCss||'';}
function imageToData(file,max=640){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const im=new Image();im.onload=()=>{const scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.82));};im.onerror=reject;im.src=reader.result;};reader.onerror=reject;reader.readAsDataURL(file);});}
let pendingImageTarget=null;
function pickImage(t){pendingImageTarget=t;$('#iw-image-input').click();}
async function handleImage(file){const t=pendingImageTarget;if(!file||!t)return;try{const data=await imageToData(file,t.startsWith('avatar:')?512:720);
 if(t.startsWith('avatar:')){const key=t.split(':')[1];const d=chatData();d.avatarProfiles[d.activeAvatar][key]=data;saveChat();renderAvatars();renderHome();}
 else if(t==='head'){settings().headerAvatar=data;save();applyHeaderAvatar();if(!$('#iw-editor')?.closest('[hidden]'))renderEditor();}
 else if(t.startsWith('block:')){const [,id,key,i]=t.split(':');const b=findBlock(id);if(!b)return;if(key==='img')b.img=data;else{b.imgs ||= [];if(i==='new')b.imgs.push(data);else b.imgs[Number(i)]=data;}save();renderEditor();renderHome();}
 window.toastr?.success?.('图片已保存','iwas');}catch(e){window.toastr?.error?.('图片读取失败','iwas');}}
function applyHeaderAvatar(){const src=settings().headerAvatar;const img=$('.iw-brand-avatar img');if(img){if(src){img.src=src;img.style.display='block';}else{img.removeAttribute('src');img.style.display='none';}}}
function persistAvatar(){saveChat();applyAvatars();}
function bind(){
 document.addEventListener('click',e=>{
  const open=e.target.closest('[data-open]');if(open){panel(open.dataset.open,true);return;}
  if(e.target.id===BACK){panel('sidebar',false);panel('manager',false);return;}
  const close=e.target.closest('[data-close]');if(close){panel(close.dataset.close,false);return;}
  /* layout editor: select first, then image click imports */
  const ed=e.target.closest('#iw-editor');
  if(ed){const imgEl=e.target.closest('[data-img]');if(e.target.closest('[data-handle]'))return;const blk=e.target.closest('.iw-block');
   if(blk){if(imgEl&&selId===blk.dataset.block){pickImage(imgEl.dataset.img);return;}select(blk.dataset.block);return;}
   if(e.target.closest('[data-headsel]')){if(imgEl&&selId==='head'){pickImage('head');return;}select('head');return;}return;}
  const v=e.target.closest('[data-view-open]');if(v){view(v.dataset.viewOpen);return;}
  const back=e.target.closest('[data-back]');if(back){view(back.dataset.back||'home');return;}
  const im=e.target.closest('[data-img]');if(im){pickImage(im.dataset.img);return;}
  const res=e.target.closest('[data-result]');if(res){jump(Number(res.dataset.result));return;}
  const native=e.target.closest('[data-open-native-chats]');if(native){const el=$('#past_chat')||$('#past_chat_button')||$('#chat-history-button');if(el)el.click();else window.toastr?.info?.('请从酒馆原生聊天记录入口切换聊天。','iwas');return;}
  const pick=e.target.closest('[data-pick-type]');if(pick){clickNativeCharacter(pick.dataset.pickType,pick.dataset.pickId);setTimeout(()=>{rememberCurrent();renderSwitcher();},650);return;}
  const chatPick=e.target.closest('[data-chat-value]');if(chatPick){const nat=$('#past_chat');if(nat?.tagName==='SELECT'){nat.value=chatPick.dataset.chatValue;nat.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(renderSwitcher,500);}return;}
  const profile=e.target.closest('[data-profile]');if(profile){chatData().activeAvatar=Number(profile.dataset.profile);saveChat();renderAvatars();renderHome();return;}
  const slot=e.target.closest('[data-avatar-slot]');if(slot){pickImage('avatar:'+slot.dataset.avatarSlot);return;}
  const aa=e.target.closest('[data-avatar-action]')?.dataset.avatarAction;if(aa){const d=chatData();if(aa==='new'){const name=$('#iw-profile-name').value.trim()||`存档 ${d.avatarProfiles.length+1}`;d.avatarProfiles.push({name,char:'',user:''});d.activeAvatar=d.avatarProfiles.length-1;$('#iw-profile-name').value='';saveChat();renderAvatars();renderHome();}if(aa==='apply')persistAvatar();if(aa==='delete'&&d.avatarProfiles.length>1){d.avatarProfiles.splice(d.activeAvatar,1);d.activeAvatar=0;saveChat();renderAvatars();renderHome();}return;}
  if(e.target.closest('[data-quote-save]')){applyQuote();renderHome();return;}
  const ca=e.target.closest('[data-css-action]')?.dataset.cssAction;if(ca){const s=settings();if(ca==='save'){const name=$('#iw-css-name').value.trim()||`样式 ${s.cssProfiles.length+1}`;s.cssProfiles.push({name,css:$('#iw-css-editor').value});s.activeCss=s.cssProfiles.length-1;save();renderCss();}if(ca==='apply'){const p=s.cssProfiles[Number($('#iw-css-select').value)];if(p){s.activeCss=Number($('#iw-css-select').value);s.customCss=p.css;$('#iw-css-editor').value=p.css;applyCss(p.css);save();}}if(ca==='delete'){s.cssProfiles.splice(Number($('#iw-css-select').value),1);save();renderCss();}if(ca==='apply-editor'){s.customCss=$('#iw-css-editor').value;applyCss(s.customCss);save();}return;}
  if(e.target.closest('[data-widget-save]')){const s=settings();s.widgetText=$('#iw-widget-text').value;s.widgetCss=$('#iw-widget-css').value;save();renderWidgetStyle();renderHome();window.toastr?.success?.('小组件已保存','iwas');return;}
  const th=e.target.closest('[data-theme]');if(th){settings().theme=th.dataset.theme;save();applyTheme();renderSettings();return;}
  if(e.target.closest('[data-layout-reset]')){if(confirm('恢复默认布局？自定义卡片会被清除。')){const s=settings();s.layout=defaultLayout();save();selId=null;renderHome();}return;}
  const add=e.target.closest('[data-add]');if(add){addBlock(add.dataset.add);return;}
  const bs=e.target.closest('[data-bsize]');if(bs){const b=findBlock(selId);if(b){b.size=bs.dataset.bsize;touched();renderPanel();}return;}
  const bm=e.target.closest('[data-bmove]');if(bm){moveBlock(selId,Number(bm.dataset.bmove));return;}
  if(e.target.closest('[data-bdel]')){const s=settings();s.layout=s.layout.filter(b=>b.id!==selId);selId=null;save();renderEditor();renderHome();return;}
  const bc=e.target.closest('[data-bclear]');if(bc){const b=findBlock(selId);if(b){b[bc.dataset.bclear]='';touched();renderPanel();}return;}
  const bd=e.target.closest('[data-bimgdel]');if(bd){const b=findBlock(selId);if(b){b.imgs.splice(Number(bd.dataset.bimgdel),1);touched();renderPanel();}return;}
  const manager=e.target.closest('[data-manager]')?.dataset.manager;if(manager==='refresh')renderManager();if(manager==='top')$('#chat')?.scrollTo({top:0,behavior:'smooth'});
 });
 document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='iw-search-input'){clearTimeout(timer);timer=setTimeout(()=>search(t.value),120);}
  if(t.id==='iw-quote-mode'||t.closest?.('#iw-colors'))previewQuote();
  if(t.dataset?.bf){const b=findBlock(selId);if(b){b[t.dataset.bf]=t.dataset.bf==='img'?safeUrl(t.value):t.value;touched();}}
  if(t.dataset?.hf){settings()[t.dataset.hf]=t.value;saveSoon();applyHead();renderEditorFrame();}});
 document.addEventListener('change',e=>{if(e.target.id==='iw-image-input'){handleImage(e.target.files?.[0]);e.target.value='';}});
 document.addEventListener('keydown',e=>{if(e.target.id==='iw-search-input'&&e.key==='Enter'){e.preventDefault();if(results.length)jump(e.shiftKey?active-1:active+1);}if(e.key==='Escape'){panel('sidebar',false);panel('manager',false);}});
 document.addEventListener('pointerdown',dragStart,{passive:false});
 document.addEventListener('pointermove',dragMove,{passive:false});
 document.addEventListener('pointerup',dragEnd);document.addEventListener('pointercancel',dragEnd);
}
function init(){if(initialized)return;initialized=true;ensure();mount();bind();applyTheme();applyHead();renderHome();rememberCurrent();applyCss(settings().customCss);renderWidgetStyle();renderManager();applyAvatars();applyQuoteToMessages();
 const c=ctx();const ev=c.event_types||c.eventTypes;if(c.eventSource&&ev){['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SENT','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED'].forEach(k=>{if(ev[k])c.eventSource.on(ev[k],()=>{if(k==='CHAT_CHANGED'){rememberCurrent();renderHome();}renderManager();applyAvatars();applyQuoteToMessages();if($('#iw-search-input')?.value)search($('#iw-search-input').value);});});}
 if(observer)observer.disconnect();
 const chat=$('#chat');
 if(chat){let t=null;observer=new MutationObserver(()=>{if(t)clearTimeout(t);t=setTimeout(()=>{if(!chat.isConnected)return;observer.disconnect();try{applyAvatars();applyQuoteToMessages();}catch(error){console.warn('[iwas] chat decoration skipped',error);}finally{if(chat.isConnected)observer.observe(chat,{childList:true,subtree:true});}},450);});observer.observe(chat,{childList:true,subtree:true});}
 console.log('[iwas] v0.3.0 loaded');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
