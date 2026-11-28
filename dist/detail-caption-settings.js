// The project page caption has its own Client, Title and Description menus (Settings → Project details → Caption),
// so a card and its page can read differently. "cards" keeps today's behaviour: that part follows the Cards settings.

const CLIENT={hidden:{showClient:false},above:{showClient:true,clientAbove:true,clientInline:false},inline:{showClient:true,clientAbove:false,clientInline:true},line:{showClient:true,clientAbove:false,clientInline:false}};
const TITLE={title:{showTitle:true,showCategory:false},category:{showTitle:true,showCategory:true},hidden:{showTitle:false}};
const DESCRIPTION={description:{showDescription:true,companyYear:false},companyYear:{showDescription:true,companyYear:true},hidden:{showDescription:false}};

export const FOLLOW_CARDS='cards';
export const DETAIL_CAPTION_CONTROLS=Object.freeze([
 {id:'detailCaptionClient',storage:'prem-detail-caption-client',part:'client',choices:CLIENT},
 {id:'detailCaptionTitle',storage:'prem-detail-caption-title',part:'title',choices:TITLE},
 {id:'detailCaptionDescription',storage:'prem-detail-caption-description',part:'description',choices:DESCRIPTION}
]);

/** Card flags overridden by each part the page sets for itself; an unknown choice is an error, not a silent fallback. */
export function detailCaptionFlags(cardFlags,choices){
 const flags={...cardFlags};
 for(const {part,choices:options} of DETAIL_CAPTION_CONTROLS){
  const choice=choices[part]??FOLLOW_CARDS;
  if(choice===FOLLOW_CARDS)continue;
  if(!options[choice])throw new Error(`Detail caption ${part} has no choice "${choice}"`);
  Object.assign(flags,options[choice]);
 }
 return flags;
}

export function readDetailCaptionChoices(storage){
 const choices={};
 for(const {storage:key,part,choices:options} of DETAIL_CAPTION_CONTROLS){
  const saved=storage.getItem(key);
  choices[part]=saved!==null&&(saved===FOLLOW_CARDS||options[saved])?saved:FOLLOW_CARDS;
 }
 return choices;
}
