import {runs} from './runs.js';
export function weftFloats(grid,max){
  return grid.flatMap((row,y)=>runs(row.map(cell=>cell.warp),false).filter(span=>span.length>max)
    .map(span=>({axis:'weft',x:span.start,y,length:span.length})));
}
