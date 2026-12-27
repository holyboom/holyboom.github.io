(async()=>{
"use strict";
let payload;
try{
 const res=await fetch('./waymo-data.json');
 if(!res.ok)return;
 payload=await res.json();
}catch(_){return;}
const {charts,lookup,probabilities}=payload;
const $=id=>document.getElementById(id);
for(const b of document.querySelectorAll('[data-view]')){
 b.addEventListener('click',()=>{
  for(const btn of document.querySelectorAll('[data-view]')) btn.setAttribute('aria-pressed',String(b===btn));
  $('compare').innerHTML=charts[b.dataset.view];
 });
}
const county=$('county'),map=$('hbMap'),search=$('search'),filter=$('filter');
let offset=0,visible=[],selected=-1;
const size=8,fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:2,minimumFractionDigits:2});
const mi=x=>x===''?'—':fmt.format(Number(x));
const getData=()=>lookup[county.value].rows;
function resetMark(){
 $("focusInfo").replaceChildren();
 const old=map.querySelector('.marked');
 if(old)old.classList.remove('marked');
 const ring=map.querySelector('.target');
 if(ring)ring.remove();
 selected=-1;
}
function highlight(idx,btn){
 const toggle=selected===idx;resetMark();
 for(const b of $('matches').querySelectorAll('button'))b.setAttribute('aria-pressed','false');
 if(toggle)return;
 selected=idx;btn.setAttribute('aria-pressed','true');
 let shape=map.children[idx];
 shape.classList.add('marked');
 const corners=getData()[idx][0].split(' ').map(v=>v.split(',').map(Number));
 const xy=[0,1].map(k=>corners.reduce((sum,p)=>sum+p[k]/4,0));
 const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
 ring.setAttribute('class','target');ring.setAttribute('cx',xy[0]);ring.setAttribute('cy',xy[1]);ring.setAttribute('r',15);
 map.append(ring);
 const out=$('focusInfo'),row=getData()[idx];
 const lab=document.createElement('p');lab.textContent=county.value+' · '+row[2]+' · '+mi(row[3])+' → '+mi(row[4])+' ไมล์';
 const link=document.createElement('a');link.href='#maps';link.textContent='ดูวงกลมตำแหน่งที่เลือกบนแผนที่ ↑';
 out.append(lab,link);
}
function listing(){
 const rows=getData(),holder=$('matches');holder.replaceChildren();resetMark();
 $('prev').disabled=offset===0;$('next').disabled=offset+size>=visible.length;
 $('range').textContent=visible.length?(offset+1)+'–'+Math.min(offset+size,visible.length)+' จาก '+visible.length+' คู่':'ไม่พบคู่ที่ตรงกัน';
 if(!visible.length)return;
 let h=document.createElement('p');h.className='hint';h.textContent='รหัสช่อง · ไมล์สะสม มิ.ย. → ก.ย.';holder.append(h);
 for(let idx of visible.slice(offset,offset+size)){
  const [points,k,id,a,b,recur]=rows[idx], btn=document.createElement('button');
  btn.type='button';btn.dataset.index=String(idx);
  btn.setAttribute('aria-pressed','false');
  const left=document.createElement('span'),right=document.createElement('span'),chip=document.createElement('i');
  chip.className='key'+k;left.append(chip,id+(recur?' *':''));
  right.textContent=mi(a)+' → '+mi(b);btn.append(left,right);
  btn.setAttribute('aria-label',county.value+' '+id+' มิ.ย. '+(a?mi(a):'ไม่พบ')+' ก.ย. '+(b?mi(b):'ไม่พบ')+(recur?' พบก่อนมิถุนายนด้วย':''));
  btn.addEventListener('click',()=>highlight(idx,btn));holder.append(btn);
 }
}
function resetSearch(){
 const s=search.value.toLowerCase().trim().replace(/^0x/,''),f=filter.value;
 visible=[];
 getData().forEach((r,j)=>{
  if((f==='all'||String(r[1])===f||(f==='3'&&r[5])) && r[2].slice(2).includes(s))visible.push(j);
 });
 offset=0;listing();
}
function redraw(){
 search.value='';filter.value='all';resetMark();
 map.innerHTML=getData().map(r=>'<polygon points="'+r[0]+'" class="k'+r[1]+'"/>').join('');
 $('legend').innerHTML=lookup[county.value].legend;
 resetSearch();
}
county.addEventListener('change',redraw);filter.addEventListener('change',resetSearch);search.addEventListener('input',resetSearch);
$('prev').addEventListener('click',()=>{offset=Math.max(0,offset-size);listing()});
$('next').addEventListener('click',()=>{if(offset+size<visible.length){offset+=size;listing()}});
const form=$('example'),result=$('result'),fields=Array.from(form.querySelectorAll('input'));
function clean(){delete result.dataset.bits;result.textContent='ยังไม่ได้คำนวณตัวอย่าง';for(const f of fields)f.removeAttribute('aria-invalid')}
function error(f,why){result.textContent=why;f.setAttribute('aria-invalid','true');f.focus()}
function compute(ev){
 if(ev)ev.preventDefault();clean();
 const vals=[];
 for(let f of fields){
  let s=f.value.trim();
  if(!/^\d{1,9}(\.\d{1,3})?$/.test(s)){error(f,'กรอกตัวเลขทุกช่อง ไม่ใส่จุลภาค ทศนิยมไม่เกินสามตำแหน่ง');return}
  let [w,d='']=s.split('.');vals.push(BigInt(w+d.padEnd(3,'0')));
 }
 let [t,m,l,s]=vals, core=m+l+s;
 if(t<=0n || t<core){error(fields[0],'ยอดทั้งหมดต้องเป็นบวกและไม่น้อยกว่าผลรวมสามเคาน์ตี');return}
 let y=[t>=600000n,20n*core<13n*t,l>m],losses=y.map((v,k)=>(probabilities[k]-(v?100:0))**2);
 const mean=losses.reduce((u,v)=>u+v,0)/30000;
 result.replaceChildren();
 const title=document.createElement('strong');title.textContent='ตัวอย่างสมมติเท่านั้น · เข้าเงื่อนไข '+y.filter(Boolean).length+'/3 ข้อ';result.append(title);
 y.forEach((v,k)=>{
  let cell=document.createElement('span');
  cell.textContent='0'+(k+1)+' '+(v?'เกิด':'ไม่เกิด')+' ('+(losses[k]/10000).toFixed(4)+')';result.append(cell);
 });
 const avg=document.createElement('div');avg.textContent='Brier เฉลี่ย '+mean.toFixed(4)+' · ฐาน 50% ได้ 0.2500';result.append(avg);
 result.dataset.bits=y.map(Number).join('');
}
form.addEventListener('submit',compute);form.addEventListener('input',clean);form.addEventListener('reset',clean);
$('edge').addEventListener('click',()=>{fields.forEach((f,k)=>{f.value=['600.000','140.000','140.000','110.000'][k]});compute()});
$('two').addEventListener('click',()=>{fields.forEach((f,k)=>{f.value=['599.000','130.000','140.000','110.000'][k]});compute()});
redraw();document.documentElement.classList.add('active');
function reveal(){
 const tgt=document.getElementById(location.hash.slice(1));
 if(tgt && tgt.tagName==='DETAILS'){tgt.open=true;tgt.scrollIntoView({block:'start'})}
}
window.addEventListener('hashchange',reveal);reveal();
})();
