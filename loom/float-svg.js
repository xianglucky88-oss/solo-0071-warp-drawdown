export function floatSvg(span,size){
  const warp=span.axis==='warp';
  return `<rect x="${span.x*size+1}" y="${span.y*size+1}" width="${size*(warp?1:span.length)-2}" height="${size*(warp?span.length:1)-2}" fill="none" stroke="#ff6d42" stroke-width="1.3"/>`;
}
