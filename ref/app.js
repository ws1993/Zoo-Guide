/* =========================================================
   红山森林动物园 · 地图与图鉴
   纯信息展示：地图导览 + 科普图鉴
   ========================================================= */
(function(){
'use strict';

const $  = s => document.querySelector(s);
const $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));
const byId = id => ANIMALS.find(a => a.id === id);
const zoneById = id => ZONES.find(z => z.id === id);
const zoneAnimals = id => ANIMALS.filter(a => a.zone === id);
const uniq = arr => Array.from(new Set(arr));
const TOTAL = ANIMALS.length;

function hexLight(hex, r){
  const n = parseInt(hex.slice(1),16);
  const f = v => Math.round(v + (255-v)*r);
  return '#' + [f(n>>16), f((n>>8)&255), f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('');
}

/* ---------------- 弹窗 ---------------- */
let MH = {};
function openModal(html, wide){
  const layer = $('#modalLayer');
  layer.innerHTML = '<div class="modal '+(wide?'wide':'')+'">'+html+'</div>';
  layer.classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal(){
  const layer = $('#modalLayer');
  layer.classList.remove('show');
  layer.innerHTML = '';
  document.body.style.overflow = '';
  MH = {};
}
function head(emoji,title){
  return '<div class="modal-head"><span class="mh-emoji">'+emoji+'</span><h2>'+title+
         '</h2><button class="close-btn" data-m="dismiss" title="关闭" aria-label="关闭">×</button></div>';
}
const metaItem = (k,v) => '<div class="meta-item"><b>'+k+'</b><span>'+v+'</span></div>';

/* ---------------- 顶部统计 ---------------- */
function renderSummary(){
  $('#sumZone').textContent = ZONES.length;
  $('#sumAnimal').textContent = TOTAL;
  $('#sumFamily').textContent = FAMILIES.length;
  $('#zoneCountTip').textContent = ZONES.length+' 个分区 · '+TOTAL+' 种动物';
  $('#bookCount').textContent = TOTAL;
  $('#bookFamilyCount').textContent = FAMILIES.length;
}

/* ---------------- 地图 ---------------- */
function renderMap(){
  const W=1000, H=920;
  let s = '<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="红山森林动物园主题分区导览图">';
  s += '<defs><linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6f7cd"/><stop offset="1" stop-color="#c4e9a0"/></linearGradient>'+
       '<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9e2f7"/><stop offset="1" stop-color="#68c2e8"/></linearGradient></defs>';
  s += '<rect x="2" y="2" width="996" height="916" rx="34" fill="url(#grass)" stroke="#7fb45e" stroke-width="5"/>';
  // 草地纹理
  for(let i=0;i<46;i++){
    const x=20+((i*137)%960), y=60+((i*83)%840);
    s += '<circle cx="'+x+'" cy="'+y+'" r="'+(3+i%4)+'" fill="#ffffff" opacity=".28"/>';
  }
  // 小路
  const roads = [
    'M 188 171 L 812 171','M 188 375 L 812 375','M 188 585 L 812 585',
    'M 188 171 L 188 585','M 500 171 L 500 795','M 812 171 L 812 585'
  ];
  roads.forEach(d=>{ s += '<path d="'+d+'" fill="none" stroke="#e9c98d" stroke-width="30" stroke-linecap="round" opacity=".95"/>'; });
  roads.forEach(d=>{ s += '<path d="'+d+'" fill="none" stroke="#fff6dd" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 15" opacity=".85"/>'; });
  // 标题（窄屏用短标题，避免横向滑动时被截断）
  s += '<text class="map-title-wide" x="500" y="48" text-anchor="middle" font-size="26" font-weight="bold" fill="#3f7040" font-family="sans-serif">红山森林动物园 · 主题分区导览图</text>'+
       '<text class="map-title-narrow" x="34" y="48" text-anchor="start" font-size="21" font-weight="bold" fill="#3f7040" font-family="sans-serif">红山森林动物园 · 导览图</text>';
  // 大门
  s += '<g><rect x="60" y="740" width="256" height="140" rx="26" fill="#ffe9b8" stroke="#b98b4a" stroke-width="5"/>'+
       '<text x="188" y="812" text-anchor="middle" font-size="56">🏰</text>'+
       '<text x="188" y="852" text-anchor="middle" font-size="19" font-weight="bold" fill="#8a6428" font-family="sans-serif">动物园大门</text>'+
       '<text x="188" y="872" text-anchor="middle" font-size="13" fill="#a1834e" font-family="sans-serif">从这里开始逛 →</text></g>';
  // 天鹅湖
  s += '<g><ellipse cx="812" cy="810" rx="140" ry="74" fill="url(#lake)" stroke="#4c9fc7" stroke-width="5"/>'+
       '<path d="M 700 800 q 20 -10 40 0 t 40 0 t 40 0 t 40 0 t 40 0" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>'+
       '<text x="770" y="812" text-anchor="middle" font-size="40">🦢</text><text x="850" y="826" text-anchor="middle" font-size="32">🪷</text>'+
       '<text x="812" y="890" text-anchor="middle" font-size="17" font-weight="bold" fill="#3b7fa5" font-family="sans-serif">～ 天鹅湖 ～</text></g>';
  // 装饰
  const decor = [
    [30,250,'🌳'],[958,252,'🌳'],[30,455,'🌷'],[958,462,'🌼'],
    [30,660,'🌲'],[342,668,'🌳'],[958,668,'🌷'],[40,60,'🌼'],[960,60,'🍄'],
    [40,460,'🪨'],[960,460,'🌾'],[640,660,'🌸'],[40,890,'🌼'],[960,890,'🌼']
  ];
  decor.forEach(d=>{ s += '<text x="'+d[0]+'" y="'+d[1]+'" font-size="26" text-anchor="middle">'+d[2]+'</text>'; });
  ['🐾','🐾','🐾','🐾'].forEach((p,i)=>{ s += '<text x="'+(250+i*160)+'" y="275" text-anchor="middle" font-size="17" opacity=".45">'+p+'</text>'; });

  // 分区
  ZONES.forEach((z,i)=>{
    const count = zoneAnimals(z.id).length;
    s += '<g class="zone-g" data-zone="'+z.id+'" transform="translate('+z.x+','+z.y+') rotate('+z.rot+','+(z.w/2)+','+(z.h/2)+')" tabindex="0" role="button" aria-label="'+z.name+'，'+count+' 种动物">'+
         '<title>'+z.name+' · '+count+' 种动物</title><g class="zone-inner">'+
         '<rect x="7" y="9" width="'+z.w+'" height="'+z.h+'" rx="30" fill="#3f5140" opacity=".16"/>'+
         '<rect class="zone-rect" x="0" y="0" width="'+z.w+'" height="'+z.h+'" rx="30" fill="'+z.color+'" stroke="'+z.dark+'" stroke-width="5"/>'+
         '<circle cx="'+(z.w-28)+'" cy="'+(z.h-24)+'" r="16" fill="#fff" opacity=".28"/>'+
         '<circle class="zone-num-bg" cx="27" cy="27" r="15"/>'+
         '<text class="zone-num" x="27" y="32">'+(i+1)+'</text>'+
         '<text class="zone-emoji" x="'+(z.w/2)+'" y="62" text-anchor="middle">'+z.emoji+'</text>'+
         '<text class="zone-title" x="'+(z.w/2)+'" y="99" font-family="sans-serif">'+z.name+'</text>'+
         '<rect class="zone-pill" x="'+(z.w/2-74)+'" y="109" width="148" height="27" rx="14"/>'+
         '<text x="'+(z.w/2-55)+'" y="128" text-anchor="middle" font-size="14">🐾</text>'+
         '<text class="zone-pill-text" x="'+(z.w/2+10)+'" y="128" font-family="sans-serif">'+count+' 种动物</text>'+
         '<text x="26" y="'+(z.h-8)+'" font-size="20" text-anchor="middle">'+z.scenery+'</text>'+
         '<text x="'+(z.w-18)+'" y="'+(z.h-8)+'" font-size="20" text-anchor="end">🌱</text>'+
         '</g></g>';
  });
  s += '<text class="map-foot-wide" x="500" y="912" text-anchor="middle" font-size="13" fill="#6d8a58" font-family="sans-serif">数字是分区编号 · 点击任意分区查看住在那里的动物</text>'+
       '<text class="map-foot-narrow" x="34" y="912" text-anchor="start" font-size="13" fill="#6d8a58" font-family="sans-serif">点击分区查看动物 · 编号是分区序号</text>';
  s += '</svg>';
  $('#mapSvg').innerHTML = s;
}

/* ---------------- 分区目录 ---------------- */
function renderZoneDir(){
  $('#zoneDir').innerHTML = ZONES.map((z,i)=>{
    const list = zoneAnimals(z.id);
    return '<button class="zd-card" data-zone="'+z.id+'" style="--z1:'+z.color+';--z2:'+hexLight(z.color,.55)+'" aria-label="打开'+z.name+'">'+
      '<span class="zd-emoji">'+z.emoji+'</span>'+
      '<span class="zd-main">'+
        '<span class="zd-top"><span class="zd-no">'+String(i+1).padStart(2,'0')+'</span><span class="zd-name">'+z.name+'</span><span class="zd-count">'+list.length+' 种</span></span>'+
        '<span class="zd-desc">'+z.desc+'</span>'+
        '<span class="zd-animals">'+list.map(a=>'<span>'+a.emoji+' '+a.name+'</span>').join('')+'</span>'+
      '</span></button>';
  }).join('');
}

/* ---------------- 分区详情 ---------------- */
function openZone(zid){
  const z = zoneById(zid);
  const list = zoneAnimals(zid);
  const fams = uniq(list.map(a=>a.family));
  MH = {
    close: closeModal,
    animal: id => openAnimal(id, zid),
    bookzone: () => { closeModal(); goBookZone(z); }
  };
  openModal(head(z.emoji, z.name)+
    '<div class="modal-body">'+
      '<div class="zone-intro"><p>'+z.desc+'</p>'+
        '<div class="zone-meta"><span>🐾 '+list.length+' 种动物</span><span>🧬 '+fams.join(' · ')+'</span></div></div>'+
      '<div class="zone-grid">'+list.map(a=>
        '<button class="za" data-m="animal" data-id="'+a.id+'" aria-label="查看'+a.name+'">'+
          '<span class="za-stage"><span class="za-emoji m-'+a.motion+'">'+a.emoji+'</span></span>'+
          '<span class="za-name">'+a.name+'</span>'+
          '<span class="za-fam">'+(FAMILY_ICON[a.family]||'🐾')+' '+a.family+'</span>'+
          '<span class="za-tag">'+a.tag+'</span>'+
        '</button>').join('')+'</div>'+
    '</div>'+
    '<div class="modal-foot"><button class="btn btn-ghost" data-m="close">关闭</button>'+
      '<button class="btn" data-m="bookzone">📖 在图鉴中查看本区</button></div>');
}

/* ---------------- 动物详情 ---------------- */
function openAnimal(id, fromZone){
  const a = byId(id), z = zoneById(a.zone);
  const sameFamily = ANIMALS.filter(x=>x.family===a.family).length;
  MH = {
    close: () => { if(fromZone) openZone(fromZone); else closeModal(); },
    zone: () => openZone(a.zone),
    book: () => { closeModal(); goBookAnimal(a); }
  };
  openModal(head(a.emoji, a.name)+
    '<div class="modal-body">'+
      '<div class="animal-hero"><span class="ah-emoji m-'+a.motion+'">'+a.emoji+'</span>'+
        '<div class="animal-tags"><span>'+(FAMILY_ICON[a.family]||'🐾')+' '+a.family+'</span><span class="tag">'+a.tag+'</span></div></div>'+
      '<p class="animal-intro">'+a.intro+'</p>'+
      '<div class="fact animal-fact">🔍 小秘密：'+a.fact+'</div>'+
      '<div class="meta-grid">'+
        metaItem('科属', a.family)+metaItem('住在', z.name)+
        metaItem('爱吃', a.food)+metaItem('同科伙伴', sameFamily+' 种')+
      '</div>'+
    '</div>'+
    '<div class="modal-foot"><button class="btn" data-m="zone">🗺️ 看看它住在哪</button>'+
      '<button class="btn btn-green" data-m="book">📖 打开图鉴卡片</button></div>');
}

/* ---------------- 图鉴 ---------------- */
let bGroup = '全部', bFamily = '全部', bSearch = '';

function renderBookChips(){
  const groups = ['全部'].concat(Object.keys(FAMILY_GROUPS));
  $('#groupChips').innerHTML = groups.map(g=>{
    const list = g==='全部' ? ANIMALS : ANIMALS.filter(a=>FAMILY_GROUPS[g].includes(a.family));
    return '<button class="chip '+(bGroup===g?'active':'')+'" data-g="'+g+'">'+g+
      '<span class="cnt">'+list.length+'</span></button>';
  }).join('');

  const fams = bGroup==='全部' ? FAMILIES : FAMILY_GROUPS[bGroup];
  $('#familyChips').innerHTML = fams.map(f=>{
    const list = ANIMALS.filter(a=>a.family===f);
    return '<button class="chip '+(bFamily===f?'active':'')+'" data-f="'+f+'">'+
      (FAMILY_ICON[f]||'🐾')+' '+f+'<span class="cnt">'+list.length+'</span></button>';
  }).join('');
}

function cardHTML(a){
  const z = zoneById(a.zone);
  return '<div class="ani-card" data-id="'+a.id+'" tabindex="0" role="button" aria-label="'+a.name+'，'+a.family+'，点击翻卡">'+
    '<div class="card-inner">'+
      '<div class="card-face card-front">'+
        '<div class="stage" style="--s1:'+z.color+';--s2:'+hexLight(z.color,.55)+'">'+
          '<span class="deco d1">✨</span><span class="deco d2">🍃</span><span class="deco d3">⭐</span>'+
          '<span class="ani-emoji m-'+a.motion+'">'+a.emoji+'</span></div>'+
        '<div class="card-name">'+a.name+'</div>'+
        '<div class="card-family">'+(FAMILY_ICON[a.family]||'🐾')+' '+a.family+'</div>'+
        '<div class="card-tag">'+a.tag+'</div>'+
        '<div class="flip-hint">点我翻卡 ↻</div>'+
      '</div>'+
      '<div class="card-face card-back">'+
        '<div class="back-head"><span class="bh-emoji">'+a.emoji+'</span>'+a.name+'<span class="bh-fam">'+a.family+'</span></div>'+
        '<p class="intro">'+a.intro+'</p>'+
        '<div class="fact">🔍 小秘密：'+a.fact+'</div>'+
        '<div class="food-row">🍽️ 爱吃：'+a.food+'</div>'+
        '<div class="food-row loc">🏡 住在：'+z.name+'</div>'+
        '<div class="back-actions">'+
          '<button class="mini-btn primary" data-act="locate">🗺️ 在地图上看看</button>'+
          '<button class="mini-btn" data-act="back">↩ 翻回去</button>'+
        '</div>'+
      '</div>'+
    '</div></div>';
}

function renderBook(){
  renderBookChips();
  const q = bSearch.trim();
  const list = ANIMALS.filter(a=>{
    if(bGroup!=='全部' && !FAMILY_GROUPS[bGroup].includes(a.family)) return false;
    if(bFamily!=='全部' && a.family!==bFamily) return false;
    if(q){
      const hay = a.name+' '+a.family+' '+a.tag+' '+a.food+' '+zoneById(a.zone).name;
      if(hay.indexOf(q)===-1) return false;
    }
    return true;
  });

  if(!list.length){
    $('#bookGrid').innerHTML = '<div class="empty-tip"><span>🔍</span>没有找到符合条件的动物朋友<br>换个关键词或分类试试吧</div>';
    return;
  }

  const fams = uniq(list.map(a=>a.family));
  $('#bookGrid').innerHTML = fams.map(f=>{
    const arr = list.filter(a=>a.family===f);
    return '<div class="family-section"><div class="family-head">'+
      '<span class="ficon">'+(FAMILY_ICON[f]||'🐾')+'</span><h3>'+f+'</h3>'+
      '<span class="fcount">'+arr.length+' 种</span>'+
      '<span class="fnote">'+(FAMILY_NOTE[f]||'一起认识这一科的动物')+'</span></div>'+
      '<div class="book-grid">'+arr.map(cardHTML).join('')+'</div></div>';
  }).join('');
}

function goBookZone(z){
  bGroup='全部'; bFamily='全部'; bSearch=z.name;
  $('#searchInput').value = z.name;
  switchView('book');
}

function goBookAnimal(a){
  bGroup='全部'; bFamily='全部'; bSearch='';
  $('#searchInput').value = '';
  switchView('book');
  setTimeout(()=>{
    const card = document.querySelector('.ani-card[data-id="'+a.id+'"]');
    if(card){
      card.scrollIntoView({behavior:'smooth',block:'center'});
      card.classList.add('flipped');
    }
  },180);
}

/* ---------------- 视图切换 ---------------- */
function switchView(v){
  $$('.tab').forEach(t=>t.classList.toggle('active', t.getAttribute('data-view')===v));
  $$('.view').forEach(s=>s.classList.toggle('active', s.id==='view-'+v));
  if(v==='book') renderBook();
  if(v==='map') renderMap();
  window.scrollTo({top:0,behavior:'smooth'});
}

/* ---------------- 事件 ---------------- */
$('#tabs').addEventListener('click', e=>{
  const t = e.target.closest('.tab'); if(!t) return;
  switchView(t.getAttribute('data-view'));
});

$('#mapSvg').addEventListener('click', e=>{
  const g = e.target.closest('[data-zone]');
  if(g) openZone(g.getAttribute('data-zone'));
});
$('#mapSvg').addEventListener('keydown', e=>{
  if(e.key!=='Enter' && e.key!==' ') return;
  const g = e.target.closest('[data-zone]');
  if(g){ e.preventDefault(); openZone(g.getAttribute('data-zone')); }
});

$('#zoneDir').addEventListener('click', e=>{
  const c = e.target.closest('[data-zone]'); if(!c) return;
  openZone(c.getAttribute('data-zone'));
});

$('#groupChips').addEventListener('click', e=>{
  const c = e.target.closest('[data-g]'); if(!c) return;
  bGroup = c.getAttribute('data-g'); bFamily='全部'; renderBook();
});
$('#familyChips').addEventListener('click', e=>{
  const c = e.target.closest('[data-f]'); if(!c) return;
  bFamily = bFamily===c.getAttribute('data-f') ? '全部' : c.getAttribute('data-f');
  renderBook();
});
$('#searchInput').addEventListener('input', e=>{ bSearch=e.target.value; renderBook(); });
$('#randomBtn').addEventListener('click', ()=>{
  openAnimal(ANIMALS[Math.floor(Math.random()*ANIMALS.length)].id, null);
});

function toggleCard(card){ card.classList.toggle('flipped'); }
$('#bookGrid').addEventListener('click', e=>{
  const card = e.target.closest('.ani-card'); if(!card) return;
  const act = e.target.closest('[data-act]');
  if(act){
    const k = act.getAttribute('data-act');
    const a = byId(card.getAttribute('data-id'));
    if(k==='back'){ card.classList.remove('flipped'); }
    else if(k==='locate'){
      closeModal();
      switchView('map');
      setTimeout(()=>{ openZone(a.zone); }, 260);
    }
    return;
  }
  toggleCard(card);
});
$('#bookGrid').addEventListener('keydown', e=>{
  if(e.key!=='Enter' && e.key!==' ') return;
  const card = e.target.closest('.ani-card');
  if(card){ e.preventDefault(); toggleCard(card); }
});

$('#modalLayer').addEventListener('click', e=>{
  if(e.target.id==='modalLayer'){ closeModal(); return; }
  const el = e.target.closest('[data-m]'); if(!el) return;
  const act = el.getAttribute('data-m');
  if(act==='dismiss'){ (MH.close||closeModal)(); return; }
  const fn = MH[act];
  if(fn) fn(el.getAttribute('data-v')||el.getAttribute('data-id'), el);
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape') (MH.close||closeModal)(); });

/* ---------------- 内联矢量 emoji ----------------
   把文本中的 emoji 换成内嵌的 Twemoji SVG，SVG 地图里的单字符 emoji 换成 <image>。
   不依赖系统 emoji 字体，离线、任意设备显示一致。                       */
const SVGNS = 'http://www.w3.org/2000/svg';
const EMOJI_RE = /[\p{Extended_Pictographic}\u2600-\u27BF\u2B00-\u2BFF]\uFE0F?/gu;
function emojiURI(ch){
  const k = ch.replace(/\uFE0F/g,'');
  return (typeof EMOJI_MAP!=='undefined') && (EMOJI_MAP[k] || EMOJI_MAP[ch]) || null;
}
function svgTextToImage(t){
  const str = (t.textContent||'').trim();
  EMOJI_RE.lastIndex = 0;
  const m = str.match(EMOJI_RE);
  if(!m || m.length!==1 || m[0]!==str) return false;      // 只处理纯单个 emoji 的 <text>
  const uri = emojiURI(str); if(!uri) return false;
  const cs = getComputedStyle(t);
  const fs = parseFloat(cs.fontSize) || 26;
  const x = parseFloat(t.getAttribute('x')) || 0;
  const y = parseFloat(t.getAttribute('y')) || 0;
  const anchor = t.getAttribute('text-anchor') || cs.textAnchor || 'start';
  const left = anchor==='end' ? x-fs : (anchor==='start' ? x : x-fs/2);
  const img = document.createElementNS(SVGNS,'image');
  img.setAttribute('href', uri);
  img.setAttribute('x', left.toFixed(1));
  img.setAttribute('y', (y-fs*0.86).toFixed(1));
  img.setAttribute('width', fs.toFixed(1));
  img.setAttribute('height', fs.toFixed(1));
  if(t.getAttribute('class')) img.setAttribute('class', t.getAttribute('class'));
  Array.prototype.forEach.call(t.attributes, a=>{ if(a.name.indexOf('data-')===0) img.setAttribute(a.name,a.value); });
  if(t.parentNode) t.parentNode.replaceChild(img,t);
  return true;
}
function emojifyTextNode(n){
  if(!n || !n.nodeValue) return;
  EMOJI_RE.lastIndex = 0;
  if(!EMOJI_RE.test(n.nodeValue)) return;
  if(n.parentNode && n.parentNode.namespaceURI===SVGNS) return;  // SVG 文字交给 svgTextToImage
  const parent = n.parentNode; if(!parent) return;
  const frag = document.createDocumentFragment(), text = n.nodeValue;
  let last = 0, mm, changed = false;
  EMOJI_RE.lastIndex = 0;
  while((mm = EMOJI_RE.exec(text)) !== null){
    const uri = emojiURI(mm[0]); if(!uri) continue;
    if(mm.index > last) frag.appendChild(document.createTextNode(text.slice(last,mm.index)));
    const img = document.createElement('img');
    img.className = 'em'; img.src = uri; img.alt = mm[0]; img.setAttribute('aria-label', mm[0]);
    frag.appendChild(img);
    last = mm.index + mm[0].length; changed = true;
  }
  if(!changed) return;
  if(last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  parent.replaceChild(frag, n);
}
function emojifyElement(el){
  if(!el || el.nodeType!==1) return;
  if(el.tagName==='IMG' && el.classList.contains('em')) return;
  if(el.namespaceURI===SVGNS && el.tagName.toLowerCase()==='text'){ svgTextToImage(el); return; }
  if(el.querySelectorAll){
    Array.prototype.forEach.call(el.querySelectorAll('text'), t=>{ if(t.namespaceURI===SVGNS) svgTextToImage(t); });
  }
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {acceptNode(n){
    const p = n.parentElement;
    if(!p || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(emojifyTextNode);
}
const emojiObserver = new MutationObserver(list=>{
  list.forEach(m=>{
    if(m.type==='characterData') emojifyTextNode(m.target);
    if(m.addedNodes) Array.prototype.forEach.call(m.addedNodes, n=>{
      if(n.nodeType===1) emojifyElement(n);
      else if(n.nodeType===3) emojifyTextNode(n);
    });
  });
});

/* ---------------- 启动 ---------------- */
emojifyElement(document.body);
emojiObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
renderSummary();
renderMap();
renderZoneDir();
renderBook();
})();
