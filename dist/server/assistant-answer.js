import {assistantKnowledge,findCuratedAnswer} from './assistant-knowledge.js';
import {curatedSourceIds} from './assistant-knowledge-lookup.js';
const normalize=value=>String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const words=value=>normalize(value).split(' ').filter(Boolean);
const stop=new Set('a an and are at about can could did do does for from have has he her his how i in is it me my of on or our please prem project projects show some tell the their there these this to us was were what which who with work you your design product products shipped launched live lab role roles result results outcome outcomes impact impacts approach process challenge metric metrics'.split(' '));
const synonyms={iot:['iot','connectivity','connected','sim','telco'],blockchain:['blockchain','web3','defi','traceability'],ai:['ai','agentic','artificial intelligence'],publishing:['publishing','publisher','playstation'],planner:['planner','rios']};
const haystack=(...fields)=>' '+normalize(fields.flat(Infinity).filter(Boolean).join(' '))+' ';
const contains=(text,term)=>text.includes(' '+term+' ');
const expand=word=>synonyms[word]||[word];
const fallback='I couldn’t find a supported answer. Try something else.';
const cited=(store,text,ids)=>store.resolveAnswer({type:'text',text,citations:ids.map(documentId=>({documentId}))});
const sentence=value=>String(value||'').trim().replace(/[.!?]+$/,'');
const firstSentence=value=>{const text=String(value||'').trim(),match=text.match(/^.*?[.!?](?=\s|$)/);return sentence(match?match[0]:text);};
const MAX_PROJECTS_LISTED=4;

// Personal questions are answered from the About page and the sections built for it, not from case studies.
const PROFILE_INTENT=/\b(personal\w*|interests?|hobb\w+|outside (of )?work|free time|passions?|roots|where .* from|philosophy|values|humou?r|fun fact|unusual|quirky|about yourself)\b/;
const ABOUT_SECTIONS=new Set(['about-traits','about-unusual']);
// Each group is one topic of the About page; any word in it asks for that topic.
const PROFILE_TOPICS=[['interest','hobby','hobbies','passion','fun','free time','enjoy'],['roots','origin','born','poland','london','where','grew'],['philosophy','value','principle','believe'],['humour','humor','funny','joke','laugh'],['unusual','quirky','fasting','pilgrimage','hypnotherapy']];
const singular=word=>word.replace(/ies$/,'y').replace(/s$/,'');
const profileTerms=token=>PROFILE_TOPICS.find(group=>group.includes(token)||group.includes(singular(token)))||[singular(token)];
function profileEntries(store){
 const documents=[store.get('about'),...[...ABOUT_SECTIONS].map(id=>store.get(id))].filter(Boolean);
 return documents.flatMap(document=>(document.blocks||[]).flatMap(block=>[block,...(block.items||[])].map(part=>({
  documentId:ABOUT_SECTIONS.has(document.id)?'about':document.id,
  title:String(part.title||part.label||'').trim(),
  lines:[...(part.paragraphs||[]),part.text,part.description].filter(line=>typeof line==='string'&&line.trim()),
 })))).filter(entry=>entry.lines.length&&entry.title);
}
// Without an explicit personal question, a section must match by its title: body words alone are too loose.
const TITLE_MATCH_SCORE=9;
export function profileAnswer(store,tokens,{minimumScore=1}={}){
 const wanted=tokens.filter(token=>!['personally','personal','prem','yourself'].includes(token));
 const scored=profileEntries(store).map(entry=>{
  const title=haystack(entry.title),body=haystack(entry.lines);
  const score=wanted.reduce((sum,token)=>sum+Math.max(0,...profileTerms(token).map(term=>title.includes(' '+term)?9:body.includes(' '+term)?2:0)),0);
  return {entry,score};
 }).filter(item=>item.score>=minimumScore).sort((a,b)=>b.score-a.score);
 if(!scored.length)return null;
 const best=scored.filter(item=>item.score===scored[0].score).slice(0,2).map(item=>item.entry);
 return cited(store,best.map(entry=>`${entry.title}: ${entry.lines.map(sentence).join('. ')}.`).join('\n\n'),[...new Set(best.map(entry=>entry.documentId))]);
}

