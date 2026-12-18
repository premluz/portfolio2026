export const DEFAULT_GA_MEASUREMENT_ID='G-H99J6F5J5V';
const GA_ID_PATTERN=/^G-[A-Z0-9]{6,20}$/;

// Replaces the default GA4 Measurement ID in the hosted index.html when GA_MEASUREMENT_ID is set.
export function applyGaMeasurementId(html,rawId){
 const id=rawId?.trim();
 if(!id||id===DEFAULT_GA_MEASUREMENT_ID)return html;
 if(!GA_ID_PATTERN.test(id))throw new Error(`Invalid GA_MEASUREMENT_ID "${id}": expected a GA4 Measurement ID like G-XXXXXXXXXX.`);
 const occurrences=html.split(DEFAULT_GA_MEASUREMENT_ID).length-1;
 if(occurrences!==2)throw new Error(`Expected 2 occurrences of ${DEFAULT_GA_MEASUREMENT_ID} in dist/index.html, found ${occurrences}.`);
 return html.replaceAll(DEFAULT_GA_MEASUREMENT_ID,id);
}
