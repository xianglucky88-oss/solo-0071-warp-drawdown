export function readView(node){
  const field=id=>node.elements.namedItem(id);
  return {across:Number(field('across').value),down:Number(field('down').value),back:field('back').checked,limit:field('limit').valueAsNumber};
}
