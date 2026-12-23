import {fields,validateMetrics,sortModels,bestModels} from "./dashboard-model.mjs";
const summary=document.querySelector("#summary"),rows=document.querySelector("#models"),metric=document.querySelector("#metric"),rank=document.querySelector("#rank");
const headers=document.querySelectorAll("th[data-field]");
try {
 const r=await fetch("./metrics.json");if(!r.ok)throw new Error("Metrics unavailable");
 const data=validateMetrics(await r.json());
 summary.textContent=data.rows.toLocaleString("en-US")+" reference rows scored; "+data.declining.toLocaleString("en-US")+" observed declining ("+(100*data.declining/data.rows).toFixed(1)+"%).";
 function render(){
  const field=metric.value,label=metric.options[metric.selectedIndex].text,sorted=sortModels(data.models,field);
  rows.replaceChildren(...sorted.map(m=>{
   const tr=document.createElement("tr"),name=document.createElement("th");name.scope="row";name.textContent=m.model;tr.append(name);
   for(const f of fields){const td=document.createElement("td");td.textContent=m[f]===null?"Unavailable":m[f].toFixed(3);tr.append(td);}
   return tr;
  }));
  headers.forEach(h=>{if(h.dataset.field===field)h.setAttribute("aria-sort","descending");else h.removeAttribute("aria-sort");});
  const best=bestModels(sorted,field);
  rank.textContent=best.length>0?(best.length>1?"Tied highest documented score for ":"Highest documented score for ")+label+": "+best.join(", "):"No documented scores for "+label+".";
 }
 metric.addEventListener("change",render);render();metric.disabled=false;
} catch {summary.textContent="Published aggregate metrics could not be loaded or validated. See the repository report.";metric.disabled=true;rows.replaceChildren();rank.textContent="";}