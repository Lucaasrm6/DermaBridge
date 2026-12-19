"""Exploratory, NOT clinical. CC BY 4.0 PAD-UFES-20 v1, DOI 10.17632/zr7vgbcyr2.1.
Use: python pad_research.py metadata.csv. No identifiers or records exported.
"""
import sys,hashlib,json,csv,pathlib
import numpy as np
src=pathlib.Path(sys.argv[1])
assert hashlib.sha256(src.read_bytes()).hexdigest()=='14d145235cedb022548257acb0d84dcd949e2c916f65d2baa7c38ed5339e9527'
symptoms=['itch','grew','hurt','changed','bleed','elevation']
seen=set()
groups=[[],[]]
for r in csv.DictReader(src.open(encoding='utf-8')):
    pid=r['patient_id']
    key=(pid,r['lesion_id'])
    if key in seen or r['biopsed']!='True': continue
    seen.add(key)
    # Deterministic patient holdout, one record per biopsied lesion.
    hold=int(hashlib.sha256(pid.encode()).hexdigest(),16)%5==0
    groups[int(hold)].append(([{'True':1,'False':0}.get(r[f],.5) for f in symptoms]+[1], int(r['diagnostic'] in ('BCC','SCC','MEL'))))
(x,y),(z,t)=[(np.array(x),np.array(y)) for x,y in map(lambda g:zip(*g),groups)]
w=np.zeros(x.shape[1])
weight=np.where(y==1,.5/y.mean(),.5/(1-y.mean()))
for step in range(1800):
    prob=1/(1+np.exp(-(x@w)))
    w-=.2*(x.T@((prob-y)*weight)/len(x)+.01*np.r_[w[:-1],0])
score=z@w
pred=score>=0
diff=score[t==1,None]-score[t==0]
out=dict(research_only=True,source="10.17632/zr7vgbcyr2.1",features=symptoms+['intercept'],weights=w.round(6).tolist(),
 train=len(y),holdout=len(t),auc=round(float(((diff>0)+.5*(diff==0)).mean()),3),
 tp=int(pred[t==1].sum()),tn=int((~pred[t==0]).sum()),fp=int(pred[t==0].sum()),fn=int((~pred[t==1]).sum()))
print(json.dumps(out,indent=2))
pathlib.Path('pad_experiment.json').write_text(json.dumps(out,indent=2)+'\n')

