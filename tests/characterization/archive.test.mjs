// Characterization of the current build itself: runtime files, manifest and the hidden reverse gear.
import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url),read=p=>readFileSync(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex');
const allow=JSON.parse(read('deploy/allowlist.json')),manifest=JSON.parse(read('docs/reviewed-20261103-r1-manifest.json'));
test('char: 46 allowlisted runtime files exactly match docs/reviewed-20261103-r1-manifest.json SHA-256 and size',()=>{
 assert.equal(allow.length,46);assert.equal(new Set(allow).size,46);assert.deepEqual([...allow].sort(),Object.keys(manifest).sort());
 for(const p of allow){const buf=read(p);assert.equal(sha(buf),manifest[p].sha256,p);assert.equal(buf.length,manifest[p].bytes,p)}
});
// docs/public4-manifest.json is the frozen snapshot of the public4 release, not of the current build.
test('char: docs/public4-manifest.json stays frozen as the public4 record (41 entries, all still allowlisted)',()=>{
 const raw=read('docs/public4-manifest.json'),public4=JSON.parse(raw);
 assert.equal(sha(raw),'63915c26c2de274064846f3e63b20e63456fc3184beebed2541768be0d447ca4');
 assert.equal(Object.keys(public4).length,41);
 for(const p of Object.keys(public4))assert.ok(allow.includes(p),p);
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
