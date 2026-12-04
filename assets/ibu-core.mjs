export const LITERS_PER_GALLON = 3.785411784;
export const GRAMS_PER_OUNCE = 28.349523125;
export const MAX_ADDITIONS = 8;
export const FORM_FACTOR = Object.freeze({pellet: 1.1, whole: 1});
export class InputError extends Error {
  constructor(errors) { super('Check the highlighted fields.'); this.errors = errors; }
}

// Tinseth's empirical boil model; the pellet factor is a separate convention.
export function tinsethUtilization(gravity, minutes, form) {
  return 1.65 * 0.000125 ** (gravity - 1) * -Math.expm1(-0.04 * minutes) / 4.15 * FORM_FACTOR[form];
}
export const ibuFromGrams = (grams, aa, utilization, liters) => grams * (aa / 100) * utilization * 1000 / liters;
export const gramsForIbu = (ibu, aa, utilization, liters) => ibu * liters / ((aa / 100) * utilization * 1000);
export const formatNumber = (n, digits = 2) => Number(n.toFixed(digits)).toLocaleString('en-US', {maximumFractionDigits: digits});
export function weightText(grams, units) {
  const g = grams > 0 && grams < 0.05 ? '<0.1' : formatNumber(grams, 1);
  const oz = grams / GRAMS_PER_OUNCE;
  const o = oz > 0 && oz < 0.005 ? '<0.01' : formatNumber(oz);
  return units === 'metric' ? `${g} g (${o} oz)` : `${o} oz (${g} g)`;
}

export function planHops(raw) {
  const errors = {};
  function number(value, key, label, min, max) {
    const text = String(value ?? '').trim(), n = Number(text);
    if (!text || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) || !Number.isFinite(n) || n < min || n > max) {
      errors[key] = `${label}: enter a number from ${min} to ${max}, using a decimal point.`;
    }
    return n;
  }
  function name(value, key, fallback) {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim();
    if (text.length > 80) errors[key] = 'Keep the hop name to 80 characters or fewer.';
    return text || fallback;
  }
  function form(value, key) {
    if (!Object.hasOwn(FORM_FACTOR, value)) errors[key] = 'Choose standard pellets or whole cones.';
    return value;
  }
  const {units, mode} = raw;
  if (!['us', 'metric'].includes(units)) errors.units = 'Choose US or metric units.';
  if (!['single', 'finish'].includes(mode)) errors.mode = 'Choose a planning mode.';
  const preVolume = number(raw.preVolume, 'preVolume', 'Pre-boil volume', 0.01, 10000);
  const postVolume = number(raw.postVolume, 'postVolume', 'Post-boil volume', 0.01, 10000);
  if (preVolume < postVolume) errors.preVolume = 'Pre-boil volume must be at least the post-boil volume. Top-up or diluted boils are outside this version.';
  const og = number(raw.og, 'og', 'Target OG', 1, 1.2);
  const targetIbu = number(raw.targetIbu, 'targetIbu', 'Target IBU', 0, 150);
  const packSize = number(raw.packSize, 'packSize', 'Package size', 0.01, 10000);
  const solved = {
    name: name(raw.bitterName, 'bitterName', 'Bittering hops (unnamed)'),
    aa: number(raw.bitterAa, 'bitterAa', 'Bittering hop AA %', 0.1, 30),
    minutes: number(raw.bitterMinutes, 'bitterMinutes', 'Bittering boil minutes', 1, 180),
    form: form(raw.bitterForm, 'bitterForm'),
    named: Boolean(String(raw.bitterName ?? '').trim())
  };
  const fixed = [];
  if (mode === 'finish') {
    if (!Array.isArray(raw.fixed) || raw.fixed.length < 1 || raw.fixed.length > MAX_ADDITIONS) {
      errors.fixed = `Add between 1 and ${MAX_ADDITIONS} fixed boil additions.`;
    } else {
      raw.fixed.forEach((row, i) => {
        row = row ?? {};
        const key = field => `fixed.${i}.${field}`;
        fixed.push({
          name: name(row.name, key('name'), `Other addition ${i + 1} (unnamed)`),
          named: Boolean(String(row.name ?? '').trim()),
          grams: number(row.weight, key('weight'), `Addition ${i + 1} weight`, 0, units === 'metric' ? 10000 : 350) * (units === 'metric' ? 1 : GRAMS_PER_OUNCE),
          aa: number(row.aa, key('aa'), `Addition ${i + 1} AA %`, 0.1, 30),
          minutes: number(row.minutes, key('minutes'), `Addition ${i + 1} boil minutes`, 1, 180),
          form: form(row.form, key('form'))
        });
      });
    }
  }
  if (Object.keys(errors).length) throw new InputError(errors);
  const volumeFactor = units === 'us' ? LITERS_PER_GALLON : 1;
  const postLiters = postVolume * volumeFactor, preLiters = preVolume * volumeFactor;
  // Constant extract and linear volume loss: gravity at the midpoint volume.
  // This is an approximation, not a time-integrated or per-addition gravity model.
  const boilGravity = 1 + (og - 1) * postLiters / ((preLiters + postLiters) / 2);
  const preGravity = 1 + (og - 1) * postLiters / preLiters;
  for (const row of fixed) {
    row.utilization = tinsethUtilization(boilGravity, row.minutes, row.form);
    row.ibu = ibuFromGrams(row.grams, row.aa, row.utilization, postLiters);
  }
  const fixedIbu = fixed.reduce((sum, row) => sum + row.ibu, 0);
  const gap = targetIbu - fixedIbu;
  const status = Math.abs(gap) < 1e-9 ? 'met' : gap < 0 ? 'above' : 'addition';
  const remainingIbu = status === 'addition' ? gap : 0;
  solved.utilization = tinsethUtilization(boilGravity, solved.minutes, solved.form);
  solved.grams = gramsForIbu(remainingIbu, solved.aa, solved.utilization, postLiters);
  solved.ibu = ibuFromGrams(solved.grams, solved.aa, solved.utilization, postLiters);
  const totalIbu = fixedIbu + solved.ibu;
  const packGrams = packSize * (units === 'us' ? GRAMS_PER_OUNCE : 1);
  const shopping = [];
  for (const [i, row] of [solved, ...fixed].entries()) {
    if (row.grams === 0) continue;
    // Only pool explicitly named hops with the same AA and form. Unnamed rows
    // are kept separate so different varieties are never silently combined.
    const key = row.named ? `${row.name.toLowerCase()}|${row.aa}|${row.form}` : `unnamed-${i}`;
    let group = shopping.find(item => item.key === key);
    if (!group) { group = {key, name: row.name, aa: row.aa, form: row.form, grams: 0}; shopping.push(group); }
    group.grams += row.grams;
  }
  for (const row of shopping) {
    row.packs = Math.max(1, Math.ceil(row.grams / packGrams - 1e-10));
    row.buyGrams = row.packs * packGrams;
  }
  return {units, mode, preVolume, postVolume, preLiters, postLiters, og, targetIbu, packSize, packGrams,
    boilGravity, preGravity, solved, fixed, fixedIbu, remainingIbu, totalIbu, status, shopping};
}

