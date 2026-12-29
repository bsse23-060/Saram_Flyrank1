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
// Aggregate-only import. Do not accept arbitrary nested/raw row data.
export function parseAggregateJSON(text){
 if(typeof text!=='string'||text.length>16000)throw Error('Aggregate JSON must be at most 16,000 characters.');
 let data;
 try{data=JSON.parse(text)}catch{throw Error('Invalid JSON. Copy an aggregate metrics object.');}
 if(!data||(data.scope!==undefined&&(typeof data.scope!=='string'||data.scope.length>200))||Object.keys(data).some(k=>!['rows','declining','models','scope'].includes(k))||
    !Array.isArray(data.models)||data.models.some(m=>!m||Object.keys(m).some(k=>!['model',...fields].includes(k))))
  throw Error('Use aggregate counts and the four model metrics only; do not enter individual rows.');
 return validateMetrics(data);
}
export function baselineDelta(models,model,field){
 if(!fields.includes(field))throw Error('Unknown metric');
 const baseline=models.find(m=>m.model==='baseline_rules')?.[field];
 const value=model[field];
 if(!Number.isFinite(value)||!Number.isFinite(baseline))return null;
 return (value-baseline)*100;
}

// A null metric is unreported, not zero. Never average unlike measures.
export function comparePair(models,leftName,rightName){
 const left=models.find(m=>m.model===leftName),right=models.find(m=>m.model===rightName);
 if(!left||!right||left===right)throw Error('Choose two different models.');
 return fields.map(field=>{
  const a=left[field],b=right[field];
  const direction=a===null||b===null?'unavailable':a===b?'tie':a>b?'higher':'lower';
  return {field,direction,delta:direction==='unavailable'?null:(a-b)*100};
 });
}
