import { optimizeBars, optimizeSheets, type BarLayout, type SheetLayout } from '@ms/cut-optimizer';
import type { CatalogLookup } from '../catalog';
import type { CladdingWall, HardwareRequirement, Issue, Mm } from '../types';
import { r2 } from './helpers';

/** Reglas de colocación (valores típicos de instalación; ajustables). */
export const CLADDING_DEFAULTS = {
  /** Separación entre listones del bastidor (y entre clips a lo largo de cada tira). */
  battenSpacingMm: 400,
  /** Taquete del bastidor: uno cada… */
  anchorSpacingMm: 400,
  /** Rendimiento del adhesivo de montaje por cartucho (m²): lambrín y lámina. */
  adhesiveM2PerCartridge: { wpc: 2, pvc_marble: 1.5 },
  /** Metros de junta que sella un cartucho de silicón. */
  siliconeMPerCartridge: 12,
  /** Corte de sierra entre piezas. */
  kerfMm: 3,
  /** Desperdicio de bastidor y perfiles (cortes y empalmes). */
  linearWastePct: 10,
};

export interface CladdingStrip {
  /** Posición de la tira en el muro (mm desde la esquina inferior izquierda). */
  x0: Mm; x1: Mm; z0: Mm; z1: Mm;
  /** Pieza comprada de la que sale (1…n) y si es un recorte reaprovechado. */
  piece: number;
}
export interface CladdingResult {
  wallId: string;
  material: CladdingWall['material'];
  productId: string;
  grossAreaM2: number;
  openingsAreaM2: number;
  netAreaM2: number;
  /** Piezas (lambrín) u hojas (mármol PVC) a comprar. */
  pieces: number;
  unit: string;
  /** Área comprada vs. área cubierta. */
  wastePct: number;
  /** Tramos colocados en el muro (para el dibujo). */
  strips: CladdingStrip[];
  hardware: HardwareRequirement[];
  issues: Issue[];
}

type Seg = [number, number];
/** Intervalo [a,b] menos los intervalos dados. */
function subtract(a: number, b: number, cuts: Seg[]): Seg[] {
  let out: Seg[] = [[a, b]];
  for (const [c0, c1] of cuts) {
    out = out.flatMap(([s0, s1]) => {
      if (c1 <= s0 || c0 >= s1) return [[s0, s1] as Seg];
      return [[s0, Math.max(s0, c0)] as Seg, [Math.min(s1, c1), s1] as Seg].filter(([x, y]) => y - x > 1);
    });
  }
  return out;
}

/**
 * Revestimiento de un muro. Lambrín: tiras de ancho útil a lo alto (o a lo ancho), con los huecos descontados, y los
 * tramos acomodados en piezas comerciales (reaprovecha recortes). Mármol PVC: el muro se divide en hojas y los
 * recortes se acomodan en hojas completas. Calcula también la fijación (clips y bastidor o adhesivo) y los perfiles.
 */