// A project in one or two sentences: its headline, then what it is. Deeper asks add how it started.
const projectLabel=d=>String(d.client||'').split(' • ')[0]||d.name||d.title;
export function describeProject(d,{deep=false}={}){
 const parts=[sentence(d.title),firstSentence(d.context),deep?firstSentence(d.intro):''].filter(Boolean);
 return `${projectLabel(d)} — ${[...new Set(parts)].join('. ')}.`;
}
const describeAll=(projects,options)=>projects.map(project=>describeProject(project,options)).join('\n\n');

// A follow-up ("describe each", "tell me more", "the second one") points at what the previous answer showed.
const STRONG_FOLLOW_UP=/\b(each|every one|them|those|these|both|the (first|second|third|fourth|last) one|(first|second|third|fourth|last) (one|project)|tell me more|more (about|on|detail)|elaborate|expand)\b/;
const WEAK_FOLLOW_UP=/\b(it|that|this|describe|explain|why|how)\b/;
const ORDINALS={first:0,second:1,third:2,fourth:3};
export function previousProjectIds(history=[],store){
 const last=[...history].reverse().find(item=>item?.role==='assistant'&&Array.isArray(item.documentIds));
 return (last?.documentIds||[]).filter(id=>typeof id==='string'&&store.getCard?.(id));
}
function followUpProjects(query,ids,store){
 const projects=ids.map(id=>store.get(id)).filter(Boolean);
 const ordinal=query.match(/\b(first|second|third|fourth|last)\b/)?.[1];
 if(ordinal==='last')return projects.slice(-1);
 if(ordinal in ORDINALS)return projects.slice(ORDINALS[ordinal],ORDINALS[ordinal]+1);
 return projects;
}
export const knowledgeById=new Map(assistantKnowledge.facts.map(fact=>[fact.id,fact]));
export function resolvedAnswer(store,text,documentIds=[],knowledgeSourceIds=[],suggestions=[]){
 const ids=[...new Set(documentIds)].filter(id=>store.get(id));
 const cards=ids.filter(id=>store.getCard(id));
 const base=store.resolveAnswer(cards.length?{type:'mixed',text,documentIds:cards,citations:ids.map(documentId=>({documentId}))}:{type:'text',text,citations:ids.map(documentId=>({documentId}))});
 const sources=[...base.sources,...knowledgeSourceIds.map(id=>knowledgeById.get(id)).filter(Boolean).map(({id,title,route})=>({documentId:id,title,route}))];
 return {...base,sources,suggestions:suggestions.slice(0,3)};
}

