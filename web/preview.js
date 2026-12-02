import {renderSvg} from '../loom/export-svg.js';
export function preview(container,result){container.innerHTML=renderSvg(result);}
export function previewPosition(container,event,result){
  const bounds=container.firstElementChild.getBoundingClientRect();
  return {x:Math.floor((event.clientX-bounds.left)/bounds.width*result.grid[0].length),
    y:Math.floor((event.clientY-bounds.top)/bounds.height*result.grid.length)};
}
