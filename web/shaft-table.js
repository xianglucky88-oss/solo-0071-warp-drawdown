export function showShafts(node,result){
  node.replaceChildren(...result.usage.map(({shaft,ends,lifts})=>{
    const row=document.createElement('tr');
    for(const value of [shaft,ends,lifts]) row.insertCell().textContent=value;
    return row;
  }));
}
