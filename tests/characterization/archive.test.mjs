// Characterization of the archived baseline itself: runtime files, manifest and the hidden reverse gear.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root));
const allow=JSON.parse(read('deploy/allowlist.json')),manifest=JSON.parse(read('docs/public4-manifest.json'));
test('char: 41 allowlisted runtime files exactly match docs/public4-manifest.json SHA-256 and size',()=>{
 assert.equal(allow.length,41);assert.equal(new Set(allow).size,41);assert.deepEqual([...allow].sort(),Object.keys(manifest).sort());
 for(const p of allow){const buf=read(p);assert.equal(createHash('sha256').update(buf).digest('hex'),manifest[p].sha256,p);assert.equal(buf.length,manifest[p].bytes,p)}
});
test('char: every file under src/ and assets/ plus index.html and manifest is in the allowlist (and nothing else)',()=>{
 const files=['index.html','manifest.webmanifest',...['src','assets'].flatMap(d=>readdirSync(new URL(d+'/',root)).map(f=>d+'/'+f))];
 assert.deepEqual(files.sort(),[...allow].sort());
});
test('char: R gear button exists in the DOM but is hidden in long-drive mode and by CSS',()=>{
 assert.match(read('index.html').toString(),/<button id="gearR"/);
 assert.match(read('src/journey-ui.mjs').toString(),/\$\('#gearR'\)\.hidden=Boolean\(state\.longDrive\)/);
 assert.match(read('src/style.css').toString(),/#gearR\{display:none\}/);
});
test('char: runtime never registers a service worker',()=>{
 for(const p of allow.filter(p=>/\.(mjs|html)$/.test(p)))assert.doesNotMatch(read(p).toString(),/serviceWorker\.register/,p);
});
