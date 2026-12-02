import {runs} from './runs.js';
export function warpFloats(grid,max){
  const out=[];
  for(let x=0;x<grid[0].length;x++) for(const span of runs(grid.map(row=>row[x].warp),true))
    if(span.length>max)out.push({axis:'warp',x,y:span.start,length:span.length});
  return out;
}
