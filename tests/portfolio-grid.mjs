import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GRID_PROJECTS_KEY,PROJECT_DISPLAY_KEY,heroDocumentIds,gridHiddenIds,heroShownIds,portfolioListMarkup,readGridProjects,readProjectDisplay,readGridOrder,GRID_ORDER_KEY,orderProjects,arrangeGrid,orderedProjects,rankFromIds,isProjectSettingKey,CLICK_THROUGH_KEY,readProjectClickThrough,clickLockedIds,HERO_STATS_KEY,readProjectHeroStats} from '../dist/portfolio-grid.js';
import {heroProjectHeadBarMarkup} from '../dist/hero-project-brief.js';
import {settingsSchema,exportSettings,importSettings,parseSettings} from '../dist/settings-transfer.js';
import {explodedScenes,heroProjectScenes} from '../dist/exploded-scenes.js';
import {homeProjects} from '../dist/documents.js';
import {DEFAULT_STORAGE_VALUES} from '../dist/default-settings.js';

const dist=new URL('../dist/',import.meta.url);
assert.deepEqual(heroDocumentIds,[...new Set(heroProjectScenes.map(id=>explodedScenes[id].documentId))],'Hero ids are the documents the hero scenes show');
assert.deepEqual(gridHiddenIds({}),[],'Nothing set: every project on the grid');

const grid=homeProjects.filter(doc=>!doc.body);
for(const id of heroDocumentIds)assert(grid.some(doc=>doc.id===id),`Hero project ${id} is on the served grid`);
const list=portfolioListMarkup(grid);
assert.equal(list.match(/data-portfolio-project-control=/g).length,grid.length,'Every grid project has a switch');
assert.equal(list.match(/data-portfolio-display-control=/g).length,heroDocumentIds.length,'Only projects with a hero scene choose Grid or Exploded hero');
assert.equal(list.match(/data-portfolio-stats-control=/g).length,heroDocumentIds.length,'Only projects with a hero scene have a Show stats switch');
assert.doesNotMatch(list,/data-portfolio-where/,'No placement label');
assert.equal(list.match(/data-portfolio-click-control="[^"]+" checked>/g).length,grid.length,'Every project has a Click-through switch, on by default');
assert.match(portfolioListMarkup([{id:'x',client:'<b>',name:'N'}]),/data-portfolio-project-control="x" checked> &lt;b&gt; · N<\/label>/,'Client and name are escaped and the switch starts on');

const [hero]=heroDocumentIds,plainId=grid.find(doc=>!heroDocumentIds.includes(doc.id)).id;
assert.deepEqual(gridHiddenIds({gridProjects:{[plainId]:false,[hero]:true}}),[plainId],'A switched-off project leaves the grid');
assert.deepEqual(gridHiddenIds({projectDisplay:{[hero]:'hero'}}),[hero],'A project shown as a hero leaves the grid');
assert.deepEqual(gridHiddenIds({gridProjects:{[hero]:false},projectDisplay:{[hero]:'hero'}}),[hero],'Both reasons together list a project once');
assert.deepEqual(gridHiddenIds({projectDisplay:{[plainId]:'hero'}}),[],'A project without a hero scene stays on the grid');
assert.deepEqual(heroShownIds(grid,{gridOrder:{},projectDisplay:{}}),[],'Nothing set to Exploded hero: no hero section');
assert.deepEqual(heroShownIds(grid,{gridOrder:{},gridProjects:{[hero]:false},projectDisplay:{[hero]:'hero'}}),[],'A switched-off hero project shows nowhere');
{const both=heroDocumentIds.slice(0,2),display=Object.fromEntries(both.map(id=>[id,'hero']));
 assert.deepEqual(heroShownIds(grid,{gridOrder:rankFromIds([...both].reverse()),projectDisplay:display}),[...both].reverse(),'Hero views follow the list order');}

const memory=entries=>{const map=new Map(entries);return {getItem:key=>map.has(key)?map.get(key):null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)};};
assert.deepEqual(readGridProjects(memory([[GRID_PROJECTS_KEY,'{"a":false,"b":"no"}']])),{a:false},'Only boolean entries are read');
assert.deepEqual(readGridProjects(memory([])),{});
assert.deepEqual(readProjectClickThrough(memory([[CLICK_THROUGH_KEY,'{"a":false,"b":true,"c":"no"}']])),{a:false,b:true},'Only boolean click-through entries are read');
assert.deepEqual(readProjectHeroStats(memory([[HERO_STATS_KEY,'{"a":false,"b":true,"c":"no"}']])),{a:false,b:true},'Only boolean hero stats entries are read');
assert(!Object.hasOwn(DEFAULT_STORAGE_VALUES,HERO_STATS_KEY),'No default: every exploded hero shows stats');
const statsSample={id:'x',title:'Title',impactMetrics:[{value:'10',label:'Users'}]};
assert(heroProjectHeadBarMarkup(statsSample,{showStats:true}).includes('exploded-view-impact'),'Show stats on renders impact metrics');
assert(!heroProjectHeadBarMarkup(statsSample,{showStats:false}).includes('exploded-view-impact'),'Show stats off hides impact metrics on exploded hero');
assert.deepEqual(clickLockedIds({a:false,b:true}),['a'],'Only switched-off projects are locked');
assert(!Object.hasOwn(DEFAULT_STORAGE_VALUES,CLICK_THROUGH_KEY),'No default: every project clicks through');
assert.deepEqual(readProjectDisplay(memory([[PROJECT_DISPLAY_KEY,'{"a":"hero","b":"grid","c":"exploded","d":true}']])),{a:'hero',b:'grid'},'Only grid or hero are read');
{const original=console.warn;console.warn=()=>{};try{assert.deepEqual(readGridProjects(memory([[GRID_PROJECTS_KEY,'{']])),{},'Unreadable storage shows every project');}finally{console.warn=original;}}

