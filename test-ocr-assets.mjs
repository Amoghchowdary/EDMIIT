import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const entries=Object.entries(JSON.parse(fs.readFileSync('ocr-assets-sha256.json')));
for(const [p,sha] of entries)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),sha,p);
assert(entries.length>100);console.log('PASS: '+entries.length+' self-hosted OCR / PDF / branded video files verified (SHA-256)');
