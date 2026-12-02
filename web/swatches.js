export function showSwatches(node,colors){
  node.replaceChildren(...colors.map((color,index)=>{
    const swatch=document.createElement('span');swatch.style.setProperty('--yarn',color);swatch.textContent=index;return swatch;
  }));
}
