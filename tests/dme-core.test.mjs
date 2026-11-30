import test from 'node:test';
import assert from 'node:assert/strict';
import {US_GALLON_LITERS,calculateDme,InputError,notebookNote,poundsAndOunces} from '../assets/dme-core.mjs';
const example={units:'gal',currentVolume:'5.9',currentGravity:'1.038',finalVolume:'5.5',targetGravity:'1.106',product:'golden',ppg:'45'};
const near=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} != ${expected}`);

test('partial-mash example conserves measured extract and targets the whole kettle',()=>{
  const r=calculateDme(example);
  near(r.available,224.2);near(r.required,583);near(r.deficit,358.8);near(r.pounds,358.8/45);
  near(r.available+r.pounds*r.ppg,r.finalGallons*106);
  assert.equal(r.status,'addition');
});
test('metric and US inputs describe the same addition',()=>{
  const us=calculateDme(example);
  const metric=calculateDme({...example,units:'l',currentVolume:5.9*US_GALLON_LITERS,finalVolume:5.5*US_GALLON_LITERS});
  near(metric.pounds,us.pounds);near(metric.kilograms,us.kilograms);
});
test('boil concentration can meet the target without extract',()=>{
  const r=calculateDme({...example,currentVolume:6,currentGravity:1.050,finalVolume:5,targetGravity:1.060});
  near(r.pounds,0);assert.equal(r.status,'met');near(r.projectedGravity,1.060);
});
test('above-target wort gives zero addition, not a negative weight',()=>{
  const r=calculateDme({...example,currentGravity:1.120});
  assert.equal(r.status,'above');assert.equal(r.pounds,0);assert.ok(r.projectedGravity>r.targetGravity);
});
test('volume growth and water-only starting wort are supported',()=>{
  const r=calculateDme({...example,currentVolume:3,currentGravity:1.000,finalVolume:5,targetGravity:1.045});
  near(r.pounds,5);
});
test('yield changes the dose without applying mash efficiency',()=>{
  const r=calculateDme({...example,product:'custom',ppg:44});near(r.pounds,358.8/44);
  assert.ok(r.pounds>calculateDme(example).pounds);
});
test('blank, nondecimal, nonfinite, zero-volume and out-of-range inputs fail explicitly',()=>{
  for(const[key,value]of [['currentVolume',''],['finalVolume','0'],['currentVolume','Infinity'],['currentVolume','1e3'],['currentVolume','1,000'],['currentGravity','38'],['targetGravity','0.99'],['targetGravity','1.201'],['ppg','0'],['ppg','51'],['units','imperial'],['product','unknown']]) {
    assert.throws(()=>calculateDme({...example,[key]:value}),error=>error instanceof InputError && Object.hasOwn(error.errors,key));
  }
});
test('weight display carries rounded ounces into a whole pound',()=>{
  assert.deepEqual(poundsAndOunces(1.9999),{pounds:2,ounces:0});
});
test('notes distinguish a planned addition from recorded brew-day actuals',()=>{
  const note=notebookNote(calculateDme(example));
  assert.match(note,/planned, not an actual addition/);assert.match(note,/before transfer losses/);
  assert.match(note,/7\.97 lb/);assert.match(note,/Actual DME added: ___/);
  assert.match(notebookNote(calculateDme({...example,currentGravity:1.120})),/none needed/);
});
test('recorded gravity precision is retained rather than rounded to a different reading',()=>{
  const r=calculateDme({...example,currentGravity:'1.0385',targetGravity:'1.1065'});
  const note=notebookNote(r);
  assert.match(note,/SG 1\.0385/);assert.match(note,/SG 1\.1065/);
});
