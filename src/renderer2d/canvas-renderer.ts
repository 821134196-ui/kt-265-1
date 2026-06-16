import type { RenderOptions } from '@/types';
import type { ContourLine } from '@/sampling/grid-types';
import { drawGrid, drawAxes } from './axis-drawer';
import { drawCurve } from './curve-drawer';
import { drawContours } from './contour-drawer';
import { drawDerivativeCurve, drawIntegralArea } from './derivative-visual';
import { drawAsymptotes } from './asymptote-drawer';
import { exportToSVG } from './svg-exporter';

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width: number;
  private height: number;
  private dpr: number;
  private offsetX: number = 0;
  private offsetY: number = 0;
  private scale: number = 50;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D rendering context');
    this.ctx = ctx;
    this.dpr = window.devicePixelRatio || 1;
    this.width = 0;
    this.height = 0;
    this.resize();
  }

  resize(): void {
    this.dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = rect.width * this.dpr;
    this.canvas.height = rect.height * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  clear(): void {
    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }

  worldToScreen(x: number, y: number): [number, number] {
    const sx = this.width / 2 + this.offsetX + x * this.scale;
    const sy = this.height / 2 + this.offsetY - y * this.scale;
    return [sx, sy];
  }

  screenToWorld(sx: number, sy: number): [number, number] {
    const x = (sx - this.width / 2 - this.offsetX) / this.scale;
    const y = -(sy - this.height / 2 - this.offsetY) / this.scale;
    return [x, y];
  }

  pan(dx: number, dy: number): void {
    this.offsetX += dx;
    this.offsetY += dy;
  }

  zoom(factor: number, cx: number, cy: number): void {
    const [wxBefore, wyBefore] = this.screenToWorld(cx, cy);
    this.scale *= factor;
    this.scale = Math.max(0.1, Math.min(this.scale, 1e6));
    const [sxAfter, syAfter] = this.worldToScreen(wxBefore, wyBefore);
    this.offsetX += cx - sxAfter;
    this.offsetY += cy - syAfter;
  }

  setView(xRange: [number, number], yRange: [number, number]): void {
    const xSpan = xRange[1] - xRange[0];
    const ySpan = yRange[1] - yRange[0];
    const scaleX = this.width / xSpan;
    const scaleY = this.height / ySpan;
    this.scale = Math.min(scaleX, scaleY);
    const midX = (xRange[0] + xRange[1]) / 2;
    const midY = (yRange[0] + yRange[1]) / 2;
    this.offsetX = -(midX * this.scale);
    this.offsetY = midY * this.scale;
  }

  getXRange(): [number, number] {
    const [x0] = this.screenToWorld(0, 0);
    const [x1] = this.screenToWorld(this.width, 0);
    return [Math.min(x0, x1), Math.max(x0, x1)];
  }

  getYRange(): [number, number] {
    const [, y0] = this.screenToWorld(0, 0);
    const [, y1] = this.screenToWorld(0, this.height);
    return [Math.min(y0, y1), Math.max(y0, y1)];
  }

  renderGrid(options: RenderOptions): void {
    if (!options.showGrid) return;
    drawGrid(this.ctx, this.width, this.height, this.getXRange(), this.getYRange(), this.worldToScreen.bind(this));
  }

  renderAxes(options: RenderOptions): void {
    if (!options.showAxes) return;
    drawAxes(this.ctx, this.width, this.height, this.getXRange(), this.getYRange(), this.worldToScreen.bind(this));
  }

  renderCurve(points: [number, number][], color: string, lineWidth: number): void {
    drawCurve(this.ctx, points, color, lineWidth, this.worldToScreen.bind(this));
  }

  renderParametricCurve(points: [number, number][], color: string, lineWidth: number): void {
    drawCurve(this.ctx, points, color, lineWidth, this.worldToScreen.bind(this));
  }

  renderPolarCurve(points: [number, number][], color: string, lineWidth: number): void {
    drawCurve(this.ctx, points, color, lineWidth, this.worldToScreen.bind(this));
  }

  renderContours(contours: ContourLine[], color: string, lineWidth: number): void {
    drawContours(this.ctx, contours, color, lineWidth, this.worldToScreen.bind(this));
  }

  renderDerivativeCurve(points: [number, number][], order: number, color: string): void {
    drawDerivativeCurve(this.ctx, points, order, color, this.worldToScreen.bind(this));
  }

  renderIntegralArea(points: [number, number][], color: string, alpha: number): void {
    drawIntegralArea(this.ctx, points, color, alpha, this.worldToScreen.bind(this));
  }

  renderAsymptotes(lines: { x?: number; y?: number }[], color: string): void {
    drawAsymptotes(this.ctx, lines, color, this.width, this.height, this.worldToScreen.bind(this));
  }

  renderTangentLine(point: [number, number], slope: number, color: string): void {
    const xRange = this.getXRange();
    const halfSpan = (xRange[1] - xRange[0]) / 2;
    const cx = point[0];
    const cy = point[1];

    const x0 = cx - halfSpan;
    const y0 = cy + slope * (x0 - cx);
    const x1 = cx + halfSpan;
    const y1 = cy + slope * (x1 - cx);

    const [sx0, sy0] = this.worldToScreen(x0, y0);
    const [sx1, sy1] = this.worldToScreen(x1, y1);

    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([6, 3]);
    this.ctx.beginPath();
    this.ctx.moveTo(sx0, sy0);
    this.ctx.lineTo(sx1, sy1);
    this.ctx.stroke();
    this.ctx.restore();
  }

  renderNormalLine(point: [number, number], slope: number, color: string): void {
    const normalSlope = slope === 0 ? Infinity : -1 / slope;

    if (!isFinite(normalSlope)) {
      const xRange = this.getXRange();
      const [sx0, sy0] = this.worldToScreen(point[0], xRange[0]);
      const [sx1, sy1] = this.worldToScreen(point[0], xRange[1]);

      this.ctx.save();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 1.5;
      this.ctx.setLineDash([6, 3]);
      this.ctx.beginPath();
      this.ctx.moveTo(sx0, sy0);
      this.ctx.lineTo(sx1, sy1);
      this.ctx.stroke();
      this.ctx.restore();
      return;
    }

    const xRange = this.getXRange();
    const halfSpan = (xRange[1] - xRange[0]) / 2;
    const cx = point[0];
    const cy = point[1];

    const x0 = cx - halfSpan;
    const y0 = cy + normalSlope * (x0 - cx);
    const x1 = cx + halfSpan;
    const y1 = cy + normalSlope * (x1 - cx);

    const [sx0, sy0] = this.worldToScreen(x0, y0);
    const [sx1, sy1] = this.worldToScreen(x1, y1);

    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1.5;
    this.ctx.setLineDash([6, 3]);
    this.ctx.beginPath();
    this.ctx.moveTo(sx0, sy0);
    this.ctx.lineTo(sx1, sy1);
    this.ctx.stroke();
    this.ctx.restore();
  }

  renderPoint(x: number, y: number, color: string, label?: string): void {
    const [sx, sy] = this.worldToScreen(x, y);

    this.ctx.save();
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    this.ctx.fill();

    if (label) {
      this.ctx.fillStyle = color;
      this.ctx.font = '12px sans-serif';
      this.ctx.textAlign = 'left';
      this.ctx.textBaseline = 'bottom';
      this.ctx.fillText(label, sx + 6, sy - 4);
    }

    this.ctx.restore();
  }

  renderCrosshair(x: number, y: number): void {
    const [sx, sy] = this.worldToScreen(x, y);

    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(128,128,128,0.5)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([4, 4]);

    this.ctx.beginPath();
    this.ctx.moveTo(sx, 0);
    this.ctx.lineTo(sx, this.height);
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(0, sy);
    this.ctx.lineTo(this.width, sy);
    this.ctx.stroke();

    this.ctx.restore();
  }

  renderLegend(entries: { label: string; color: string }[]): void {
    if (entries.length === 0) return;

    const padding = 10;
    const lineHeight = 20;
    const boxWidth = 14;
    const gap = 6;

    this.ctx.save();
    this.ctx.font = '13px sans-serif';

    let maxTextWidth = 0;
    for (const entry of entries) {
      const m = this.ctx.measureText(entry.label);
      if (m.width > maxTextWidth) maxTextWidth = m.width;
    }

    const totalWidth = padding + boxWidth + gap + maxTextWidth + padding;
    const totalHeight = padding + entries.length * lineHeight + padding;
    const legendX = this.width - totalWidth - 10;
    const legendY = 10;

    this.ctx.fillStyle = 'rgba(255,255,255,0.9)';
    this.ctx.strokeStyle = '#ccc';
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.roundRect(legendX, legendY, totalWidth, totalHeight, 4);
    this.ctx.fill();
    this.ctx.stroke();

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const y = legendY + padding + i * lineHeight;
      this.ctx.fillStyle = entry.color;
      this.ctx.fillRect(legendX + padding, y, boxWidth, 12);
      this.ctx.fillStyle = '#333';
      this.ctx.textBaseline = 'top';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(entry.label, legendX + padding + boxWidth + gap, y);
    }

    this.ctx.restore();
  }

  toDataURL(): string {
    return this.canvas.toDataURL('image/png');
  }

  toSVG(
    functions: { points: [number, number][]; color: string; lineWidth: number }[],
    xRange: [number, number],
    yRange: [number, number]
  ): string {
    return exportToSVG(functions, xRange, yRange, this.width, this.height);
  }
}
