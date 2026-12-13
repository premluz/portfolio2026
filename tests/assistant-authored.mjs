import assert from 'node:assert/strict';
import {authoredAssistantAnswer,requestAssistant} from '../dist/assistant-client.js';
import {assistantKnowledge,findCuratedAnswer} from '../dist/assistant-knowledge.js';
import {curatedSourceIds} from '../dist/assistant-knowledge-lookup.js';
import {assistantLimits} from '../dist/assistant-limits.js';
import {content} from '../dist/content/local.js';

// Every authored answer resolves locally with its sources, and every chip it offers leads somewhere authored.
const modelOnly=new Set(['Can I paste a job description?','What is Prem focused on now?','What did Prem build with Porter?','What changed at Tracr?']);
for(const entry of assistantKnowledge.answers){
 for(const phrase of entry.phrases){
  const answer=authoredAssistantAnswer(phrase,content);
  assert.equal(answer?.text,entry.text,`${entry.id}: "${phrase}" resolves to its authored text`);
  assert.equal(answer.responseMode,'authored');
  assert.deepEqual(answer.sources.map(source=>source.documentId),curatedSourceIds(entry,content.list()),`${entry.id} cites its listed sources, then its tagged projects`);
  assert.deepEqual(answer.suggestions,entry.followUps.slice(0,3));
 }
 for(const followUp of entry.followUps)assert(findCuratedAnswer(followUp)||modelOnly.has(followUp),`${entry.id} offers "${followUp}", which has no authored answer`);
}
for(const opener of assistantKnowledge.suggestedQuestions)assert(authoredAssistantAnswer(opener,content),`Opening chip "${opener}" is authored`);
assert(authoredAssistantAnswer('  what b2b experience does PREM have ',content),'Case, spacing and punctuation do not matter');
assert.equal(authoredAssistantAnswer('What B2B experience does Prem have in fintech?',content),null,'Anything else goes to the model');

// A tag adds projects after the listed ones: order kept, no repeats, projects only, capped.
const documents=[{id:'a',type:'portfolio-item',tags:['x']},{id:'b',type:'portfolio-item',tags:['x','y']},{id:'page',type:'page',tags:['x']},...['c','d','e','f'].map(id=>({id,type:'portfolio-item',tags:['x']})),{id:'untagged',type:'portfolio-item'}];
assert.deepEqual(curatedSourceIds({sourceIds:['b','z']},documents),['b','z'],'No tag: the listed sources only');
assert.deepEqual(curatedSourceIds({sourceIds:['b'],sourceTag:'y'},documents),['b'],'A project already listed is not repeated');
assert.deepEqual(curatedSourceIds({sourceIds:['z','b'],sourceTag:'x'},documents),['z','b','a','c','d'],'Listed sources lead, tagged projects follow, pages are skipped');
assert.equal(assistantLimits.authoredSourceCount,5);
assert.deepEqual(curatedSourceIds({sourceIds:['a','b','c','d','e','f'],sourceTag:'x'},documents),['a','b','c','d','e','f'],'Listed sources beyond the cap are kept; the cap only limits what a tag adds');
const designSystems=authoredAssistantAnswer('What about design systems?',content).sources.map(source=>source.documentId);
assert.deepEqual(designSystems.slice(0,3),['tracr','merlin','bastion']);assert(designSystems.includes('gala-defi'),'A tagged project joins without being listed');

// The transport itself is unchanged: a question sent to the API still reaches it.
let calls=0;
const fetcher=async()=>{calls++;return new Response(JSON.stringify({text:'Synthesised.',documentIds:['home']}),{status:200});};
const sent=await requestAssistant('Who is Prem?',[],{store:content,sessionId:'authored-test',fetcher});
assert.equal(calls,1);assert.equal(sent.responseMode,'model');
console.log('Authored answers passed: every phrase resolves locally with sources and chips, openers are authored, tagged projects join in order, near-misses go to the model, transport unchanged.');
