import {LITERS_PER_GALLON, GRAMS_PER_OUNCE, MAX_ADDITIONS, planHops, notebookNote, weightText, formatNumber as fmt} from './ibu-core.mjs';

const $ = id => document.getElementById(id);
const form = $('ibu-form'), app = $('ibu-app');
const keys = ['units', 'targetIbu', 'preVolume', 'postVolume', 'og', 'bitterName', 'bitterAa', 'bitterMinutes', 'bitterForm', 'packSize'];
const el = (tag, text, className) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (className) n.className = className;
  return n;
};
let result = null, serial = 0, previousUnits = 'us';
const rows = () => [...$('fixed-rows').children];
const mode = () => form.querySelector('[name="mode"]:checked').value;
function addErrorSlot(input) {
  const error = el('span', '', 'ibu-field-error'); error.id = input.id + '-error';
  const described = input.getAttribute('aria-describedby') || '';
  input.setAttribute('aria-describedby', `${described} ${error.id}`.trim());
  input.closest('label').append(error);
}
keys.forEach(key => addErrorSlot($(key)));
function clearErrors() {
  $('ibu-errors').hidden = true; $('ibu-errors').replaceChildren();
  form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
  form.querySelectorAll('.ibu-field-error').forEach(n => n.textContent = '');
}
function stale() {
  if (result) $('ibu-status').textContent = 'Inputs changed. Calculate again for an updated hop plan.';
  result = null; $('ibu-result').hidden = true; app.classList.remove('has-result');
  $('ibu-note').value = ''; $('ibu-print-note').textContent = '';
}
function limits() {
  $('add-fixed').disabled = mode() !== 'finish' || rows().length >= MAX_ADDITIONS;
  rows().forEach((row, i) => {
    row.querySelector('h3').textContent = `Fixed addition ${i + 1}`;
    row.querySelector('button').setAttribute('aria-label', `Remove fixed addition ${i + 1}`);
  });
}
function syncMode() {
  const active = mode() === 'finish'; $('fixed-section').hidden = !active;
  $('fixed-section').querySelectorAll('input, select, button').forEach(n => n.disabled = !active);
  limits();
}
function updateLabels() {
  const metric = $('units').value === 'metric';
  form.querySelectorAll('[data-volume-unit]').forEach(n => n.textContent = metric ? '(L)' : '(US gal)');
  form.querySelectorAll('[data-weight-unit]').forEach(n => n.textContent = metric ? '(g)' : '(oz)');
  $('preVolume').placeholder = metric ? 'e.g. 24.61' : 'e.g. 6.5';
  $('postVolume').placeholder = metric ? 'e.g. 18.93' : 'e.g. 5';
}
function addRow(values = {}, focus = false) {
  if (rows().length >= MAX_ADDITIONS) return;
  const row = el('div', undefined, 'ibu-fixed-row'), index = serial++;
  const heading = el('div', undefined, 'ibu-fixed-heading'), title = el('h3');
  const remove = el('button', 'Remove', 'ibu-button'); remove.type = 'button';
  heading.append(title, remove); row.append(heading);
  const grid = el('div', undefined, 'ibu-grid');
  for (const [key, text, initial] of [['name', 'Hop name (optional)', ''], ['weight', 'Weight', ''], ['aa', 'Package AA %', ''], ['minutes', 'Minutes in boil', '15'], ['form', 'Hop form', 'pellet']]) {
    const id = `fixed-${index}-${key}`, label = el('label', text, 'ibu-field'); label.htmlFor = id;
    if (key === 'weight') { const unit = el('span'); unit.dataset.weightUnit = ''; label.append(' ', unit); }
    const input = el(key === 'form' ? 'select' : 'input'); input.id = id; input.dataset.key = key;
    if (key === 'form') {
      for (const [value, text] of [['pellet', 'Standard pellets'], ['whole', 'Whole cones']]) { const option = el('option', text); option.value = value; input.append(option); }
    } else {
      input.type = 'text';
      if (key === 'name') input.maxLength = 80;
      else input.inputMode = 'decimal';
    }
    input.value = String(values[key] ?? initial); label.append(input); grid.append(label); addErrorSlot(input);
  }
  row.append(grid); $('fixed-rows').append(row);
  remove.addEventListener('click', () => { stale(); clearErrors(); row.remove(); limits(); $('add-fixed').focus(); });
  updateLabels(); syncMode(); if (focus) row.querySelector('input').focus();
}
function rawInput() {
  return {...Object.fromEntries(keys.map(key => [key, $(key).value])), mode: mode(),
    fixed: rows().map(row => Object.fromEntries([...row.querySelectorAll('[data-key]')].map(input => [input.dataset.key, input.value])))};
}
function errorTarget(key) {
  if (key === 'fixed') return $('add-fixed');
  if (key === 'mode') return form.querySelector('[name="mode"]');
  if (key.startsWith('fixed.')) {
    const [, index, field] = key.split('.');
    return rows()[Number(index)].querySelector(`[data-key="${field}"]`);
  }
  return $(key);
}
function showErrors(errors) {
  const box = $('ibu-errors'); box.replaceChildren(el('strong', 'Check these inputs:'));
  const list = el('ul');
  for (const [key, message] of Object.entries(errors)) {
    const input = errorTarget(key), link = el('a', message), item = el('li');
    input.setAttribute('aria-invalid', 'true');
    const slot = $(input.id + '-error'); if (slot) slot.textContent = message;
    link.href = '#' + (input.id || 'ibu-form');
    link.addEventListener('click', event => { event.preventDefault(); input.focus(); });
    item.append(link); list.append(item);
  }
  box.append(list); box.hidden = false; errorTarget(Object.keys(errors)[0]).focus();
}
function render(r) {
  $('result-title').textContent = r.status === 'addition' ? `Weigh ${weightText(r.solved.grams, r.units)}` : 'No extra bittering hops needed';
  $('result-context').textContent = r.status === 'addition'
    ? `${r.solved.name} at ${fmt(r.solved.aa)}% AA, ${r.solved.minutes} minutes in the boil. Estimated total: ${fmt(r.totalIbu, 1)} IBU.`
    : r.status === 'met' ? 'Your fixed additions already meet the estimated target.' : `Your fixed additions are already about ${fmt(r.fixedIbu - r.targetIbu, 1)} IBU above the target. Adding more hops cannot lower bitterness.`;
  const warning = $('result-warning'); warning.hidden = r.status !== 'above' && r.solved.grams < 250;
  warning.textContent = r.status === 'above' ? 'This schedule exceeds your target. Reduce or revise the fixed additions before treating it as a target-matched recipe.' : 'This is a large calculated addition. Recheck the AA%, timing, volumes, and target before buying hops.';
  for (const [key, value] of Object.entries({target: r.targetIbu, fixed: r.fixedIbu, solved: r.solved.ibu, total: r.totalIbu})) $(`budget-${key}`).textContent = fmt(value, 1);
  $('schedule-body').replaceChildren();
  for (const [i, hop] of [r.solved, ...r.fixed].entries()) {
    const tr = el('tr'), name = el('td', hop.name);
    name.append(el('small', `${hop.form === 'pellet' ? 'Standard pellets' : 'Whole cones'} · ${i === 0 ? 'Calculated' : 'Fixed'}`)); tr.append(name);
    for (const text of [`${fmt(hop.aa)}%`, `${hop.minutes} min`, weightText(hop.grams, r.units), fmt(hop.ibu, 1)]) tr.append(el('td', text));
    $('schedule-body').append(tr);
  }
  const shopping = $('shopping-list'); shopping.replaceChildren();
  if (!r.shopping.length) shopping.append(el('p', 'No hops required by this plan.'));
  for (const hop of r.shopping) {
    const card = el('article'), title = el('p'); title.append(el('strong', hop.name));
    card.append(title, el('p', `Buy ${hop.packs} × ${weightText(r.packGrams, r.units)} pack${hop.packs === 1 ? '' : 's'}`),
      el('p', `${fmt(hop.aa)}% AA · ${hop.form === 'pellet' ? 'Standard pellets' : 'Whole cones'} · ${weightText(hop.buyGrams, r.units)} purchased; ${weightText(hop.grams, r.units)} used.`, 'ibu-help'));
    shopping.append(card);
  }
  const math = $('math-steps'); math.replaceChildren();
  const points = (r.og - 1) * 1000, midpoint = (r.preLiters + r.postLiters) / 2;
  for (const text of [
    `Volume basis: ${fmt(r.preLiters, 3)} L before boiling; ${fmt(r.postLiters, 3)} L after boiling, before transfer losses.`,
    `Estimate pre-boil SG from conserved extract: 1 + (${fmt(points, 3)} × ${fmt(r.postLiters, 3)} ÷ ${fmt(r.preLiters, 3)}) ÷ 1,000 = ${r.preGravity.toFixed(5)}.`,
    `Use the midpoint volume (${fmt(midpoint, 3)} L) to approximate boil SG: 1 + (${fmt(points, 3)} × ${fmt(r.postLiters, 3)} ÷ ${fmt(midpoint, 3)}) ÷ 1,000 = ${r.boilGravity.toFixed(5)}. All additions use this same approximate gravity.`,
    'U = 1.65 × 0.000125^(boil SG − 1) × (1 − exp(−0.04 × minutes)) ÷ 4.15 × hop-form factor. Standard pellets use 1.10; whole cones use 1.00.',
    `Utilization for the calculated addition: ${fmt(r.solved.utilization * 100, 3)}%.`,
    'IBU per fixed addition = grams × (AA% ÷ 100) × U × 1,000 ÷ post-boil liters.',
    `Remaining bitterness = max(0, ${fmt(r.targetIbu, 3)} − ${fmt(r.fixedIbu, 3)}) = ${fmt(r.remainingIbu, 3)} IBU.`,
    `Calculated grams = remaining IBU × post-boil liters ÷ [(AA% ÷ 100) × U × 1,000] = ${fmt(r.solved.grams, 4)} g.`,
    'Shopping rounds each matching hop group up to whole packages. There is no inventory deduction. Only names, AA%, and forms that match are pooled; unnamed rows remain separate.'
  ]) math.append(el('p', text));
  const note = notebookNote(r); $('ibu-note').value = note; $('ibu-print-note').textContent = note;
  $('ibu-result').hidden = false; app.classList.add('has-result'); $('ibu-status').textContent = 'Hop plan calculated. Review the dose and shopping list below.'; $('result-title').focus();
}

