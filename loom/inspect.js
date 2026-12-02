import {cellColor} from './cell-color.js';
export function inspect(result,x,y){
  const cell=result.grid[y]?.[x];
  if(!cell)return null;
  return {...cell,shaft:result.draft.ends[cell.col],lifts:result.draft.picks[cell.row],color:cellColor(result.draft,cell)};
}
