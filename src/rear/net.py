"""the small network behind the first draft of the back: every cell chooses one of the colours of the drawing"""
import jax, jax.numpy as jnp, numpy as np
C, D, F0, F1 = 32, 24, 10, 6
DIL = [1, 2, 4, 8, 1, 2, 4, 1]
SH = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 0), (0, 1), (1, -1), (1, 0), (1, 1)]
def init(key, C=C, D=D, dil=DIL):
    ks = iter(jax.random.split(key, 64)); g = lambda s, sc: jax.random.normal(next(ks), s) * sc
    p = {'in': g((F0 + F1, C), 0.35), 'inb': jnp.zeros(C)}
    for i, _ in enumerate(dil): p[f'w{i}'] = g((3, 3, C, C), 0.8 / np.sqrt(9 * C)); p[f'b{i}'] = jnp.zeros(C); p[f'c{i}'] = g((C,), 0.2); p[f'g{i}'] = g((C,), 0.2); p[f's{i}'] = jnp.full((C,), 0.3)
    p['q'] = g((C, D), 0.15); p['k'] = g((C, D), 0.15); p['kd'] = g((5, D), 0.3); p['cp'] = jnp.zeros((C,)); p['cpb'] = jnp.array(1.5); p['ln'] = jnp.zeros((C,)); p['lnb'] = jnp.array(0.0)
    return p
def conv(h, w, d): return jax.lax.conv_general_dilated(h, w, (1, 1), 'SAME', rhs_dilation=(d, d), dimension_numbers=('NHWC', 'HWIO', 'NHWC'))
def step(p, x, oh, desc, area, has, dil=DIL):
    """x: features, oh: one-hot labels (B,H,W,K) with 0 = outside, desc (B,K,5), area (B,K) cells per label, has (B,K) which labels may be chosen"""
    h = x @ p['in'] + p['inb']; on = 1 - oh[..., :1]; h = h * on
    inv = 1 / jnp.maximum(area, 1); tot = 1 / jnp.maximum(area[:, 1:].sum(1), 1)
    def pools(h):
        cm = (jnp.swapaxes(oh.reshape(h.shape[0], -1, oh.shape[-1]), 1, 2) @ h.reshape(h.shape[0], -1, h.shape[-1])) * inv[..., None]; gm = h.sum((1, 2)) * tot[:, None]; return cm, gm
    B, H, W, c = h.shape; o2 = oh.reshape(B, H * W, -1)
    for i, d in enumerate(dil):
        cm, gm = pools(h); u = conv(h, p[f'w{i}'], d) + (o2 @ cm).reshape(h.shape) * p[f'c{i}'] + gm[:, None, None] * p[f'g{i}'] + p[f'b{i}']
        h = (h + jax.nn.relu(u) * p[f's{i}']) * on
    cm, _ = pools(h); key = cm @ p['k'] + desc @ p['kd']; lg = jnp.einsum('bhwd,bkd->bhwk', h @ p['q'], key) / np.sqrt(p['q'].shape[1])
    lg = lg + oh * ((h @ p['cp']) + p['cpb'])[..., None]; lg = lg.at[..., 1].add(h @ p['ln'] + p['lnb']); return jnp.where(has[:, None, None] > 0, lg, -1e9)
def second(lg, pal, oh):
    """what the first pass thinks, as extra features: line, same as the front, the colour it expects"""
    pr = jax.nn.softmax(lg, -1); on = 1 - oh[..., :1]; col = jnp.einsum('bhwk,bkc->bhwc', pr, pal); return jnp.concatenate([on, pr[..., 1:2], (pr * oh).sum(-1, keepdims=True), col], -1) * on
def run(p, x, oh, desc, area, has, pal, T=2, dil=DIL):
    out = []; e = jnp.zeros(x.shape[:3] + (F1,))
    for t in range(T): lg = step(p, jnp.concatenate([x, e], -1), oh, desc, area, has, dil); out.append(lg); e = second(lg, pal, oh)
    return out
def feats(f, pal, K=6, pad=None):
    """one drawing (front coordinates, labels 0..) as the arrays the network reads"""
    H, W = f.shape; PH, PW = pad or (H, W); lab = np.zeros((PH, PW), np.int64); lab[PH - H:, :W] = f; oh = np.eye(K, dtype=np.float32)[lab]; P = np.zeros((K, 3), np.float32); n = min(len(pal), K - 1); P[1:n + 1] = pal[:n]; P[1] = 0
    ys, xs = np.nonzero(f); cx = (xs.min() + xs.max()) / 2; w = f > 0; cm = (np.arange(W) * w.sum(0)).sum() / w.sum(); cx = (cx + cm) / 2
    y = np.repeat(((PH - 1 - np.arange(PH))[:, None]), PW, 1).astype(np.float32); x = np.repeat(np.abs(np.arange(PW) - cx)[None], PH, 0).astype(np.float32); on = (lab > 0)[..., None]
    ft = np.concatenate([on, oh[..., 1:2], (P[lab] - [0.5, 0, 0]) * [2, 5, 5] * (lab > 1)[..., None], np.stack([y / 38, y / H, x / 19, x / H * 2, np.full_like(y, np.log2(H / 38))], -1)], -1).astype(np.float32) * on
    area = oh.sum((0, 1)); has = (area > 0).astype(np.float32); has[0] = 0; ds = np.zeros((K, 5), np.float32); ds[:, :3] = (P - [0.5, 0, 0]) * [2, 5, 5]; ds[1] = 0; ds[1, 3] = 1; ds[:, 4] = area / max(1, w.sum()); ds[0] = 0
    pc = (P - [0.5, 0, 0]) * [2, 5, 5]; pc[0] = 0; pc[1] = 0; return ft, oh, ds, area, has, pc.astype(np.float32)
