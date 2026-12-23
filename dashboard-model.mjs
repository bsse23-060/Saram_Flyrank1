export const fields=Object.freeze(["precision_at_50","roc_auc","avg_precision","recall","f1"]);
const names=new Set(["decision_tree","logistic_regression","random_forest","baseline_rules"]);
export function validateMetrics(data){
 if(!data||!Number.isSafeInteger(data.rows)||data.rows<=0||
   !Number.isSafeInteger(data.declining)||data.declining<0||data.declining>data.rows||
   !Array.isArray(data.models)||data.models.length!==names.size)throw Error("Invalid aggregate counts");
 const seen=new Set();
 for(const model of data.models){
  if(!model||!names.has(model.model)||seen.has(model.model))throw Error("Invalid model name");
  seen.add(model.model);
  for(const f of fields){
   const val=model[f];
   if(val!==null&&(!Number.isFinite(val)||val<0||val>1))throw Error("Invalid metric");
  }
 }
 return data;
}
export function sortModels(models,field){
 if(!fields.includes(field))throw Error("Unknown metric");
 return [...models].sort((a,b)=>(b[field]??-1)-(a[field]??-1)||a.model.localeCompare(b.model));
}
export function bestModels(sorted,field){
 if(!fields.includes(field))throw Error("Unknown metric");
 const best=sorted[0]?.[field];
 if(best===null||best===undefined)return [];
 return sorted.filter(m=>m[field]===best).map(m=>m.model);
}