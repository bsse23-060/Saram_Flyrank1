import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fields,validateMetrics,sortModels,bestModels,parseAggregateJSON,baselineDelta,comparePair} from "../docs/dashboard-model.mjs";
const fixture=()=>JSON.parse(readFileSync(new URL("../docs/metrics.json",import.meta.url),"utf8"));
test("published reference metrics validate and sort descending without altering the source",()=>{
 const data=validateMetrics(fixture()),initial=structuredClone(data);
 for(const f of fields){
  const sorted=sortModels(data.models,f);
  assert.equal(sorted[0].model,"random_forest");
  assert.ok(sorted.every((m,i)=>i===0||(m[f]??-1)<=(sorted[i-1][f]??-1)));
 }
 assert.deepEqual(data,initial);
});
test("unavailable scores and genuine ties create accurate summaries",()=>{
 const data=fixture(),f="recall";
 for(const model of data.models)model[f]=null;
 assert.deepEqual(bestModels(sortModels(data.models,f),f),[]);
 data.models[0][f]=data.models[1][f]=0;
 assert.deepEqual(bestModels(sortModels(data.models,f),f),["decision_tree","logistic_regression"]);
});
test("malformed, duplicate, negative and zero-denominator aggregates are rejected",()=>{
 for(const corrupt of [
  d=>d.rows=0,d=>d.declining=d.rows+1,d=>d.models[1].model=d.models[0].model,
  d=>delete d.models[0].roc_auc,d=>d.models[0].f1=NaN,d=>d.models[0].f1=-.001,
  d=>d.models[0].roc_auc="0.8",d=>d.models[0].recall=1.01,d=>d.models.pop()
 ]){const data=fixture();corrupt(data);assert.throws(()=>validateMetrics(data));}
 assert.throws(()=>sortModels(fixture().models,"wrong"));
});
test('custom aggregate imports accept reference or valid hypothetical data, rejects private row payloads',()=>{
 const reference=fixture();
 const data=parseAggregateJSON(JSON.stringify(reference));
 assert.equal(data.rows,reference.rows);
 assert.ok(Math.abs(baselineDelta(data.models,data.models.find(m=>m.model==='random_forest'),'precision_at_50')-50)<1e-9);
 assert.equal(baselineDelta(data.models,data.models[0],'recall'),null);
 const custom=fixture();custom.rows=100;custom.declining=20;custom.models[0].roc_auc=.9;
 assert.equal(sortModels(parseAggregateJSON(JSON.stringify(custom)).models,'roc_auc')[0].model,'decision_tree');
 for(const x of ['not json','{}','x'.repeat(16001), JSON.stringify({...reference,records:[{}]}), JSON.stringify({...reference,models:reference.models.map(m=>({...m,url:'x'}))})])assert.throws(()=>parseAggregateJSON(x));
});

test('pairwise comparison uses all published metrics, independently of the table sort',()=>{
 const models=fixture().models, row=(a,b)=>comparePair(models,a,b);
 const pair=row('random_forest','decision_tree');
 assert.deepEqual(pair.map(x=>x.field),[...fields]);
 assert.deepEqual(pair.map(x=>Math.round(x.delta*10)),[200,8,43,28,6]);
 assert.ok(pair.every(x=>x.direction==='higher'));
 assert.ok(row('decision_tree','random_forest').every(x=>x.direction==='lower'));
 assert.deepEqual(row('baseline_rules','random_forest').map(x=>x.direction),['lower','lower','lower','unavailable','unavailable']);
});
test('pairwise comparison handles ties at zero, tiny differences and unreported scores',()=>{
 const models=fixture().models,[left,right]=models;
 for(const f of fields)left[f]=right[f]=0;
 left.f1=0.000001;right.recall=null;
 const result=comparePair(models,left.model,right.model);
 assert.deepEqual(result.map(x=>x.direction),['tie','tie','tie','unavailable','higher']);
 assert.equal(result[3].delta,null);
 assert.throws(()=>comparePair(models,left.model,left.model));
 assert.throws(()=>comparePair(models,left.model,'absent'));
});
