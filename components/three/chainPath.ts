import * as THREE from "three";

/**
 * Closed chain path around two sprockets (rear = large, front = small), in the XY plane.
 * Radii come from tooth counts so that one tooth = one chain pitch along the pitch circle.
 * The sprocket distance is solved so the loop length is an exact number of links.
 */
export interface ChainPath {
  pitch: number;
  links: number;
  length: number;
  rear: { c: THREE.Vector2; r: number; teeth: number };
  front: { c: THREE.Vector2; r: number; teeth: number };
  /** writes position + unit tangent for arc-length s (any real number, wraps) */
  sample: (s: number, pos: THREE.Vector2, tan: THREE.Vector2) => void;
  /** sprocket rotation (radians) that keeps teeth meshed with a chain advanced by `offset` */
  rearAngle: (offset: number) => number;
  frontAngle: (offset: number) => number;
}

export function buildChainPath({
  pitch = 0.5,
  rearTeeth = 28,
  frontTeeth = 14,
  approxDistance = 5.6,
} = {}): ChainPath {
  const R1 = (rearTeeth * pitch) / (2 * Math.PI);
  const R2 = (frontTeeth * pitch) / (2 * Math.PI);

  const lengthFor = (d: number) => {
    const a = Math.asin((R1 - R2) / d);
    const t = Math.sqrt(d * d - (R1 - R2) ** 2);
    return 2 * t + R2 * (Math.PI - 2 * a) + R1 * (Math.PI + 2 * a);
  };

  const links = 2 * Math.round(lengthFor(approxDistance) / pitch / 2); // even → inner/outer plates alternate cleanly
  const target = links * pitch;
  // bisection for distance → exact loop length
  let lo = R1 - R2 + 0.01;
  let hi = approxDistance * 2;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (lengthFor(mid) < target) lo = mid;
    else hi = mid;
  }
  const d = (lo + hi) / 2;
  const a = Math.asin((R1 - R2) / d);
  const tanLen = Math.sqrt(d * d - (R1 - R2) ** 2);

  const c1 = new THREE.Vector2(-d / 2, 0); // rear
  const c2 = new THREE.Vector2(d / 2, 0); // front
  const nUp = new THREE.Vector2(Math.sin(a), Math.cos(a));
  const nDn = new THREE.Vector2(Math.sin(a), -Math.cos(a));

  const T1u = c1.clone().addScaledVector(nUp, R1);
  const T2u = c2.clone().addScaledVector(nUp, R2);
  const T2d = c2.clone().addScaledVector(nDn, R2);
  const T1d = c1.clone().addScaledVector(nDn, R1);

  const phiU = Math.atan2(nUp.y, nUp.x);
  const arc2 = R2 * (Math.PI - 2 * a);
  const arc1 = R1 * (Math.PI + 2 * a);
  const seg = [tanLen, arc2, tanLen, arc1];
  const L = seg[0] + seg[1] + seg[2] + seg[3];

  const dirTop = T2u.clone().sub(T1u).normalize();
  const dirBot = T1d.clone().sub(T2d).normalize();

  const sample = (sIn: number, pos: THREE.Vector2, tan: THREE.Vector2) => {
    let s = ((sIn % L) + L) % L;
    if (s < seg[0]) {
      pos.copy(T1u).addScaledVector(dirTop, s);
      tan.copy(dirTop);
      return;
    }
    s -= seg[0];
    if (s < seg[1]) {
      // clockwise around front sprocket
      const th = phiU - s / R2;
      pos.set(c2.x + R2 * Math.cos(th), c2.y + R2 * Math.sin(th));
      tan.set(Math.sin(th), -Math.cos(th));
      return;
    }
    s -= seg[1];
    if (s < seg[2]) {
      pos.copy(T2d).addScaledVector(dirBot, s);
      tan.copy(dirBot);
      return;
    }
    s -= seg[2];
    // clockwise around rear sprocket, starting at lower tangent point
    const phiD = Math.atan2(nDn.y, nDn.x);
    const th = phiD - s / R1;
    pos.set(c1.x + R1 * Math.cos(th), c1.y + R1 * Math.sin(th));
    tan.set(Math.sin(th), -Math.cos(th));
  };

  const phiD = Math.atan2(nDn.y, nDn.x);
  const rearStart = seg[0] + seg[1] + seg[2];
  const rearAngle = (offset: number) => phiD - (offset - rearStart) / R1;
  const frontAngle = (offset: number) => phiU - (offset - seg[0]) / R2;

  return {
    pitch,
    links,
    rearAngle,
    frontAngle,
    length: L,
    rear: { c: c1, r: R1, teeth: rearTeeth },
    front: { c: c2, r: R2, teeth: frontTeeth },
    sample,
  };
}

