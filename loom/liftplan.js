export function liftplan(picks,shafts){
  if(!Array.isArray(picks)||!picks.length||picks.length>48) throw Error('需要 1–48 条纬线的提综记录。');
  return picks.map(pick=>{
    if(!Array.isArray(pick)||pick.some(n=>!Number.isInteger(n)||n<1||n>shafts)||new Set(pick).size!==pick.length)
      throw Error('一纬内每片有效综框最多提起一次。');
    return [...pick].sort((a,b)=>a-b);
  });
}
