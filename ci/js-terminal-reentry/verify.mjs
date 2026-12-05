// Actual JS Future settlement: one-shot winner, reentrant subscribers, stale handle.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {SelectableI64Future}=await import(pathToFileURL(resolve(process.argv[2],'src/selectable-i64-future.mjs')).href);
function* perm(a){if(!a.length){yield [];return;}for(let i=0;i<a.length;i++)for(const p of perm(a.filter((_,j)=>i!==j)))yield [a[i],...p];}
let histories=0,commits=0,denials=0;
for(const order of perm(['value','failed','cancelled']))for(const capacity of [2,3,8])for(const inject of [false,true])for(const rounds of [1,8,32]){
 const f=new SelectableI64Future({maxWaiters:capacity}),err=new Error('expected failure'),notifyErr=new Error('expected notification failure');
 const attempt=kind=>kind==='value'?f.resolve(42n):kind==='failed'?f.fail(err):f.cancel();
 const check=(sub)=>{
  const cell=f.createResultCell();
  assert(f.tryCommit(sub,cell));commits++;
  assert.equal(cell.status,order[0]);
  assert.equal(cell.value,order[0]==='value'?42n:0n);
  assert.equal(cell.error,order[0]==='failed'?err:null);
  assert(!f.tryCommit(sub,cell));denials++;
  assert.equal(cell.status,'pending');
 };
 let first=0,second=0,nested=0;
 const stale=f.subscribeReady(()=>assert.fail('closed pre-settlement waiter ran'));
 assert(stale.close());assert(!stale.close());denials++;
 const a=f.subscribeReady(sub=>{
  first++;assert.equal(first,1);check(sub);
  for(const kind of order){assert(!attempt(kind));denials++;}
  for(let i=0;i<rounds;i++){const late=f.subscribeReady(s=>{nested++;check(s);});assert(!late.active);}
  if(inject)throw notifyErr;
 });
 const b=f.subscribeReady(sub=>{second++;check(sub);});
 const staleCell=f.createResultCell();assert(!f.tryCommit(stale,staleCell));denials++;
 assert(attempt(order[0]));for(const kind of order.slice(1)){assert(!attempt(kind));denials++;}
 assert.equal(first,1);assert.equal(second,1);assert.equal(nested,rounds);
 assert.equal(f.notificationFailure,inject?notifyErr:null);
 assert(!a.active&&!b.active);assert.equal(f.pendingWaiters,0);
 f.subscribeReady(check);assert.equal(f.pendingWaiters,0);
 histories++;
}
assert.equal(histories,108);assert.equal(commits,1800);assert.equal(denials,2556);
console.log('JS_TERMINAL_REENTRY_PASS '+JSON.stringify({histories,commits,denials}));
