'use strict';
const $ = id => document.getElementById(id);
const fmt = n => (n/100).toFixed(2);
const signed = n => (n>0?'+':'')+fmt(n);
const mark = g => g>0?'+'+g:String(g);
const escapeText = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const option = (value,text,selected=false) => new Option(text,value,false,selected);
const grades = () => Array.from({length:11},(_,i)=>option(i-5,mark(i-5),i===5));
const empty = () => ({name:'新しい構成',rows:[],pcs:[0,0,0],factor:1.2,target:0,loss:0});
const example = () => ({...empty(),name:'フリー A（構成例）',target:30,pcs:[3,3.25,3.5],
  rows:['1A','2S+1T','SSp1','1Lz+1Lo','CSpB','1F','ChSq1','1A+1T','CCoSp1'].map((s,i)=>({
    codes:s.split('+'),grade:[1,0,1,0,0,1,1,0,0][i],bonus:false}))});
const key='skatepoints.v2';
let plans=[example()], index=0, compare=-1, undo=[], canSave=true;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved){
    if(!Array.isArray(saved.plans)||!saved.plans.every(validPlan)||!Number.isInteger(saved.index)||!saved.plans[saved.index]) throw Error();
    plans=saved.plans;
    index=saved.index;
    if(Number.isInteger(saved.compare)&&plans[saved.compare]&&saved.compare!==index)compare=saved.compare;
  }
} catch { canSave=false; }
const current=()=>plans[index];
function save(){
  try{
    if(!canSave)throw Error();
    localStorage.setItem(key,JSON.stringify({plans,index,compare}));
    $('status').textContent='✓ 自動保存済み';
  }catch{$('status').textContent='未保存・JSONで保存してください';}
}
function remember(){
  undo.push(structuredClone(current()));
  if(undo.length>30)undo.shift();
}
function summary(){
  const p=current(), s=totals(p), gap=cents(p.target)-s.total;
  $('score').textContent=fmt(s.total);
  $('split').innerHTML=['技術点 TES','構成点 PCS','減点'].map((v,i)=>'<div>'+v+'<b>'+fmt([s.tes,s.pcs,cents(p.loss)][i])+'</b></div>').join('');
  $('goal').textContent=p.target?'目標 '+fmt(cents(p.target))+'　'+(gap>0?'あと '+fmt(gap):'達成！ +'+fmt(-gap)):'目標点を設定できます';
  $('meter').value=p.target?s.total/p.target:0;
  $('delta').textContent=compare<0?'基礎点 '+fmt(s.base)+'　GOE '+signed(s.goe):plans[compare].name+' 比　'+signed(s.total-totals(plans[compare]).total);
  $('pcs').textContent=fmt(s.pcs);
  $('tes').textContent='TES　'+fmt(s.tes);
  $('undo').disabled=!undo.length;
  save();
}
function render(){
  const p=current();
  $('plans').replaceChildren();
  $('compare').replaceChildren(option(-1,'比較しない'));
  plans.forEach((plan,i)=>{
    const name=(i+1)+'. '+(plan.name||'無題');
    $('plans').add(option(i,name,i===index));
    if(i!==index)$('compare').add(option(i,name,compare===i));
  });
  $('remove').disabled=plans.length===1;
  for(const id of ['name','factor','loss','target'])$(id).value=p[id];
  p.pcs.forEach((v,i)=>$('pcs'+i).value=v);
  $('counts').textContent=p.rows.length+' 要素';
  $('list').innerHTML=p.rows.length?'<div class="row headings"><span>#</span><span>要素 / 編集</span><span>基礎点</span><span>GOE</span><span>加減点</span><span>得点</span><span>順序</span></div>':'<p class="empty">「＋ 要素を追加」から最初の技を選んでください。</p>';
  p.rows.forEach((r,i)=>{
    const v=points(r),div=document.createElement('div'),kind=category(r.codes[0]);
    div.className='row type'+kind;
    div.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small><button class="code"></button><span>'+fmt(v.base)+'</span><select aria-label="要素'+(i+1)+' GOE"></select><span class="'+(v.goe<0?'neg':'pos')+'">'+signed(v.goe)+'</span><b>'+fmt(v.total)+'</b><div class="arrows"><button aria-label="上へ">↑</button><button aria-label="下へ">↓</button></div>';
    const code=div.querySelector('.code');
    code.textContent=r.codes.join('+')+(r.bonus?' ×':'');
    code.onclick=()=>edit(i);
    const select=div.querySelector('select');
    select.replaceChildren(...grades());
    select.value=r.grade;
    select.onchange=()=>{remember();r.grade=+select.value;render();};
    div.querySelectorAll('.arrows button').forEach((btn,k)=>{
      const j=i+(k?1:-1);
      btn.disabled=!p.rows[j];
      btn.onclick=()=>{remember();[p.rows[i],p.rows[j]]=[p.rows[j],p.rows[i]];render();};
    });
    $('list').append(div);
  });
  summary();
}
function switchTo(i,ref=-1){index=i;compare=ref;undo=[];render();}
function append(plan,ref=-1){plans.push(plan);switchTo(plans.length-1,ref);}
$('newPlan').onclick=()=>append(empty());
$('duplicate').onclick=()=>append({...structuredClone(current()),name:current().name.slice(0,40)+' コピー'},index);
$('sample').onclick=()=>append(example());
$('plans').onchange=e=>switchTo(+e.target.value);
$('compare').onchange=e=>{compare=+e.target.value;summary();};
$('remove').onclick=()=>{if(plans.length>1&&confirm('この構成を削除しますか？')){plans.splice(index,1);switchTo(0);}};
$('undo').onclick=()=>{if(undo.length){plans[index]=undo.pop();render();}};
$('name').oninput=e=>{
  current().name=e.target.value;
  $('plans').selectedOptions[0].text=(index+1)+'. '+(current().name||'無題');
  save();
};
$('fields').innerHTML=['構成 CO','プレゼンテーション PR','スケーティング SS'].map((s,i)=>'<label class="field">'+s+'<input type="number" id="pcs'+i+'" min="0" max="10" step=".01"></label>').join('');
document.querySelectorAll('input[type=number]').forEach(input=>{
  const k=input.id, isPCS=k.startsWith('pcs');
  input.onfocus=()=>{input.select();};
  input.oninput=()=>{
    if(!input.value||!input.validity.valid)return;
    if(isPCS)current().pcs[+k.at(-1)]=+input.value;
    else current()[k]=+input.value;
    summary();
  };
  input.onblur=()=>{
    if(!input.value||!input.validity.valid){
      input.value=isPCS?current().pcs[+k.at(-1)]:current()[k];
      $('status').textContent='範囲外の入力を元に戻しました';
    }
  };
});
let editing,kind,draft;
const jumps=Object.keys(scale).filter(c=>/^\d/.test(c)&&!/[e<]/.test(c));
const spins=Object.keys(scale).filter(c=>/SpB$/.test(c));
const steps=Object.keys(scale).filter(c=>category(c)===2);
$('grade').replaceChildren(...grades());
function picker(label,values,selected,changed){
  const field=document.createElement('label'),select=document.createElement('select');
  field.textContent=label;
  for(const v of values)select.add(option(v,v||'なし',selected===v));
  select.onchange=()=>{changed(select.value);choices();};
  field.append(select);
  return field;
}
function choices(){
  const area=$('choices'),codes=draft.codes;
  area.replaceChildren();
  $('tabs').replaceChildren(...types.map((t,i)=>{
    const btn=document.createElement('button');
    btn.textContent=t;btn.className=i===kind?'active':'';
    btn.onclick=()=>{if(i!==kind){kind=i;draft.codes=[['1A','SSp1','ChSq1'][i]];draft.bonus=false;choices();}};
    return btn;
  }));
  if(kind===0){
    for(let i=0;i<Math.min(codes.length+1,3);i++){
      const line=document.createElement('div'),code=codes[i]||'',base=code.replace(/[e<]/g,'');
      line.className='pair';
      line.append(picker((i+1)+'本目',i?['',...jumps,...(i===1?['Eu']:[])]:jumps,base,v=>{
        if(v)codes[i]=v;
        else codes.splice(i);
      }));
      if(code&&base!=='Eu')line.append(picker('判定',['通常','<','<<','e','e<','e<<'].filter(v=>v==='通常'||Object.hasOwn(scale,base+v)),code.slice(base.length)||'通常',v=>codes[i]=base+(v==='通常'?'':v)));
      area.append(line);
    }
  }else if(kind===1){
    const base=codes[0].split('Sp')[0]+'Sp',lvl=codes[0].slice(base.length);
    area.className='pair';
    area.append(picker('種類',spins.map(c=>c.slice(0,-1)),base,v=>codes[0]=v+(scale[v+lvl]?lvl:'B')),
      picker('レベル',Object.keys(scale).filter(c=>c.startsWith(base)).map(c=>c.slice(base.length)),lvl,v=>codes[0]=base+v));
  }else area.append(picker('ステップ / コレオ',steps,codes[0],v=>codes[0]=v));
  if(kind!==1)area.className='';
  $('bonusLabel').hidden=kind!==0;
  $('bonus').checked=draft.bonus;
  preview();
}
function preview(){
  const s=points(draft),diff=s.total-(editing<0?0:points(current().rows[editing]).total);
  $('apply').disabled=draft.codes.at(-1)==='Eu';
  $('preview').textContent=$('apply').disabled?'Eu の後に3本目を選んでください':'基礎点 '+fmt(s.base)+'　GOE '+signed(s.goe)+'　＝ '+fmt(s.total)+' 点'+(editing<0?'':'（差 '+signed(diff)+'）');
}
function edit(i){
  editing=i;
  draft=i<0?{codes:['1A'],grade:0,bonus:false}:structuredClone(current().rows[i]);
  kind=category(draft.codes[0]);
  $('title').textContent=i<0?'要素を追加':'要素 '+(i+1)+' を編集';
  $('deleteRow').hidden=i<0;
  $('grade').value=draft.grade;
  choices();
  $('editor').showModal();
}
$('bonus').onchange=e=>{draft.bonus=e.target.checked;preview();};
$('grade').onchange=e=>{draft.grade=+e.target.value;preview();};
$('add').onclick=()=>current().rows.length<50?edit(-1):alert('構成は最大50要素です');
$('apply').onclick=()=>{
  remember();
  current().rows[editing<0?current().rows.length:editing]=draft;
  $('editor').close();render();
};
$('deleteRow').onclick=()=>{remember();current().rows.splice(editing,1);$('editor').close();render();};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('share').onclick=()=>{
  const p=current(),s=totals(p);
  $('report').value=[p.name+' / SkatePoints 2026–27 試算',...p.rows.map((r,i)=>(i+1)+'. '+r.codes.join('+')+(r.bonus?' ×1.1':'')+' GOE '+mark(r.grade)+' → '+fmt(points(r).total)),
    'TES '+fmt(s.tes),'PCS '+p.pcs.join(' / ')+' × '+p.factor+' → '+fmt(s.pcs),'減点 '+p.loss,'合計 '+fmt(s.total)+'　目標 '+p.target].join('\n');
  $('copy').textContent='文章をコピー';
  $('output').showModal();
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('report').value);$('copy').textContent='コピー済み';}
  catch{$('report').select();$('copy').textContent='選択中・手動でコピー';}
};
$('print').onclick=()=>{$('output').close();window.print();};
$('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(current())],{type:'application/json'}));
  a.download='SkatePoints-'+current().name+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
$('openFile').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];
  if(!f)return;
  try{
    if(f.size>100000)throw Error();
    const p=JSON.parse(await f.text());
    if(!validPlan(p))throw Error();
    $('output').close();append(p);
  }catch{alert('この版で保存した構成JSONを選んでください。');}
  e.target.value='';
};
render();
