export function shaftUsage(draft){
  const used=draft.ends.reduce((n,shaft)=>(n[shaft-1]++,n),Array(draft.shafts).fill(0));
  return used.map((ends,i)=>({shaft:i+1,ends,lifts:draft.picks.reduce((n,pick)=>n+Number(pick.includes(i+1)),0)}));
}
