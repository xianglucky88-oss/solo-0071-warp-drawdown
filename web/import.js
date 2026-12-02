import {parseDraft} from '../loom/draft.js';
export async function importDraft(file){
  if(!file||file.size>128000)throw Error('请选择 128 KB 以内的织稿 JSON。');
  return parseDraft(JSON.parse(await file.text()));
}
