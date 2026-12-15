<template>
  <figure class="lab-figure">
    <figcaption v-if="figure.title">
      {{ figure.title }}
    </figcaption>

    <svg
      v-if="plane"
      class="lab-plane"
      :viewBox="`0 0 ${plane.w} ${plane.h}`"
      role="img"
      :aria-label="figure.title || 'Рисунок на плоскости'"
    >
      <g class="lab-grid">
        <line v-for="x in plane.xTicks" :key="`gx${x}`" :x1="plane.sx(x)" :x2="plane.sx(x)" :y1="0" :y2="plane.h" />
        <line v-for="y in plane.yTicks" :key="`gy${y}`" :x1="0" :x2="plane.w" :y1="plane.sy(y)" :y2="plane.sy(y)" />
      </g>
      <line class="lab-axis" :x1="0" :x2="plane.w" :y1="plane.axisX" :y2="plane.axisX" />
      <line class="lab-axis" :x1="plane.axisY" :x2="plane.axisY" :y1="0" :y2="plane.h" />
      <text
        v-for="x in plane.xTicks.filter((t) => plane && Math.abs(plane.sx(t) - plane.axisY) > 12)"
        :key="`tx${x}`"
        class="lab-tick"
        :x="plane.sx(x)"
        :y="Math.min(plane.h - 4, plane.axisX + 12)"
        text-anchor="middle"
      >{{ fmt(x) }}</text>
      <text
        v-for="y in plane.yTicks.filter((t) => plane && Math.abs(plane.sy(t) - plane.axisX) > 10)"
        :key="`ty${y}`"
        class="lab-tick"
        :x="Math.max(4, plane.axisY - 5)"
        :y="plane.sy(y) + 3"
        :text-anchor="plane.axisY - 5 < 4 ? 'start' : 'end'"
      >{{ fmt(y) }}</text>

      <defs>
        <clipPath :id="clipId">
          <rect x="0" y="0" :width="plane.w" :height="plane.h" />
        </clipPath>
      </defs>
      <g v-for="(l, i) in plane.lines" :key="`l${i}`" :class="['lab-item', 'lab-fit', colorClass(i + 1)]">
        <line :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2" :clip-path="`url(#${clipId})`" />
        <text v-if="l.label" class="lab-label" :x="l.lx" :y="l.ly" text-anchor="end">{{ l.label }}</text>
      </g>
      <g v-for="(item, i) in plane.items" :key="i" :class="['lab-item', colorClass(item.type === 'point' ? 0 : i)]">
        <template v-if="item.type === 'arrow'">
          <line :x1="plane.sx(0)" :y1="plane.sy(0)" :x2="item.tipX" :y2="item.tipY" />
          <polygon :points="item.head" />
        </template>
        <circle v-else :cx="plane.sx(item.x)" :cy="plane.sy(item.y)" r="4" />
        <text
          v-if="item.label"
          class="lab-label"
          :x="plane.sx(item.x) + item.dx"
          :y="plane.sy(item.y) + item.dy"
          :text-anchor="item.dx < 0 ? 'end' : 'start'"
        >{{ item.label }}</text>
      </g>
    </svg>

    <div v-else-if="bars" class="lab-bars" role="img" :aria-label="figure.title || 'Столбчатая диаграмма'">
      <div v-for="(row, i) in bars.rows" :key="i" class="lab-bar-row">
        <span class="lab-bar-label">{{ row.label }}</span>
        <span class="lab-bar-track">
          <span v-if="bars.zero > 0 && bars.zero < 100" class="lab-bar-zero" :style="{ left: `${bars.zero}%` }" />
          <span
            v-if="row.value !== null"
            class="lab-bar-fill"
            :class="{ 'is-negative': row.value < 0 }"
            :style="{ left: `${row.left}%`, width: `${row.width}%` }"
          />
        </span>
        <span class="lab-bar-value">{{ row.value === null ? 'nan' : fmt(row.value) }}</span>
      </div>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import type { LabFigure } from '../python-exercises/types'

const props = defineProps<{ figure: LabFigure }>()
const clipId = `lab-clip-${useId()}`

const COLORS = ['ig-c-brand', 'ig-c-green', 'ig-c-warning', 'ig-c-red', 'ig-c-indigo']
function colorClass(i: number) {
  return COLORS[i % COLORS.length]
}

/** До трёх значащих цифр после запятой, без хвостовых нулей. */
function fmt(v: number): string {
  if (Number.isInteger(v)) return String(v)
  const abs = Math.abs(v)
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : abs >= 1 ? 2 : 3
  return String(Number(v.toFixed(digits)))
}

function niceStep(span: number): number {
  const raw = span / 6
  const pow = 10 ** Math.floor(Math.log10(raw))
  const m = raw / pow
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * pow
}

function ticks(lo: number, hi: number, step: number): number[] {
  const out: number[] = []
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Number(t.toFixed(10)))
  return out
}

