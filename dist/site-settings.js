import {publishedSettings,settingsRevision} from './published-settings.js';
import {settingsSchema,parseSettings,importSettings} from './settings-transfer.js';
import {isProjectSettingKey} from './portfolio-grid.js';

export const revisionKey='prem-site-settings-revision';
// section.hero-projects and hideHeroFromGrid gave way to each project's Grid / Exploded hero choice in Content › Portfolio.
const legacyControls=new Set(['plainNav','glassStyle','testimonialCardBackground','section.hero-projects','hideHeroFromGrid']);

// A published profile replaces the built-in one; if it cannot be applied the built-in settings still load, loudly.
export function applyActiveSettings(published,options={}){
 if(published){
  try{return applySiteSettings({...options,preset:published.export,revision:published.revision});}
  catch(error){console.error('Published site settings could not be applied; using the built-in settings.',error);}
 }
 return applySiteSettings(options);
}

export function applySiteSettings({root=document,storage=globalThis.localStorage,preset=publishedSettings,revision=settingsRevision}={}){
 if(!storage)throw Error('Published site settings require browser storage.');
 if(storage.getItem(revisionKey)===revision)return false;
 const schema=settingsSchema(root.querySelector('#settings'),root);
 // Project switches and ranks follow the served content set, so a profile made on another set may name projects this one lacks.
 const missing=Object.keys(preset.settings).filter(key=>!schema.has(key)),staleProjects=missing.filter(isProjectSettingKey);
 if(staleProjects.length)console.warn(`Published settings name projects the served content set lacks; ignoring ${staleProjects.join(', ')}`);
 const unknown=missing.filter(key=>!legacyControls.has(key)&&!staleProjects.includes(key));
 if(unknown.length)throw Error(`Published settings contain unsupported controls: ${unknown.join(', ')}`);
 const values=parseSettings(JSON.stringify(preset),schema);
 importSettings(values,schema,storage);
 storage.setItem(revisionKey,revision);
 return true;
}
