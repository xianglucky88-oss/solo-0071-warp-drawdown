export function interlace(draft){
  return draft.picks.map(pick=>{
    const raised=new Set(pick);
    return draft.ends.map(shaft=>raised.has(shaft));
  });
}
