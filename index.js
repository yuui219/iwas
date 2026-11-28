(() => {
'use strict';
if (window.__iwasV020Loaded) return;
window.__iwasV020Loaded = true;
const ID='iwas', ROOT='iwas-top-dock', SIDE='iwas-sidebar', MANAGER='iwas-manager', BACK='iwas-backdrop';
const META='iwas_chat_data_v1', MODULES=['switcher','avatars','quote','css','widget','decor'];
let timer=null, results=[], active=-1, initialized=false, observer=null;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const ctx=()=>{try{return window.SillyTavern?.getContext?.()||{};}catch(e){return{};}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>/^https?:|^data:image\//i.test(String(s||''))?String(s):'';
const defaults={headerAvatar:'',decorImages:['','',''],recentPeople:[],avatarProfiles:[{name:'默认',char:'',user:''}],activeAvatar:0,quote:{mode:'three',colors:['#d58ca7','#a58acb','#83a9c5']},cssProfiles:[],activeCss:0,customCss:'',widgetText:'',widgetCss:'',moduleOrder:MODULES.slice()};
function settings(){const c=ctx();c.extensionSettings ||= {};c.extensionSettings[ID] ||= {};const s=c.extensionSettings[ID];for(const [k,v] of Object.entries(defaults))if(s[k]===undefined)s[k]=structuredClone(v);return s;}
function save(){try{ctx().saveSettingsDebounced?.();}catch(e){console.warn('[iwas] save settings',e);}}
function chatData(){const c=ctx();c.chatMetadata ||= {};c.chatMetadata[META] ||= structuredClone(defaults);const d=c.chatMetadata[META];for(const [k,v] of Object.entries(defaults))if(d[k]===undefined)d[k]=structuredClone(v);return d;}
function saveChat(){try{ctx().saveMetadata?.();}catch(e){console.warn('[iwas] save chat metadata',e);}}
function currentChat(){const a=ctx().chat;return Array.isArray(a)?a:[];}
function msgText(m){return String(m?.mes??m?.message??'');}
function icon(name){const paths={
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',library:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h8"/>',search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',chev:'<path d="m9 18 6-6-6-6"/>',image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.5a3 3 0 0 1 0 5.8M18 14c2 .8 3 2.7 3 5"/>',palette:'<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.4-3.4 1.7 1.7 0 0 1 1.2-2.9H18a3 3 0 0 0 3-3c0-5-4-8.7-9-8.7Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="8" r="1"/>',code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',move:'<path d="M12 3v18M3 12h18M8 8l4-5 4 5M8 16l4 5 4-5M8 8l-5 4 5 4M16 8l5 4-5 4"/>',star:'<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>'
};return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.star}</svg>`;}
function avatarOf(ch){const file=ch?.avatar||ch?.avatar_url||'';return file?('/characters/'+encodeURIComponent(file)):'';}
function characterItems(){const c=ctx();const arr=Array.isArray(c.characters)?c.characters:[];return arr.map((x,i)=>({name:x.name||x.avatar||`角色 ${i+1}`,avatar:avatarOf(x),id:i,type:'char'}));}
function groupItems(){const c=ctx();const arr=Array.isArray(c.groups)?c.groups:Object.values(c.groups||{});return arr.map((x,i)=>({name:x.name||`群组 ${i+1}`,avatar:x.avatar?('/characters/'+encodeURIComponent(x.avatar)):'',id:x.id??i,type:'group'}));}
function ensure(){
 if(!$('#'+BACK)){const b=document.createElement('div');b.id=BACK;document.body.append(b);}
 if(!$('#'+SIDE)){const p=document.createElement('aside');p.id=SIDE;p.innerHTML=`
 <div class="iw-head"><div class="iw-brand-avatar" data-image-slot="headerAvatar"><img alt=""><span>＋</span></div><div class="iw-brand-copy"><b>𝗹𝗼𝘃𝗲 𝘂 - ⩊ - 𝗮𝗻𝘆𝘂𝗲</b><small>★ :☆あぃしてる :★</small></div><button class="iw-collapse" data-close="sidebar">‹ 收起</button></div>
 <div class="iw-side-scroll"><section class="iw-view" data-view="home">
 <div class="iw-section-title">QUICK PANEL <span>快捷侧边栏</span></div>
 <div id="iw-module-list" class="iw-module-list"></div>
 <div class="iw-widget-preview" id="iw-widget-preview" hidden></div></section>
 <section class="iw-view" data-view="switcher" hidden><div class="iw-subhead"><button data-back>‹ 返回</button><b>切换角色</b></div><div class="iw-recent" id="iw-recent"></div><div class="iw-chat-list" id="iw-chat-list"></div></section>
 <section class="iw-view" data-view="avatars" hidden><div class="iw-subhead"><button data-back>‹ 返回</button><b>头像管理</b></div><p class="iw-hint">头像保存在当前聊天记录中，切换到其他聊天不会覆盖。</p><div id="iw-avatar-profiles"></div><div class="iw-row"><input id="iw-profile-name" placeholder="头像存档名称"><button data-avatar-action="new">＋ 新建存档</button></div></section>
 <section class="iw-view" data-view="quote" hidden><div class="iw-subhead"><button data-back>‹ 返回</button><b>引号文字颜色</b></div><div class="iw-field"><label>渐变方式</label><select id="iw-quote-mode"><option value="single">单色</option><option value="two">双色渐变</option><option value="three">三色渐变</option></select></div><div class="iw-color-row" id="iw-colors"></div><div class="iw-quote-preview">「这是一段聊天正文引号效果预览」</div><button class="iw-primary" data-quote-save>保存并应用</button></section>
 <section class="iw-view" data-view="css" hidden><div class="iw-subhead"><button data-back>‹ 返回</button><b>界面样式 CSS</b></div><div class="iw-row"><input id="iw-css-name" placeholder="样式名称"><button data-css-action="save">保存当前 CSS</button></div><div class="iw-row"><select id="iw-css-select"></select><button data-css-action="apply">切换</button><button data-css-action="delete">删除</button></div><textarea id="iw-css-editor" spellcheck="false" placeholder="在这里编写 iwas 侧边栏的 CSS…"></textarea><button class="iw-primary" data-css-action="apply-editor">应用当前编辑内容</button></section>
 <section class="iw-view" data-view="widget" hidden><div class="iw-subhead"><button data-back>‹ 返回</button><b>自定义小组件</b></div><label class="iw-label">小组件文字 / 内容</label><textarea id="iw-widget-text" placeholder="写一点想放在侧边栏里的内容…"></textarea><label class="iw-label">小组件 CSS</label><textarea id="iw-widget-css" placeholder=".my-widget { ... }"></textarea><button class="iw-primary" data-widget-save>保存小组件</button></section>
 <section class="iw-view" data-view="decor" hidden><div class="iw-subhead"><button data-back>‹ 返回</button><b>侧边栏装饰与布局</b></div><p class="iw-hint">点击图片框可从手机相册导入。长按并拖动模块可调整顺序。</p><div class="iw-decor-grid">${[0,1,2].map(i=>`<button class="iw-decor-slot" data-image-slot="decorImages.${i}"><img alt=""><span>＋ 添加装饰图 ${i+1}</span></button>`).join('')}</div><div class="iw-sort-list" id="iw-sort-list"></div><button class="iw-primary" data-layout-save>保存模块顺序</button></section>
 </div><input id="iw-image-input" type="file" accept="image/*" hidden></aside>`;document.body.append(p);}
 if(!$('#'+MANAGER)){const p=document.createElement('aside');p.id=MANAGER;p.innerHTML=`<div class="iw-manager-head"><div><small>CHAT LIBRARY</small><b>聊天记录管理</b></div><button data-close="manager" aria-label="关闭">${icon('close')}</button></div><div class="iw-manager-body"><div class="iw-stat"><span>当前聊天消息</span><b id="iw-message-count">0</b></div><button data-manager="refresh">刷新聊天统计</button><button data-manager="top">回到聊天顶部</button><p class="iw-hint">这里不会自动删除或改名聊天记录。</p></div></aside>`;document.body.append(p);}
}
function mount(){if($('#'+ROOT))return;const bar=document.createElement('section');bar.id=ROOT;bar.innerHTML=`<button class="iw-tool" data-open="sidebar" aria-label="侧边栏">${icon('menu')}</button><label class="iw-search">${icon('search')}<input id="iw-search-input" type="search" placeholder="搜索正文聊天记录…" autocomplete="off"></label><button class="iw-tool" data-open="manager" aria-label="聊天记录管理">${icon('library')}</button><div id="iw-search-results" hidden></div>`;const chat=$('#chat');if(chat?.parentElement)chat.parentElement.insertBefore(bar,chat);else document.body.prepend(bar);}
function panel(which,on){const target=which==='sidebar'?$('#'+SIDE):$('#'+MANAGER);const other=which==='sidebar'?$('#'+MANAGER):$('#'+SIDE);other?.classList.remove('open');target?.classList.toggle('open',on);const visible=!!$('#'+SIDE+'.open')||!!$('#'+MANAGER+'.open');$('#'+BACK)?.classList.toggle('visible',visible);document.body.classList.toggle('iw-panel-open',visible);}
function view(name){$$('.iw-view').forEach(v=>v.hidden=v.dataset.view!==name);if(name==='switcher')renderSwitcher();if(name==='avatars')renderAvatars();if(name==='quote')renderQuote();if(name==='css')renderCss();if(name==='widget')renderWidget();if(name==='decor')renderDecor();}
function renderModules(){const s=settings(),list=$('#iw-module-list');if(!list)return;const labels={switcher:['users','切换角色','最近角色与聊天列表'],avatars:['image','头像存档','角色与用户头像'],quote:['palette','引号文字颜色','单色 / 渐变预览'],css:['code','界面 CSS','保存与切换样式'],widget:['star','自定义小组件','内容与小组件 CSS'],decor:['move','装饰与布局','图片与模块位置']};list.innerHTML=(s.moduleOrder||MODULES).filter(k=>labels[k]).map(k=>`<button class="iw-module" data-view-open="${k}" draggable="true"><span class="iw-module-icon">${icon(labels[k][0])}</span><span><b>${labels[k][1]}</b><small>${labels[k][2]}</small></span>${icon('chev')}</button>`).join('');}
function rememberCurrent(){const c=ctx(),s=settings();let item=null;if(c.groupId!==undefined&&c.groupId!==null&&c.groupId!==''){const g=groupItems().find(x=>String(x.id)===String(c.groupId));if(g)item=g;}else{const ch=characterItems()[Number(c.characterId)];if(ch)item=ch;}if(item){s.recentPeople=(s.recentPeople||[]).filter(x=>!(x.type===item.type&&String(x.id)===String(item.id)));s.recentPeople.unshift(item);s.recentPeople=s.recentPeople.slice(0,12);save();}}
function renderSwitcher(){const recent=$('#iw-recent'),list=$('#iw-chat-list'),chars=characterItems(),groups=groupItems();if(!recent||!list)return;const current=ctx(),currentId=Number(current.characterId);const all=[...groups,...chars],remembered=settings().recentPeople||[],picks=[...remembered,...all.filter(x=>!remembered.some(r=>r.type===x.type&&String(r.id)===String(x.id)))].slice(0,12);recent.innerHTML=picks.map(x=>`<button class="iw-person" data-pick-type="${x.type}" data-pick-id="${esc(x.id)}"><img src="${esc(x.avatar)}" onerror="this.style.opacity='.15'"><span>${esc(x.name)}</span></button>`).join('')||'<p class="iw-hint">当前没有可读取的角色列表</p>';const active=chars[currentId],native=$('#past_chat');let entries='';if(native?.tagName==='SELECT'){entries=$$('option',native).filter(o=>o.value).map(o=>`<button class="iw-chat-entry" data-chat-value="${esc(o.value)}"><span class="iw-entry-avatar">▤</span><span><b>${esc(o.textContent.trim())}</b><small>点击切换到这条聊天记录</small></span>${icon('chev')}</button>`).join('');}list.innerHTML=`<div class="iw-list-title">当前角色：${esc(active?.name||current.name2||'当前聊天')}</div>${entries||`<button class="iw-chat-entry" data-open-native-chats><span class="iw-entry-avatar">▤</span><span><b>打开酒馆聊天记录列表</b><small>在原生聊天列表中选择并切换</small></span>${icon('chev')}</button>`}<p class="iw-hint">聊天记录由酒馆原生列表加载和切换，不会直接修改聊天文件。</p>`;}
function clickNativeCharacter(type,id){const selectors=type==='group'?[`#group_list [data-group-id="${CSS.escape(String(id))}"]`,`#group_list .group_select[data-id="${CSS.escape(String(id))}"]`]:[`#rm_print [data-chid="${CSS.escape(String(id))}"]`,`#rm_print .character_select[data-chid="${CSS.escape(String(id))}"]`,`#character-list [data-chid="${CSS.escape(String(id))}"]`];for(const sel of selectors){const el=$(sel);if(el){el.click();return true;}}const opener=$('#rm_button');if(opener)opener.click();window.toastr?.info?.('已打开酒馆角色列表，请在原生列表中选择角色。','iwas');return false;}
function renderAvatars(){const d=chatData(),wrap=$('#iw-avatar-profiles');if(!wrap)return;const idx=Math.max(0,Math.min(d.avatarProfiles.length-1,Number(d.activeAvatar)||0));wrap.innerHTML=`<div class="iw-profile-tabs">${d.avatarProfiles.map((p,i)=>`<button class="${i===idx?'active':''}" data-profile="${i}">${esc(p.name||'存档 '+(i+1))}</button>`).join('')}</div><div class="iw-avatar-edit"><button class="iw-avatar-slot" data-avatar-slot="char"><img src="${esc(d.avatarProfiles[idx]?.char||'')}" onerror="this.style.opacity='.1'"><b>角色头像</b><small>点击导入</small></button><button class="iw-avatar-slot" data-avatar-slot="user"><img src="${esc(d.avatarProfiles[idx]?.user||'')}" onerror="this.style.opacity='.1'"><b>我的头像</b><small>点击导入</small></button></div><button class="iw-primary" data-avatar-action="apply">应用到当前聊天</button><button class="iw-danger" data-avatar-action="delete">删除当前存档</button>`;}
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
function renderCss(){const d=settings();$('#iw-css-editor').value=d.customCss||'';const sel=$('#iw-css-select');sel.innerHTML=(d.cssProfiles||[]).map((p,i)=>`<option value="${i}">${esc(p.name||'样式 '+(i+1))}</option>`).join('');if(sel.options.length)sel.value=String(d.activeCss||0);}
function applyCss(css){let style=$('#iwas-user-css');if(!style){style=document.createElement('style');style.id='iwas-user-css';document.head.append(style);}style.textContent=String(css||'');}
function renderWidget(){const s=settings();$('#iw-widget-text').value=s.widgetText||'';$('#iw-widget-css').value=s.widgetCss||'';}
function renderDecor(){const s=settings(),d=chatData();$$('.iw-decor-slot').forEach((el)=>{const i=Number(el.dataset.imageSlot.split('.')[1]);const src=s.decorImages[i];const img=$('img',el);if(src){img.src=src;img.hidden=false;}else img.hidden=true;});const sort=$('#iw-sort-list');sort.innerHTML=(s.moduleOrder||MODULES).map(k=>`<div class="iw-sort-item" draggable="true" data-sort="${k}">⠿　${esc(({switcher:'切换角色',avatars:'头像存档',quote:'引号颜色',css:'CSS设置',widget:'小组件',decor:'装饰布局'})[k]||k)}</div>`).join('');}
function renderManager(){const el=$('#iw-message-count');if(el)el.textContent=String(currentChat().length);}
function renderResults(){const box=$('#iw-search-results');if(!box)return;const input=$('#iw-search-input');if(!results.length){box.hidden=!(input?.value.trim());box.innerHTML=input?.value.trim()?'<div class="iw-no-result">没有找到匹配内容</div>':'';return;}box.hidden=false;box.innerHTML=results.slice(0,80).map((r,i)=>`<button data-result="${i}"><b>${esc(r.name)}</b><small>第 ${r.index+1} 楼</small><span>${esc(r.preview)}</span></button>`).join('');}
function search(q){const v=String(q||'').trim().toLowerCase();results=[];active=-1;if(v)currentChat().forEach((m,i)=>{const t=msgText(m);if(t.toLowerCase().includes(v))results.push({index:i,name:m.name||(m.is_user?'我':'角色'),preview:t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').slice(0,100)});});active=results.length?0:-1;renderResults();}
function jump(i){if(!results.length)return;active=(i+results.length)%results.length;const r=results[active];const el=$(`#chat .mes[mesid="${r.index}"]`)||$(`#chat .mes[data-mesid="${r.index}"]`);renderResults();if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('iw-flash');setTimeout(()=>el.classList.remove('iw-flash'),1500);}else window.toastr?.info?.(`第 ${r.index+1} 楼暂未加载到页面中。`,'iwas');}
function imageToData(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const im=new Image();im.onload=()=>{const max=640,scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.84));};im.onerror=reject;im.src=reader.result;};reader.onerror=reject;reader.readAsDataURL(file);});}
let pendingImageTarget=null;
async function handleImage(file){if(!file)return;try{const data=await imageToData(file);if(pendingImageTarget?.startsWith('avatar:')){const key=pendingImageTarget.split(':')[1];const d=chatData();d.avatarProfiles[d.activeAvatar][key]=data;saveChat();renderAvatars();}else if(pendingImageTarget==='headerAvatar'){settings().headerAvatar=data;save();applyHeaderAvatar();}else if(pendingImageTarget?.startsWith('decor:')){const i=Number(pendingImageTarget.split(':')[1]);settings().decorImages[i]=data;save();renderDecor();}window.toastr?.success?.('图片已保存','iwas');}catch(e){window.toastr?.error?.('图片读取失败','iwas');}}
function applyHeaderAvatar(){const src=settings().headerAvatar;const img=$('.iw-brand-avatar img');if(img){img.src=src||'';img.style.display=src?'block':'none';}}
function applyAvatars(){const d=chatData(),p=d.avatarProfiles[d.activeAvatar]||{};const chat=$('#chat');if(!chat)return;const messages=$$('.mes',chat).slice(-80);messages.forEach(m=>{const user=m.classList.contains(' is_user')||m.classList.contains('is_user')||m.dataset.isUser==='true';const src=user?p.user:p.char;if(!src)return;const img=$('.mesAvatarWrapper img, .avatar img, img.mesAvatar',m);if(img&&img.getAttribute('src')!==src)img.setAttribute('src',src);});}
function persistAvatar(){saveChat();applyAvatars();}
function reorder(from,to){const s=settings();const a=s.moduleOrder.slice();const i=a.indexOf(from),j=a.indexOf(to);if(i<0||j<0)return;a.splice(i,1);a.splice(j,0,from);s.moduleOrder=a;save();renderModules();renderDecor();}
function bindTouchReorder(){let from=null;document.addEventListener('pointerdown',e=>{const el=e.target.closest('.iw-sort-item,.iw-module');if(!el)return;from=el.dataset.sort||el.dataset.viewOpen;});document.addEventListener('pointerup',e=>{if(!from)return;const under=document.elementFromPoint(e.clientX,e.clientY)?.closest('.iw-sort-item,.iw-module');const to=under?.dataset.sort||under?.dataset.viewOpen;if(to&&to!==from)reorder(from,to);from=null;});}
function bind(){
 document.addEventListener('click',e=>{
  const open=e.target.closest('[data-open]');if(open){panel(open.dataset.open,true);return;}
  if(e.target.id===BACK){panel('sidebar',false);panel('manager',false);return;}
  const close=e.target.closest('[data-close]');if(close){panel(close.dataset.close,false);return;}
  const v=e.target.closest('[data-view-open]');if(v){view(v.dataset.viewOpen);return;}
  if(e.target.closest('[data-back]')){view('home');return;}
  const res=e.target.closest('[data-result]');if(res){jump(Number(res.dataset.result));return;}
  const native=e.target.closest('[data-open-native-chats]');if(native){const el=$('#past_chat')||$('#past_chat_button')||$('#chat-history-button');if(el)el.click();else window.toastr?.info?.('请从酒馆原生聊天记录入口切换聊天。','iwas');return;}
  const pick=e.target.closest('[data-pick-type]');if(pick){clickNativeCharacter(pick.dataset.pickType,pick.dataset.pickId);setTimeout(renderSwitcher,650);return;}const chatPick=e.target.closest('[data-chat-value]');if(chatPick){const native=$('#past_chat');if(native?.tagName==='SELECT'){native.value=chatPick.dataset.chatValue;native.dispatchEvent(new Event('change',{bubbles:true}));}return;}
  const profile=e.target.closest('[data-profile]');if(profile){chatData().activeAvatar=Number(profile.dataset.profile);saveChat();renderAvatars();return;}
  const slot=e.target.closest('[data-avatar-slot]');if(slot){pendingImageTarget='avatar:'+slot.dataset.avatarSlot;$('#iw-image-input').click();return;}
  const imgslot=e.target.closest('[data-image-slot]');if(imgslot){pendingImageTarget=imgslot.dataset.imageSlot==='headerAvatar'?'headerAvatar':'decor:'+imgslot.dataset.imageSlot.split('.')[1];$('#iw-image-input').click();return;}
  const avatarAction=e.target.closest('[data-avatar-action]')?.dataset.avatarAction;if(avatarAction){const d=chatData();if(avatarAction==='new'){const name=$('#iw-profile-name').value.trim()||`存档 ${d.avatarProfiles.length+1}`;d.avatarProfiles.push({name,char:'',user:''});d.activeAvatar=d.avatarProfiles.length-1;$('#iw-profile-name').value='';saveChat();renderAvatars();}if(avatarAction==='apply')persistAvatar();if(avatarAction==='delete'&&d.avatarProfiles.length>1){d.avatarProfiles.splice(d.activeAvatar,1);d.activeAvatar=0;saveChat();renderAvatars();}return;}
  if(e.target.closest('[data-quote-save]')){applyQuote();return;}
  const cssAction=e.target.closest('[data-css-action]')?.dataset.cssAction;if(cssAction){const s=settings();if(cssAction==='save'){const name=$('#iw-css-name').value.trim()||`样式 ${s.cssProfiles.length+1}`;s.cssProfiles.push({name,css:$('#iw-css-editor').value});s.activeCss=s.cssProfiles.length-1;save();renderCss();}if(cssAction==='apply'){const p=s.cssProfiles[Number($('#iw-css-select').value)];if(p){s.activeCss=Number($('#iw-css-select').value);s.customCss=p.css;$('#iw-css-editor').value=p.css;applyCss(p.css);save();}}if(cssAction==='delete'){s.cssProfiles.splice(Number($('#iw-css-select').value),1);save();renderCss();}if(cssAction==='apply-editor'){s.customCss=$('#iw-css-editor').value;applyCss(s.customCss);save();}return;}
  if(e.target.closest('[data-widget-save]')){const s=settings();s.widgetText=$('#iw-widget-text').value;s.widgetCss=$('#iw-widget-css').value;save();renderWidgetPreview();return;}
  if(e.target.closest('[data-layout-save]')){save();window.toastr?.success?.('模块顺序已保存','iwas');return;}
  const manager=e.target.closest('[data-manager]')?.dataset.manager;if(manager==='refresh')renderManager();if(manager==='top')$('#chat')?.scrollTo({top:0,behavior:'smooth'});
 });
 document.addEventListener('input',e=>{if(e.target.id==='iw-search-input'){clearTimeout(timer);timer=setTimeout(()=>search(e.target.value),120);}if(e.target.id==='iw-quote-mode'||e.target.closest('#iw-colors'))previewQuote();});
 document.addEventListener('change',e=>{if(e.target.id==='iw-image-input'){handleImage(e.target.files?.[0]);e.target.value='';}});
 document.addEventListener('keydown',e=>{if(e.target.id==='iw-search-input'&&e.key==='Enter'){e.preventDefault();if(results.length)jump(e.shiftKey?active-1:active+1);}if(e.key==='Escape'){panel('sidebar',false);panel('manager',false);}});
 let drag=null;document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-sort],.iw-module');if(el){drag=el.dataset.sort||el.dataset.viewOpen;e.dataTransfer?.setData('text/plain',drag);}});document.addEventListener('dragover',e=>{if(e.target.closest('[data-sort],.iw-module'))e.preventDefault();});document.addEventListener('drop',e=>{const el=e.target.closest('[data-sort],.iw-module');if(el&&drag){e.preventDefault();reorder(drag,el.dataset.sort||el.dataset.viewOpen);drag=null;}});
}
function renderWidgetPreview(){const box=$('#iw-widget-preview'),s=settings();if(!box)return;box.hidden=!s.widgetText&&!s.widgetCss;box.textContent=s.widgetText||'';let st=$('#iw-widget-style');if(!st){st=document.createElement('style');st.id='iw-widget-style';document.head.append(st);}st.textContent=s.widgetCss||'';box.className='iw-widget-preview';}
function init(){if(initialized)return;initialized=true;ensure();mount();bind();bindTouchReorder();renderModules();rememberCurrent();applyHeaderAvatar();applyCss(settings().customCss);renderWidgetPreview();renderManager();applyAvatars();applyQuoteToMessages();
 const c=ctx();const ev=c.event_types||c.eventTypes;if(c.eventSource&&ev){['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SENT','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED'].forEach(k=>{if(ev[k])c.eventSource.on(ev[k],()=>{if(k==='CHAT_CHANGED')rememberCurrent();renderManager();applyAvatars();applyQuoteToMessages();if($('#iw-search-input')?.value)search($('#iw-search-input').value);});});}
 if(observer)observer.disconnect();
 const chat=$('#chat');
 if(chat){
  let domWorkTimer=null;
  observer=new MutationObserver(()=>{
   if(domWorkTimer)clearTimeout(domWorkTimer);
   // Batch the many DOM insertions that happen while SillyTavern loads history.
   domWorkTimer=setTimeout(()=>{
    if(!chat.isConnected)return;
    observer.disconnect();
    try{applyAvatars();applyQuoteToMessages();}
    catch(error){console.warn('[iwas] chat decoration skipped',error);}
    finally{if(chat.isConnected)observer.observe(chat,{childList:true,subtree:true});}
   },450);
  });
  observer.observe(chat,{childList:true,subtree:true});
 }
 console.log('[iwas] v0.2.1 safety patch loaded');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();