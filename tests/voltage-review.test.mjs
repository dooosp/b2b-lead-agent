import test from 'node:test'
import assert from 'node:assert/strict'
import {run,replay} from '../scripts/voltage-review.mjs'
import { readFileSync } from 'node:fs'
import { buildPortfolioDemo } from '../scripts/lib/portfolio-v1.mjs'
import { createValidatedClaimRegistry } from '../knowledge/claim-registry/index.mjs'
import { buildPursuitRevisionSnapshot } from '../verticals/datacenter/pursuit-twin-v0.mjs'

const load = path => JSON.parse(readFileSync(new URL('../'+path,import.meta.url), 'utf8'))
const raw = load('eval/fixtures/portfolio-v1/claims.json')
const pack = load('verticals/datacenter/vertical-pack-v0.json')
const registry = createValidatedClaimRegistry(raw, { asOf: raw.evaluationAsOf })
const demo = buildPortfolioDemo()
const hold = 'INSUFFICIENT_EVIDENCE'
const checks = [
  ['R1', 0, null, 'kV', 'FIT'],
  ['R2', 1, null, 'kV', hold],
  ['R3', 2, null, 'kV', 'NOT_FIT'],
  ['R1 · V', 0, 22900, 'V', 'FIT'],
  ['R3 · V', 2, 33000, 'V', 'NOT_FIT'],
  ['R1 · 33 kV', 0, 33, 'kV', hold],
  ['R3 · 22.9 kV', 2, 22.9, 'kV', hold],
]
for (const [name,i,value,unit,expected] of checks) test('documented voltage '+name,()=>{

  const { opportunity, sourceRevision, observedAt } =
    structuredClone(demo.revisions[i].snapshot)
  if (value !== null) {
    Object.assign(opportunity.requirements[0].value, { value, unit })
  }
  const snap = buildPursuitRevisionSnapshot(
    { opportunity, sourceRevision, observedAt }, registry, pack)
  const actual = snap.evaluation.results[0].result
  assert.equal(actual,expected)
})
test('30 frozen excerpts, with distinct positive, hold and exclusion cases',()=>{
  const {rows}=run()
  assert.equal(new Set(rows.map(r=>r.id)).size,30)
  for (const route of ['FIT',hold,'NOT_FIT']) assert.equal(rows.filter(r=>r.expected===route).length,10)
  for (const r of rows) {
    assert.ok(r.cited,r.id)
    assert.equal(r.extracted,r.reference,r.id)
    assert.equal(r.actual,r.expected,r.id)
  }
})
test('incomplete and altered extracts are never advanced',()=>{
  const doc=['S01','Incoming 122 kV',22000]
  for (const pair of [['Incoming 22 kV','22 kV'],['Incoming 122 kV','22 kV'],['',null],['Incoming 122 kV',null]]) assert.equal(replay(doc,pair).actual,hold)
})
