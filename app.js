// መረጃው ስልኩ ላይ ይቀመጣል፤ ኢንተርኔት ሲኖር ከ Google Sheet ጋር ይመሳሰላል።
const SHEET='https://script.google.com/macros/s/AKfycbwGal5IKsSozG8GQikDNDYQtXoonfe2X5vmmT5X71dXkxiw1BlHZ5PCeC8Aa7J_PGQV/exec';
const K=['items','stock','sales','pays','hands'];
let D={},tab='sale',me=localStorage.me||'';
let Q=JSON.parse(localStorage.q||'[]'),busy=false;
K.forEach(k=>D[k]=[]);
const $=i=>document.getElementById(i), v=i=>$(i).value.trim(), num=i=>+v(i)||0;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const br=n=>(Math.round(n*100)/100).toLocaleString()+' ብር';
const today=()=>new Date().toLocaleDateString('en-CA');
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
function add(k,o){o.id=Date.now()+'-'+Math.random().toString(36).slice(2,7);o.date=today();o.by=me;put(k,o)}
function put(k,o){
  const i=D[k].findIndex(x=>x.id==o.id); i<0?D[k].push(o):D[k][i]=o;
  Q.push({k,o});save();sync();
}
function save(){localStorage.suk=JSON.stringify(D);localStorage.q=JSON.stringify(Q)}
function status(t){$('sy').textContent=t||(localStorage.url?(Q.length?'ያልተላከ፦ '+Q.length:'ወደ ሺት ተልኳል'):'ከሺት ጋር አልተገናኘም')}
async function sync(){
  if(busy||!localStorage.url||!navigator.onLine)return status();
  busy=true;status('በመላክ ላይ...');let msg='',again=false;
  try{
    const ops=Q.slice(0,50);
    const r=await(await fetch(SHEET,{method:'POST',body:JSON.stringify({key:localStorage.key,ops})})).json();
    if(r.error){delete localStorage.ok;show();throw Error(r.error)}
    Q.splice(0,ops.length);D=r.data;
    Q.forEach(({k,o})=>{const i=D[k].findIndex(x=>x.id==o.id);i<0?D[k].push(o):D[k][i]=o});
    save();again=Q.length>0;
    if(me&&![...document.querySelectorAll('#m input:not([type=month])')].some(x=>x.value))show();
  }catch(e){msg='አልተላከም፦ '+(e instanceof SyntaxError?'ሊንኩ ትክክል አይደለም':e instanceof TypeError?'ኢንተርኔትን ያረጋግጡ':e.message)}
  busy=false;status(msg);if(again)sync();
}
const MONTHS=['መስከረም','ጥቅምት','ኅዳር','ታኅሳስ','ጥር','የካቲት','መጋቢት','ሚያዝያ','ግንቦት','ሰኔ','ሐምሌ','ነሐሴ','ጳጉሜን'];
function et(iso){const [y,m,d]=iso.split('-').map(Number),j=Date.UTC(y,m-1,d)/864e5+2440588-1723856,r=j%1461,n=r%365+365*Math.floor(r/1460);
  return [4*Math.floor(j/1461)+Math.floor(r/365)-Math.floor(r/1460),Math.floor(n/30)+1,n%30+1]}
const ed=iso=>{const [y,m,d]=et(iso);return MONTHS[m-1]+' '+d+'/'+y};
const ek=iso=>{const [y,m]=et(iso);return y+'-'+String(m).padStart(2,'0')};
const mn=k=>MONTHS[+k.slice(5)-1]+' '+k.slice(0,4);
const live=()=>D.sales.filter(s=>!s.cancel);
const got=s=>s.paid+sum(D.pays.filter(p=>p.sale==s.id),p=>p.amt);
const debt=s=>s.total-got(s);
const inQty=(i,f=()=>true)=>sum(D.stock.filter(x=>x.item==i.id&&f(x)),x=>x.qty);
const outQty=(i,f=()=>true)=>sum(live().filter(x=>x.item==i.id&&f(x)),x=>x.qty);
const left=i=>inQty(i)-outQty(i);
const opt=()=>D.items.map(i=>`<option value="${i.id}">${E(i.name)} (${br(i.price)}/${E(i.unit)}) ቀሪ ${+left(i).toFixed(2)}</option>`).join('');
const methods='<option>ካሽ</option><option>አካውንት</option><option>ቴሌብር</option>';
const cashBy=()=>{const c={};const f=(n,a)=>c[n]=(c[n]||0)+a;
  live().filter(s=>s.method=='ካሽ').forEach(s=>f(s.by,s.paid));
  D.pays.filter(p=>p.method=='ካሽ'&&live().some(s=>s.id==p.sale)).forEach(p=>f(p.by,p.amt));
  D.hands.forEach(h=>f(h.from,-h.amt));return c};
