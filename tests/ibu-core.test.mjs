import test from 'node:test';
import assert from 'node:assert/strict';
import {LITERS_PER_GALLON, GRAMS_PER_OUNCE, tinsethUtilization, ibuFromGrams, planHops, notebookNote, InputError} from '../assets/ibu-core.mjs';
const base = {units:'us',mode:'single',preVolume:6.5,postVolume:5,og:1.050,targetIbu:22,packSize:1,bitterName:'Magnum',bitterAa:10,bitterMinutes:60,bitterForm:'pellet',fixed:[]};
const fixed = {name:'Cascade',weight:0.5,aa:5,minutes:15,form:'pellet'};
const near = (a,b,t=1e-9) => assert.ok(Math.abs(a-b)<t, `${a} != ${b}`);

test('Tinseth matches the published 1.050 / 60-minute utilization and the worked 22-IBU example',()=>{
  const u=tinsethUtilization(1.050,60,'whole'); near(u,0.2306640772510991);
  const r=planHops({...base,preVolume:5,bitterAa:5,bitterForm:'whole'});
  near(r.solved.grams,36.10404,1e-5);
  near(r.totalIbu,22); assert.equal(r.shopping[0].packs,2);
});
test('one addition reverses the forward calculation across AA, times and gravity',()=>{
  for(const og of [1.020,1.050,1.100]) for(const minutes of [5,30,60,90]) for(const aa of [3,8,15]) {
    const r=planHops({...base,og,bitterMinutes:minutes,bitterAa:aa});
    near(ibuFromGrams(r.solved.grams,aa,r.solved.utilization,r.postLiters),22);
  }
});
test('midpoint gravity conserves extract and is bounded by the pre/post gravities',()=>{
  const r=planHops(base); near(r.preGravity,1+0.05*5/6.5);
  near(r.boilGravity,1+0.05*5/5.75);
  assert.ok(r.preGravity<r.boilGravity && r.boilGravity<r.og);
});
test('finish mode budgets fixed additions and preserves their entered weights',()=>{
  const r=planHops({...base,mode:'finish',fixed:[fixed]});
  near(r.fixed[0].grams,0.5*GRAMS_PER_OUNCE);
  near(r.remainingIbu,22-r.fixedIbu); near(r.totalIbu,22);
  assert.ok(r.solved.grams<planHops(base).solved.grams);
  assert.equal(r.shopping.length,2);
});
test('US and metric plans produce the same physical dose and purchase quantities',()=>{
  const us=planHops({...base,mode:'finish',fixed:[fixed]});
  const metric=planHops({...base,units:'metric',mode:'finish',preVolume:6.5*LITERS_PER_GALLON,postVolume:5*LITERS_PER_GALLON,packSize:GRAMS_PER_OUNCE,fixed:[{...fixed,weight:0.5*GRAMS_PER_OUNCE}]});
  near(metric.solved.grams,us.solved.grams); near(metric.fixedIbu,us.fixedIbu);
  assert.deepEqual(metric.shopping.map(h=>h.packs),us.shopping.map(h=>h.packs));
});
test('doubling alpha acids halves the required mass; pellets apply an explicit 1.10 factor',()=>{
  near(planHops({...base,bitterAa:5}).solved.grams/planHops(base).solved.grams,2);
  near(planHops({...base,bitterForm:'whole'}).solved.grams/planHops(base).solved.grams,1.1);
});
test('fixed additions above target never yield a negative addition or pretend to meet the target',()=>{
  const r=planHops({...base,mode:'finish',targetIbu:1,fixed:[fixed]});
  assert.equal(r.status,'above'); assert.equal(r.solved.grams,0); near(r.totalIbu,r.fixedIbu);
  assert.ok(r.totalIbu>r.targetIbu); assert.match(notebookNote(r),/exceed the target/);
});
test('exactly met and zero targets yield zero additional hops',()=>{
  const first=planHops({...base,mode:'finish',fixed:[fixed]});
  const met=planHops({...base,mode:'finish',targetIbu:first.fixedIbu,fixed:[fixed]});
  assert.equal(met.status,'met'); assert.equal(met.solved.grams,0);
  const zero=planHops({...base,targetIbu:0}); assert.equal(zero.status,'met'); assert.equal(zero.shopping.length,0);
});
test('shopping pools only the same named hop, AA and form and counts packages after pooling',()=>{
  const r=planHops({...base,bitterName:'Cascade',bitterAa:5,mode:'finish',fixed:[fixed]});
  assert.equal(r.shopping.length,1); near(r.shopping[0].grams,r.solved.grams+r.fixed[0].grams);
  assert.ok(r.shopping[0].buyGrams>=r.shopping[0].grams);
  for(const alternative of [{...fixed,aa:6},{...fixed,form:'whole'},{...fixed,name:'Centennial'},{...fixed,name:''}]) {
    assert.equal(planHops({...base,bitterName:'Cascade',bitterAa:5,mode:'finish',fixed:[alternative]}).shopping.length,2);
  }
});
test('exact package boundaries do not buy an extra pack; unnamed hops remain separate',()=>{
  const r=planHops({...base,targetIbu:0,mode:'finish',fixed:[{...fixed,weight:1},{...fixed,weight:1}]});
  assert.equal(r.shopping[0].packs,2);
  const unnamed=planHops({...base,targetIbu:0,mode:'finish',fixed:[{...fixed,name:''},{...fixed,name:''}]});
  assert.equal(unnamed.shopping.length,2);
});
test('invalid or incomplete inputs are rejected with field-specific errors',()=>{
  for(const [key,value] of [['targetIbu',''],['targetIbu','Infinity'],['targetIbu',-1],['targetIbu',151],['preVolume',0],['postVolume','1e2'],['og',50],['og',1.201],['bitterAa',0],['bitterAa',31],['bitterMinutes',0],['bitterMinutes',181],['bitterForm','extract'],['packSize',0],['mode','other'],['units','imperial'],['bitterName','x'.repeat(81)]]) {
    assert.throws(()=>planHops({...base,[key]:value}),e=>e instanceof InputError && Object.hasOwn(e.errors,key));
  }
  assert.throws(()=>planHops({...base,preVolume:3}),e=>Object.hasOwn(e.errors,'preVolume'));
  for(const value of ['', '1,5', 'NaN']) assert.throws(()=>planHops({...base,mode:'finish',fixed:[{...fixed,weight:value}]}),e=>Object.hasOwn(e.errors,'fixed.0.weight'));
  assert.throws(()=>planHops({...base,mode:'finish',fixed:[]}),e=>Object.hasOwn(e.errors,'fixed'));
  assert.throws(()=>planHops({...base,mode:'finish',fixed:Array(9).fill(fixed)}),e=>Object.hasOwn(e.errors,'fixed'));
});
test('single mode ignores hidden fixed additions, including invalid ones',()=>{
  near(planHops({...base,fixed:[{aa:'bad'}]}).solved.grams,planHops(base).solved.grams);
});
test('notes retain assumptions, fixed schedule, purchase quantities and space for actuals',()=>{
  const note=notebookNote(planHops({...base,mode:'finish',fixed:[fixed]}));
  for(const pattern of [/estimated, not measured/,/midpoint-volume/,/pellets ×1.10/,/before transfer losses/,/Fixed: Cascade/,/pack\(s\)/,/not the rounded shopping amount/,/Actual hops/]) assert.match(note,pattern);
});
