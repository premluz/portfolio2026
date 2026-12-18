import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DEFAULT_GA_MEASUREMENT_ID,applyGaMeasurementId} from '../scripts/analytics-tag.mjs';

const indexHtml=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
assert.equal(applyGaMeasurementId(indexHtml,undefined),indexHtml,'Unset GA_MEASUREMENT_ID keeps the default');
assert.equal(applyGaMeasurementId(indexHtml,'   '),indexHtml,'Blank GA_MEASUREMENT_ID keeps the default');
assert.equal(applyGaMeasurementId(indexHtml,DEFAULT_GA_MEASUREMENT_ID),indexHtml,'Default ID is a no-op');

const swapped=applyGaMeasurementId(indexHtml,' G-RY8TQWPDHZ ');
assert(!swapped.includes(DEFAULT_GA_MEASUREMENT_ID),'Default ID is completely replaced');
assert.equal(swapped.split('G-RY8TQWPDHZ').length-1,2,'Both gtag script src and gtag config receive the override ID');

assert.throws(()=>applyGaMeasurementId(indexHtml,'UA-12345-1'),/Invalid GA_MEASUREMENT_ID/,'Rejects non-GA4 IDs');
assert.throws(()=>applyGaMeasurementId(indexHtml,'G-bad"><script>'),/Invalid GA_MEASUREMENT_ID/,'Rejects unsafe characters');
assert.throws(()=>applyGaMeasurementId('<html></html>','G-RY8TQWPDHZ'),/Expected 2 occurrences/,'Fails loudly if the default ID is missing');

console.log('Analytics tag passed: default fallback, trimmed override, invalid ID rejection, and occurrence guard.');
