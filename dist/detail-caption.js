import {escapeText} from './content/html.js';
import {heroProjectImpactMarkup} from './hero-project-brief.js';

// The caption on a project page follows the Cards settings, so a card and its page read the same: where the company sits
// (above the title, leading it, or hidden), whether the title is the long title or the short category, and whether the line
// under it is the project's results or "Company · Year".
export const DEFAULT_CAPTION_FLAGS=Object.freeze({showClient:true,clientInline:false,clientAbove:false,showTitle:true,showCategory:false,showDescription:true,companyYear:false});
function parseList(raw){
 if(Array.isArray(raw))return raw;
 if(typeof raw!=='string'||!raw.trim())return [];
 try{const parsed=JSON.parse(raw);return Array.isArray(parsed)?parsed:[];}catch{return [];}
}
export function detailCaptionLines(data,flags=DEFAULT_CAPTION_FLAGS){
 const client=String(data.client||'').trim(),category=String(data.category||'').trim(),title=String(data.title||'').trim(),summary=String(data.summary||'').trim(),year=String(data.year||'').trim(),intro=String(data.intro||'').trim();
 const heading=flags.showTitle?(flags.showCategory&&category?category:title):'';
 // "Client leads the title" is for cards only: on the page the company always sits on its own line above the title.
 const eyebrow=flags.showClient&&(flags.clientAbove||flags.clientInline)?client:'';
 const titleLine=heading;
 const lead=flags.showDescription&&flags.companyYear&&(client||year)?[client,year].filter(Boolean).join(' · '):'';
 const results=flags.showDescription?summary:'';
 // The intro and summary belong in the caption, so the column below can begin with Context.
 const impactMetrics=parseList(data.impactMetrics),disciplines=flags.showDescription?parseList(data.disciplines):[];
 return {eyebrow,title:titleLine,lead,results,intro,...(eyebrow&&year?{year}:{}),...(disciplines.length?{disciplines}:{}),...(impactMetrics.length?{impactMetrics}:{})};
}
export function detailCaptionInner({eyebrow,title,lead,results='',intro='',year='',disciplines=[],impactMetrics=[]}){
 const clientLine=eyebrow?`<p class="detail-caption-client">${escapeText(eyebrow)}${year?`<sup class="detail-caption-year">${escapeText(year)}</sup>`:''}</p>`:'';
 const disciplinesLine=disciplines.length?`<p class="detail-caption-results">${disciplines.map(tag=>`<span>${escapeText(tag)}</span>`).join('')}</p>`:'';
 const resultsLine=!disciplines.length&&results?`<p class="detail-caption-results">${escapeText(results)}</p>`:'';
 return `${clientLine}${title?`<h2 class="detail-caption-title">${escapeText(title)}</h2>`:''}${lead?`<p class="detail-caption-lead">${escapeText(lead)}</p>`:''}${disciplinesLine}${intro?`<p class="detail-caption-intro">${escapeText(intro)}</p>`:''}${resultsLine}${heroProjectImpactMarkup({impactMetrics})}`;
}
export const detailCaptionDataAttributes=data=>`data-client="${escapeText(data.client||'')}" data-title="${escapeText(data.title||'')}" data-category="${escapeText(data.category||'')}" data-summary="${escapeText(data.summary||'')}" data-year="${escapeText(data.year||'')}" data-intro="${escapeText(data.intro||'')}"${data.disciplines?.length?` data-disciplines="${escapeText(JSON.stringify(data.disciplines))}"`:''}${data.impactMetrics?.length?` data-impact-metrics="${escapeText(JSON.stringify(data.impactMetrics))}"`:''}`;
