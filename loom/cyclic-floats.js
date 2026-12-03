import {cyclicRuns} from './cyclic-runs.js';
// 在完整组织循环上扫描经纬浮长。网格按循环理解：首尾纬、首尾经相邻，
// 跨循环末端的连续浮段必须被抓到，不能只看单纬行或单经列的线性片段。
// 经浮=同一经线连续提起（true），纬浮=同一纬连续不提（false）。
// 门槛 max 为允许上限，长度严格超过 max 才记为超限。
export function cyclicFloats(grid,max){
  const height=grid.length,width=grid[0].length,out=[];
  for(let x=0;x<width;x++){
    const column=Array.from({length:height},(_,y)=>grid[y][x]);
    for(const span of cyclicRuns(column,true))
      if(span.length>max)out.push({axis:'warp',end:x+1,pick:span.start+1,length:span.length,max});
  }
  for(let y=0;y<height;y++){
    for(const span of cyclicRuns(grid[y],false))
      if(span.length>max)out.push({axis:'weft',end:span.start+1,pick:y+1,length:span.length,max});
  }
  return out;
}
