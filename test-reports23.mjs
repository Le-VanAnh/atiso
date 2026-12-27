import assert from 'node:assert/strict'
import reports from './reports23.js'
let now=0,n=0
const r=reports(async(q,owner)=>({rfm:owner?['QA']:[],sequence:++n}),()=>now)
const q={from:'2026-12-01',to:'2026-12-27'}
const copies=await Promise.all(Array.from({length:20},()=>r.get(q,true)))
assert.equal(n,1)
assert(copies.every(x=>x.sequence===1))
assert.deepEqual((await r.get(q,false)).rfm,[])
assert.equal((await r.get(q,true)).cached,true)
assert.equal((await r.get({...q,refresh:true},true)).sequence,3)
assert.equal((await r.get({...q,from:'2026-12-02'},true)).cached,false)
now=60001
assert.equal((await r.get(q,true)).cached,false)
r.invalidate()
const p=r.get(q,true)
r.invalidate()
await p
assert.equal((await r.get(q,true)).cached,false)
console.log('PASS report role isolation, 20 concurrent calls coalesced, manual refresh, date scope, expiry and invalidation during compute')