const V={
sale:()=>`<div class="c"><select id="it">${opt()}</select>
<input id="q" type="number" inputmode="decimal" placeholder="ብዛት (ለምሳሌ 0.5)">
<input id="am" type="number" inputmode="decimal" placeholder="ወይም የተሸጠበት ብር">
<select id="st"><option value="full">ሙሉ ተከፍሏል</option><option value="part">ቀሪ አለ</option><option value="credit">ዱቤ</option></select>
<select id="me">${methods}</select>
<input id="pd" type="number" inputmode="decimal" placeholder="የተከፈለ ብር (ቀሪ ካለ)">
<input id="bn" placeholder="የገዢ ስም (ለቀሪ/ዱቤ)"><input id="bp" type="tel" placeholder="ስልክ">
<button onclick="sell()">ሽያጩን መዝግብ</button></div>`+
live().slice().sort((a,b)=>b.id.localeCompare(a.id)).slice(0,10).map(s=>`<div class="c">${E(s.name)} × ${+s.qty.toFixed(2)} = <b>${br(s.total)}</b><br><small>${ed(s.date)}, ${E(s.by)}</small><button onclick="cancel('${s.id}')" style="background:#fff;color:var(--g);border:1px solid var(--g)">ሰርዝ</button></div>`).join(''),
stock:()=>stockList()+`<div class="c"><b>አዲስ ዕቃ</b><input id="nm" placeholder="ስም (ዘቢብ፣ ጧፍ፣ መጽሐፍ)"><select id="un"><option>ፍሬ</option><option>ኪሎ</option></select>
<input id="pr" type="number" placeholder="የአንዱ መሸጫ ዋጋ"><input id="nq" type="number" placeholder="ብዛት"><input id="tv" type="number" placeholder="ወይም ጠቅላላ የሚሸጥበት ብር"><button onclick="newItem()">መዝግብ</button></div>
<div class="c"><b>ተጨማሪ የገባ</b><select id="ri">${opt()}</select><input id="rq" type="number" placeholder="ብዛት"><button onclick="restock()">ጨምር</button></div>`+
D.items.map(i=>`<div class="c"><b>${E(i.name)}</b> ${br(i.price)}<br>ገባ ${+inQty(i).toFixed(2)}፣ ተሸጠ ${+outQty(i).toFixed(2)}፣ <span class="${left(i)<=inQty(i)*.15?'red':''}">ቀረ ${+left(i).toFixed(2)}</span><br>ሲያልቅ የሚጠበቅ ${br(inQty(i)*i.price)}፣ የቀረው ${br(left(i)*i.price)}</div>`).join(''),
debt:()=>{const l=live().filter(s=>debt(s)>0.001);return `<div class="c">ጠቅላላ ያልተከፈለ፦ <span class="red">${br(sum(l,debt))}</span></div>`+
l.map(s=>`<div class="c"><b>${E(s.buyer)}</b> ${E(s.phone)}<br>${E(s.name)}፣ ${ed(s.date)}፣ ሻጭ ${E(s.by)}<br><span class="red">ቀሪ ${br(debt(s))}</span><input id="a${s.id}" type="number" placeholder="አሁን የከፈለው"><select id="w${s.id}">${methods}</select><button onclick="pay('${s.id}')">ክፍያ መዝግብ</button></div>`).join('')},
rep:()=>{const mo=window.mo||ek(today()),inM=x=>ek(x.date)==mo,before=x=>ek(x.date)<mo,s=live().filter(inM);
const got2=m=>sum(s.filter(x=>x.method==m),x=>x.paid)+sum(D.pays.filter(p=>inM(p)&&p.method==m&&live().some(z=>z.id==p.sale)),p=>p.amt);
return `<select onchange="window.mo=this.value;show()">${[...new Set([ek(today()),...D.sales.map(x=>ek(x.date)),...D.stock.map(x=>ek(x.date))])].sort().reverse().map(k=>`<option value="${k}" ${k==mo?'selected':''}>${mn(k)}</option>`).join('')}</select>
<div class="c">የወሩ ሽያጭ <b>${br(sum(s,x=>x.total))}</b><br>ካሽ ${br(got2('ካሽ'))}<br>አካውንት ${br(got2('አካውንት'))}<br>ቴሌብር ${br(got2('ቴሌብር'))}<br><span class="red">አሁን ያልተከፈለ ${br(sum(live(),debt))}</span></div>
<div class="c"><b>ዕቃዎች</b>${D.items.map(i=>{const a=inQty(i,before)-outQty(i,before),b=inQty(i,inM),c=outQty(i,inM);return `<p>${E(i.name)}፦ መነሻ ${+a.toFixed(2)}፣ ገባ ${+b.toFixed(2)}፣ ተሸጠ ${+c.toFixed(2)}፣ ቀረ ${+(a+b-c).toFixed(2)}</p>`}).join('')}</div>
<div class="c"><b>ካሽ ማን ጋር ነው</b>${Object.entries(cashBy()).map(([n,a])=>`<p>${E(n)}፦ ${br(a)}</p>`).join('')}
<input id="hf" placeholder="ያስረከበው ሻጭ ስም"><input id="ha" type="number" placeholder="ብር"><button onclick="hand()">ርክክብ መዝግብ</button></div>
<button onclick="csv('${mo}')">ለሂሳብ ክፍል ፋይል አውጣ</button><button onclick="me='';show()">ቅንብር ቀይር</button>`}
};
function stockTable(){const now=ek(today()),l=D.items.filter(i=>left(i)>0.001);
  return `<table style="width:100%;font-size:13px;text-align:left"><tr><th>ዕቃ</th><th>ዋጋ</th><th>ቀሪ</th><th>የቀረው ብር</th></tr>`+
  l.map(i=>`<tr><td>${E(i.name)}${ek(i.date)==now?' <b>(አዲስ)</b>':''}</td><td>${i.price}</td><td>${+left(i).toFixed(2)} ${E(i.unit)}</td><td>${br(left(i)*i.price)}</td></tr>`).join('')+
  `<tr><th colspan="3">ጠቅላላ</th><th>${br(sum(l,i=>left(i)*i.price))}</th></tr></table>`}
