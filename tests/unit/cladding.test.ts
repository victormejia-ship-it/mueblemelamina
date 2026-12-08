import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CATALOG, WALL_CLADDING_ID, calculateCladding, calculateProject, catalogLookup, createProject, defaultCladdingWall,
  marketEstimate, parseProject, planProject, type CladdingWall,
} from '@ms/domain';
import { claddingSvg } from '@ms/geometry';
import { buildPdf, hardwareCsv, projectJson, projectMermaid, projectSvg, quoteCsv } from '@ms/export';

const cat = DEFAULT_CATALOG;
const L = catalogLookup(cat);
const NOW = '2026-12-08T00:00:00.000Z';
const qty = (w: CladdingWall, key: string) => calculateCladding(w, L).hardware.find((h) => h.productKey === key)?.quantity ?? 0;

describe('revestimiento de muros', () => {
  it('lambrín WPC 3.0 × 2.5 m con clips: piezas, bastidor, taquetes, clips y pijas', () => {
    const w = defaultCladdingWall('P1');
    const r = calculateCladding(w, L);
    expect(r.netAreaM2).toBe(7.5);
    // 3000 / 160 → 19 columnas de 2500 mm; cada pieza de 2900 da una tira
    expect(r.pieces).toBe(19);
    expect(r.unit).toBe('pza');
    expect(r.strips.length).toBe(19);
    expect(qty(w, 'clad:clip')).toBeGreaterThan(100);
    expect(qty(w, 'clad:screw_clip')).toBe(qty(w, 'clad:clip'));
    expect(qty(w, 'clad:batten')).toBeGreaterThan(20);
    expect(qty(w, 'clad:anchor')).toBeGreaterThan(0);
    expect(qty(w, 'clad:adhesive')).toBe(0);
    expect(qty(w, 'clad:trim_wpc')).toBeGreaterThan(11);
    expect(r.hardware[0]!.category).toBe('cladding');
  });

  it('WPC pegado: cartuchos por m², sin clips', () => {
    const w: CladdingWall = { ...defaultCladdingWall('P1'), method: 'adhesive' };
    expect(qty(w, 'clad:adhesive')).toBe(Math.ceil(7.5 / 2));
    expect(qty(w, 'clad:clip')).toBe(0);
  });

  it('los huecos reducen área y piezas; la orientación horizontal también cubre el muro', () => {
    const base = defaultCladdingWall('P1');
    const door: CladdingWall = { ...base, openings: [{ id: 'H1', label: 'Puerta', widthMm: 900, heightMm: 2100, xMm: 100, yMm: 0 }] };
    const a = calculateCladding(base, L), b = calculateCladding(door, L);
    expect(b.netAreaM2).toBeCloseTo(7.5 - 1.89, 2);
    expect(b.pieces).toBeLessThan(a.pieces);
    const h = calculateCladding({ ...base, orientation: 'horizontal' }, L);
    expect(h.pieces).toBeGreaterThanOrEqual(Math.ceil(7.5 / (0.16 * 2.9)));
  });

  it('mármol PVC: hojas 1220 × 2440, adhesivo y silicón o perfiles H', () => {
    const w = defaultCladdingWall('P1', 'pvc_marble');
    const r = calculateCladding(w, L);
    expect(r.unit).toBe('hoja');
    // 3000 × 2500 → 3 columnas × 2 filas de hoja (2440 no alcanza 2500)
    expect(r.pieces).toBeGreaterThanOrEqual(4);
    expect(r.pieces).toBeLessThanOrEqual(6);
    expect(qty(w, 'clad:adhesive')).toBe(Math.ceil(7.5 / 1.5));
    expect(qty(w, 'clad:silicone')).toBeGreaterThan(0);
    const prof = { ...w, method: 'profiles' as const };
    expect(qty(prof, 'clad:h_profile')).toBeGreaterThan(0);
    // La hoja de 2800 cubre el alto completo: menos juntas horizontales
    const tall = calculateCladding({ ...w, productId: 'pvc-marble-2800' }, L);
    expect(tall.pieces).toBe(3);
  });

  it('esquinas exteriores/interiores → esquineros por altura', () => {
    const w = { ...defaultCladdingWall('P1'), outsideCorners: 1, insideCorners: 2 };
    expect(qty(w, 'clad:corner_out')).toBe(2.5);
    expect(qty(w, 'clad:corner_in')).toBe(5);
  });

  it('proyecto solo de revestimiento: válido, con presupuesto, precio de mercado por m² y dibujo', () => {
    const p = createProject({ id: 'w', name: 'Muro sala', familyId: WALL_CLADDING_ID, now: NOW }, cat);
    expect(p.modules).toEqual([]);
    expect(p.cladding.length).toBe(1);
    expect(() => parseProject(JSON.parse(JSON.stringify(p)))).not.toThrow();
    const calc = calculateProject(p, cat);
    expect(calc.cladding.length).toBe(1);
    expect(calc.hardware.some((h) => h.category === 'cladding')).toBe(true);
    const plan = planProject(p, cat, [], '2026-12-08', 'x');
    expect(plan.quote.lines.some((l) => l.description.toLowerCase().includes('lambr'))).toBe(true);
    const est = marketEstimate(p, plan, cat);
    expect(est.market?.breakdown.some((g) => g.label.includes('m²'))).toBe(true);
    expect(est.market!.lowCents).toBeGreaterThan(7.5 * 80000 - 1);
    const svg = claddingSvg(p.cladding[0]!, calc.cladding[0]!);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('3000');
  });

  it('las exportaciones funcionan sin muebles', async () => {
    const p = createProject({ id: 'w', name: 'Muro', familyId: WALL_CLADDING_ID, now: NOW }, cat);
    const pl = planProject(p, cat, [], '2026-12-08', NOW);
    expect(hardwareCsv(pl, cat)).toContain('clad:');
    expect(quoteCsv(pl)).toBeTruthy();
    expect(projectSvg(p, pl, cat, {})).toContain('<svg');
    expect(projectMermaid(p, pl)).toBeTruthy();
    expect(JSON.parse(projectJson(p, pl, NOW)).calculation.cladding.length).toBe(1);
    expect((await buildPdf(p, pl, cat, NOW)).length).toBeGreaterThan(1000);
  });
});
