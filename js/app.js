// 版面與操作。網站內容請編輯 data.js。
const D=window.siteData
const draft=D.demo?'（示範稿）':''
const $=s=>document.querySelector(s)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pages={home:'科學熊的家',lessons:'科學百寶箱',kits:'科學補給站',invite:'邀請科學熊',map:'出沒足跡',about:'關於科學熊'}
const icons={
  arrow:'M3 12h18m-8-8 8 8-8 8', search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 7 7',
  download:'M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5',
  book:'M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15',
  box:'M2 7 12 2l10 5v10l-10 5-10-5ZM2 7l10 5 10-5M12 12v10M7 9.5l10-5',
  pin:'M12 17C10 13 6 10 6 7a6 6 0 0 1 12 0c0 3-4 6-6 10ZM8 13H5l-4 8h22l-4-8h-3M13 7a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  school:'M2 21V10h5l5-5 5 5h5v11H2ZM12 5V1h5v3h-5M6 14v1m12-1v1m-8 6v-5h4v5',
  date:'M2 5h20v16H2ZM2 10h20M7 3v4m10-4v4'
}
const icon=k=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>`
const arrow=icon('arrow')
const button=(name,label,cls='pill')=>`<button class="${cls}" data-action="${esc(name)}">${label}</button>`
const link=(url,label)=>url&& !/^\s*(javascript|data):/i.test(url)?`<a class="pill" href="${esc(url)}">${label} ${arrow}</a>`:''
const unique=a=>[...new Set(a)]
const select=(key,title,values,selected='')=>`<label class="select"><select id="${key}" aria-label="${title}">${values.map((v,i)=>{
  const [value,label]=Array.isArray(v)?v:[v,v]
  return `<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`
}).join('')}</select></label>`
const filter=(key,title,values)=>select(key,title,[['',title],...unique(values)])
const news=[...D.news].sort((a,b)=>b.date.localeCompare(a.date))
let page,items,year=D.records[0]?.year||114,district=D.records[0]?.district||'三民區'
const dialog=$('dialog')
function detail(title,body){
  $('article').innerHTML=`<h2 id="detail-title">${esc(title)}</h2>${body}`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
const intro={
  home:'高雄市科普教育資源共享平台　科學熊出沒中！從山到海，科學無所不在。',
  lessons:'科學百寶箱　跟著點子怪，找個好點子帶進教室！',
  kits:'科學補給站　材料備好，跟著科學熊動手做！',
  map:'出沒足跡　點選行政區，看看夥伴學校做了哪些實驗！'
}
function hero(){
  const home=page==='home'
  return `<section class="hero relative"><h1 class="sr-only">${intro[page]}</h1><div class="banner"></div><div class="bear"></div>
  ${page==='map'?'':home?`<div class="cta flex"><a class="pill" href="#news">逛高雄科普活動 ↓</a><a class="pill orange" href="#lessons">找教材 ↗</a></div>`:
  `<form id="search" role="search" class="flex items-center">${icon('search')}<input type="search" aria-label="關鍵字" placeholder="${page==='kits'?'搜尋實驗材料包':'搜尋教案、實驗或關鍵字'}"><button class="pill orange">搜尋</button></form>`}
  </section>`
}
function newsList(all){
  return news.slice(0,all?news.length:3).map((n,i)=>button('news:'+i,`<time>${esc(n.date.replaceAll('-','.'))}</time><span class="tag ${esc(n.color)}">【${esc(n.tag)}】</span><strong>${esc(n.title)}</strong>${arrow}`,'row grid items-center text-left w-full')).join('')
}
function homeView(){
  return `<section id="news"><div class="flex justify-between items-center"><h2>高雄科普情報</h2>${button('all','查看全部 '+arrow,'inline-flex items-center')}</div><div id="rows">${newsList(false)}</div></section>`
}
function catalog(){
  const kits=page==='kits', list=D[page]
  return `<section class="catalog">
    <div class="filters flex items-center">
    ${kits?`<div class="tabs flex"><span class="pill">${icon('box')} 實驗材料包</span><button disabled>🔬 教具借用（準備中）</button></div>`:''}
    ${filter('grade','適用年級',list.flatMap(x=>x.grades||x.grade))}
    ${filter('topic','科學主題',list.flatMap(x=>x.topics))}
    ${kits?'':filter('minutes','教學時間',list.map(x=>x.minutes+' 分鐘'))+select('sort','排序',[['new','最新上架'],['old','最早上架'],['short','時間最短']])}
    </div>
    ${kits?`<div class="rules flex items-center">${icon('school')}<span>${esc(D.rules.split('。')[0])}。</span>${button('rules','申請辦法 '+arrow,'inline-flex items-center')}</div>`:''}
    <div id="cards" class="grid grid-cols-1 ${kits?'md:grid-cols-2':'md:grid-cols-3'}" aria-live="polite"></div>
  </section>`
}
function cards(){
  const kits=page==='kits', term=$('input').value.trim().toLowerCase()
  const grade=$('#grade').value,topic=$('#topic').value
  items=D[page].filter(x=>(!grade||(x.grades||[x.grade]).includes(grade))&&(!topic||x.topics.includes(topic))&&
    (kits||!$('#minutes').value||x.minutes+' 分鐘'===$('#minutes').value)&&
    [x.title,x.grade,x.grades,x.topics,x.steps,x.text].join(' ').toLowerCase().includes(term))
  if(!kits){
    const order=$('#sort').value
    items.sort((a,b)=>order==='short'?a.minutes-b.minutes:(order==='new'?1:-1)*b.date.localeCompare(a.date))
  }
  $('#cards').innerHTML=items.map((x,i)=>`<section class="card flex flex-col">
    <img src="${esc(x.image)}" alt="${esc(x.title)}"><h2>${esc(x.title)}</h2>
    <p>${kits?esc(x.topics.join(' × ')):esc(x.grade)+'　│　'+x.minutes+' 分鐘'}</p>
    <div class="actions flex mt-auto">${kits?button('item:'+i,icon('book')+' 查看內容','pill outline')+button('apply:'+i,'提出申請 '+arrow):
    button('item:'+i,'查看教案 '+arrow)+button('sheet:'+i,icon('download')+' 學習單','pill outline')}</div></section>`).join('')||
    `<div class="empty">找不到符合條件的資源。${button('reset','清除篩選')}</div>`
}
function mapView(){
  const years=unique(D.records.map(r=>r.year).concat(year)).sort((a,b)=>b-a)
  return `<section class="atlas"><div class="map-head flex items-center"><h2>${icon('pin')} 高雄科學探險地圖</h2>
  ${select('year','計畫年度',years.map(y=>[y,y+' 年度']),year)}
  ${select('district','行政區',Object.keys(D.districts),district)}</div>
  <div class="explore">
    <div class="geography">
      <svg viewBox="110 0 840 912" aria-label="高雄市行政區界，亦可使用區名按鈕選擇">
        <text x="165" y="105" class="compass">↑ 北</text>
        <text x="252" y="375">臺南市</text><text x="590" y="700">屏東縣</text>
        <text x="141" y="634" writing-mode="vertical-rl">臺灣海峽</text>
        ${Object.entries(window.boundaries).map(([n,path])=>`<path d="${path}" data-action="place:${n}" data-name="${n}"><title>${n}</title></path>`).join('')}
        <g id="marker" pointer-events="none"><path d="M0 0Q-28 -35 -22 -49a24 24 0 1 1 44 0Q18 -23 0 0Z"/><circle cy="-42" r="9" fill="white"/></g>
      </svg>
      <output id="map-label"></output>
    </div>
    <div class="chooser"><div class="choose-title">高雄市 38 區 ${button('partner','＋ 加入夥伴學校')}</div>
    <div class="districts">${Object.keys(D.districts).map(n=>`<button data-action="place:${n}" title="${n}">${n}</button>`).join('')}</div></div>
  </div>
  <small class="source">區界資料取自<a href="https://data.gov.tw/dataset/7441" target="_blank" rel="noopener">內政部國土測繪中心</a>，已簡化，僅顯示高雄本島範圍。</small>
  <div id="records" aria-live="polite"></div></section>`
}
function showPlace(name){
  $('.geography .active')?.classList.remove('active')
  $('.geography [data-name="'+name+'"]').classList.add('active')
  $('#marker').setAttribute('transform','translate('+D.districts[name].join(' ')+')')
  $('#map-label').textContent=name
}
function partner(){
  if(D.partnerForm){location.href=D.partnerForm;return}
  detail('加入夥伴學校',`<p>填寫後會開啟郵件草稿，請確認內容並自行寄出。若未設定郵件程式，可複製下方內容寄至 <span class="address">${esc(D.email)}</span>。</p>
    <form id="partner">
      <label>學校所在行政區${select('school-area','學校所在行政區',Object.keys(D.districts),district)}</label>
      <label>學校全名<input name="school" required maxlength="60" placeholder="請輸入學校名稱"></label>
      <label>聯絡人<input name="person" required maxlength="40" placeholder="請輸入姓名或稱呼"></label>
      <label>合作想法（選填）<textarea name="idea" maxlength="350" rows="2" placeholder="例如希望參加的年級、主題或時間"></textarea></label>
      <details><summary>查看或複製郵件內容</summary><textarea readonly rows="6" aria-label="郵件內容"></textarea></details>
      <button class="pill">開啟郵件草稿 ${arrow}</button>
    </form>`)
  const form=$('#partner')
  const message=()=>{
    const school=form.elements.school.value.trim(),person=form.elements.person.value.trim()
    const subject='加入夥伴學校｜'+$('#school-area').value+school
    const body=['科學熊團隊您好：','本校希望加入夥伴學校。','行政區：'+$('#school-area').value,'學校：'+school,'聯絡人：'+person,'合作想法：'+form.elements.idea.value.trim()].join('\r\n')
    form.querySelector('[readonly]').value=subject+'\n\n'+body
    return 'mailto:'+D.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
  }
  form.oninput=message
  message()
  form.onsubmit=e=>{e.preventDefault();location.href=message()}
}
function records(){
  items=D.records.filter(r=>r.year===year&&r.district===district)
  const covered=new Set(D.records.filter(r=>r.year===year).map(r=>r.district))
  document.querySelectorAll('.geography [data-name]').forEach(p=>p.classList.toggle('no-record',!covered.has(p.dataset.name)))
  showPlace(district)
  document.querySelectorAll('.districts button').forEach(b=>b.setAttribute('aria-pressed',b.title===district))
  $('#records').innerHTML=`<h2>${esc(district)} │ 夥伴學校活動紀錄</h2>`+(items.map((r,i)=>button('record:'+i,
    `<strong><span>${esc(r.school)}</span>${esc(r.title)}</strong><span>🏅 科普領航教師　 ${esc(r.teachers)}老師</span><span>${icon('date')} ${esc(r.date)}　 │　 ${r.count} 人次</span>${arrow}`,'record text-left w-full relative')).join('')||`<p class="empty">${year} 年度此區尚無活動紀錄</p>`)
}
const logLabels={place:'活動地點',target:'實施對象',science:'科學原理',link:'課程連結',activity:'活動內容',feedback:'學生回饋',reflection:'教師心得'}
const logView=x=>Object.entries(logLabels).map(([k,label])=>{
  const v=x.log?.[k]
  return v?.length?`<h3>${label}</h3>`+(Array.isArray(v)?`<ul>${v.map(s=>'<li>'+esc(s)+'</li>').join('')}</ul>`:'<p>'+esc(v)+'</p>'):''
}).join('')
const photos=x=>x.photos?.length?`<div class="photos">${x.photos.map((p,i)=>`<a href="${esc(p)}" target="_blank" rel="noopener"><img src="${esc(p)}" alt="${esc(x.school)}活動照片 ${i+1}，點選看大圖"></a>`).join('')}</div>`:''
function render(){
  dialog.close()
  const hash=location.hash.slice(1)
  if(hash==='about'){location.replace('about.html?v=shared-footer-1');return}
  page=Object.hasOwn(intro,hash)?hash:'home'
  document.body.className='flex flex-col min-h-screen '+page
  document.title=pages[page]+'｜高雄市科普教育資源共享平台'
  $('nav').innerHTML=Object.entries(pages).map(([k,label])=>`<a class="flex items-center" href="${k==='about'?'about.html?v=shared-footer-1':'#'+k}" ${k===page?'aria-current="page"':''}><img src="assets/nav/${k}.webp" alt="">${label}</a>`).join('')
  $('main').innerHTML=hero()+(page==='home'?homeView():page==='map'?mapView():catalog())
  if(page==='map'){
    records()
    $('#year').onchange=e=>{year=+e.target.value;records()}
    $('#district').onchange=e=>{district=e.target.value;records()}
  }else if(page!=='home'){
    cards()
    $('#search').onsubmit=e=>{e.preventDefault();cards();$('#cards').scrollIntoView({block:'nearest'})}
    $('input').oninput=cards
    document.querySelectorAll('select').forEach(s=>s.onchange=cards)
  }
  if(hash==='news')$('#news').scrollIntoView()
  else scrollTo(0,0)
  if(hash==='invite')info(hash)
}
function info(k){
  const mail=D.email?link('mailto:'+D.email+'?subject='+encodeURIComponent(pages[k]||'科普平台聯絡'),esc(D.email)):'<p>聯絡信箱尚未公布。</p>'
  detail(pages[k]||{contact:'聯絡我們',privacy:'隱私權政策',rules:'申請辦法'}[k],
    '<p>'+esc(D[k])+'</p>'+(['contact','invite'].includes(k)?mail:'')+(k==='rules'?link(D.apply,'前往申請'):''))
}
function sheet(x){
  if(x.worksheet){location.href=x.worksheet;return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+x.title+'｜學習單'+draft+'\n班級：　　　　姓名：　　　　日期：\n\n'+x.questions.map((q,i)=>(i+1)+'. '+q+'\n\n______________________________________\n').join('\n')],{type:'text/plain;charset=utf-8'}))
  a.download=x.title+'-學習單.txt';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(a){
    if(a.hash==='#invite'&&a.getAttribute('href')===a.hash){e.preventDefault();info(a.hash.slice(1))}
    else if(a.getAttribute('href')==='#news'){e.preventDefault();$('#news').scrollIntoView({behavior:'smooth'})}
    else if(a.hash===location.hash&&a.hash){dialog.close();scrollTo(0,0)}
    return
  }
  const action=e.target.closest('[data-action]')?.dataset.action
  if(!action)return
  const [k,i]=action.split(':'),x=items?.[i]
  switch(k){
    case 'top':scrollTo({top:0,behavior:'smooth'});break
    case 'all':$('#rows').innerHTML=newsList(true);e.target.closest('button').outerHTML=button('few','收合 ↑','inline-flex');break
    case 'few':$('#news').outerHTML=homeView();break
    case 'news':{const n=news[i];detail(n.title,`<p>${esc(n.date)}　${esc(n.tag)}</p><p>${esc(n.text)}</p>${link(n.url,'前往查看')}`);break}
    case 'reset':render();break
    case 'item':detail(x.title,`<img src="${esc(x.image)}" alt=""><p>${esc(x.topics.join(' × '))} ｜ ${esc(x.grades?.join('、')||x.grade+'・'+x.minutes+' 分鐘')}</p>`+
      (page==='kits'?`<p>${esc(x.text)}</p>${button('apply:'+i,'提出申請')}`:`<h3>教學步驟${draft}</h3><ol class="list-decimal pl-6">${x.steps.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>${button('sheet:'+i,'下載學習單')}`));break
    case 'sheet':sheet(x);break
    case 'apply':detail(x.title+'｜提出申請','<p>'+esc(D.rules)+'</p>'+(link(x.apply||D.apply,'前往申請表單')||'<p>申請表單尚未開放，目前無法送出申請。</p>'));break
    case 'partner':partner();break
    case 'place':district=i;$('#district').value=i;records();$('#records').scrollIntoView({block:'nearest',behavior:'smooth'});break
    case 'record':detail(x.school+'｜'+x.title,`<p>${year} 年度・${esc(x.district)}・${x.count} 人次</p><p>${esc(x.date)}</p><p>科普領航教師　${esc(x.teachers)}老師</p>${photos(x)}<div class="log">${logView(x)}</div>${link(x.url,'活動紀錄')}`);break
    default:info(k)
  }
})
$('.foot').innerHTML='<span class="footer-unit">'+esc(D.sponsors[1])+'</span><span class="footer-separator" aria-hidden="true">|</span><span class="footer-unit">'+esc(D.sponsors[0])+'</span><span class="footer-top">'+button('top','回到頂端 ↑','')+'</span>'
window.addEventListener('hashchange',render)
render()
