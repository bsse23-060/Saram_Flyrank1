import {fields,validateMetrics,sortModels,bestModels,parseAggregateJSON,baselineDelta} from "./dashboard-model.mjs";
const summary=document.querySelector("#summary"),rows=document.querySelector("#models"),metric=document.querySelector("#metric"),rank=document.querySelector("#rank");
const headers=document.querySelectorAll("th[data-field]");
const byId=id=>document.getElementById(id);
let data=null,reference=null,source='Published starter report';
function render(){
 if(!data)return;
 const field=metric.value,label=metric.options[metric.selectedIndex].text,sorted=sortModels(data.models,field);
 byId('source').textContent=source;
 summary.textContent=data.rows.toLocaleString("en-US")+" aggregate rows scored; "+data.declining.toLocaleString("en-US")+" observed declining ("+(100*data.declining/data.rows).toFixed(1)+"%).";
 rows.replaceChildren(...sorted.map(m=>{
  const tr=document.createElement("tr"),name=document.createElement("th");name.scope="row";name.textContent=m.model;tr.append(name);
  for(const f of fields){const td=document.createElement("td");td.textContent=m[f]===null?"Unavailable":m[f].toFixed(3);tr.append(td);}
  const td=document.createElement('td'),delta=baselineDelta(data.models,m,field);
  td.textContent=delta===null?'Unavailable':Math.abs(delta)<.05?'0.0 pp':(delta>0?'+':'')+delta.toFixed(1)+' pp';
  tr.append(td);return tr;
 }));
 byId('deltaHeader').textContent=label+' vs baseline (pp)';
 headers.forEach(h=>{if(h.dataset.field===field)h.setAttribute("aria-sort","descending");else h.removeAttribute("aria-sort");});
 const best=bestModels(sorted,field);
 rank.textContent=best.length>0?(best.length>1?"Tied highest documented score for ":"Highest documented score for ")+label+": "+best.join(", "):"No documented scores for "+label+".";
 metric.disabled=false;
}
metric.addEventListener("change",render);
byId('apply').onclick=()=>{
 try{const parsed=parseAggregateJSON(byId('aggregate').value);data=parsed;source='Custom aggregate (not independently validated)';byId('importError').textContent='';render();}
 catch(error){byId('importError').textContent=error.message;}
};
byId('restore').onclick=()=>{
 if(!reference)return;
 data=reference;source='Published starter report';byId('importError').textContent='';render();
};
byId('template').onclick=()=>{if(reference)byId('aggregate').value=JSON.stringify(reference,null,2)};
try {
 const r=await fetch("./metrics.json");if(!r.ok)throw new Error("Metrics unavailable");
 reference=validateMetrics(await r.json());
 byId('restore').disabled=false;
 byId('template').disabled=false;
 // Do not overwrite a custom import made before the fetch resolved.
 if(!data){data=reference;render();}
} catch {
 if(!data){summary.textContent="Published aggregate metrics could not be loaded or validated. See the repository report.";metric.disabled=true;rows.replaceChildren();rank.textContent="";}
}