form.addEventListener('input', () => { stale(); clearErrors(); });
// Text fields already invalidate on input. A text-field change can fire during
// result focus after Enter submits the form; don't erase that newly made plan.
form.addEventListener('change', event => {
  if (event.target.matches('select, input[type="radio"]')) { stale(); clearErrors(); }
});
form.querySelectorAll('[name="mode"]').forEach(input => input.addEventListener('change', syncMode));
$('units').addEventListener('change', () => {
  const next = $('units').value;
  if (next !== previousUnits) {
    const toMetric = next === 'metric';
    const convert = (input, factor) => {
      const text = input.value.trim();
      if (text && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Number.isFinite(Number(text))) input.value = String(Number((Number(text) * factor).toFixed(6)));
    };
    ['preVolume', 'postVolume'].forEach(key => convert($(key), toMetric ? LITERS_PER_GALLON : 1 / LITERS_PER_GALLON));
    [$('packSize'), ...rows().map(row => row.querySelector('[data-key="weight"]'))].forEach(input => convert(input, toMetric ? GRAMS_PER_OUNCE : 1 / GRAMS_PER_OUNCE));
  }
  previousUnits = next; updateLabels();
});
$('add-fixed').addEventListener('click', () => { stale(); clearErrors(); addRow({}, true); });
form.addEventListener('submit', event => {
  event.preventDefault(); clearErrors(); stale();
  try { result = planHops(rawInput()); render(result); }
  catch (error) {
    if (!error.errors) throw error;
    $('ibu-status').textContent = ''; showErrors(error.errors);
  }
});
$('ibu-example').addEventListener('click', () => {
  stale(); clearErrors(); $('units').value = 'us'; previousUnits = 'us';
  for (const [key, value] of Object.entries({targetIbu: '22', preVolume: '6.5', postVolume: '5', og: '1.050', bitterName: 'Example bittering hop', bitterAa: '10', bitterMinutes: '60', bitterForm: 'pellet', packSize: '1'})) $(key).value = value;
  $('fixed-rows').replaceChildren(); addRow(mode() === 'finish' ? {name: 'Example aroma hop', weight: '0.5', aa: '5', minutes: '15'} : {});
  updateLabels(); syncMode(); form.requestSubmit();
  $('ibu-status').textContent = 'Example loaded and calculated. Replace these sample values with your recipe and package AA%.';
});
$('ibu-clear').addEventListener('click', () => {
  form.reset(); previousUnits = 'us'; stale(); clearErrors(); $('fixed-rows').replaceChildren(); addRow(); updateLabels(); syncMode();
  $('ibu-status').textContent = 'Form cleared.'; $('targetIbu').focus();
});
$('copy-ibu').addEventListener('click', async () => {
  if (!result) return;
  const copiedResult = result;
  try { await navigator.clipboard.writeText(notebookNote(copiedResult)); if (result === copiedResult) $('ibu-status').textContent = 'Plan copied. Paste it into your brew-day notes.'; }
  catch {
    if (result !== copiedResult) return;
    $('note-details').open = true; $('ibu-note').focus(); $('ibu-note').select(); $('ibu-status').textContent = 'Automatic copy is unavailable. Select and copy the note below.';
  }
});
$('print-ibu').addEventListener('click', () => { if (result) window.print(); });
addRow(); updateLabels(); syncMode(); $('ibu-workbench').hidden = false;
