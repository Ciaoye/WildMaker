'use strict';
const D=window.COMMUNITY,$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// One Fisher–Yates shuffle per page load; filtering and back navigation retain order.
function shuffle(rows){for(let i=rows.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]]}return rows}
for(const kind of ['people','ideas','needs'])shuffle(D[kind]);
const person=key=>D.people.find(p=>p.key===key);
const author=key=>{const p=person(key);return p?`<a class="person-link" href="#person/${p.key}">${esc(p.name)}</a>`:''};
const paragraphs=s=>String(s||'').split(/\n\s*\n/).filter(Boolean).map(x=>`<p>${esc(x).replaceAll('\n','<br>')}</p>`).join('');
const original=(text,source)=>text?`<section class="original"><h3>本人原话</h3><p class="small">${esc(source||'群内自我介绍 · 截至 12 月 3 日')}</p><div class="quote-text">${paragraphs(text)}</div></section>`:'';
function siteImage(src,alt,{lazy=true,card=false,className=''}={}){
 const m=D.webImages?.[src],path=m?.src||src;
 const responsive=m?.variants?` srcset="${m.variants.map(v=>esc(v.src)+' '+v.width+'w').join(', ')}" sizes="${card?'(max-width: 520px) 32vw, (max-width: 800px) 30vw, 320px':'(max-width: 800px) calc(100vw - 40px), 786px'}"`:'';
 return `<img src="${esc(path)}"${responsive}${m?` width="${m.width}" height="${m.height}"`:''} alt="${esc(alt)}"${className?` class="${esc(className)}"`:''} loading="${lazy?'lazy':'eager'}" decoding="async"${lazy?'':' fetchpriority="high"'} data-original="${esc(src)}">`;
}
document.addEventListener('error',event=>{const img=event.target;if(img.tagName!=='IMG'||!img.dataset.original||img.dataset.retried)return;img.dataset.retried='1';img.removeAttribute('srcset');img.removeAttribute('sizes');img.src=img.dataset.original},true);
let limits={people:8,ideas:12,needs:6},filter='全部',overrides={},database;
const dbReady=new Promise(resolve=>{try{const r=indexedDB.open('husi-local-gallery',1);r.onupgradeneeded=()=>r.result.createObjectStore('covers');r.onsuccess=()=>{database=r.result;const q=database.transaction('covers').objectStore('covers').getAll();q.onsuccess=()=>{for(const row of q.result)overrides[row.key]=row.image;resolve()};q.onerror=()=>resolve()};r.onerror=()=>resolve()}catch{resolve()}});
function saveCover(key,image){return new Promise((resolve,reject)=>{if(!database){reject(Error('当前浏览器无法保存图片'));return}const tx=database.transaction('covers','readwrite');if(image)tx.objectStore('covers').put({key,image},key);else tx.objectStore('covers').delete(key);tx.oncomplete=()=>{if(image)overrides[key]=image;else delete overrides[key];resolve()};tx.onerror=()=>reject(Error('图片未能保存，请换一张较小的图片'))})}
const cover=i=>overrides[i.key]||i.images?.[0];
const symbols=['✳','✺','〰','✧','✹','⌁'];
function ideaCard(i,n=0){const img=cover(i);return `<article class="gallery-card tone-${n%5}"><a class="idea-open" href="#idea/${i.key}" aria-label="查看灵感：${esc(i.title)}">${img?`${siteImage(img,i.title+"的展示图",{card:true})}`:`<div class="idea-art" aria-hidden="true"><span>${symbols[n%6]}</span><small>${esc(i.category)}</small></div>`}<div class="idea-card-copy"><span class="tag">${esc(i.status)}</span><h3>${esc(i.title)}</h3></div></a><div class="card-author">${author(i.owner)}</div></article>`}
function profileCard(p,n){return `<article class="profile-card"><a class="profile-open" href="#person/${p.key}"><span class="avatar tone-${n%5}" aria-hidden="true">${esc(Array.from(p.name)[0])}</span><h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p></a></article>`}
function needCard(w){return `<article class="wish-card"><a href="#need/${w.key}"><span class="wish-symbol" aria-hidden="true">✧</span><h3>${esc(w.title)}</h3></a><div>${author(w.owner)}</div></article>`}
function renderPeople(){const q=$('#people-search').value.trim().toLowerCase(),rows=D.people.filter(p=>($('#people-all').checked||p.hasContent)&&(p.name+p.summary+p.intro).toLowerCase().includes(q));$('#people-count').textContent=`${rows.length} 位伙伴`;$('#people-grid').innerHTML=rows.slice(0,limits.people).map(profileCard).join('')||'<p class="empty">暂时没找到，换个词试试。</p>';$('#people-more').hidden=rows.length<=limits.people}
function renderIdeas(){const q=$('#ideas-search').value.trim().toLowerCase(),rows=D.ideas.filter(i=>(filter==='全部'||filter==='有图'&&cover(i)||i.category===filter)&&(i.title+i.quote+person(i.owner).name).toLowerCase().includes(q));$('#ideas-count').textContent=`${rows.length} 个灵感`;$('#ideas-grid').innerHTML=rows.slice(0,limits.ideas).map(ideaCard).join('')||'<p class="empty">换个词或分类试试。</p>';$('#ideas-more').hidden=rows.length<=limits.ideas}
function renderNeeds(){const q=$('#needs-search').value.trim().toLowerCase(),rows=D.needs.filter(w=>(w.title+w.quote+person(w.owner).name).toLowerCase().includes(q));$('#needs-count').textContent=`${rows.length} 个愿望与需求`;$('#needs-grid').innerHTML=rows.slice(0,limits.needs).map(needCard).join('')||'<p class="empty">暂时没有找到相关需求。</p>';$('#needs-more').hidden=rows.length<=limits.needs}
function eventCard(e){return `<article class="event-card"><p class="event-date">${esc(e.date)} <span class="tag">${esc(e.status)}</span></p><a href="#event/${e.key}"><h3>${esc(e.title)}</h3></a><p>${esc(e.text)}</p><p class="small">${esc(e.time)}</p><p>发起人 ${author(e.owner)}</p><a class="text-link" href="#event/${e.key}">查看详情${e.status==='已举办'&&!e.accessNote?'与回放':''}</a></article>`}
$('#events-grid').innerHTML=D.events.filter(e=>!e.official).map(eventCard).join('');
const todayTaipei=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const qrExpired=g=>Boolean(g.expires&&todayTaipei>=g.expires);
const groupStatus=g=>qrExpired(g)?'群码已到期':g.qrClear===false?'请索取清晰群码':!g.expires?'入群前请确认':'可以加入';
$('#groups-grid').innerHTML=D.groups.map(g=>`<article class="group-card"><div><span class="tag">${groupStatus(g)}</span><h3><a href="#group/${g.key}">${esc(g.title)}</a></h3><p>${esc(g.text)}</p><p>${esc(g.ownerLabel||"发起人")} ${author(g.owner)}</p><a href="#group/${g.key}" class="text-link">查看群二维码与进展</a></div><a href="#group/${g.key}" tabindex="-1" aria-hidden="true">${siteImage(g.images[0],"",{card:true})}</a></article>`).join('');
const official=[['12.01','开始自我介绍','互相认识，分享正在做的事，以及能提供／想得到的支持。仍欢迎补充自我介绍。','阶段安排','俏'],['12.03','继续 Idea 和进度展示','12.03–12.08 · 想法、草图、截图和半成品，都可以拿出来晒一晒。','阶段安排','俏'],['12.05','不上班怎么赚钱的分享','已举办 · 12月6日已在微信群发布视频号回放。<a class="text-link" href="#event/e4">查看分享记录与会后交流 →</a>','官方分享','俏'],['12.11','半成品市集 · 线上半成品大游行','已举办 · 半成品大游行回放已发至主会场。<a class="text-link" href="#event/e6">查看活动记录与回放指引 →</a>','官方活动','路苒'],['12.16 中午','摊主资料收集截止','摊主自助布展已于12月19日00:00截止；有缺漏可在主会场联系俏也。','截止节点','俏'],['12.17','AI Agent 自习室','19:30–21:30 · 腾讯会议 260-658-821。<a class="text-link" href="#event/e9">查看活动记录与原会议入口 →</a>','官方分享','俏'],['12.19','正式开摊 Day 1','在线白板摆摊。<a class="text-link" href="https://wildmaker.sola.day/" target="_blank" rel="noopener">打开市集白板 ↗</a>','正式市集','俏'],['12.20','正式开摊 Day 2 · 线上摊位分享','19:30 · <strong>腾讯会议 480-722-693</strong>。每位摊主分享5–10分钟，未布置白板也可自由分享屏幕。<a class="text-link" href="#event/e13">查看活动安排 →</a>','正式市集','俏']];
const qiaoye=D.people.find(p=>p.name.includes('俏'));
$('#official-schedule').innerHTML=official.map(([date,title,desc,type,host])=>`<article class="${date==='12.19'||date==='12.20'?'final-day':''}"><time>${date}</time><div><h3>${title}</h3><p>${desc}</p>${host?`<p class="schedule-host">${host==='俏'?author(qiaoye.key):'<a class="person-link" href="#host-luran">路苒</a>'}</p>`:''}</div><span>${type}</span></article>`).join('');
function renderHome(){renderPeople();renderIdeas();renderNeeds()}
for(const name of ['people','ideas','needs']){$(`#${name}-search`).addEventListener('input',()=>{limits[name]=name==='ideas'?12:name==='people'?8:6;({people:renderPeople,ideas:renderIdeas,needs:renderNeeds})[name]()});$(`#${name}-more`).addEventListener('click',()=>{limits[name]+=name==='ideas'?12:name==='people'?12:9;({people:renderPeople,ideas:renderIdeas,needs:renderNeeds})[name]()})}
$('#people-all').addEventListener('change',()=>{limits.people=8;renderPeople()});
$('#idea-filters').addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b)return;filter=b.dataset.filter;limits.ideas=12;for(const btn of $('#idea-filters').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===b));renderIdeas()});
const imageGallery=(images,label="图片与半成品")=>(images||[]).length?`<section class="detail-images"><h3>${esc(label)}</h3>${images.map(src=>`<a href="${esc(src)}" target="_blank" rel="noopener">${siteImage(src,"成员分享的作品或原始介绍图片")}</a>`).join('')}</section>`:'';
let previousHome='#people',lastDetail='';
function route(){
 const hash=decodeURIComponent(location.hash||'#home'),[type,key]=hash.slice(1).split('/');
 const detail=['person','idea','need','event','group','topic'].includes(type)||hash==='#host-luran';
 $('#home-page').hidden=detail;$('#detail-page').hidden=!detail;
 if(!detail){previousHome=hash;document.title='WildMaker · 胡思乱造大会';if(lastDetail)requestAnimationFrame(()=>document.getElementById(type)?.scrollIntoView());lastDetail='';return}
 lastDetail=hash;let content='',title='';
 if(type==='person'){
  const p=person(key);if(p){title=p.name;const related=D.ideas.filter(i=>i.owner===key),wishes=D.needs.filter(i=>i.owner===key),events=D.events.filter(i=>i.owner===key),groups=D.groups.filter(i=>i.owner===key);
  content=`<p class="eyebrow">认识这位伙伴</p><h1>${esc(p.name)}</h1><p class="profile-intro">${esc(p.summary)}</p>${p.intro?original(p.intro,'群内自我介绍／个人分享'):''}${(p.profileSources||[]).map(x=>original(x.text,x.source)).join('')}${!p.hasContent?'<p class="small">暂未收录介绍、作品或计划。</p>':''}${imageGallery(p.images)}${related.length?`<h2>TA 的灵感与正在做的事</h2><p class="small">来源：群内接龙、自我介绍及作品／计划分享；点开查看原话与来源。</p><div class="gallery-grid">${related.map(ideaCard).join('')}</div>`:''}${wishes.length?`<h2>TA 正在寻找</h2><p class="small">来源：本人在群内提出的需求；点开查看原话。</p><div class="needs-grid">${wishes.map(needCard).join('')}</div>`:''}${events.length?`<h2>TA 发起的活动</h2><p class="small">来源：群内活动分享／飞书活动填报，具体状态见详情。</p><div class="event-grid">${events.map(eventCard).join('')}</div>`:''}${groups.length?`<h2>TA 的分会场</h2><p class="small">来源：群内建群与进展分享。</p>${groups.map(g=>`<p><a class="text-link" href="#group/${g.key}">${esc(g.title)}</a></p>`).join('')}`:''}`;
  }
 }else if(type==='idea'){
  const i=D.ideas.find(x=>x.key===key);if(i){title=i.title;const img=cover(i);content=`<p class="eyebrow">灵感庙会 · ${esc(i.category)}</p><h1>${esc(i.title)}</h1><p class="detail-byline">${author(i.owner)} <span class="tag">${esc(i.status)}</span></p>${img?`${siteImage(img,i.title+"展示图",{lazy:false,className:"detail-cover"})}`:''}<div class="cover-tools"><label class="file-button">${img?'更换展示图':'添加展示图'}<input type="file" id="cover-upload" accept="image/png,image/jpeg,image/webp" data-key="${i.key}"></label>${overrides[key]?'<button id="restore-cover" class="small-button">恢复原图</button>':''}<span id="cover-status" class="small" role="status">修改仅保存在本机浏览器。</span></div>${i.note?`<p class="editor-note">${esc(i.note)}</p>`:''}${(i.links||[]).map(link=>`<p><a class="text-link" href="${esc(link.url)}" target="_blank" rel="noopener">${esc(link.label)} ↗</a></p>`).join('')}${original(i.quote,i.source)}${i.progress?`<h3>半成品进展</h3>${i.progress.map(p=>`<p>${author(i.owner)}：“${esc(p.text).replaceAll('\n','<br>')}”</p>`).join('')}`:''}${imageGallery(i.images)}<p class="detail-tail">想和 TA 继续聊？先看看 ${author(i.owner)} 的人物页，再到主会场按昵称找到 TA。</p>`}
 }else if(type==='topic'){
 const t=D.topics.find(x=>x.key===key);if(t){let imageIndex=0;title=t.title;content=`<p class="eyebrow">飘过的话题 · 群聊原文</p><h1>${esc(t.title)}</h1><p class="editor-note">整理摘要：${esc(t.summary)}</p><div class="topic-conversation">${t.messages.map(m=>`<article class="chat-message"><p class="chat-meta">${author(m.owner)} <time>${esc(m.time)}</time></p>${paragraphs(m.text)}${m.images.map(src=>`<a href="${esc(src)}" target="_blank" rel="noopener">${siteImage(src,"这段交流中的配图",{lazy:imageIndex++>0})}</a>`).join('')}${m.links.map((url,n)=>`<a class="text-link resource-link" href="${esc(url)}" target="_blank" rel="noopener">打开原消息中的资源${m.links.length>1?' '+(n+1):''} ↗</a>`).join('')}</article>`).join('')}</div><p class="small">群聊记录截至 ${esc(D.updated)}。保留当时的个人说法和交流过程。</p>`}
 }else if(type==='need'){
 const w=D.needs.find(x=>x.key===key);if(w){title=w.title;content=`<p class="eyebrow">大家的需求</p><h1>${esc(w.title)}</h1><p>${author(w.owner)} 正在寻找</p>${original(w.quote,w.source)}<p class="detail-tail">如果你可以提供支持，欢迎在主会场按昵称回应 ${author(w.owner)}。</p>`}
 }else if(type==='event'){
 const e=D.events.find(x=>x.key===key);if(e){title=e.title;content=`<p class="eyebrow">${e.official?"官方安排":"大家发起的活动"}</p><h1>${esc(e.title)}</h1><p class="detail-byline">${author(e.owner)} <span class="tag">${e.status}</span></p><p class="event-date">${e.date} · ${e.time}</p><p>${esc(e.text)}</p>${original(e.quote,e.source||(e.status==='待定'?'飞书活动介绍':'群内分享想法'))}${e.link?`<a class="button outline" href="${esc(e.link)}"${e.link.startsWith('#')?'':' target="_blank" rel="noopener"'}>${esc(e.linkLabel)}</a>`:''}${e.accessNote?`<p class="small">${esc(e.accessNote)}</p>`:e.official?'<p class="small">视频号回放请在主会场查找12月6日09:54的原消息。</p>':e.status==='待定'?'<p class="small">已填表占位，正式参与方式等待发起人在主会场接龙公布。</p>':'<p class="small">回放为群内提供的原链接，可能需要访问权限。</p>'}`}
 }else if(type==='group'){
 const g=D.groups.find(x=>x.key===key);if(g){title=g.title;const eyes=D.people.find(p=>p.name==='眼睛💧');content=`<p class="eyebrow">胡思乱造大会🎠 · 可加入的群聊</p><h1>${g.title}</h1><p>${esc(g.ownerLabel||"发起人")} ${author(g.owner)}</p><p>${g.text}</p>${g.progress?`<p class="editor-note">整理摘要：${esc(g.progress)}</p>`:""}${g.topic?`<p><a class="text-link" href="#topic/${esc(g.topic)}">看看分会场里的交流与进展 →</a></p>`:""}${g.quote?original(g.quote,g.source||"分会场群内公告与交流"):""}${qrExpired(g)?'<p class="editor-note">这张群码已到原图标注日期，请在主会场联系分享者索取新码。</p>':''}${imageGallery(g.images,"群二维码")}<p>${g.note}</p><h3>分会场约定</h3><p>群名提到“胡思乱造”即可，可以邀请非大会参与者，记得在主会场更新进度。具体群内规则请入群后查看群公告。</p>`}
 }else{title='路苒';content='<p class="eyebrow">官方活动发起人</p><h1>路苒</h1><p>发起 12 月 11 日的半成品市集，一起共工、展示过程、收集反馈。</p><p class="small">暂未收录完整自我介绍。</p><a class="text-link" href="#calendar">查看官方日程</a>'}
 if(!content){title='暂时没有找到';content='<h1>暂时没有找到这个内容</h1><p>回到首页，再逛逛吧。</p>'}
 $('#detail-page').innerHTML=`<button class="back-link" id="back-detail">返回上一页</button>${content}`;document.title=title+' · WildMaker';window.scrollTo({top:0,behavior:'instant'});$('#detail-page').focus({preventScroll:true});
 $('#back-detail').addEventListener('click',()=>{if(history.state?.community)history.back();else location.hash=previousHome});
 const upload=$('#cover-upload');if(upload)upload.addEventListener('change',async()=>{const file=upload.files[0];if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)){$('#cover-status').textContent='请选择 PNG、JPG 或 WebP 图片。';return}if(file.size>8*1024*1024){$('#cover-status').textContent='图片大于 8 MB，请换一张较小的图片。';return}try{const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});await saveCover(key,data);renderIdeas();route();$('#cover-status').textContent='已保存在本机浏览器，刷新后仍会保留。'}catch(e){$('#cover-status').textContent=e.message||'保存失败，请重试。'}});
 $('#restore-cover')?.addEventListener('click',async()=>{try{await saveCover(key,null);renderIdeas();route()}catch(e){$('#cover-status').textContent=e.message}});
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&/^#(person|idea|need|event|group|topic)\//.test(a.getAttribute('href'))){e.preventDefault();history.pushState({community:true},'',a.getAttribute('href'));route()}});
window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
renderHome();route();dbReady.then(()=>{renderIdeas();if(location.hash.startsWith('#idea/'))route()});

