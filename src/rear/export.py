"""numbers of a trained network as bytes for the page. usage: export.py numbers.pkl weights.json"""
import sys, pickle, json, base64, numpy as np
from net import C, D, DIL
p = pickle.load(open(sys.argv[1], 'rb')); w = {}
names = {'in': 'in', 'inb': 'inb', 'q': 'q', 'k': 'k', 'kd': 'kd', 'cp': 'cp', 'cpb': 'cpb', 'ln': 'ln', 'lnb': 'lnb', **{f'{a}{i}': f'{a}{i}' for i in range(len(DIL)) for a in 'wbcgs'}}
for k in names:
    a = np.asarray(p[k], np.float32); a = a.reshape(1, -1) if a.ndim < 2 else a; a = a.reshape(-1, a.shape[-1]); n = a.shape[-1] if a.shape[0] > 1 else 1
    v = a if n > 1 else a.reshape(-1, 1); sc = np.maximum(np.abs(v).max(0), 1e-8) / 127; q = np.clip(np.round(v / sc), -127, 127).astype(np.int8); w[k] = [n, [float(f'{s:.4g}') for s in sc], base64.b64encode((q if n > 1 else q.ravel()).tobytes()).decode()]
json.dump({'C': C, 'D': D, 'dil': DIL, 'w': w}, open(sys.argv[2], 'w'), separators=(',', ':')); import gzip, os; print(os.path.getsize(sys.argv[2]) // 1000, 'KB, packed', len(gzip.compress(open(sys.argv[2], 'rb').read(), 9)) // 1000, 'KB')
