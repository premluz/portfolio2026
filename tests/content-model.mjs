import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {contentModel,createContentModel,ContentValidationError,exportPublishedCatalog,safeUrl} from '../dist/content/model.js';
import {catalog} from '../dist/content/catalog.js';
import {createContentStore,createContentProvider,createHttpContentProvider} from '../dist/content/provider.js';
import {content} from '../dist/content/local.js';
import {cards,projects} from '../dist/documents.js';
import {assistantKnowledge} from '../dist/assistant-knowledge.js';
const copy=()=>structuredClone(catalog);
const invalid=(mutate,pattern)=>{const c=copy();mutate(c);assert.throws(()=>contentModel.assert(c),error=>error instanceof ContentValidationError&&pattern.test(error.message));};
assert.deepEqual(contentModel.validate(catalog),[]);
assert.deepEqual(JSON.parse(await fs.readFile(new URL('../dist/content/schema.json',import.meta.url))),contentModel.schema);
assert.equal(content.list({type:'portfolio-item'}).length,11);
assert.equal(cards.length,catalog.layouts.find(layout=>layout.id==='home').items.length+catalog.documents.filter(doc=>doc.listOnly===true&&doc.status==='published').length+catalog.documents.filter(doc=>doc.type==='article'&&doc.status==='published').length,'Every layout placement, list-only project and article is a route card');assert.equal(projects.length,10,'Project navigation includes authored projects and text-only list entries');
for(const id of ['merlin','rios','playstation','vodafone-iot','tracr','galachain','bastion','porter'])assert(content.get(id),`The published portfolio includes ${id}`);
assert.equal(content.get('planner'),null,'Rios has one canonical document, not an old-ID duplicate');
assert.equal(content.get('rios').slug,'rios');
{const withDuplicate=copy();withDuplicate.layouts.find(layout=>layout.id==='home').items.push({id:'thebodyshop-02',documentId:'thebodyshop'});const placed=createContentStore(withDuplicate).getLayoutCards('home').find(card=>card.id==='thebodyshop-02');assert.equal(placed.documentId,'thebodyshop');assert.equal(placed.sourceProjectId,'thebodyshop','A second placement of a project keeps its own id and points back to the project');}
assert(!cards.some(card=>['planner','planner-02'].includes(card.id)));
assert.equal(content.get('home').blocks.find(block=>block.id==='home-projects').items.find(item=>item.documentId==='thebodyshop').id,'home-project-thebodyshop');
for(const answer of assistantKnowledge.answers)for(const id of answer.sourceIds)assert(content.get(id),`Assistant source ${id} resolves to a published document`);
assert(!content.get('porter').listOnly&&catalog.layouts.find(layout=>layout.id==='home').items.some(item=>item.documentId==='porter'),'Porter is published with a home card (the owner placed it on Home after decision D-1)');assert.equal(content.getCard('porter').image,'assets/ui/porter-hero.png');assert.equal(content.getCard('porter').videoUrl,'assets/porter.mp4');assert.equal(content.getCard('porter').client,content.get('porter').client,'The card carries the authored client label');
assert(content.get('home').blocks.find(block=>block.id==='home-projects').items.some(item=>item.documentId==='porter'),'The homepage carousel includes Porter (placed by the owner after decision D-1)');
assert.equal(content.get('digital-trading'),null,'The replaced digital-trading placeholder is no longer published');
assert.equal(content.get('playstation-02'),null,'A placement never creates a second content document');
const placedTwice=copy();placedTwice.layouts.find(layout=>layout.id==='home').items.push({id:'playstation-02',documentId:'playstation',featured:false});
const placedStore=createContentStore(placedTwice),canonical=placedStore.getCard('playstation'),duplicate=placedStore.getLayoutCards('home').find(c=>c.id==='playstation-02');
assert.equal(placedStore.get('playstation-02'),null,'A placement never creates a second content document');
assert.equal(duplicate.documentId,'playstation');assert.equal(duplicate.title,canonical.title);assert.equal(duplicate.featured,false,'A placement sets its own featured flag');
assert(Object.isFrozen(content.get('playstation').blocks[0].paragraphs));
invalid(c=>c.schemaVersion=2,/schemaVersion/);
invalid(c=>c.documents.push(c.documents[0]),/duplicate ID/);
invalid(c=>c.documents[0].unknown='silent',/unknown field/);
// A card's own hoverVideo is 'on' or 'off' and reaches the projected card; anything else is rejected.
for(const value of ['on','off']){const c=copy();c.documents.find(d=>d.id==='bastion').hoverVideo=value;assert.deepEqual(contentModel.validate(c),[],`hoverVideo ${value} is valid`);assert.equal(createContentStore(c).getCard('bastion').hoverVideo,value,`hoverVideo ${value} reaches the card`);}
invalid(c=>c.documents.find(d=>d.id==='bastion').hoverVideo='maybe',/hoverVideo/);
assert.equal(content.getCard('tracr').hoverVideo,'','A card without hoverVideo inherits the global setting');
invalid(c=>c.documents[1].slug='playstation',/Duplicate document slug/);
invalid(c=>c.documents[0].type='mystery',/unknown content type/);
invalid(c=>c.documents[0].blocks[0].type='mystery',/unknown content type/);
invalid(c=>c.documents[0].heroMediaId='missing',/missing asset/);
invalid(c=>c.documents[0].heroMediaId='sony-content-pipeline',/requires image/);
const mediaRequired=copy();delete mediaRequired.documents.find(d=>d.id==='playstation').heroMediaId;assert.throws(()=>contentModel.assert(mediaRequired),ContentValidationError,'A portfolio record without hero media must explicitly opt into text-only placement');
invalid(c=>c.documents[0].hoverVideoId='playstation-content',/requires video/);
invalid(c=>c.assets[0].url='javascript:alert(1)',/unsafe URL/);
invalid(c=>c.assets.find(asset=>asset.id==='merlin-cover').status='draft',/publishes a reference/);
invalid(c=>c.documents[0].blocks[0].evidenceIds=['missing'],/missing evidence/);
invalid(c=>c.documents.find(d=>d.id==='galachain').blocks[0].layout.columns=3,/columns.*unsupported value/);
invalid(c=>c.documents.find(d=>d.id==='galachain').blocks[0].layout.mediaFit='crop',/mediaFit.*unsupported value/);
invalid(c=>c.documents[0].blocks.push({...c.documents[0].blocks[0]}),/duplicate block/);
invalid(c=>c.layouts[0].items[1].id=c.layouts[0].items[0].id,/duplicate placement/);
invalid(c=>c.layouts[0].items[0].documentId='missing',/missing document/);
invalid(c=>c.documents[0].blocks.push({id:'self',type:'reference',documentId:c.documents[0].id,presentation:'inline'}),/cycle/);
invalid(c=>{let b={id:'leaf',type:'text',paragraphs:[]};for(let n=0;n<10;n++)b={id:'nest-'+n,type:'carousel',items:[b]};c.documents[0].blocks=[b];},/deep|nesting/);
invalid(c=>c.documents[0].blocks.push({id:'metric',type:'metric',value:'2×',label:'Faster',evidenceIds:[]}),/too few/);
const cyclic=copy();cyclic.documents[0].blocks[0].paragraphs=[cyclic];assert.throws(()=>createContentStore(cyclic),ContentValidationError);
for(const url of ['javascript:alert(1)','data:text/html,hi','//evil.example','../secret','%2e%2e/secret','https://user:secret@example.com','assets/x".jpg','https://example.com\\evil'])assert(!safeUrl(url),url);
for(const url of ['assets/image.jpg','https://example.com/image.jpg','#playstation','mailto:hello@example.com'])assert(safeUrl(url),url);
assert(!safeUrl('#playstation',{asset:true}));
// Drafts may exist in authored content but never in public artifacts/search/answers.
const draft=copy();draft.documents.push({id:'private-note',type:'component',status:'draft',title:'Secret',summary:'private',blocks:[]});draft.layouts[0].items.push({id:'private-note',documentId:'private-note'});
assert(!exportPublishedCatalog(draft).documents.some(d=>d.id==='private-note'));
assert(!createContentStore(draft).get('private-note'));
assert(createContentStore(draft,{includeUnpublished:true}).get('private-note'));
const publishedToDraft=structuredClone(draft);publishedToDraft.documents[0].blocks.push({id:'draft-link',type:'reference',documentId:'private-note',presentation:'card'});assert.throws(()=>contentModel.assert(publishedToDraft),/publishes a reference/);
// Retrieval is deterministic, filtered, paged and deduplicated independently of UI placements.
assert.equal(content.getCard('playstation').client,content.get('playstation').client);assert.equal(duplicate.client,canonical.client,'Layout copies preserve client identity');
assert.equal(content.search({query:'Vodafone',type:'portfolio-item'}).items[0].documentId,'vodafone-iot');
assert.equal(content.search({query:'Sony',type:'portfolio-item'}).items[0].documentId,'playstation');
assert.equal(content.search({query:'traceability',type:'portfolio-item'}).items[0].documentId,'tracr');
// Several projects now mention a workflow and tie on score, so PlayStation is among the top matches, not alone.
{const found=content.search({query:'workflow',type:'portfolio-item'}).items,top=found.filter(item=>item.score===found[0].score).map(item=>item.documentId);assert(top.includes('playstation'),'PlayStation is a top match for workflow');}
assert.equal(content.search({kind:'lab',type:'portfolio-item'}).total,3);
assert.equal(content.search({query:'Mac switchboard AI agents',type:'portfolio-item'}).items[0].documentId,'porter');
assert.equal(content.search({domain:'Enterprise',type:'portfolio-item'}).total,3);
assert.equal(content.search({capability:'Product design',type:'portfolio-item'}).total,catalog.documents.filter(doc=>doc.type==='portfolio-item'&&doc.status==='published'&&doc.capabilities?.includes('Product design')).length,'Capability search finds every published project with that capability');
assert.equal(content.search({type:'portfolio-item',limit:2,offset:4}).items.length,2);
assert.throws(()=>content.search({limit:200}),RangeError);assert.throws(()=>content.search({domainz:'Enterprise'}),/Invalid content filter/);
const resolved=content.resolveAnswer({type:'mixed',text:'Publishing experience.',documentIds:['playstation'],citations:[{documentId:'playstation',evidenceId:'highlights'}]});
assert.equal(resolved.cards[0].id,'playstation');assert.equal(resolved.sources[0].evidence.provenance.kind,'author-provided');
for(const answer of [{type:'cards',documentIds:['made-up']},{type:'cards',documentIds:['playstation-02']},{type:'cards',documentIds:['home']},{type:'cards',documentIds:['playstation','playstation']},{type:'text',text:'Claim',citations:[{documentId:'playstation',evidenceId:'fake'}]},{type:'text',text:'Claim',citations:[{documentId:'missing'}]},{type:'html',html:'<b>hi</b>'},{type:'cards',documentIds:5}])assert.throws(()=>content.resolveAnswer(answer),ContentValidationError);
// CMS boundary: loads deduplicate, failures keep last good snapshot, and aborted loads cannot commit.
let loads=0,source=copy();const provider=createContentProvider({load:async()=>{loads++;return source;}});
const [a,b]=await Promise.all([provider.load(),provider.load()]);assert.equal(a,b);assert.equal(loads,1);
source.documents.find(d=>d.id==='playstation').title='New title';assert.equal(a.get('playstation').title,catalog.documents.find(d=>d.id==='playstation').title,'Adapter mutation cannot mutate an existing snapshot');
const updated=await provider.refresh();assert.equal(updated.get('playstation').title,'New title');
source.schemaVersion=99;await assert.rejects(provider.refresh(),ContentValidationError);assert.equal(provider.current,updated);
source=copy();const abort=new AbortController();abort.abort();await assert.rejects(provider.refresh({signal:abort.signal}),{name:'AbortError'});assert.equal(provider.current,updated);
const http=createHttpContentProvider('/cms',{fetch:async()=>({ok:true,json:async()=>({payload:catalog})}),adapt:r=>r.payload});assert.equal((await http.load()).get('tracr').id,'tracr');
await assert.rejects(createHttpContentProvider('/cms',{fetch:async()=>({ok:false,status:503})}).load(),/503/);
// Additional document and block schemas plug into the same boundary.
const extended=createContentModel({documentTypes:{podcast:{properties:{host:{type:'string'}},required:['host']}},blockTypes:{callout:{properties:{tone:{enum:['quiet','accent']}},required:['tone']}}});
const ext=copy();ext.documents.push({id:'episode',type:'podcast',status:'published',title:'Episode',host:'Prem',blocks:[{id:'callout',type:'callout',tone:'quiet'}]});assert.deepEqual(extended.validate(ext),[]);assert.equal(createContentStore(ext,{model:extended}).get('episode').host,'Prem');
assert.throws(()=>createContentModel({documentTypes:{article:{properties:{}}}}),/schema migration/,'Built-in article cannot be redefined by an extension');
assert.throws(()=>createContentModel({blockTypes:{custom:{properties:{id:{type:'string'}}}}}),/shared content fields/);
assert.throws(()=>createContentModel({blockTypes:{custom:{properties:{value:{type:'string',format:'unknown'}}}}}),/Unsupported schema keyword/);
console.log('Content model passed: canonical identity, schema and reference integrity, draft isolation, safe URLs, evidence, bounded nesting, retrieval, typed answers, immutable snapshots, CMS refresh and extension contracts.');
