// Host queue backpressure and finite CONTROL burst; not a guest or parallel-worker test.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const {createWorkerControlLoop}=await import(pathToFileURL(resolve(process.argv[2],'src/worker-control-loop.mjs')).href);
let turns=0, histories=0, completions=0, maxObservedDelay=0;
for(const capacity of [1,2,4,8])for(const burst of [0,1,3,17,128])for(const cancel of [false,true]){
 const pending=[],events=[],errors=[];
 const q=createWorkerControlLoop({maxOwners:3,maxReady:capacity,maxSuspended:capacity,maxControl:1,postTurn:f=>pending.push(f),onTurnError:e=>errors.push(e)});
 assert(q.attachOwner('cpu',1));assert(q.attachOwner('io',1));assert(q.attachOwner('supervisor',1));
 for(let i=0;i<capacity;i++)assert(q.admitData('cpu',1,()=>events.push('d'+i)));
 assert(!q.admitData('cpu',1,()=>assert.fail('denied DATA ran')));
 const tickets=[];
 for(let i=0;i<capacity;i++){const t=q.beginSuspension('io',1,v=>events.push('i'+v));assert(t);tickets.push(t);assert(q.complete(t,i));assert(!q.complete(t,i));}
 assert.equal(q.stats.settled,capacity);
 assert.equal(q.beginSuspension('io',1,()=>{}),null);
 if(cancel)assert(q.cancel(tickets[0]));
 let controls=0;
 function control(){events.push('c');controls++;if(controls<burst)assert(q.admitControl('supervisor',1,control));}
 if(burst){assert(q.admitControl('supervisor',1,control));assert(!q.admitControl('supervisor',1,()=>assert.fail('denied CONTROL ran')));}
 while(pending.length){assert.equal(pending.length,1);pending.shift()();turns++;assert(turns<10000);}
 assert.equal(controls,burst);
 const expected=[...Array.from({length:capacity},(_,i)=>'d'+i),...Array.from({length:capacity},(_,i)=>'i'+i).slice(cancel?1:0)];
 assert.deepEqual(events.filter(x=>x!=='c'),expected);
 assert.deepEqual(errors,[]);assert.equal(q.stats.suspended,0);assert.equal(q.stats.settled,0);assert.equal(q.stats.ready,0);assert.equal(q.stats.control,0);
 maxObservedDelay=Math.max(maxObservedDelay,events.findIndex(x=>x!=='c'));
 completions+=capacity-Number(cancel);histories++;
 assert(q.retireOwner('cpu',1));assert(q.retireOwner('io',1));assert(q.retireOwner('supervisor',1));q.close();assert(q.stats.closed);
}
assert.equal(histories,40);assert.equal(completions,130);
console.log('HOST_CONTROL_BACKPRESSURE_PASS '+JSON.stringify({histories,turns,completions,maxObservedDelay}));
