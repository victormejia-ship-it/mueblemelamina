'use client';
import { useMemo, useState } from 'react';
import { DEFAULT_CATALOG, defaultCladdingWall, type CladdingOpening, type CladdingResult, type CladdingWall, type Project, type ProjectCalculation } from '@ms/domain';
import { claddingSvg } from '@ms/geometry';
import { DoorOpen, Layers, Plus, RectangleHorizontal, Trash2 } from 'lucide-react';
import { BigStat, Button, EmptyState, Hint } from '../ui';
import { NumberInput, SelectInput, TextInput } from './inputs';

const PRODUCTS = DEFAULT_CATALOG.hardware.filter((h) => h.category === 'cladding');
const nextId = (prefix: string, ids: string[]) => { let n = ids.length + 1; while (ids.includes(`${prefix}${n}`)) n++; return `${prefix}${n}`; };

/** Revestimientos de muro: lambrín WPC y láminas de mármol PVC, con piezas, fijación y perfiles. */
export function CladdingTab({ project, calc, onProject, readOnly }: { project: Project; calc: ProjectCalculation; onProject: (p: Project) => void; readOnly?: boolean }) {
  const walls = project.cladding ?? [];
  const [sel, setSel] = useState<string | null>(walls[0]?.id ?? null);
  const wall = walls.find((w) => w.id === sel) ?? walls[0] ?? null;
  const res: CladdingResult | undefined = calc.cladding?.find((c) => c.wallId === wall?.id);
  const svg = useMemo(() => (wall && res ? claddingSvg(wall, res) : ''), [wall, res]);

  const save = (next: CladdingWall[]) => onProject({ ...project, cladding: next });
  const setW = (patch: Partial<CladdingWall>) => wall && save(walls.map((w) => (w.id === wall.id ? { ...w, ...patch } : w)));
  const addWall = () => { const id = nextId('P', walls.map((w) => w.id)); save([...walls, { ...defaultCladdingWall(id), label: `Muro ${walls.length + 1}` }]); setSel(id); };
  const setMaterial = (material: CladdingWall['material']) => setW({ material, productId: material === 'wpc' ? 'wpc-lambrin-160' : 'pvc-marble-2440', method: material === 'wpc' ? 'clips' : 'adhesive' });
  const addOpening = (o: Omit<CladdingOpening, 'id'>) => wall && setW({ openings: [...wall.openings, { ...o, id: nextId('H', wall.openings.map((x) => x.id)) }] });
  const setOpening = (id: string, patch: Partial<CladdingOpening>) => wall && setW({ openings: wall.openings.map((o) => (o.id === id ? { ...o, ...patch } : o)) });

  if (!wall) {
    return (
      <EmptyState title="Sin revestimientos">
        Calcula lambrín WPC o mármol PVC para cubrir un muro.
        <Button className="mt-3" onClick={addWall} disabled={readOnly} data-testid="add-wall"><Plus aria-hidden className="mr-1 inline h-4 w-4" />Agregar muro</Button>
      </EmptyState>
    );
  }
  const products = PRODUCTS.filter((p) => (wall.material === 'wpc' ? p.params?.coverWidthMm : p.params?.sheetWidthMm));
  const hw = res?.hardware ?? [];
  const qty = (key: string) => hw.find((h) => h.productKey === key)?.quantity ?? 0;
  const glue = qty('clad:adhesive'), clips = qty('clad:clip');

  return (
    <div className="grid gap-4" data-testid="cladding-tab">
      <div className="flex flex-wrap items-center gap-1.5">
        {walls.map((w) => (
          <button key={w.id} type="button" onClick={() => setSel(w.id)} aria-pressed={w.id === wall.id}
            className={`rounded-full px-3 py-1 text-[12.5px] font-semibold ${w.id === wall.id ? 'bg-accent text-accent-ink' : 'bg-[#253541]'}`}>{w.label}</button>
        ))}
        <Button variant="ghost" onClick={addWall} disabled={readOnly} data-testid="add-wall"><Plus aria-hidden className="mr-1 inline h-4 w-4" />Muro</Button>
        {walls.length > 1 && <Button variant="ghost" className="ml-auto" onClick={() => { save(walls.filter((w) => w.id !== wall.id)); setSel(null); }} disabled={readOnly} aria-label="Quitar muro"><Trash2 aria-hidden className="h-4 w-4" /></Button>}
      </div>

      {/* Material */}
      <div role="radiogroup" aria-label="Material" className="grid grid-cols-2 gap-2">
        {([['wpc', 'Lambrín WPC', 'linear-gradient(90deg,#b98a5c 0 18%,#7a5532 18% 20%,#c99a6a 20% 38%,#7a5532 38% 40%,#b98a5c 40% 58%,#7a5532 58% 60%,#c99a6a 60%)'], ['pvc_marble', 'Mármol PVC', 'linear-gradient(135deg,#f4f2ee 0 40%,#c8c4bd 41%,#f4f2ee 43% 70%,#d6d2cb 71%,#f4f2ee 73%)']] as const).map(([m, label, bg]) => (
          <button key={m} type="button" role="radio" aria-checked={wall.material === m} onClick={() => setMaterial(m)} disabled={readOnly} data-testid={`clad-material-${m}`}
            className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-[14px] font-bold ${wall.material === m ? 'border-accent ring-2 ring-accent/40' : 'border-line hover:border-[#4b6a7d]'}`}>
            <span className="h-10 w-14 shrink-0 rounded-md border border-line" style={{ background: bg }} />{label}
          </button>
        ))}
      </div>

      <fieldset disabled={readOnly} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <TextInput label="Nombre" value={wall.label} onChange={(v) => setW({ label: v })} maxLength={120} />
        <NumberInput label="Ancho del muro" suffix="mm" value={wall.widthMm} min={100} max={30000} onChange={(v) => setW({ widthMm: v })} testId="clad-width" />
        <NumberInput label="Alto del muro" suffix="mm" value={wall.heightMm} min={100} max={10000} onChange={(v) => setW({ heightMm: v })} testId="clad-height" />
        <SelectInput label="Producto" value={wall.productId} onChange={(v) => setW({ productId: v })} options={products.map((p) => ({ value: p.id, label: p.name }))} testId="clad-product" />
        {wall.material === 'wpc' && <SelectInput label="Tiras" value={wall.orientation} onChange={(v) => setW({ orientation: v })} options={[{ value: 'vertical', label: 'Verticales' }, { value: 'horizontal', label: 'Horizontales' }]} />}
        <SelectInput label="Colocación" value={wall.method} onChange={(v) => setW({ method: v })} testId="clad-method"
          options={wall.material === 'wpc'
            ? [{ value: 'clips', label: 'Clips sobre bastidor' }, { value: 'adhesive', label: 'Pegado (adhesivo)' }]
            : [{ value: 'adhesive', label: 'Pegado, juntas con silicón' }, { value: 'profiles', label: 'Pegado con perfiles H' }]} />
        <NumberInput label="Esquinas exteriores" value={wall.outsideCorners} min={0} max={10} onChange={(v) => setW({ outsideCorners: Math.round(v) })} />
        <NumberInput label="Esquinas interiores" value={wall.insideCorners} min={0} max={10} onChange={(v) => setW({ insideCorners: Math.round(v) })} />
      </fieldset>

      {/* Huecos */}
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="text-[13.5px] font-bold">Huecos</h3>
          <Hint>Puertas y ventanas no se revisten. Medidas desde la esquina inferior izquierda del muro.</Hint>
          <Button variant="secondary" className="ml-auto" disabled={readOnly} onClick={() => addOpening({ label: 'Puerta', widthMm: 900, heightMm: 2100, xMm: 100, yMm: 0 })} data-testid="add-door"><DoorOpen aria-hidden className="mr-1 inline h-4 w-4" />Puerta</Button>
          <Button variant="secondary" disabled={readOnly} onClick={() => addOpening({ label: 'Ventana', widthMm: 1200, heightMm: 1000, xMm: Math.max(0, wall.widthMm - 1500), yMm: 1000 })} data-testid="add-window"><RectangleHorizontal aria-hidden className="mr-1 inline h-4 w-4" />Ventana</Button>
        </div>
        {wall.openings.map((o) => (
          <fieldset key={o.id} disabled={readOnly} className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] items-end gap-1.5 rounded-xl border border-line p-2">
            <NumberInput label={`${o.label} · ancho`} value={o.widthMm} min={1} max={30000} onChange={(v) => setOpening(o.id, { widthMm: v })} />
            <NumberInput label="Alto" value={o.heightMm} min={1} max={10000} onChange={(v) => setOpening(o.id, { heightMm: v })} />
            <NumberInput label="Desde izq." value={o.xMm} min={0} max={30000} onChange={(v) => setOpening(o.id, { xMm: v })} />
            <NumberInput label="Desde piso" value={o.yMm} min={0} max={10000} onChange={(v) => setOpening(o.id, { yMm: v })} />
            <Button variant="ghost" aria-label={`Quitar ${o.label}`} onClick={() => setW({ openings: wall.openings.filter((x) => x.id !== o.id) })}><Trash2 aria-hidden className="h-4 w-4" /></Button>
          </fieldset>
        ))}
      </section>

      {res && (
        <>
          <div className="flex flex-wrap gap-2">
            <BigStat icon={<Layers className="h-5 w-5" />} value={<span data-testid="clad-pieces">{res.pieces}</span>} label={res.unit === 'hoja' ? 'hojas' : 'piezas'} tone="ok" />
            <BigStat value={`${res.netAreaM2} m²`} label="a cubrir" />
            <BigStat value={`${res.wastePct} %`} label="merma" tone={res.wastePct > 25 ? 'warn' : 'neutral'} />
            {glue > 0 && <BigStat value={glue} label="cartuchos de adhesivo" />}
            {clips > 0 && <BigStat value={clips} label="clips + pijas" />}
          </div>
          <div className="overflow-hidden rounded-xl bg-white" data-testid="cladding-drawing" dangerouslySetInnerHTML={{ __html: svg }} />
          <section>
            <h3 className="mb-1.5 text-[13.5px] font-bold">Material</h3>
            <ul className="grid gap-1 text-[12.5px] sm:grid-cols-2" data-testid="cladding-materials">
              {hw.map((h) => (
                <li key={h.id} className="flex items-baseline justify-between gap-2 rounded-lg bg-panel-2 px-2.5 py-1.5" title={h.basis}>
                  <span>{h.description}</span><b className="whitespace-nowrap">{h.quantity} {h.unit}</b>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[11.5px] text-muted">Los números de cada tira o lámina indican de qué pieza comprada sale: así se reaprovechan los recortes. Costo y precio en Vender.</p>
          </section>
        </>
      )}
    </div>
  );
}
