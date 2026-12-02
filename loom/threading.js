export function threading(values,shafts){
  if(!Array.isArray(values)||!values.length||values.length>48||values.some(n=>!Number.isInteger(n)||n<1||n>shafts))
    throw Error('每经需穿入一片有效综框，最多 48 经。');
  return [...values];
}
