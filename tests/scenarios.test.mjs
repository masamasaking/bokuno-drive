// Entry point for the headless scenario regression harness.
// Runs every tests/scenarios/*.scenario.mjs (sorted). Picked up by `npm test`
// and runnable alone with `npm run test:scenarios`.
import {readdirSync} from 'node:fs';
const dir = new URL('./scenarios/', import.meta.url);
for (const file of readdirSync(dir).filter(f => f.endsWith('.scenario.mjs')).sort()) await import(new URL(file, dir).href);
