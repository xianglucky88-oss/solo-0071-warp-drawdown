import {cellSvg} from './cell-svg.js';
import {floatSvg} from './float-svg.js';
export function renderSvg(result,markers=true){
  const size=10,w=result.grid[0].length*size,h=result.grid.length*size;
  const cells=result.grid.flatMap((row,y)=>row.map((cell,x)=>cellSvg(result.draft,cell,x,y,size)));
  if(markers)cells.push(...result.floats.map(span=>floatSvg(span,size)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${cells.join('')}</svg>`;
}