export function calculateCladding(wall: CladdingWall, L: CatalogLookup): CladdingResult {
  const D = CLADDING_DEFAULTS;
  const issues: Issue[] = [];
  const hw: HardwareRequirement[] = [];
  const W = wall.widthMm, H = wall.heightMm;
  const product = L.maybeHardware(wall.productId) ?? L.hardware(wall.material === 'wpc' ? 'wpc-lambrin-160' : 'pvc-marble-2440');
  const add = (id: string, quantity: number, basis: string, description?: string) => {
    if (quantity <= 0) return;
    const p = L.hardware(id);
    const ex = hw.find((h) => h.productKey === p.productKey);
    if (ex) { ex.quantity = r2(ex.quantity + quantity); ex.basis += `; ${basis}`; return; }
    hw.push({ id: `${wall.id}-HW-${hw.length + 1}`, moduleId: wall.id, category: p.category, productId: p.id, productKey: p.productKey, description: description ?? p.name, quantity: r2(quantity), unit: p.unit, basis, validationStatus: p.validationStatus });
  };
  const issue = (code: string, severity: Issue['severity'], message: string) => issues.push({ code, severity, moduleId: wall.id, message });

  // Huecos recortados al muro
  const ops = wall.openings
    .map((o) => ({ ...o, x0: Math.max(0, o.xMm), x1: Math.min(W, o.xMm + o.widthMm), z0: Math.max(0, o.yMm), z1: Math.min(H, o.yMm + o.heightMm) }))
    .filter((o) => o.x1 > o.x0 && o.z1 > o.z0);
  for (const o of wall.openings) if (o.xMm < 0 || o.yMm < 0 || o.xMm + o.widthMm > W || o.yMm + o.heightMm > H) issue('CLAD_OPENING_OUTSIDE', 'warning', `«${o.label}» se sale del muro: se recorta a la medida del muro.`);
  const gross = (W * H) / 1e6;
  const openingsArea = ops.reduce((s, o) => s + (o.x1 - o.x0) * (o.z1 - o.z0), 0) / 1e6;
  const net = Math.max(0, gross - openingsArea);
  const openingPerimeter = ops.reduce((s, o) => s + 2 * (o.x1 - o.x0 + o.z1 - o.z0), 0);
  const strips: CladdingStrip[] = [];
  let pieces = 0;
  let boughtArea = 0;

  if (wall.material === 'wpc') {
    const cover = product.params?.coverWidthMm ?? 160;
    const len = product.params?.panelLengthMm ?? 2900;
    const vertical = wall.orientation !== 'horizontal';
    // Ejes: "a lo ancho" (a) en el que se reparten las tiras y "a lo largo" (l) de cada tira.
    const spanA = vertical ? W : H, spanL = vertical ? H : W;
    const cols = Math.ceil(spanA / cover - 1e-9);
    const segs: { a0: number; a1: number; l0: number; l1: number; id: string }[] = [];
    let notched = 0;
    for (let i = 0; i < cols; i++) {
      const a0 = i * cover, a1 = Math.min(spanA, a0 + cover);
      // Un hueco sólo interrumpe la tira si la cubre a todo lo ancho; si la toca en parte, la tira va completa y se recorta (muesca) en obra.
      const across = (o: (typeof ops)[number]) => (vertical ? [o.x0, o.x1] : [o.z0, o.z1]) as Seg;
      const touching = ops.filter((o) => { const [b0, b1] = across(o); return b0 < a1 - 1 && b1 > a0 + 1; });
      const cuts = touching.filter((o) => { const [b0, b1] = across(o); return b0 <= a0 + 1 && b1 >= a1 - 1; }).map((o) => (vertical ? [o.z0, o.z1] : [o.x0, o.x1]) as Seg);
      notched += touching.length - cuts.length;
      subtract(0, spanL, cuts).forEach(([l0, l1], k) => segs.push({ a0, a1, l0, l1, id: `${i + 1}.${k + 1}` }));
    }
    // Tramos más largos que la pieza: se empalman (se parten en tramos de una pieza)
    const linear = segs.flatMap((s) => {
      const n = Math.ceil((s.l1 - s.l0) / len - 1e-9);
      return Array.from({ length: n }, (_, k) => ({ ...s, l0: s.l0 + k * len, l1: Math.min(s.l1, s.l0 + (k + 1) * len), id: `${s.id}${n > 1 ? `-${k + 1}` : ''}` }));
    });
    if (spanL > len) issue('CLAD_JOINTS', 'info', `El ${vertical ? 'alto' : 'ancho'} (${spanL} mm) es mayor que la pieza (${len} mm): habrá empalmes; alternarlos entre tiras vecinas.`);
    const res = optimizeBars(linear.map((s) => ({ id: s.id, label: s.id, lengthMm: r2(s.l1 - s.l0), count: 1 })), len, D.kerfMm);
    pieces = res.bars.length;
    boughtArea = (pieces * cover * len) / 1e6;
    const barOf = new Map<string, number>();
    res.bars.forEach((b: BarLayout) => b.cuts.forEach((c) => barOf.set(c.id, b.index)));
    for (const s of linear) strips.push(vertical ? { x0: s.a0, x1: s.a1, z0: s.l0, z1: s.l1, piece: barOf.get(s.id) ?? 0 } : { x0: s.l0, x1: s.l1, z0: s.a0, z1: s.a1, piece: barOf.get(s.id) ?? 0 });
    if (notched) issue('CLAD_NOTCH', 'info', `${notched} tira(s) tocan el borde de un hueco: van completas y se recortan en obra al presentar.`);
    if (spanA % cover > 1) issue('CLAD_RIP', 'info', `La última tira se corta a lo largo a ${r2(spanA % cover)} mm.`);
    // Fijación
    if (wall.method === 'adhesive') {
      add('clad-adhesive', Math.ceil(net / D.adhesiveM2PerCartridge.wpc), `${r2(net)} m² ÷ ${D.adhesiveM2PerCartridge.wpc} m² por cartucho`);
    } else {
      // Bastidor perpendicular a las tiras, cada 40 cm; un clip y una pija por cruce de tira y listón.
      const rows = Math.floor(spanL / D.battenSpacingMm) + 1;
      const battenM = (rows * spanA) / 1000;
      add('clad-batten', Math.ceil(battenM * (1 + D.linearWastePct / 100) * 10) / 10, `${rows} listones de ${r2(spanA / 1000)} m (cada ${D.battenSpacingMm / 10} cm) + ${D.linearWastePct} %`);
      add('clad-anchor', rows * (Math.floor(spanA / D.anchorSpacingMm) + 1), `Un taquete cada ${D.anchorSpacingMm / 10} cm en cada listón`);
      const clips = linear.reduce((n, s) => n + Math.floor((s.l1 - s.l0) / D.battenSpacingMm) + 1, 0);
      add('clad-clip', clips, 'Un clip por cruce de tira y listón');
      add('clad-screw', clips, 'Una pija por clip');
    }
    add('clad-trim-wpc', Math.ceil(((2 * (W + H) + openingPerimeter) / 1000) * (1 + D.linearWastePct / 100) * 10) / 10, 'Perímetro del muro y de los huecos + 10 %');
  } else {
    const sw = product.params?.sheetWidthMm ?? 1220, sl = product.params?.sheetLengthMm ?? 2440;
    // Hojas verticales: columnas de 1.22 m, filas del largo de la hoja.
    const cols = Math.ceil(W / sw - 1e-9), rows = Math.ceil(H / sl - 1e-9);
    const tiles: { x0: number; x1: number; z0: number; z1: number; id: string }[] = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const t = { x0: i * sw, x1: Math.min(W, (i + 1) * sw), z0: j * sl, z1: Math.min(H, (j + 1) * sl), id: `${i + 1}.${j + 1}` };
      const covered = ops.some((o) => o.x0 <= t.x0 && o.x1 >= t.x1 && o.z0 <= t.z0 && o.z1 >= t.z1);
      if (!covered) tiles.push(t);
    }
    const res = optimizeSheets(tiles.map((t) => ({ partId: t.id, label: t.id, lengthMm: r2(t.x1 - t.x0), widthMm: r2(t.z1 - t.z0), quantity: 1, canRotate: false })),
      { lengthMm: sw, widthMm: sl, kerfMm: D.kerfMm, trimMarginMm: 0 });
    pieces = res.sheets.length;
    boughtArea = (pieces * sw * sl) / 1e6;
    const sheetOf = new Map<string, number>();
    res.sheets.forEach((s: SheetLayout) => s.placements.forEach((p) => sheetOf.set(p.partId, s.index)));
    for (const t of tiles) strips.push({ x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, piece: sheetOf.get(t.id) ?? 0 });
    if (res.unplaced.length) issue('CLAD_UNPLACED', 'error', `${res.unplaced.length} tramo(s) no caben en la hoja.`);
    // Fijación y juntas
    add('clad-adhesive', Math.ceil(net / D.adhesiveM2PerCartridge.pvc_marble), `${r2(net)} m² ÷ ${D.adhesiveM2PerCartridge.pvc_marble} m² por cartucho`);
    const jointM = ((cols - 1) * H + (rows - 1) * W) / 1000;
    if (jointM > 0) {
      if (wall.method === 'profiles') add('clad-h-profile', Math.ceil(jointM * (1 + D.linearWastePct / 100) * 10) / 10, `${r2(jointM)} m de juntas + ${D.linearWastePct} %`);
      else add('clad-silicone', Math.max(1, Math.ceil(jointM / D.siliconeMPerCartridge)), `${r2(jointM)} m de juntas ÷ ${D.siliconeMPerCartridge} m por cartucho`);
    }
    add('clad-trim-pvc', Math.ceil(((2 * (W + H) + openingPerimeter) / 1000) * (1 + D.linearWastePct / 100) * 10) / 10, 'Perímetro del muro y de los huecos + 10 %');
    issue('CLAD_MARBLE_VEIN', 'info', 'Las vetas no coinciden entre hojas: presentar en el piso y numerar antes de pegar.');
  }
  // Esquineros: del alto del muro por cada esquina
  add('clad-corner-out', r2((wall.outsideCorners * H) / 1000), `${wall.outsideCorners} esquina(s) exterior(es) × ${H / 1000} m`);
  add('clad-corner-in', r2((wall.insideCorners * H) / 1000), `${wall.insideCorners} esquina(s) interior(es) × ${H / 1000} m`);
  // El revestimiento en sí (lo que se compra)
  hw.unshift({ id: `${wall.id}-HW-0`, moduleId: wall.id, category: 'cladding', productId: product.id, productKey: product.productKey, description: product.name, quantity: pieces, unit: product.unit, basis: `${r2(net)} m² netos (muro ${r2(gross)} m² − huecos ${r2(openingsArea)} m²)`, validationStatus: product.validationStatus });
  issue('CLAD_WALL_PREP', 'info', 'Muro seco, plano (± 3 mm en 2 m) y sin salitre. Revisar tuberías y cables antes de taladrar.');
  if (wall.material === 'pvc_marble' && wall.method === 'clips') issue('CLAD_METHOD', 'warning', 'La lámina PVC se pega; los clips son para lambrín.');
  return {
    wallId: wall.id, material: wall.material, productId: product.id, grossAreaM2: r2(gross), openingsAreaM2: r2(openingsArea), netAreaM2: r2(net),
    pieces, unit: product.unit, wastePct: boughtArea ? Math.max(0, Math.round((1 - net / boughtArea) * 1000) / 10) : 0, strips, hardware: hw, issues,
  };
}

/** Muro de ejemplo para empezar (3 × 2.5 m, lambrín WPC con clips). */
export function defaultCladdingWall(id = 'P1', material: CladdingWall['material'] = 'wpc'): CladdingWall {
  return {
    id, label: 'Muro principal', widthMm: 3000, heightMm: 2500, material,
    productId: material === 'wpc' ? 'wpc-lambrin-160' : 'pvc-marble-2440',
    orientation: 'vertical', method: material === 'wpc' ? 'clips' : 'adhesive', openings: [], outsideCorners: 0, insideCorners: 0,
  };
}
