// Lookup behaviour for the curated answers. The data is content/knowledge.json (see scripts/knowledge-source.mjs);
// dist/assistant-knowledge.js is generated from it and calls this factory, so importers keep one module.
import {assistantLimits} from './assistant-limits.js';

export const normalizeAssistantPhrase=value=>String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

// An authored answer names its lead projects in order. sourceTag adds every other project carrying that tag,
// so a newly tagged project joins the answer without the answer being edited.
export function curatedSourceIds(answer,documents){
 const listed=[...new Set(answer.sourceIds)];
 if(!answer.sourceTag)return listed;
 const tagged=documents.filter(document=>document.type==='portfolio-item'&&document.tags?.includes(answer.sourceTag)&&!listed.includes(document.id)).map(document=>document.id);
 // The cap applies to what the tag adds; sources the author listed are never dropped.
 return [...listed,...tagged.slice(0,Math.max(0,assistantLimits.authoredSourceCount-listed.length))];
}

export function createKnowledgeLookup(knowledge){
 const findCuratedAnswer=question=>{
  const normalized=normalizeAssistantPhrase(question);
  return knowledge.answers.find(answer=>answer.phrases.some(phrase=>normalizeAssistantPhrase(phrase)===normalized))||null;
 };
 const suggestionsFor=(sourceIds=[])=>{
  const featured=sourceIds.includes('tracr')?['What changed at Tracr?','What did Prem do there?']:sourceIds.includes('home')?['What has Prem worked on?','What is Prem focused on now?']:knowledge.suggestedQuestions;
  return featured.slice(0,3);
 };
 return {findCuratedAnswer,suggestionsFor};
}
