const questions=[
[62,'طراحی الگوریتم','گراف','در یک گراف همبند بدون جهت و وزن‌دار، کدام‌یک از گزینه‌های زیر در مورد درخت پوشای کمینه ایجادشده توسط الگوریتم Prim و Kruskal درست است؟',
['اگر وزن یال‌ها متمایز باشند، درخت‌های تولیدشده توسط این دو الگوریتم یکسان هستند.','درخت تولیدی توسط الگوریتم Prim مستقل از رأس شروع در آن الگوریتم است.','اگر وزن همه یال‌ها برابر باشد، این دو الگوریتم درخت یکسان تولید می‌کنند.','با هر وزنی این دو الگوریتم درخت‌های یکسان تولید می‌کنند.'],1],
[61,'ساختمان داده','درخت AVL','فرض کنید یک ساختار درخت AVL با ویژگی‌های زیر داریم:\ninsert(x) یک عنصر x به درخت اضافه می‌کند.\nDelete(x) یک عنصر x را از درخت حذف می‌کند.\nدرخت همیشه متوازن باقی می‌ماند (یعنی بعد از هر عملیات، ویژگی درخت AVL برقرار است). هزینه سرشکن هر عملیات Insert و Delete چقدر است؟',['O(1)','O(n)','O(log n)','O(n log n)'],3],
[108,'شبکه‌های کامپیوتری','ترافیک شبکه','در صف یک router فرض کنید ۵ کاربر، هر کدام با نرخ ۱۰ درخواست در ثانیه، بسته‌های خود را به این صف ارسال می‌کنند. همچنین اندازه هر بسته درخواست برابر ۱۰۰ kb و ظرفیت پیوند ۲۰ Mbps است. مقدار شدت ترافیک سامانه (ρ) کدام است؟',['ρ = ۰٫۲۰','ρ = ۰٫۲۵','ρ = ۰٫۳۰','ρ = ۰٫۳۵'],2],
[109,'پایگاه داده','مدل ER','کدام‌یک از قابلیت ویژه‌سازی (specialization) در مدل ER نیست؟',['تناسب طراحی پایگاه داده با وضعیت دنیای واقعی','تعریف ارتباط خاص از نوع Is-A','کاهش افزونگی (با وجود generalization)','ارائه عملگر تجزیه (decomposition)'],4],
[58,'طراحی الگوریتم','روابط بازگشتی','کدام گزینه مرتبه رابطه بازگشتی <bdi dir="ltr">T(n) = 2T(⌊√n⌋) + log n</bdi> را نشان می‌دهد؟',['O(log n log log n)','O(n log n log n)','O(n log log n)','O(log log n)'],1]
]
const paths={search:'M10 3a7 7 0 1 0 .01 0 M15 15l6 6',save:'M6 3h12v18l-6-4-6 4z',arrow:'M21 12H3m7-7-7 7 7 7',home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',down:'M6 9l6 6 6-6',system:'M2 4h20v13H2zM12 17v4m-5 0h10',sun:'M12 7a5 5 0 1 0 .01 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'}
const icon=(k,fill=false)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const fa=n=>n.toLocaleString('fa-IR'), subjects=[...new Set(questions.map(q=>q[1]))]
let mode=['a','b','c'].includes(location.hash.slice(1))?location.hash.slice(1):'a',theme=0,term='',subject='',savedOnly=false,selected=62,full=false
let saves=[]
try{saves=JSON.parse(localStorage.fkDemo||'[]')}catch{}
const normalize=s=>s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s‌]/g,'').toLowerCase()
const matches=()=>questions.filter(q=>(!savedOnly||saves.includes(q[0]))&&(!subject||q[1]===subject)&&normalize([fa(q[0]),...q.slice(0,5)].join(' ')).includes(normalize(term)))
function reset(){term=subject='';savedOnly=false;selected=62;render()}
function filter(i){subject=i<0?'':subjects[i];term='';selected=null;render()}
function save(id){
 saves=saves.includes(id)?saves.filter(x=>x!==id):[...saves,id]
 try{localStorage.fkDemo=JSON.stringify(saves)}catch{}
 const open=[...document.querySelectorAll('details[open]')].map(e=>e.id)
 render();open.forEach(id=>{const el=document.getElementById(id);if(el)el.open=true})
}
const brand='<button class="logo" dir="ltr" onclick="reset()"><i></i>FreeKonkur</button>'
function search(){return `<form onsubmit="event.preventDefault();term=this.elements.query.value.trim();selected=null;render()">${icon('search')}<input name="query" aria-label="جستجو" placeholder="جستجو در متن سوال، درس یا مبحث…" type="search"><button>جستجو ${icon('arrow')}</button></form>`}
function nav(){return `<nav>${brand}<button onclick="reset()" class="${!savedOnly?'active':''}">${icon('home')} بانک سوالات</button><button onclick="reset();savedOnly=true;render()" class="${savedOnly?'active':''}">${icon('save')} نشان‌شده‌ها <b>${fa(saves.length)}</b></button><button class="print" onclick="window.print()">${icon('print')} چاپ</button></nav>`}
function topics(){return `<aside><h3>مرور درس‌ها</h3>${['همه درس‌ها',...subjects].map((s,i)=>`<button class="${(subject||'همه درس‌ها')===s?'active':''}" onclick="filter(${i-1})">${s}<small>${fa(questions.filter(q=>(!i||q[1]===s)&&(!savedOnly||saves.includes(q[0]))).length)}</small></button>`).join('')}</aside>`}
function question([id,s,t,text,opts,key],printing=false){
return `<article><header><strong>سوال ${fa(id)}</strong><span>${s}</span><span>${t}</span><button aria-label="نشان کردن سوال ${fa(id)}" aria-pressed="${saves.includes(id)}" onclick="save(${id})">${icon('save',saves.includes(id))}</button></header>
<p>${text}</p><ol>${opts.map((o,i)=>`<li><b>${fa(i+1)}</b><bdi>${o}</bdi></li>`).join('')}</ol>
${printing?'':`<details id="key${id}"><summary>نمایش پاسخ ${icon('down')}</summary>کلید اولیه · گزینه ${fa(key)}</details>`}</article>`}
function artwork(){
 return `<svg class="art" viewBox="0 0 460 210" aria-hidden="true">${Array.from({length:32},(_,i)=>`<rect x="-89" y="-75" width="178" height="150" rx="8" transform="translate(${112+i*7.5} 105) rotate(${-16+i*1.6})" stroke="currentColor" stroke-width="2.1" fill="none"/>`).join('')}</svg>`
}
function render(){
 document.body.className=mode
 document.documentElement.dataset.theme=['system','dark','light'][theme]
 design.innerHTML=['A · Swiss','B · Fluent','C · Library'].map((s,i)=>`<button class="${'abc'[i]===mode?'on':''}" onclick="mode='abc'[${i}];location.hash=mode;render()">${s}</button>`).join('')+`<button onclick="theme=(theme+1)%3;render()">${icon(['system','moon','sun'][theme])} ${['سیستم','تیره','روشن'][theme]}</button>`
 const list=matches(),current=list.find(q=>q[0]===selected)||list[0],title=savedOnly?'نشان‌شده‌های من':'بانک سوالات کنکور'
 const meta='کارشناسی ارشد &nbsp; / &nbsp; مهندسی کامپیوتر &nbsp; / &nbsp; ۱۴۰۵'
 const hero=`<section class="hero"><div><small>${meta}</small><h1>${title}</h1>${search()}</div>${mode==='a'?artwork():''}</section>`
 const rows=list.map(q=>`<button class="row ${current===q?'chosen':''}" onclick="selected=${q[0]};render()"><small>${fa(q[0])}</small><span>${q[2]}<em>${q[1]}</em></span>${icon('arrow')}</button>`).join('')
 const result=`<div class="result"><section class="bar"><h3>${subject||'همه سوالات'} · ${fa(list.length)}</h3>${term?'<button onclick="term=\'\';render()">حذف جستجو ×</button>':''}${mode!=='c'?'<button onclick="full=!full;render()">'+icon('list')+(full?'نمای فشرده':'نمای کامل')+'</button>':''}</section>${!current?'<p>سوالی پیدا نشد. <button onclick="reset()">نمایش همه سوالات</button></p>':mode==='c'?question(current):list.map(q=>full||current===q?question(q):`<button class="compact" onclick="selected=${q[0]};render()"><strong>${fa(q[0])}</strong><span>${q[3].split('<')[0]}</span>${icon('down')}</button>`).join('')}</div>`
 app.innerHTML=`<main>${mode==='b'?`<div class="side">${nav()}${topics()}</div><div>${hero}${result}</div>`:mode==='a'?`${nav()}${hero}<div class="grid">${topics()}${result}</div>`:`${nav()}${hero}<div class="grid"><div class="index"><select aria-label="درس" onchange="filter(this.selectedIndex-1)">${['همه درس‌ها',...subjects].map(s=>`<option ${subject===s?'selected':''}>${s}</option>`).join('')}</select>${rows}</div>${result}</div>`}</main>
 <div class="paper"><h2>FreeKonkur · ${meta}</h2>${list.map(q=>question(q,true)).join('')}<h3>کلید اولیه</h3>${list.map(q=>fa(q[0])+' ← '+fa(q[5])).join('　')}</div>`
 document.querySelector('input').value=term
 document.querySelector('.print').disabled=!list.length
}
render()