// Order: ranked projects lead in rank order, unranked follow in catalog order; information cards stay after projects.
const ids=docs=>docs.map(doc=>doc.id);
const [a,b,c]=grid;
assert.deepEqual(ids(orderProjects([a,b,c],{[c.id]:0,[a.id]:1})),[c.id,a.id,b.id]);
assert.deepEqual(ids(orderProjects([a,b,c],{})),[a.id,b.id,c.id],'No order keeps the catalog order');
const info={id:'info',body:'x'};
assert.deepEqual(ids(arrangeGrid([info,a,b,c],{hidden:[b.id],gridOrder:rankFromIds([c.id,b.id,a.id])})),[c.id,a.id,'info'],'Arranged grid is ordered, hidden ones removed, information last');
assert.deepEqual(ids(orderedProjects([info,a,b,c],{gridProjects:{[b.id]:false},gridOrder:rankFromIds([c.id,b.id,a.id]),clickThrough:{[a.id]:false}})),[c.id],'Detail next/prev sequence follows list order and skips hidden and click-locked projects');
assert.deepEqual(ids(orderedProjects([a,b,c],{projectDisplay:{[c.id]:'hero'},gridOrder:rankFromIds([c.id,a.id,b.id])})),[c.id,a.id,b.id],'Exploded-hero projects stay in the detail next/prev sequence');
assert.deepEqual(readGridOrder(memory([[GRID_ORDER_KEY,'{"a":2,"b":-1,"c":1.5,"d":"1","e":1000}']])),{a:2},'Only whole ranks 0..999 are read');
assert(isProjectSettingKey('portfolioOrder.x')&&isProjectSettingKey('portfolioProject.x')&&isProjectSettingKey('portfolioDisplay.x')&&isProjectSettingKey('portfolioClick.x')&&isProjectSettingKey('portfolioStats.x')&&!isProjectSettingKey('hideHeroFromGrid'));

const index=await readFile(new URL('index.html',dist),'utf8');
const contentTab=index.slice(index.indexOf('id="settingsPanelContent"'),index.indexOf('id="settingsPanelStructure"'));
const portfolio=contentTab.slice(contentTab.indexOf('<summary>Portfolio</summary>'));
assert(portfolio.length<contentTab.length,'Content has a Portfolio group');
assert(!index.includes('id="hideHeroFromGrid"')&&!index.includes('data-home-section-control="hero-projects"'),'The old hero switches are gone');
for(const id of ['contentSet','portfolioProjectList'])assert.equal(index.split(`id="${id}"`).length,2,`One #${id}`),assert(portfolio.slice(0,portfolio.indexOf('</details>')).includes(`id="${id}"`),`#${id} sits in Content › Portfolio`);
assert(!Object.hasOwn(DEFAULT_STORAGE_VALUES,PROJECT_DISPLAY_KEY),'No default: every project starts on the grid');
const layout=await readFile(new URL('home-layout.js',dist),'utf8');
assert(layout.includes('arrange=documents=>documents')&&layout.includes('if(!shown.has(doc.id)){slot.remove();continue;}'),'HomeLayout lays out only the arranged documents');
// The switches export and import with the other settings.
{
 const input=id=>({id:'',type:'checkbox',checked:id!==plainId,dataset:{portfolioProjectControl:id},tagName:'INPUT',min:'',max:'',getAttribute:()=>null});
 const select=id=>({id:'',value:'hero',dataset:{portfolioDisplayControl:id},tagName:'SELECT',options:[{value:'grid'},{value:'hero'}],min:'',max:''});
 const click=id=>({id:'',type:'checkbox',checked:id!==hero,dataset:{portfolioClickControl:id},tagName:'INPUT',min:'',max:'',getAttribute:()=>null});
 const stats=id=>({id:'',type:'checkbox',checked:id!==hero,dataset:{portfolioStatsControl:id},tagName:'INPUT',min:'',max:'',getAttribute:()=>null});
 const inputs=[...grid.map(doc=>input(doc.id)),...grid.map(doc=>click(doc.id)),select(hero),stats(hero)],panel={querySelectorAll:()=>inputs},root={querySelector:()=>null,documentElement:{dataset:{}}};
 const schema=new Map([...settingsSchema(panel,root)].filter(([key])=>isProjectSettingKey(key)));assert.equal(schema.size,grid.length*3+2,'A switch, a click-through switch and a rank per project, plus each display select and stats switch');const exported=exportSettings(schema,memory([]));
 assert.equal(exported.settings['portfolioProject.'+plainId],false);assert.equal(exported.settings['portfolioProject.'+hero],true);
 const storage=memory([]);importSettings(parseSettings(JSON.stringify(exported),schema),schema,storage);
 assert.equal(readGridProjects(storage)[plainId],false,'An imported profile switches the project off');
 assert.deepEqual(exported.settings['portfolioOrder.'+grid[1].id],1,'The rank is the row position');
 assert.deepEqual(readGridOrder(storage),rankFromIds(ids(grid)),'An imported profile restores the order');
 assert.deepEqual(readProjectDisplay(storage),{[hero]:'hero'},'An imported profile restores where a project shows');
 assert.equal(exported.settings['portfolioClick.'+hero],false);assert.equal(readProjectClickThrough(storage)[hero],false,'An imported profile restores a project\'s Click-through');
 assert.equal(exported.settings['portfolioStats.'+hero],false);assert.equal(readProjectHeroStats(storage)[hero],false,'An imported profile restores a project\'s Show stats');
}
console.log('Portfolio grid passed: hero ids, per-project switches and Grid / Exploded hero, hero views in list order, order and arrange, storage, export and import, panel placement, default off and export.');
