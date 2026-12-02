export function palette(raw){
  if(!Array.isArray(raw)||raw.length<1||raw.length>16||raw.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c)))
    throw Error('纱色需要 1–16 个六位十六进制色值。');
  return raw.map(c=>c.toLowerCase());
}
