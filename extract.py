"""Extract numeric buffers only. Never execute an external pickle."""
import hashlib,pickletools,sys,pathlib,struct
blob=pathlib.Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(blob).hexdigest()=="7f87cb380de195d8ef2a33ac0c36713933e7e97f8a31269f2cbd277f3eb12adf"
values={p:v for _,v,p in pickletools.genops(blob) if isinstance(v,bytes)}
assert struct.unpack('<3i',values[140952])==(171,153,143)
assert values[150178].decode('utf-32le').replace('\0','')=='acnedryoil'
gamma=next(v for p,v in values.items() if 644<p<672)
print(struct.unpack('<d',gamma))
out=gamma+b''.join(values[i] for i in [149069,149743,148528,141010,2665])
assert len(out)==8*(78+467*39)
pathlib.Path('public/aaina.bin').write_bytes(out)
