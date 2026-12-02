export function fromForm(form){
  const field=id=>form.elements.namedItem(id);
  const vector=value=>value.trim()?value.trim().split(/[ ,]+/u).map(Number):[];
  return {shafts:field('shafts').valueAsNumber,ends:vector(field('ends').value),
    picks:field('picks').value.split(/\r?\n/u).map(line=>line.trim()==='-'?[]:vector(line)),colors:field('colors').value.trim().split(/\s+/u),
    warp:vector(field('warp').value),weft:vector(field('weft').value)};
}
export function fillForm(form,draft){
  for(const k of ['shafts','ends','warp','weft','colors'])form.elements.namedItem(k).value=[draft[k]].flat().join(' ');
  form.elements.namedItem('picks').value=draft.picks.map(p=>p.join(' ')||'-').join('\n');
}
