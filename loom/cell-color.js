import {yarnAt} from './yarns.js';
export function cellColor(draft,cell){
  const index=cell.warp?yarnAt(draft.warp,cell.col):yarnAt(draft.weft,cell.row);
  return draft.colors[index];
}