/** Each response is assembled from published fields and resolved against canonical IDs. */
export function answerPublishedQuestion(question,{store,history=[]}={}){
 if(typeof question!=='string'||question.length>240)throw new RangeError('Questions must be text of at most 240 characters.');
 const curated=findCuratedAnswer(question);if(curated)return resolvedAnswer(store,curated.text,curatedSourceIds(curated,store.list()),[],curated.followUps);
 const query=normalize(question),tokens=[...new Set(words(query).filter(word=>!stop.has(word)))];
 if(!query)return cited(store,'Ask me about Prem’s work, roles, or results.',[]);
 const portfolio=store.list({type:'portfolio-item'});
 const has=(re)=>re.test(query);
 const type=has(/\b(roles?|responsibilit\w*|contribut\w*|what did|involvement)\b/)?'role':has(/\b(impacts?|results?|outcomes?|metrics?|improv\w*|achiev\w*|chang\w*|nps)\b/)?'result':has(/\b(approach|process|problem|challenge|key work|how did)\b/)?'approach':'overview';
 const kind=has(/\blab\b/)?'lab':has(/\b(shipped|launched|live)\b/)?'shipped':null;
 const deep=has(/\b(describe|each|explain|elaborate|details?|more)\b/);
 const previousIds=previousProjectIds(history,store);
 if(has(/\b(contact|email|reach|hire|talk to)\b/)){
  const d=store.get('contact');return d?store.resolveAnswer({type:'mixed',text:d.summary||d.title,documentIds:['contact'],citations:[{documentId:'contact'}]}):cited(store,fallback,[]);
 }
 if(has(/\b(who is prem|about prem|background|bio|introduction)\b/)){
  const d=store.get('home');return d?cited(store,d.summary,['home']):cited(store,fallback,[]);
 }
 const profileFirst=PROFILE_INTENT.test(query)?profileAnswer(store,tokens):null;
 if(profileFirst)return profileFirst;
 const named=portfolio.filter(d=>[d.name,d.title,...(d.aliases||[])].some(value=>{const alias=normalize(value);return alias.length>2&&(' '+query+' ').includes(' '+alias+' ');}));
 if(!named.length&&!kind&&has(/\b(years? of experience|how long|current focus|what is your focus)\b/)){
  const d=store.get('home');return d?cited(store,d.summary,['home']):cited(store,fallback,[]);
 }
 if(!named.length&&!kind&&has(/\b(clients?|companies|worked with)\b/)){
  return store.resolveAnswer({type:'mixed',text:'Published work from Prem’s portfolio:',documentIds:portfolio.map(d=>d.id),citations:portfolio.map(d=>({documentId:d.id}))});
 }
 const candidates=(kind?portfolio.filter(d=>d.kind===kind):portfolio).map(d=>{
  const title=haystack(d.name,d.title,d.pageTitle,d.aliases),topics=haystack(d.category,d.domains,d.capabilities,d.tags),body=haystack(d.summary,d.intro,d.context,d.challenge,d.role,d.highlights,d.keyWork,d.impact,d.blocks?.map(b=>[b.title,b.paragraphs]));
  const matched=tokens.filter(token=>expand(token).some(term=>contains(title,term)||contains(topics,term)||contains(body,term)));
  const score=matched.reduce((sum,token)=>sum+Math.max(...expand(token).map(term=>contains(title,term)?9:contains(topics,term)?5:contains(body,term)?2:0)),0);
  return {d,score,matched:matched.length};
 }).filter(({d,score})=>named.length?named.includes(d):tokens.length?score>=Math.max(2,tokens.length*1.5):Boolean(kind)).sort((a,b)=>b.score-a.score||a.d.title.localeCompare(b.d.title));

 const followUp=!named.length&&previousIds.length&&(STRONG_FOLLOW_UP.test(query)||!candidates.length&&WEAK_FOLLOW_UP.test(query));
 if(followUp){
  const projects=followUpProjects(query,previousIds,store);
  if(projects.length===1&&type!=='overview')return answerForProject(store,projects[0],type);
  if(projects.length)return answerProjects(store,projects,{deep:true,lead:projects.length>1?'Here is each one in a little more detail:':''});
 }
 const listIntent=has(/\b(show|find|list|examples|portfolio|case studies|which projects|projects in)\b/)||kind||named.length>1;
 if(!candidates.length){
  const profile=profileAnswer(store,tokens,{minimumScore:TITLE_MATCH_SCORE});if(profile)return profile;
  if(!tokens.length&&has(/\b(projects|portfolio|work)\b/))return store.resolveAnswer({type:'mixed',text:'Explore Prem’s published projects.',documentIds:portfolio.slice(0,5).map(d=>d.id),citations:[]});
  if(tokens.includes('ai')){const home=store.get('home');if(home)return cited(store,'Prem focuses on AI-native experiences, generative interfaces and building in code. His published case studies do not yet describe a specific AI project.',['home']);}
  return cited(store,fallback,[]);
 }
 const selected=candidates.slice(0,listIntent?4:3).map(({d})=>d);
 if(listIntent||!named.length){
  const lead=kind?`${kind==='lab'?'Lab':'Shipped'} projects from Prem’s portfolio:`:'Related work from Prem’s portfolio:';
  return answerProjects(store,selected,{deep,lead});
 }
 return answerForProject(store,selected[0],type);
}
function answerProjects(store,projects,{deep=false,lead=''}={}){
 const shown=projects.slice(0,MAX_PROJECTS_LISTED),text=[lead,describeAll(shown,{deep})].filter(Boolean).join('\n\n');
 return store.resolveAnswer({type:'mixed',text,documentIds:shown.map(d=>d.id),citations:shown.map(d=>({documentId:d.id}))});
}
function answerForProject(store,d,type){
 const fields=type==='role'?[d.role]:type==='result'?[d.highlights,d.impact]:type==='approach'?[d.intro,d.context,d.challenge,d.keyWork]:[d.summary,d.intro,d.context];
 const facts=[...new Set(fields.map(sentence).filter(Boolean))];
 if(!facts.length)return cited(store,fallback,[]);
 const citations=type==='result'?(d.evidence||[]).filter(e=>['highlights','impact'].includes(e.id)).map(e=>({documentId:d.id,evidenceId:e.id})):[{documentId:d.id}];
 return store.resolveAnswer({type:'mixed',text:`${d.name||d.title}: ${facts.join('. ')}.`,documentIds:[d.id],citations});
}

