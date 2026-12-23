const summary=document.querySelector("#summary"),rows=document.querySelector("#models"),metric=document.querySelector("#metric"),rank=document.querySelector("#rank");
const fields=["precision_at_50","roc_auc","avg_precision","recall","f1"];
try {
  const r=await fetch("./metrics.json");if(!r.ok)throw new Error("Metrics unavailable");
  const data=await r.json();
  summary.textContent=`${data.rows.toLocaleString("en-US")} reference rows scored; ${data.declining.toLocaleString("en-US")} observed declining (${(100*data.declining/data.rows).toFixed(1)}%).`;
  function render(){const sorted=[...data.models].sort((a,b)=>(b[metric.value]??-1)-(a[metric.value]??-1)||a.model.localeCompare(b.model));rows.replaceChildren(...sorted.map(m=>{const tr=document.createElement("tr");for(const value of [m.model,...fields.map(f=>m[f]===null?"Unavailable":m[f].toFixed(3))]){const td=document.createElement("td");td.textContent=value;tr.append(td);}return tr;}));rank.textContent="Highest documented score for "+metric.options[metric.selectedIndex].text+": "+sorted[0].model;}
  metric.addEventListener("change",render);render();
} catch {summary.textContent="Published aggregate metrics could not be loaded. See the repository report.";metric.disabled=true;}
