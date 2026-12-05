import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {compileUntrusted,compile}=await import(pathToFileURL(resolve(process.argv[2],'src/compiler.mjs')).href);
const source='fnc leaf(): int { return 7; } fnc middle(): int { return leaf(); } pub fnc main(): int { return middle(); } pub fnc direct(): int { return 9; }';
const output=compileUntrusted(source);
assert.equal(output,compileUntrusted(source));
assert.doesNotMatch(compile(source),/_cooperateTicks/);
const instantiate=async tag=>import('data:text/javascript;charset=utf-8,'+encodeURIComponent(output+'\n// instance '+tag));
const exhausted=e=>e?.code==='ATTO_GUEST_FUEL_EXHAUSTED';
let checks=0;
for(let seed=1;seed<=16;seed++){
 const m=await instantiate('a'+seed), sibling=await instantiate('b'+seed);
 let consumed=0,rng=seed;
 while(consumed<4095){
  rng^=rng<<13; rng^=rng>>>17; rng^=rng<<5;
  const multi=(rng>>>16&1)===1&&consumed+3<=4095;
  assert.equal(multi?m.main():m.direct(),multi?7n:9n);
  consumed+=multi?3:1;checks++;
 }
 assert.throws(()=>m.direct(),exhausted);
 assert.throws(()=>m.main(),exhausted);
 assert.equal(sibling.main(),7n);
 for(let i=3;i<4095;i++)assert.equal(sibling.direct(),9n);
 assert.throws(()=>sibling.main(),exhausted);
}
for(const remaining of [1,2]){
 const m=await instantiate('partial-'+remaining);
 for(let i=0;i<4095-remaining;i++)assert.equal(m.direct(),9n);
 assert.throws(()=>m.main(),exhausted);
 assert.throws(()=>m.direct(),exhausted);
}
assert.throws(()=>compileUntrusted('pub fnc main(): int { return main(); }'),/recursive call cycle/);
console.log('EMITTED_JS_FUEL_PASS seeds=16 checks='+checks+' isolated_instances=34 partial_call_controls=2');
