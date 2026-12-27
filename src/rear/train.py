"""trains the network that drafts a back; goes on from its last state when it was interrupted. usage: train.py STEPS
pairs.pkl: a list of {id, fam, f, b, pal, w}: front and back as arrays of colour numbers (0 nothing, 1 outline; the back mirrored, so that both have the same outline), the palette in OKLab, a number that near-duplicates share, and how often a pair is shown"""
import sys, time, pickle, os, jax, jax.numpy as jnp, numpy as np, optax
from functools import partial
from net import *
name, total = 'numbers', int(sys.argv[1]); rng = np.random.default_rng(int(time.time()) % 100000)
PAIRS = pickle.load(open('pairs.pkl', 'rb')); fams = sorted({e['fam'] for e in PAIRS}); hold = set(np.random.default_rng(3).permutation(fams)[:max(1, len(fams) // 16)].tolist()); test = [e for e in PAIRS if e['fam'] in hold]; real = [e for e in PAIRS if e['fam'] not in hold]; SRC = [(real, np.array([e.get('w', 1) for e in real], float), 1)]
BK = [(32, 24), (32, 32), (40, 24), (40, 32), (40, 40), (40, 48), (56, 40), (48, 64), (56, 64), (64, 96), (88, 120), (112, 136), (152, 184)]; NB = [24, 20, 20, 16, 12, 10, 9, 6, 6, 3, 2, 1, 1]
def bucket(e):
    H, W = e['f'].shape; l = [i for i, (h, w) in enumerate(BK) if H <= h and W <= w]; return min(l, key=lambda i: BK[i][0] * BK[i][1]) if l else -1
train, wt = [], []
for l, w, s in SRC:
    w = w / w.sum() * s
    for e, q in zip(l, w):
        e['bk'] = bucket(e)
        if e['bk'] >= 0: train.append(e); wt.append(q)
wt = np.array(wt); bk = np.array([e['bk'] for e in train]); idx = [np.nonzero(bk == k)[0] for k in range(len(BK))]; pb = np.array([wt[i].sum() for i in idx]) / np.array(NB); pb /= pb.sum()
for e in test: e['bk'] = bucket(e)
def jitter(P):
    P = P.copy(); a = rng.uniform(-np.pi, np.pi) if rng.random() < 0.3 else rng.normal(0, 0.12); c, s = np.cos(a), np.sin(a); P[1:, 1:] = P[1:, 1:] @ np.array([[c, s], [-s, c]]) * rng.uniform(0.75, 1.2); P[1:, 0] = np.clip(P[1:, 0] * rng.uniform(0.85, 1.12) + rng.normal(0, 0.03), 0.05, 1); P[1:] += rng.normal(0, 0.012, P[1:].shape); return P.astype(np.float32)
def make(l, aug, k):
    pad = BK[k]; O = []
    for e in l:
        f, b, P = e['f'], e['b'], e['pal']
        if aug:
            if rng.random() < 0.5: f, b = f[:, ::-1], b[:, ::-1]
            P = jitter(P)
        H, W = f.shape; ft, oh, ds, ar, has, pc = feats(f, P, 6, pad); on = np.pad(f > 0, 1); inn = (f > 0) & on[:-2, 1:-1] & on[2:, 1:-1] & on[1:-1, :-2] & on[1:-1, 2:]
        t = np.zeros(pad, np.int32); t[pad[0] - H:, :W] = b; m = np.zeros(pad, np.float32); m[pad[0] - H:, :W] = (inn & (has[np.minimum(b, 5)] > 0)) * np.where(f != b, 1.4, 1.0); O.append((ft, oh, ds, ar, has, pc, t, m))
    return [np.stack(z) for z in zip(*O)]
def loss(p, bt, T):
    ft, oh, ds, ar, has, pc, t, m = bt; tot = 0; n = jnp.maximum(m.sum((1, 2)), 1); w = (n ** -0.35)[:, None, None] * m; outs = run(p, ft, oh, ds, ar, has, pc, T)
    for i, lg in enumerate(outs): ce = -jnp.take_along_axis(jax.nn.log_softmax(lg, -1), t[..., None], -1)[..., 0]; tot = tot + (ce * w).sum() / w.sum() * (1.0 if i == len(outs) - 1 else 0.4)
    return tot
sch = optax.warmup_cosine_decay_schedule(1e-4, 3e-3, 200, total, 3e-5); opt = optax.chain(optax.clip_by_global_norm(1.0), optax.adamw(sch, weight_decay=3e-4))
p = init(jax.random.PRNGKey(1)); st = opt.init(p); s = 0; ck = name + '.state'
if os.path.exists(ck): p, st, s = pickle.load(open(ck, 'rb')); print('goes on at', s)
@partial(jax.jit, static_argnums=3)
def up(p, st, bt, T): l, g = jax.value_and_grad(loss)(p, bt, T); u, st = opt.update(g, st, p); return optax.apply_updates(p, u), st, l
f2 = jax.jit(lambda p, bt: run(p, *bt[:6], 2)[-1].argmax(-1))
def evaluate(p):
    acc = []
    for k in range(len(BK)):
        q = [e for e in test if e['bk'] == k]
        for i in range(0, len(q), NB[k]):
            c = q[i:i + NB[k]]; bt = make(c + [c[0]] * (NB[k] - len(c)), False, k); o = np.array(f2(p, bt)); lab = bt[1].argmax(-1)
            for j, e in enumerate(c): m = bt[7][j] > 0; g = (o[j] == bt[6][j]); ch = m & (lab[j] != bt[6][j]); acc.append((g[m].mean(), (lab[j] == bt[6][j])[m].mean(), g[ch].mean() if ch.any() else 1, g[m & ~ch].mean()))
    return np.array(acc).mean(0)
print(name, len(train), 'to learn,', len(test), 'to test; steps per size', dict(zip(map(str, BK), pb.round(3))), flush=True); t0 = time.time(); ls = []
def keep():
    pickle.dump((jax.tree_util.tree_map(np.array, p), jax.tree_util.tree_map(np.array, st), s), open(ck + '.new', 'wb')); os.replace(ck + '.new', ck); pickle.dump(jax.tree_util.tree_map(np.array, p), open(name + '.pkl', 'wb'))
while s < total:
    k = rng.choice(len(BK), p=pb); w = wt[idx[k]]; l = [train[i] for i in rng.choice(idx[k], NB[k], p=w / w.sum())]; p, st, v = up(p, st, make(l, True, k), 1 if s < total * 0.2 else 2); ls.append(float(v)); s += 1
    if s % 100 == 0: keep()
    if s % 500 == 0 or s == 100: a = evaluate(p); print(s, f'{(time.time() - t0) / 60:.1f} min', 'loss', round(np.mean(ls[-300:]), 4), f'agree {a[0]:.4f} (front {a[1]:.3f}), changes found {a[2]:.3f}, kept {a[3]:.3f}', flush=True)
keep(); print('done', f'{(time.time() - t0) / 60:.1f} min')
