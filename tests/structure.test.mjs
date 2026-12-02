import assert from 'node:assert/strict';
import fs from 'node:fs';
import {splitChapters} from '../src/lib/structure.js';
import {timeline} from '../src/lib/scenes.js';
for(const [file,expected] of [['toc',['Chapter 1 Water','Chapter 2 Plants']],['plain',['Motion','Forces']],['single',['Chapter 1 Energy']]]){
 const rows=JSON.parse(fs.readFileSync(new URL(`./${file}.json`,import.meta.url)));
 const result=splitChapters(rows); assert.deepEqual(result.map(x=>x.t),expected); assert.ok(result.every(x=>x.x.length)); console.log('PASS PDF structure:',file);
}
const t=timeline([{k:'p',say:'A short lesson.',dur:2},{k:'p',say:'Another lesson.',dur:3}]);assert.equal(t.scenes[1].from,t.scenes[0].frames);assert.equal(t.total,t.scenes.reduce((n,s)=>n+s.frames,0));console.log('PASS contiguous audio timeline');