export function notebookNote(r) {
  const vol = r.units === 'us' ? 'US gal' : 'L';
  return [
    'Target IBU hop plan — estimated, not measured bitterness',
    'From lowcase Brewing / BevOps',
    `Mode: ${r.mode === 'finish' ? 'Finish my bittering addition' : 'Plan one addition'}. Target: ${formatNumber(r.targetIbu)} IBU.`,
    `Volumes: ${formatNumber(r.preVolume, 6)} ${vol} pre-boil; ${formatNumber(r.postVolume, 6)} ${vol} post-boil, cooled equivalents before transfer losses.`,
    `Target OG: ${r.og.toFixed(4)}. Estimated pre-boil SG: ${r.preGravity.toFixed(4)}; midpoint-volume boil SG: ${r.boilGravity.toFixed(4)}.`,
    'Model: Tinseth; standard pellets ×1.10, whole cones ×1.00. All extract present from the start; no top-up water or late extract.',
    `Fixed additions: ${formatNumber(r.fixedIbu)} IBU. Remaining target: ${formatNumber(r.remainingIbu)} IBU.`,
    `Calculated addition: ${r.solved.name}; ${r.solved.aa}% AA; ${r.solved.form}; ${r.solved.minutes} min in boil; ${weightText(r.solved.grams, r.units)}; approximately ${formatNumber(r.solved.ibu)} IBU.`,
    ...r.fixed.map(row => `Fixed: ${row.name}; ${row.aa}% AA; ${row.form}; ${row.minutes} min in boil; ${weightText(row.grams, r.units)}; approximately ${formatNumber(row.ibu)} IBU.`),
    `Estimated total: ${formatNumber(r.totalIbu)} IBU.${r.status === 'above' ? ' Fixed additions exceed the target; reduce or revise them to reach it.' : ''}`,
    `Shopping (no inventory assumed; ${weightText(r.packGrams, r.units)} per pack):`,
    ...(r.shopping.length ? r.shopping.map(row => `${row.name}, ${row.aa}% AA, ${row.form}: ${row.packs} pack(s), ${weightText(row.buyGrams, r.units)} to buy; ${weightText(row.grams, r.units)} to weigh in total.`) : ['No hops required by this plan.']),
    'Use the calculated dose, not the rounded shopping amount. Confirm the actual package AA% and recalculate before brewing.',
    'Boil additions only. No whirlpool, flameout, dry-hop, altitude, or chilling-time model. Calculated IBU does not guarantee measured or perceived bitterness.',
    'Actual hops / AA% / amounts / timing: ___'
  ].join('\n');
}
