export function repeatGrid(base,across,down,back){
  const height=base.length, width=base[0].length;
  return Array.from({length:height*down},(_,y)=>Array.from({length:width*across},(_,x)=>{
    const col=back ? width-1-x%width : x%width;
    const warp=base[y%height][col];
    return {warp:back?!warp:warp,col,row:y%height};
  }));
}
