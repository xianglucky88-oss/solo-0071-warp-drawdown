import {cellColor} from './cell-color.js';
export function cellSvg(draft,cell,x,y,size){
  const px=x*size, py=y*size;
  const shade=cell.warp?`M${px+size*.77} ${py}v${size}`:`M${px} ${py+size*.77}h${size}`;
  return `<rect x="${px}" y="${py}" width="${size}" height="${size}" fill="${cellColor(draft,cell)}"/><path d="${shade}" stroke="#000" opacity=".2"/>`;
}