function stockList(){return `<div class="c"><b>ያልተሸጡ ዕቃዎች</b>${stockTable()}<button onclick="xls()">Excel አውጣ</button></div>`}
function xls(){const now=ek(today()),l=D.items.filter(i=>left(i)>0.001);
  const r=[['ዕቃ','ሁኔታ','መለኪያ','ዋጋ','ገባ','ተሸጠ','ቀሪ','የቀረው ብር']];
  l.forEach(i=>r.push([i.name,ek(i.date)==now?'አዲስ':'',i.unit,i.price,inQty(i),outQty(i),left(i),left(i)*i.price]));
  r.push(['ጠቅላላ','','','','','','',sum(l,i=>left(i)*i.price)]);
  const t='\ufeff'+r.map(x=>x.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');
  const k=document.createElement('a');k.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));k.download='eqa-'+today()+'.csv';k.click()}
function show(){
  if(!me||!localStorage.ok){$('n').innerHTML='';$('m').innerHTML=`<div class="c"><input id="nmme" placeholder="የሻጭ ስምህ" value="${E(me||localStorage.me)}"><input id="key" type="password" placeholder="የሚስጥር ቁልፍ" value="${E(localStorage.key)}"><button onclick="login()">ግባ</button></div>`;return}
  $('m').innerHTML=V[tab]();
  $('n').innerHTML=[['sale','ሽያጭ'],['stock','ክምችት'],['debt','ዕዳ'],['rep','ሪፖርት']].map(([k,t])=>`<button class="${k==tab?'on':''}" onclick="tab='${k}';show()">${t}</button>`).join('');
}
async function login(){
  const n=v('nmme'),u=SHEET,key=v('key');
  if(!n||!key)return alert('ስም እና ቁልፍ ያስገቡ');
  status('በማረጋገጥ ላይ...');
  try{
    const r=await(await fetch(u,{method:'POST',body:JSON.stringify({key,ops:[]})})).json();
    if(r.error){delete localStorage.ok;status(' ');return alert('ቁልፉ ትክክል አይደለም')}
  }catch(x){status(' ');return alert('ማረጋገጥ አልተቻለም። ኢንተርኔትን ያረጋግጡ')}
  if(u!=(localStorage.url||''))K.forEach(k=>D[k].forEach(o=>Q.push({k,o})));
  me=n;localStorage.me=n;localStorage.url=u;localStorage.key=key;localStorage.ok='1';save();show();sync();
}
function newItem(){const n=v('nm'),p=num('pr'),q=num('nq')||(p?num('tv')/p:0);if(!n||p<=0||q<=0)return alert('ስም፣ ዋጋ እና ብዛት ወይም ጠቅላላ ብር ያስገቡ');
  const o={name:n,unit:v('un'),price:p};add('items',o);add('stock',{item:o.id,qty:q});show()}
