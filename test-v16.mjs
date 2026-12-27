import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import security from './security16.js'
import marketing from './marketing16.js'
import crypto from 'node:crypto'
const db=new DatabaseSync(':memory:')
const tx=f=>{db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
const secret='JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
process.env.ADMIN_TOTP_JSON=JSON.stringify({admin:secret})
process.env.REQUIRE_ADMIN_TOTP='yes'
const s=security({db,tx}),admin={role:'owner',username:'admin'}
assert.equal(s.check(admin,''),false)
assert.equal(s.check({role:'owner',username:'other'},'123456'),false)
assert.equal(s.check({role:'staff',username:'staff'},''),true)
const otp=security.totp(secret,Math.floor(Date.now()/30000))
assert.equal(s.check(admin,otp),true)
assert.equal(s.check(admin,otp),false)
for(let i=0;i<120;i++)assert(s.limiter({socket:{remoteAddress:'test'}},'/api/login'))
assert(!s.limiter({socket:{remoteAddress:'test'}},'/api/login'))
process.env.META_CAPI_TOKEN='dummy';process.env.META_PIXEL_ID='123456789'
process.env.META_GRAPH_VERSION='v99.0';process.env.SITE_URL='https://example.invalid'
const m=marketing({db});assert(m.on)
const items=[{id:1,qty:2,price:100000}]
m.queue('no',200000,items,{},'0900000000','')
m.queue('partner',200000,items,{adsConsent:true},'0900000000','ctv1')
m.queue('yes',200000,items,{adsConsent:true},'0900000000','')
m.queue('yes',200000,items,{adsConsent:true},'0900000000','')
assert.equal(db.prepare('SELECT count(*) n FROM meta16').get().n,1)
const event=JSON.parse(db.prepare('SELECT payload FROM meta16').get().payload)
assert.equal(event.event_id,'yes')
assert.equal(event.user_data.ph[0],crypto.createHash('sha256').update('84900000000').digest('hex'))
assert.equal(event.custom_data.value,200000)
db.close()
console.log('PASS V16 TOTP, replay, role exemption, limit, consent, CAPI outbox dedup & hash (no network)')
