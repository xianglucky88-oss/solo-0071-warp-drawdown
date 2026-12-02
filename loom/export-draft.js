export function exportDraft(result){
  return JSON.stringify(result.draft,null,2)+'\n';
}
