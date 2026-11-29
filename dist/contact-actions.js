import {showNoticeNear} from './anchored-notice.js';
export const CONTACT_LINKEDIN_URL='https://www.linkedin.com/in/premluczak/';
const encodedEmail='cHJlbS5sdWN6YWtAZ21haWwuY29t';

export async function copyContactEmail(notify,clipboard=globalThis.navigator?.clipboard){
 try{
  if(!clipboard?.writeText)throw Error('Clipboard access is unavailable.');
  await clipboard.writeText(atob(encodedEmail));
  notify('Copied to clipboard',{key:'email'});return true;
 }catch(error){
  console.warn('Contact email could not be copied.',error);
  notify('Could not copy email. Please try again.',{key:'email',tone:'error'});return false;
 }
}

// The footer's LinkedIn and Email actions, styled as the footer's text buttons, for the Contact page where the footer is hidden.
// LinkedIn is the section's primary action: with the Reverse primary button setting on it paints as .button-reverse.
export const contactLinksMarkup=()=>`<nav class="footer-links contact-links" aria-label="Get in touch"><a href="${CONTACT_LINKEDIN_URL}" target="_blank" rel="noopener noreferrer" data-section-cta>LinkedIn</a><button type="button" data-copy-email>Email</button></nav>`;

// anchored: confirm under the clicked control instead of in the site toast.
export function mountContactEmailCopy(root,notify,{anchored=false}={}){
 const copy=event=>{
  const button=event.target.closest?.('[data-copy-email]');
  if(!button)return;
  event.preventDefault();void copyContactEmail(anchored?(text,options)=>showNoticeNear(button,text,options):notify);
 };
 root.addEventListener('click',copy);
 return ()=>root.removeEventListener('click',copy);
}
