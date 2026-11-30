export const US_GALLON_LITERS = 3.785411784;
export const POUNDS_TO_KG = 0.45359237;

// Approximate PPG derived from each manufacturer's 1.050 / 1.11 lb/gal
// usage table. These are planning yields, not batch-specific guarantees.
export const PRODUCTS = [
  {id:'generic', label:'Generic unhopped DME', ppg:45, note:'A planning estimate. Check the yield for the product you have.'},
  {id:'golden', label:'Briess Golden Light DME', ppg:45, note:'Light color and malty flavor.', source:'https://brewingwithbriess.com/wp-content/uploads/documents/Briess-PISB-CBW-Golden-Light-DME.pdf'},
  {id:'pilsen', label:'Briess Pilsen Light DME', ppg:45, note:'Very pale, with subtle malt character.', source:'https://brewingwithbriess.com/wp-content/uploads/documents/Briess-PISB-CBW-Pilsen-Light-DME.pdf'},
  {id:'amber', label:'Briess Sparkling Amber DME', ppg:45, note:'Amber color and caramel character.', source:'https://brewingwithbriess.com/wp-content/uploads/documents/Briess-PISB-CBW-Sparkling-Amber-DME.pdf'},
  {id:'dark', label:'Briess Traditional Dark DME', ppg:45, note:'Deep color and intense malt character.', source:'https://www.brewingwithbriess.com/wp-content/uploads/documents/Briess-PISB-CBW-Traditional-Dark-DME.pdf'},
  {id:'custom', label:'Custom DME yield', ppg:null, note:'Enter the gravity yield from your product information.'}
];

export class InputError extends Error {
  constructor(errors) { super('Check the highlighted fields.'); this.name='InputError'; this.errors=errors; }
}

export function calculateDme(raw) {
  const errors={};
  const units=raw.units;
  if(!['gal','l'].includes(units)) errors.units='Choose US gallons or liters.';
  const product=PRODUCTS.find(p=>p.id===raw.product);
  if(!product) errors.product='Choose a DME product or a custom yield.';
  function number(key,label,min,max) {
    const text=String(raw[key]??'').trim();
    const value=Number(text);
    if(!text || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || !Number.isFinite(value) || value<min || value>max) {
      errors[key]=`${label}: enter a number from ${min} to ${max}, using a decimal point.`;
    }
    return value;
  }
  const currentVolume=number('currentVolume','Measured volume',0.001,100000);
  const finalVolume=number('finalVolume','Final kettle volume',0.001,100000);
  const currentGravity=number('currentGravity','Measured gravity',1,1.2);
  const targetGravity=number('targetGravity','Target gravity',1,1.2);
  const ppg=number('ppg','DME yield',1,50);
  if(Object.keys(errors).length) throw new InputError(errors);
  const currentGallons=units==='l'?currentVolume/US_GALLON_LITERS:currentVolume;
  const finalGallons=units==='l'?finalVolume/US_GALLON_LITERS:finalVolume;
  const measuredPoints=(currentGravity-1)*1000;
  const targetPoints=(targetGravity-1)*1000;
  const available=currentGallons*measuredPoints;
  const required=finalGallons*targetPoints;
  const deficit=required-available;
  const pounds=Math.max(0,deficit)/ppg;
  // Tolerate arithmetic noise only; preserve genuinely above-target results.
  const status=Math.abs(deficit)<1e-8?'met':deficit<0?'above':'addition';
  return {units,product:product.id,productLabel:product.label,ppg,currentVolume,finalVolume,currentGravity,targetGravity,
    currentGallons,finalGallons,measuredPoints,targetPoints,available,required,deficit,pounds,
    kilograms:pounds*POUNDS_TO_KG,projectedGravity:1+available/finalGallons/1000,status};
}

export function poundsAndOunces(pounds) {
  const tenths=Math.round(pounds*16*10);
  return {pounds:Math.floor(tenths/160),ounces:(tenths%160)/10};
}

const n=(value,digits=2)=>Number(value.toFixed(digits)).toString();
export const formatGravity=value=>value.toLocaleString('en-US',{useGrouping:false,minimumFractionDigits:3,maximumFractionDigits:5});
export function notebookNote(r) {
  const units=r.units==='gal'?'US gal':'L';
  const amount=r.units==='gal'?`${r.pounds.toFixed(2)} lb (${r.kilograms.toFixed(2)} kg)`:`${r.kilograms.toFixed(2)} kg (${r.pounds.toFixed(2)} lb)`;
  return [
    'DME addition estimate — planned, not an actual addition',
    `Measured unfermented wort: ${n(r.currentVolume,3)} ${units} at SG ${formatGravity(r.currentGravity)}.`,
    `Planned final kettle wort: ${n(r.finalVolume,3)} ${units} at SG ${formatGravity(r.targetGravity)} (before transfer losses).`,
    'Volumes are cooled equivalents; gravity is from a cooled/corrected sample.',
    `Extract: ${r.productLabel}; yield ${n(r.ppg)} PPG.`,
    r.status==='addition'?`Calculated DME: approximately ${amount}.`:`Calculated DME: none needed. Projected SG without DME at the planned volume: ${formatGravity(r.projectedGravity)}.`,
    'Final kettle volume includes dissolved DME and any slurry/top-up water.',
    'Actual DME added: ___   Addition timing: ___',
    'Actual final kettle volume / OG: ___',
    'Recheck hop utilization if changing extract timing or boil gravity.'
  ].join('\n');
}
