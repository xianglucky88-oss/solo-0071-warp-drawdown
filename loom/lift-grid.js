// 穿综稿与逐纬提综对应的提综布尔网格：行=纬（pick），列=经（end），true=该经在该纬提起。
export function liftGrid(draft){
  return draft.picks.map(pick=>{
    const raised=new Set(pick);
    return draft.ends.map(shaft=>raised.has(shaft));
  });
}

// 把最终布尔网格还原成逐纬提综（按综框号升序、去重）。
export function gridToPicks(grid,draft){
  return grid.map(row=>{
    const shafts=new Set();
    row.forEach((up,x)=>{if(up)shafts.add(draft.ends[x]);});
    return [...shafts].sort((a,b)=>a-b);
  });
}
