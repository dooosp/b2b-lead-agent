// Offline replay. No model call, customer data or final purchasing decision.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {buildPortfolioDemo} from './lib/portfolio-v1.mjs'
import {createValidatedClaimRegistry} from '../knowledge/claim-registry/index.mjs'
import {buildPursuitRevisionSnapshot} from '../verticals/datacenter/pursuit-twin-v0.mjs'
const read = path => JSON.parse(readFileSync(new URL('../'+path, import.meta.url),'utf8'))
const fixtures = name => read('eval/fixtures/voltage-review/'+name+'.json')
const pack = read('verticals/datacenter/vertical-pack-v0.json')
const raw = read('eval/fixtures/portfolio-v1/claims.json')
const demo = buildPortfolioDemo()
export const HOLD = 'INSUFFICIENT_EVIDENCE'
const route = v => v === null ? HOLD : v <= 24000 ? 'FIT' : 'NOT_FIT'
function volts(s) {
  const m = s?.match(/^(\d+(?:[ ,]\d{3})*(?:\.\d+)?)\s*(kV|V)$/i)
  if (!m) return null
  const v = Number(m[1].replace(/[ ,]/g,''))*(m[2].toLowerCase()==='kv'?1000:1)
  return Number.isSafeInteger(v) && v>0 ? v : null
}
// A reviewed fixture supplies the simulated authority. Never authenticate an
// unreviewed model response by inserting it as a verified production claim.
export function replay([id,document,entry], [quote,token]) {
  const cited = !!quote && document.includes(quote) &&
    (token===null || (quote.match(/\d+(?:[ ,]\d{3})*(?:\.\d+)?\s*(?:kV|V)\b/ig)?.includes(token) && volts(token)!==null))
  const extracted = cited ? volts(token) : null
  const first = volts(document.match(/\d+(?:[ ,]\d{3})*(?:\.\d+)?\s*(?:kV|V)\b/i)?.[0])
  let actual=HOLD, reason='NO_CONFIRMED_VALUE'
  if (!cited) reason='CHECK_SOURCE'
  else if (extracted!==null && entry!==null) {
    const input=structuredClone(raw)
    const claim=input.claims.find(x=>x.claimKey==='req_voltage_22_9kv')
    claim.value.value=extracted
    claim.value.unit='V'
    claim.evidence[0].directQuote=quote
    claim.evidence[0].sourceTitle='Synthetic '+id
    claim.statement=quote
    const registry=createValidatedClaimRegistry(input,{asOf:input.evaluationAsOf})
    const {opportunity,sourceRevision,observedAt}=structuredClone(demo.revisions[0].snapshot)
    const req=opportunity.requirements[0]
    req.value.value=entry
    req.value.unit='V'
    req.evidenceClaimRefs=[claim.claimKey]
    sourceRevision.evidenceClaimRefs=['stage_basic_design',claim.claimKey]
    const fit=buildPursuitRevisionSnapshot({opportunity,sourceRevision,observedAt},registry,pack).evaluation.results[0]
    actual=fit.result
    reason=fit.reasons[0].code
  }
  return {id,document,entry,quote,token,cited,extracted,first,baseline:route(first),
    actual,reason}
}
export function run() {
  const extractions=fixtures('extractions')
  const scored=fixtures('documents').map(doc=>replay(doc,extractions[doc[0]]))
  const references=fixtures('expected')
  const rows=scored.map(r=>{
    const reference=references[r.id]
    return {...r,reference,expected:r.entry===reference?route(reference):HOLD}
  })
  const count=fn=>rows.filter(fn).length
  const score=key=>({matches:count(r=>r[key]===r.expected),falseAdvance:count(r=>r[key]==='FIT'&&r.expected!=='FIT'),unnecessaryHold:count(r=>r[key]===HOLD&&r.expected!==HOLD)})
  return {synthetic:true, independent:false, modelCall:false, humanTrials:0, candidateV:24000,
    summary:{n:rows.length,firstCorrect:count(r=>r.first===r.reference), cited:count(r=>r.cited), fieldMatch:count(r=>r.extracted===r.reference),firstVoltage:score('baseline'),reviewedReplay:score('actual')}, rows}
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) console.log(JSON.stringify(run(),null,2))
