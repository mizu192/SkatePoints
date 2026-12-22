// All scores are stored in hundredths, including the GOE lookup.
const types = ['ジャンプ','スピン','ステップ等'];
const category = c => /^\d|^Eu$/.test(c) ? 0 : /^(Ch|St)/.test(c) ? 2 : 1;
function points(row) {
  const tables = row.codes.map(code => scale[code]);
  const highest = tables.reduce((a,b) => a[5] >= b[5] ? a : b);
  const raw = tables.reduce((sum,t) => sum+t[5],0);
  const base = row.bonus ? Math.round(raw*11/10) : raw;
  const goe = row.grade ? highest[row.grade+5] : 0;
  return {base,goe,total:base+goe};
}
const cents = n => Math.round(n*100);
function totals(p) {
  const rows = p.rows.map(points);
  const base = rows.reduce((s,r)=>s+r.base,0);
  const goe = rows.reduce((s,r)=>s+r.goe,0);
  const pcs = Math.round(p.pcs.reduce((s,v)=>s+cents(v),0)*cents(p.factor)/100);
  return {base,goe,tes:base+goe,pcs,total:base+goe+pcs-cents(p.loss)};
}
const validNumber = (n,max,min=0) => Number.isFinite(n) && n>=min && n<=max && cents(n)/100===n;
function validPlan(p) {
  return p && typeof p.name==='string' && p.name.length<=45 &&
    validNumber(p.target,999) && validNumber(p.loss,99) && validNumber(p.factor,10,.01) &&
    Array.isArray(p.pcs) && p.pcs.length===3 && p.pcs.every(v=>validNumber(v,10)) &&
    Array.isArray(p.rows) && p.rows.length<=50 && p.rows.every(r=>
      r && typeof r.bonus==='boolean' && Number.isInteger(r.grade) && Math.abs(r.grade)<=5 &&
      Array.isArray(r.codes) && r.codes.length>0 && r.codes.length<=3 &&
      r.codes.every((c,i)=>typeof c==='string' && Object.hasOwn(scale,c) &&
        (c!=='Eu'||(i===1 && r.codes.length===3)) &&
        (!category(c)||(!r.bonus && r.codes.length===1))));
}