// A fixed window shows a few topics at a time; the full set rotates through it.
const topicCloud=$('#topic-cloud'),topicDialog=$('#topic-preview');
const topicPause=$('#topic-pause'),motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let topicDeck=[],topicUserPaused=false,topicHover=false,topicFocused=false,topicVisible=false;
let topicWidth=0,topicLaneCount=0,topicColumns=0;
function nextTopic(except){
 if(!topicDeck.length)topicDeck=shuffle([...D.topics]);
 let index=topicDeck.findIndex(t=>!except.has(t.key));
 if(index<0){topicDeck=shuffle([...D.topics]);index=topicDeck.findIndex(t=>!except.has(t.key))}
 return index<0?null:topicDeck.splice(index,1)[0];
}
function fillTopic(button){
 const active=new Set([...topicCloud.querySelectorAll('.topic-float')].filter(b=>b!==button).map(b=>b.dataset.topic));
 // Do not repeat the same topic immediately after a pass.
 if(D.topics.length>topicCloud.querySelectorAll('.topic-float').length)active.add(button.dataset.topic);
 const t=nextTopic(active);if(!t)return;
 button.dataset.topic=t.key;button.textContent=t.title;
 button.style.setProperty('--tilt',`${(Math.random()*1.2-.6).toFixed(1)}deg`);
}
function syncTopicMotion(){
 const paused=topicUserPaused||topicHover||topicFocused||!topicVisible||topicDialog.open||motionPreference.matches;
 topicCloud.classList.toggle('is-paused',paused);
 topicCloud.classList.toggle('reduce-motion',motionPreference.matches);
 topicPause.textContent=motionPreference.matches?'已减少动态':topicUserPaused?'继续飘动':'暂停飘动';
 topicPause.setAttribute('aria-pressed',String(topicUserPaused||motionPreference.matches));
 topicPause.disabled=motionPreference.matches;
}
function layoutTopicWindow(){
 const width=topicCloud.clientWidth;if(!width)return;
 const columns=width>=760?2:1,lanes=Math.min(8,Math.ceil(D.topics.length/columns));
 if(lanes===topicLaneCount&&columns===topicColumns&&width===topicWidth)return;
 topicWidth=width;topicLaneCount=lanes;topicColumns=columns;topicCloud.replaceChildren();
 const height=topicCloud.clientHeight,edge=12,laneHeight=(height-edge*2)/Math.max(lanes,1),cellWidth=width/columns;
 for(let n=0;n<lanes*columns&&n<D.topics.length;n++){
  const lane=document.createElement('div');lane.className='topic-lane';
  lane.style.cssText=`left:${n%columns*cellWidth}px;top:${edge+Math.floor(n/columns)*laneHeight}px;width:${cellWidth}px;height:${laneHeight}px`;
  lane.style.setProperty('--travel',`${cellWidth+12}px`);
  const button=document.createElement('button');button.type='button';button.className=`topic-float bubble-${n%3}`;
  button.style.top='50%';lane.append(button);topicCloud.append(lane);fillTopic(button);
  const buttonWidth=button.offsetWidth;
  // Keep the existing travel speed when the desktop window is split into two columns.
  const duration=((width<600?19:27)+Math.random()*6)*(cellWidth+buttonWidth)/(width+buttonWidth);
  button.style.setProperty('--duration',`${duration}s`);
  const targetX=12+Math.random()*Math.max(0,cellWidth-buttonWidth-24);
  const phase=(cellWidth+12-targetX)/(cellWidth+buttonWidth+24);
  button.style.setProperty('--delay',`${-duration*phase}s`);
  button.style.setProperty('--rise',`${n%2?1:-1}px`);
  button.addEventListener('animationiteration',()=>fillTopic(button));
  button.addEventListener('click',()=>openTopic(button.dataset.topic));
 }
 syncTopicMotion();
}
function openTopic(key){
 const t=D.topics.find(t=>t.key===key);if(!t)return;
 $('#topic-dialog-content').innerHTML=`<p class="eyebrow">群里的聊天</p><h3 id="topic-dialog-title">${esc(t.title)}</h3><p class="topic-summary">${esc(t.summary)}</p><a class="button outline" href="#topic/${t.key}">看看这段聊天 ↗</a>`;
 topicDialog.showModal();syncTopicMotion();
}
$('#topic-all').addEventListener('click',()=>{
 $('#topic-dialog-content').innerHTML=`<p class="eyebrow">${D.topics.length} 个话题</p><h3 id="topic-dialog-title">群里在聊什么？</h3><div class="topic-list">${D.topics.map(t=>`<a href="#topic/${t.key}">${esc(t.title)} <span aria-hidden="true">↗</span></a>`).join('')}</div>`;
 topicDialog.showModal();syncTopicMotion();
});
$('.topic-close').addEventListener('click',()=>topicDialog.close());
// Clicking the backdrop or pressing Escape closes the preview; topic links keep their existing routes.
 topicDialog.addEventListener('click',event=>{
 if(event.target.closest('a[href^="#topic/"]'))topicDialog.close();
 if(event.target===topicDialog){const r=topicDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)topicDialog.close()}
});
 topicDialog.addEventListener('close',syncTopicMotion);
 topicPause.addEventListener('click',()=>{topicUserPaused=!topicUserPaused;syncTopicMotion()});
 $('#topic-refresh').addEventListener('click',()=>{for(const b of topicCloud.querySelectorAll('.topic-float'))fillTopic(b)});
 topicCloud.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){topicHover=true;syncTopicMotion()}});
 topicCloud.addEventListener('pointerleave',()=>{topicHover=false;syncTopicMotion()});
 topicCloud.addEventListener('focusin',()=>{topicFocused=true;syncTopicMotion()});
 topicCloud.addEventListener('focusout',event=>{if(!topicCloud.contains(event.relatedTarget)){topicFocused=false;syncTopicMotion()}});
 new IntersectionObserver(entries=>{topicVisible=entries[0].isIntersecting;syncTopicMotion()}).observe(topicCloud);
 new ResizeObserver(()=>{if(topicCloud.clientWidth!==topicWidth)layoutTopicWindow()}).observe(topicCloud);
 motionPreference.addEventListener('change',syncTopicMotion);
 layoutTopicWindow();