function restock(){if(!v('ri')||num('rq')<=0)return alert('ዕቃና ብዛት ያስገቡ');add('stock',{item:v('ri'),qty:num('rq')});show()}
function sell(){const i=D.items.find(x=>x.id==v('it'));if(!i)return alert('መጀመሪያ ዕቃ ይመዝግቡ');
  const q=num('q')||num('am')/i.price,total=num('am')||q*i.price,st=v('st'),paid=st=='full'?total:st=='credit'?0:num('pd');
  if(q<=0||total<=0)return alert('ብዛት ወይም ብር ያስገቡ');
  if(st!='full'&&!v('bn'))return alert('የገዢ ስም ያስገቡ');
  if(st=='part'&&(paid<=0||paid>=total))return alert('የተከፈለውን ብር ያስተካክሉ');
  if(q>left(i)&&!confirm('ክምችቱ አይበቃም። ይቀጥል?'))return;
  add('sales',{item:i.id,name:i.name,qty:q,total,paid,method:v('me'),buyer:v('bn'),phone:v('bp')});alert('ተመዝግቧል፦ '+br(total));show()}
function cancel(id){if(confirm('ይህ ሽያጭ ይሰረዝ?')){put('sales',{...D.sales.find(s=>s.id==id),cancel:me});show()}}
function pay(id){const s=D.sales.find(x=>x.id==id),a=num('a'+id);if(a<=0||a>debt(s)+.001)return alert('መጠኑን ያስተካክሉ');add('pays',{sale:id,amt:a,method:v('w'+id)});show()}
function hand(){if(!v('hf')||num('ha')<=0)return alert('ስምና ብር ያስገቡ');add('hands',{from:v('hf'),amt:num('ha')});show()}
function csv(mo){const r=[['ቀን','ዕቃ','ብዛት','ጠቅላላ','የተከፈለ','ቀሪ','መንገድ','ገዢ','ሻጭ']];
  live().filter(s=>ek(s.date)==mo).forEach(s=>r.push([ed(s.date),s.name,s.qty,s.total,got(s),debt(s),s.method,s.buyer,s.by]));
  const t='\ufeff'+r.map(l=>l.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}));a.download='suk-'+mo+'.csv';a.click()}
try{Object.assign(D,JSON.parse(localStorage.suk||'{}'))}catch(e){}
show();
addEventListener('online',sync);setInterval(sync,60000);sync();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