const plane = computed(() => {
  if (props.figure.kind !== 'plane') return undefined
  const src = props.figure.items
  const lines = props.figure.lines ?? []
  // Есть стрелки — масштаб по осям одинаковый и начало координат в кадре, иначе углы врут.
  // Только точки (например, данные для регрессии) — каждая ось подгоняется под данные.
  const equal = src.some((p) => p.type === 'arrow') || src.length === 0
  const xs = src.map((p) => p.x)
  const ys = src.map((p) => p.y)
  if (equal) { xs.push(0); ys.push(0) }
  let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const w = 360
  let h: number
  let kx: number
  let ky: number
  if (equal) {
    const pad = (Math.max(x1 - x0, y1 - y0) || 1) * 0.14
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad
    kx = w / (x1 - x0)
    h = (y1 - y0) * kx
    if (h < 200) {
      const extra = (200 / kx - (y1 - y0)) / 2
      y0 -= extra; y1 += extra; h = 200
    } else if (h > 420) {
      kx = 420 / (y1 - y0)
      const extra = (w / kx - (x1 - x0)) / 2
      x0 -= extra; x1 += extra; h = 420
    }
    ky = kx
  } else {
    const px = (x1 - x0 || 1) * 0.1
    const py = (y1 - y0 || 1) * 0.12
    x0 -= px; x1 += px; y0 -= py; y1 += py
    h = 260
    kx = w / (x1 - x0)
    ky = h / (y1 - y0)
  }
  const [xa, ya] = [x0, y0]
  const sx = (x: number) => (x - xa) * kx
  const sy = (y: number) => h - (y - ya) * ky
  const xStep = niceStep(equal ? Math.max(x1 - x0, y1 - y0) : x1 - x0)
  const yStep = equal ? xStep : niceStep(y1 - y0)
  const ax = Math.min(Math.max(0, x0), x1)
  const ay = Math.min(Math.max(0, y0), y1)

  const items = src.map((p) => {
    const px = sx(p.x); const py = sy(p.y)
    const ox = sx(0); const oy = sy(0)
    const len = Math.hypot(px - ox, py - oy)
    const ux = len ? (px - ox) / len : 0
    const uy = len ? (py - oy) / len : 0
    const headLen = Math.min(10, len * 0.5)
    const bx = px - ux * headLen
    const by = py - uy * headLen
    const head = `${px},${py} ${bx - uy * 4.5},${by + ux * 4.5} ${bx + uy * 4.5},${by - ux * 4.5}`
    const dx = p.type === 'arrow' ? (ux < -0.3 ? -8 : 8) : 7
    const dy = p.type === 'arrow' ? (uy > 0.3 ? 14 : -6) : -7
    return { ...p, tipX: bx, tipY: by, head, dx, dy }
  })

  const drawnLines = lines.map((l) => {
    const yAt = (x: number) => l.a + l.b * x
    // Подпись у правого края, но внутри кадра.
    const lx = x1 - (x1 - x0) * 0.02
    const ly = Math.min(Math.max(yAt(lx), y0 + (y1 - y0) * 0.06), y1 - (y1 - y0) * 0.04)
    return { ...l, x1: sx(x0), y1: sy(yAt(x0)), x2: sx(x1), y2: sy(yAt(x1)), lx: sx(lx), ly: sy(ly) - 6 }
  })

  return {
    w, h, sx, sy, items, lines: drawnLines,
    axisX: sy(ay), axisY: sx(ax),
    xTicks: ticks(x0, x1, xStep), yTicks: ticks(y0, y1, yStep),
  }
})

const bars = computed(() => {
  if (props.figure.kind !== 'bars') return undefined
  const { labels, values } = props.figure
  const finite = values.filter((v): v is number => v !== null)
  const lo = Math.min(0, ...finite)
  const hi = Math.max(0, ...finite)
  const span = hi - lo || 1
  const pos = (v: number) => ((v - lo) / span) * 100
  const zero = pos(0)
  return {
    zero,
    rows: values.map((value, i) => ({
      label: labels[i] || String(i),
      value,
      left: value === null ? 0 : Math.min(pos(value), zero),
      width: value === null ? 0 : Math.abs(pos(value) - zero),
    })),
  }
})
</script>

<style scoped>
.lab-figure {
  margin: 0;
  padding: 0.8rem 0.9rem 0.9rem;
}
figcaption {
  margin-bottom: 0.5rem;
  color: var(--vp-c-text-2);
  font-size: 0.82rem;
  font-weight: 600;
}
.lab-plane {
  display: block;
  width: 100%;
  max-width: 420px;
  height: auto;
  margin: 0 auto;
  overflow: visible;
}
.lab-grid line { stroke: var(--vp-c-divider); stroke-opacity: 0.55; }
.lab-axis { stroke: var(--vp-c-text-3); stroke-width: 1; }
.lab-tick { fill: var(--vp-c-text-3); font-size: 9px; font-variant-numeric: tabular-nums; }
.lab-item line { stroke: var(--ig-c); stroke-width: 2.4; stroke-linecap: round; }
.lab-fit line { stroke-width: 1.8; stroke-dasharray: none; }
.lab-item polygon,
.lab-item circle { fill: var(--ig-c); }
.lab-item circle { stroke: var(--vp-c-bg); stroke-width: 1.5; }
.lab-label {
  fill: var(--ig-c);
  font-size: 13px;
  font-style: italic;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 4px;
  stroke-linejoin: round;
}

.lab-bars { display: grid; gap: 0.35rem; }
.lab-bar-row {
  display: grid;
  grid-template-columns: minmax(2.5rem, max-content) 1fr 3.2rem;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.8rem;
}
.lab-bar-label {
  max-width: 9rem;
  overflow: hidden;
  color: var(--vp-c-text-2);
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lab-bar-track {
  position: relative;
  height: 0.9rem;
  border-radius: 3px;
  background: color-mix(in srgb, var(--vp-c-divider) 45%, transparent);
}
.lab-bar-zero {
  position: absolute;
  top: -2px;
  bottom: -2px;
  width: 1px;
  background: var(--vp-c-text-3);
}
.lab-bar-fill {
  position: absolute;
  top: 0;
  bottom: 0;
  border-radius: 3px;
  background: var(--vp-c-brand-1);
}
.lab-bar-fill.is-negative { background: var(--vp-c-warning-1); }
.lab-bar-value {
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}
</style>
