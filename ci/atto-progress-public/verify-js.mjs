import assert from 'node:assert/strict';
import {BatchedCooperationMeter} from './batched-cooperation.mjs';
import {GuestCooperationBudget,GuestFuelExhausted,GuestCooperationFailed} from './guest-cooperation-budget.mjs';
for(const interval of [128,512]){
 let edges=0,polls=0,batches=0,resets=0;
 for(let seed=1;seed<=64;seed++){
  let rng=seed;const next=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
  const m=new BatchedCooperationMeter(interval);let logical=0;
  for(let turn=0;turn<1024;turn++){
   let remaining=next()%1025,local=0;m.begin_dispatch();resets++;
   assert.equal(m.completed,0);assert.equal(m.phase,logical%interval);
   while(remaining){
    const work=Math.min(remaining,1+next()%interval),before=logical;
    logical+=work;local+=work;edges+=work;batches++;
    let callbacks=0;const due=m.commit_batch(work,r=>{callbacks++;assert.equal(r.completed,local);assert.equal(r.overdue,local>=512);assert(Object.isFrozen(r));});
    const expected=Math.floor(before/interval)!==Math.floor(logical/interval);
    assert.equal(due,expected);assert.equal(callbacks,Number(expected));assert.equal(m.completed,local);assert.equal(m.phase,logical%interval);
    polls+=Number(due);remaining-=work;
   }
  }
 }
 assert.equal(resets,65536);assert(edges>0&&polls>0);
 console.log('JS_BATCH_PASS',JSON.stringify({interval,edges,polls,batches,resets}));
}
const m=new BatchedCooperationMeter();let rejected=0;
m.commit_batch(128,()=>{for(const f of [()=>m.begin_dispatch(),()=>m.commit_batch(1,()=>{})]){assert.throws(f,/reentrant/);rejected++;}});
assert.equal(rejected,2);assert.equal(m.completed,128);
assert.throws(()=>m.commit_batch(128,()=>{throw Error('sentinel');}),/sentinel/);
m.begin_dispatch();assert.equal(m.completed,0);
let touched=false;assert.throws(()=>m.commit_batch(128,()=>({get then(){touched=true;throw Error('getter');}})),/asynchronous/);assert(!touched);
let charges=0,hardPolls=0;
for(let seed=1;seed<=64;seed++){
 const fuel=1000000;let rng=seed,spent=0,local=0;const next=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return rng>>>0;};
 const g=new GuestCooperationBudget(fuel);
 while(spent<fuel){
  if(next()%13===0){g.begin_dispatch();local=0;}
  const w=Math.min(fuel-spent,1+next()%128),before=spent;spent+=w;local+=w;charges++;
  let called=0;const due=g.charge_and_poll(w,r=>{called++;assert.equal(r.remaining_fuel,fuel-spent);assert.equal(r.poll_index,Math.floor(spent/128));assert.equal(r.work_units_this_dispatch,local);});
  const expected=Math.floor(before/128)!==Math.floor(spent/128);assert.equal(due,expected);assert.equal(called,Number(expected));assert.equal(g.remaining_fuel,fuel-spent);hardPolls+=Number(due);
 }
 assert.throws(()=>g.charge_operation(1),GuestFuelExhausted);g.begin_dispatch();assert.equal(g.remaining_fuel,0);assert.throws(()=>g.charge_operation(1),GuestFuelExhausted);
}
const g=new GuestCooperationBudget(512);
assert.throws(()=>g.charge_and_poll(128,()=>{assert.throws(()=>g.begin_dispatch(),GuestCooperationFailed);}),GuestCooperationFailed);
assert.throws(()=>g.begin_dispatch(),GuestCooperationFailed);
console.log('JS_HARD_FUEL_PASS',JSON.stringify({charges,hardPolls,work:64000000}));
