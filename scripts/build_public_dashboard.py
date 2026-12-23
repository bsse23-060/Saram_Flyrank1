"""Export aggregate metrics only from the committed reference model report."""
from pathlib import Path
import argparse, json, re
ROOT=Path(__file__).resolve().parents[1]
report=ROOT/"outputs/model_report.md"
out=ROOT/"docs/metrics.json"
def parse_aggregate(text):
    models=[]
    for line in text.splitlines():
        m=re.fullmatch(r"\| (decision_tree|logistic_regression|random_forest|baseline_rules) \| (.+) \|",line)
        if m:
            values=[None if v.strip()=="-" else float(v.strip()) for v in m[2].split("|")]
            if len(values)!=5 or any(v is not None and not 0<=v<=1 for v in values):raise ValueError("Invalid metrics")
            models.append(dict(zip(("model","roc_auc","avg_precision","precision_at_50","recall","f1"),[m[1],*values])))
    if len(models)!=4 or len({m["model"] for m in models})!=4:raise ValueError("Expected four reference models")
    row_count=re.search(r"Rows scored: ([\d,]+)",text)
    decline_count=re.search(r"Declining-label rows: ([\d,]+)",text)
    if row_count is None or decline_count is None:raise ValueError("Missing aggregate counts")
    rows=int(row_count[1].replace(",",""))
    declining=int(decline_count[1].replace(",",""))
    if not 0<rows or not 0<=declining<=rows:raise ValueError("Invalid aggregate counts")
    return {"rows":rows,"declining":declining,"models":models,"scope":"Committed starter report; retrospective client holdout, not future prediction."}

def main():
    p=argparse.ArgumentParser();p.add_argument("--check",action="store_true");a=p.parse_args()
    result=json.dumps(parse_aggregate(report.read_text(encoding="utf-8")),indent=2,ensure_ascii=False)+"\n"
    if a.check:
        if out.read_text(encoding="utf-8") != result:raise SystemExit("Dashboard metrics stale: run build_public_dashboard.py")
    else:out.write_text(result,encoding="utf-8")
if __name__=="__main__": main()
