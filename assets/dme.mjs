import {PRODUCTS,US_GALLON_LITERS,calculateDme,poundsAndOunces,notebookNote,formatGravity} from './dme-core.mjs';

const $=id=>document.getElementById(id);
const form=$('dme-form');
const keys=['units','currentVolume','currentGravity','finalVolume','targetGravity','product','ppg'];
let result=null;
const fmt=(value,digits=2)=>Number(value.toFixed(digits)).toLocaleString('en-US',{maximumFractionDigits:digits});
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
for(const product of PRODUCTS) {const o=node('option',product.label);o.value=product.id;$('product').append(o);}
function productNote() {
  const product=PRODUCTS.find(p=>p.id===$('product').value);
  $('product-note').replaceChildren(node('span',product.note+' '));
  if(product.source) {const a=node('a','Product yield information ↗');a.href=product.source;a.target='_blank';a.rel='noopener noreferrer';$('product-note').append(a);}
}
function clearErrors() {
  $('dme-errors').hidden=true;$('dme-errors').replaceChildren();
  for(const key of keys) {$(key).removeAttribute('aria-invalid');$(key+'-error').textContent='';}
}
function stale() {
  if(result) $('dme-status').textContent='Inputs changed. Calculate again for an updated addition.';
  result=null;$('dme-result').hidden=true;$('dme-note').value='';$('dme-print-note').textContent='';
}
function updateUnits() {
  const label=$('units').value==='gal'?'(US gal)':'(L)';
  document.querySelectorAll('.dme-unit').forEach(el=>el.textContent=label);
  $('currentVolume').placeholder=$('units').value==='gal'?'e.g. 5.9':'e.g. 22.33';
  $('finalVolume').placeholder=$('units').value==='gal'?'e.g. 5.5':'e.g. 20.82';
}
let previousUnits=$('units').value;
$('units').addEventListener('change',()=>{
  const next=$('units').value;
  // A unit switch preserves physical volume rather than reinterpreting a number.
  for(const key of ['currentVolume','finalVolume']) {
    const text=$(key).value.trim();
    if(text && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Number.isFinite(Number(text))) {
      const factor=previousUnits==='gal'?US_GALLON_LITERS:1/US_GALLON_LITERS;
      $(key).value=String(Number((Number(text)*factor).toFixed(6)));
    }
  }
  previousUnits=next;updateUnits();stale();
});
$('product').addEventListener('change',()=>{
  const product=PRODUCTS.find(p=>p.id===$('product').value);
  if(product.ppg!==null) $('ppg').value=String(product.ppg);
  productNote();stale();
});
$('ppg').addEventListener('input',()=>{$('product').value='custom';productNote();});
form.addEventListener('input',stale);
form.addEventListener('submit',event=>{
  event.preventDefault();clearErrors();
  try {result=calculateDme(Object.fromEntries(keys.map(key=>[key,$(key).value])));}
  catch(error) {
    stale();$('dme-status').textContent='';
    if(!error.errors) throw error;
    $('dme-errors').append(node('strong','Check these readings:'));
    const list=document.createElement('ul');
    for(const[key,message]of Object.entries(error.errors)) {
      $(key).setAttribute('aria-invalid','true');$(key+'-error').textContent=message;
      const item=document.createElement('li'),link=node('a',message);link.href='#'+key;item.append(link);list.append(item);
    }
    $('dme-errors').append(list);$('dme-errors').hidden=false;
    $(Object.keys(error.errors)[0]).focus();return;
  }
  const r=result,metric=r.units==='l';
  const weight=r.pounds>0&&r.pounds<0.01?'<0.01':r.pounds.toFixed(2);
  const kg=r.kilograms>0&&r.kilograms<0.01?'<0.01':r.kilograms.toFixed(2);
  $('result-title').textContent=r.status==='addition'?`Add approximately ${metric?kg+' kg':weight+' lb'} of DME`:'No DME addition needed';
  const parts=poundsAndOunces(r.pounds);
  $('result-secondary').textContent=r.status==='addition'?`${metric?weight+' lb':kg+' kg'} · ${parts.pounds} lb ${parts.ounces.toFixed(1)} oz`:`Projected gravity at your final volume: ${formatGravity(r.projectedGravity)}`;
  $('result-context').textContent=r.status==='addition'?`For ${fmt(r.finalVolume,3)} ${metric?'L':'US gal'} of final kettle wort at ${formatGravity(r.targetGravity)}, using ${fmt(r.ppg)} PPG.`:r.status==='met'?'Your measured extract already meets the planned target.':'Your wort already contains more extract than the planned target requires. DME cannot reduce gravity.';
  $('result-caution').textContent='This is a planned addition, not a measured result. Allow for the extract and any slurry water in your volume plan, then verify final volume and OG after mixing.';
  const math=$('math-steps');math.replaceChildren();
  if(metric) math.append(node('p',`Convert liters to US gallons for PPG: ${fmt(r.currentVolume,3)} L → ${fmt(r.currentGallons,4)} gal; ${fmt(r.finalVolume,3)} L → ${fmt(r.finalGallons,4)} gal.`));
  const steps=document.createElement('ol');
  for(const text of [
    `Count what is already there: ${fmt(r.currentGallons,4)} gal × ${fmt(r.measuredPoints,3)} gravity points = ${fmt(r.available,3)} point-gallons.`,
    `Count the target: ${fmt(r.finalGallons,4)} gal × ${fmt(r.targetPoints,3)} gravity points = ${fmt(r.required,3)} point-gallons.`,
    r.status==='addition'?`Fill the gap: (${fmt(r.required,3)} − ${fmt(r.available,3)}) ÷ ${fmt(r.ppg)} PPG = ${fmt(r.pounds,4)} lb DME.`:'There is no positive extract shortfall, so the calculated addition is zero.'
  ]) steps.append(node('li',text));
  math.append(steps,node('p','Gravity points are the part after 1.000, multiplied by 1,000: 1.038 becomes 38. Boiling concentrates the wort; it does not create more extract. This assumes you retain the measured wort through the planned boil and additions.'));
  const note=notebookNote(r);$('dme-note').value=note;$('dme-print-note').textContent=note;
  $('dme-result').hidden=false;$('dme-status').textContent='Addition calculated. The result is ready below.';
  $('result-title').focus();
});
$('dme-example').addEventListener('click',()=>{
  clearErrors();stale();$('units').value='gal';previousUnits='gal';updateUnits();
  for(const[key,value]of Object.entries({currentVolume:'5.9',currentGravity:'1.038',finalVolume:'5.5',targetGravity:'1.106',product:'golden',ppg:'45'}))$(key).value=value;
  productNote();form.requestSubmit();
});
$('dme-reset').addEventListener('click',()=>{
  form.reset();previousUnits='gal';updateUnits();productNote();clearErrors();stale();$('dme-status').textContent='Form cleared.';$('currentVolume').focus();
});
$('copy-dme').addEventListener('click',async()=>{
  if(!result)return;
  try {await navigator.clipboard.writeText(notebookNote(result));$('dme-status').textContent='Note copied. Paste it into the Notebook’s Pre-boil notes.';}
  catch {$('note-details').open=true;$('dme-note').focus();$('dme-note').select();$('dme-status').textContent='Automatic copy is unavailable. Select and copy the note below.';}
});
$('print-dme').addEventListener('click',()=>{if(result)window.print();});
productNote();updateUnits();$('dme-workbench').hidden=false;
