import type { CladdingResult, CladdingWall } from '@ms/domain';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export interface CladdingSvgOptions { width?: number; minimal?: boolean }

/**
 * Alzado del muro revestido: cada tira de lambrín (o cada lámina de mármol PVC) en su lugar, con el número de la
 * pieza comprada de la que sale, los huecos (puertas, ventanas) y las cotas.
 */
export function claddingSvg(wall: CladdingWall, res: CladdingResult, opts: CladdingSvgOptions = {}): string {
  const W = opts.width ?? 760;
  const pad = opts.minimal ? 6 : 46;
  const top = opts.minimal ? 6 : 16;
  const sc = (W - pad - (opts.minimal ? 6 : 16)) / wall.widthMm;
  const H = Math.round(wall.heightMm * sc + top + (opts.minimal ? 6 : 40));
  const X = (x: number) => +(pad + x * sc).toFixed(1);
  const Y = (z: number) => +(top + (wall.heightMm - z) * sc).toFixed(1);
  const wpc = wall.material === 'wpc';
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" style="display:block;height:auto" role="img" aria-label="${esc(`Revestimiento ${wall.label}: ${res.pieces} ${res.unit}`)}" font-family="Inter, Helvetica, Arial, sans-serif">`);
  out.push(`<defs>
<linearGradient id="cl-wood" x1="0" x2="1"><stop offset="0" stop-color="#b98a5c"/><stop offset=".5" stop-color="#c99a6a"/><stop offset="1" stop-color="#a9784b"/></linearGradient>
<pattern id="cl-marble" width="180" height="140" patternUnits="userSpaceOnUse"><rect width="180" height="140" fill="#f4f2ee"/><path d="M-10 40 C 40 20, 70 70, 120 50 S 190 80, 200 60" stroke="#b9b6b0" stroke-width="1.2" fill="none"/><path d="M-10 110 C 30 90, 90 130, 140 100 S 190 120, 200 115" stroke="#cfccc6" stroke-width="0.9" fill="none"/><path d="M60 0 C 70 30, 50 60, 80 90" stroke="#d6d3cd" stroke-width="0.7" fill="none"/></pattern>
<pattern id="cl-hole" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#eef2f5"/><line x1="0" y1="0" x2="0" y2="8" stroke="#c9d4dc" stroke-width="2"/></pattern>
</defs>`);
  if (!opts.minimal) out.push(`<rect width="100%" height="100%" fill="#ffffff"/>`);
  // Muro
  out.push(`<rect x="${X(0)}" y="${Y(wall.heightMm)}" width="${(wall.widthMm * sc).toFixed(1)}" height="${(wall.heightMm * sc).toFixed(1)}" fill="#e7e2da" stroke="#8a7f70"/>`);
  // Tiras / láminas
  for (const s of res.strips) {
    const x = X(s.x0), y = Y(s.z1), w = (s.x1 - s.x0) * sc, h = (s.z1 - s.z0) * sc;
    out.push(`<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${wpc ? 'url(#cl-wood)' : 'url(#cl-marble)'}" stroke="${wpc ? '#7a5532' : '#9aa3a8'}" stroke-width="${wpc ? 0.6 : 1}"${wpc ? '' : ' stroke-dasharray="5 3"'}/>`);
    if (!opts.minimal && s.piece && w > 13 && h > 22) {
      const fs = Math.min(11, w * 0.6);
      out.push(`<text x="${(x + w / 2).toFixed(1)}" y="${(y + Math.min(h / 2, 18)).toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${wpc ? '#3b2410' : '#55636f'}" font-weight="700">${s.piece}</text>`);
    }
  }
  // Huecos
  for (const o of wall.openings) {
    const x0 = Math.max(0, o.xMm), x1 = Math.min(wall.widthMm, o.xMm + o.widthMm), z0 = Math.max(0, o.yMm), z1 = Math.min(wall.heightMm, o.yMm + o.heightMm);
    if (x1 <= x0 || z1 <= z0) continue;
    const x = X(x0), y = Y(z1), w = (x1 - x0) * sc, h = (z1 - z0) * sc;
    out.push(`<rect x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="url(#cl-hole)" stroke="#5c7a8c" stroke-width="1.4"/>`);
    if (!opts.minimal && w > 40) out.push(`<text x="${(x + w / 2).toFixed(1)}" y="${(y + h / 2).toFixed(1)}" font-size="11.5" text-anchor="middle" dominant-baseline="middle" fill="#2f4a5a" font-weight="700">${esc(o.label)}</text><text x="${(x + w / 2).toFixed(1)}" y="${(y + h / 2 + 14).toFixed(1)}" font-size="10" text-anchor="middle" fill="#55636f">${o.widthMm} × ${o.heightMm}</text>`);
  }
  if (!opts.minimal) {
    // Cotas
    const yb = Y(0) + 18, xl = X(0) - 18;
    out.push(`<line x1="${X(0)}" y1="${yb}" x2="${X(wall.widthMm)}" y2="${yb}" stroke="#b25e00" stroke-width="1.2"/><text x="${((X(0) + X(wall.widthMm)) / 2).toFixed(1)}" y="${yb + 14}" font-size="12.5" text-anchor="middle" fill="#b25e00" font-weight="700">${wall.widthMm} mm</text>`);
    out.push(`<line x1="${xl}" y1="${Y(0)}" x2="${xl}" y2="${Y(wall.heightMm)}" stroke="#b25e00" stroke-width="1.2"/><text x="${xl - 6}" y="${((Y(0) + Y(wall.heightMm)) / 2).toFixed(1)}" font-size="12.5" text-anchor="middle" fill="#b25e00" font-weight="700" transform="rotate(-90 ${xl - 6} ${((Y(0) + Y(wall.heightMm)) / 2).toFixed(1)})">${wall.heightMm} mm</text>`);
  }
  out.push('</svg>');
  return out.join('\n');
}