/** Side plate: "dog-bone" outline with two pin holes. Centered at origin, pins at ±pitch/2 on X. */
export function plateGeometry(pitch: number, lobe: number, waist: number, depth: number) {
  const h = pitch / 2;
  const top: THREE.Vector2[] = [];
  const steps = 48;
  const x0 = -h - lobe;
  const x1 = h + lobe;
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const cl = Math.abs(x + h) <= lobe ? Math.sqrt(lobe * lobe - (x + h) ** 2) : 0;
    const cr = Math.abs(x - h) <= lobe ? Math.sqrt(lobe * lobe - (x - h) ** 2) : 0;
    const w = Math.abs(x) <= h ? waist + (lobe - waist) * Math.pow(Math.abs(x) / h, 3) : 0;
    top.push(new THREE.Vector2(x, Math.max(cl, cr, w)));
  }
  const shape = new THREE.Shape();
  shape.moveTo(top[0].x, 0);
  top.forEach((p) => shape.lineTo(p.x, p.y));
  for (let i = top.length - 1; i >= 0; i--) shape.lineTo(top[i].x, -top[i].y);
  shape.closePath();
  for (const sx of [-h, h]) {
    const hole = new THREE.Path();
    hole.absarc(sx, 0, lobe * 0.38, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: depth * 0.25,
    bevelSegments: 2,
    curveSegments: 18,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

/** Sprocket with roller seats, a hub hole and lightening cut-outs. Teeth gaps sit at angle k·2π/T. */
export function sprocketGeometry(teeth: number, r: number, depth: number, roller: number, cutouts: number) {
  const shape = new THREE.Shape();
  const seatR = roller * 1.08;
  const tip = r + roller * 1.25;
  const per = (Math.PI * 2) / teeth;
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k < teeth; k++) {
    const g = k * per;
    // roller seat: small arc centred on pitch circle point
    const cx = r * Math.cos(g);
    const cy = r * Math.sin(g);
    const inward = g + Math.PI;
    for (let j = 0; j <= 6; j++) {
      const t = inward + Math.PI / 2 - (Math.PI * j) / 6;
      pts.push(new THREE.Vector2(cx + seatR * Math.cos(t), cy + seatR * Math.sin(t)));
    }
    // flank up to a narrow tooth tip
    const tc = g + per / 2;
    const tw = per * 0.16;
    pts.push(new THREE.Vector2(tip * 0.97 * Math.cos(tc - tw), tip * 0.97 * Math.sin(tc - tw)));
    pts.push(new THREE.Vector2(tip * Math.cos(tc), tip * Math.sin(tc)));
    pts.push(new THREE.Vector2(tip * 0.97 * Math.cos(tc + tw), tip * 0.97 * Math.sin(tc + tw)));
  }
  // seat arcs were generated going "inward then around" → order is counter-clockwise already
  shape.setFromPoints(pts);

  const hub = new THREE.Path();
  hub.absarc(0, 0, r * 0.18, 0, Math.PI * 2, true);
  shape.holes.push(hub);
  // bolt holes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const b = new THREE.Path();
    b.absarc(r * 0.3 * Math.cos(a), r * 0.3 * Math.sin(a), r * 0.045, 0, Math.PI * 2, true);
    shape.holes.push(b);
  }
  // angular lightening cut-outs (brand-like slanted windows)
  for (let i = 0; i < cutouts; i++) {
    const a0 = (i / cutouts) * Math.PI * 2;
    const span = ((Math.PI * 2) / cutouts) * 0.58;
    const rin = r * 0.42;
    const rout = r * 0.74;
    const skew = span * 0.35;
    const p = new THREE.Path();
    p.moveTo(rin * Math.cos(a0), rin * Math.sin(a0));
    p.lineTo(rout * Math.cos(a0 + skew), rout * Math.sin(a0 + skew));
    p.lineTo(rout * Math.cos(a0 + span + skew), rout * Math.sin(a0 + span + skew));
    p.lineTo(rin * Math.cos(a0 + span), rin * Math.sin(a0 + span));
    p.closePath();
    shape.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.18,
    bevelSize: depth * 0.12,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}
