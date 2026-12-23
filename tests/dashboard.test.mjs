import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fields,validateMetrics,sortModels,bestModels} from "../docs/dashboard-model.mjs";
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