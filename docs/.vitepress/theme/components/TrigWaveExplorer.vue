<template>
  <figure class="tw">
    <figcaption v-if="label" class="tw-caption">{{ label }}</figcaption>

    <div class="tw-metrics">
      <div class="tw-metric tw-cos-metric">
        <div class="tw-metric-name">cos θ &mdash; координата x</div>
        <div class="tw-metric-val">{{ cosDisplay }}</div>
      </div>
      <div class="tw-metric tw-sin-metric">
        <div class="tw-metric-name">sin θ &mdash; координата y</div>
        <div class="tw-metric-val">{{ sinDisplay }}</div>
      </div>
    </div>

    <div class="tw-svg-wrap">
      <svg
        ref="svgEl"
        class="tw-svg"
        viewBox="0 0 740 360"
        style="touch-action: none; cursor: crosshair"
        @pointerdown="startDrag"
        @pointermove="onDrag"
        @pointerup="stopDrag"
        @pointercancel="stopDrag"
      >
        <!-- Connecting sin dashed line (behind everything) -->
        <line class="connect-sin" x1="0" :y1="pt.y" x2="740" :y2="pt.y" />

        <!-- ── Circle panel ── -->
        <line class="grid-line" x1="38" y1="180" x2="336" y2="180" />
        <line class="grid-line" x1="180" y1="28" x2="180" y2="332" />
        <text class="ax-lbl" x="340" y="184">x</text>
        <text class="ax-lbl" x="188" y="30">y</text>
        <text class="tk-lbl" x="298" y="197">1</text>
        <text class="tk-lbl" x="55" y="197">-1</text>
        <text class="tk-lbl" x="176" y="52" text-anchor="end">1</text>
        <text class="tk-lbl" x="176" y="308" text-anchor="end">-1</text>

        <circle class="c-circle" cx="180" cy="180" r="120" />
        <path class="angle-arc" :d="arcPath" />

        <line class="cos-proj" x1="180" y1="180" :x2="pt.x" y2="180" />
        <line class="sin-proj" :x1="pt.x" y1="180" :x2="pt.x" :y2="pt.y" />
        <line class="c-vector" x1="180" y1="180" :x2="pt.x" :y2="pt.y" />

        <circle class="c-origin" cx="180" cy="180" r="4" />
        <circle class="c-point" :cx="pt.x" :cy="pt.y" r="8" />

        <text class="cos-lbl c-halo" :x="(180 + pt.x) / 2" y="197" text-anchor="middle">cos θ</text>
        <text
          class="sin-lbl c-halo"
          :x="pt.x + (cosRaw >= 0 ? 10 : -10)"
          :y="(180 + pt.y) / 2"
          :text-anchor="cosRaw >= 0 ? 'start' : 'end'"
        >sin θ</text>
        <text
          class="angle-lbl c-halo"
          :x="angleLblPos.x"
          :y="angleLblPos.y"
          text-anchor="middle"
        >{{ displayAngle }}°</text>

        <!-- ── Panel divider ── -->
        <line class="divider" x1="365" y1="16" x2="365" y2="344" />

        <!-- ── Wave panel ── -->
        <line class="grid-line" x1="393" y1="180" x2="737" y2="180" />
        <line class="grid-line" x1="403" y1="26" x2="403" y2="334" />

        <!-- Y-axis labels and ticks -->
        <text class="tk-lbl" x="396" y="64" text-anchor="end">1</text>
        <text class="tk-lbl" x="396" y="185" text-anchor="end">0</text>
        <text class="tk-lbl" x="396" y="301" text-anchor="end">-1</text>
        <line class="tick" x1="400" y1="60" x2="406" y2="60" />
        <line class="tick" x1="400" y1="296" x2="406" y2="296" />

        <!-- X-axis labels and ticks -->
        <text class="tk-lbl" x="412" y="325" text-anchor="start">0</text>
        <text class="tk-lbl" x="492" y="325" text-anchor="middle">π/2</text>
        <text class="tk-lbl" x="573" y="325" text-anchor="middle">π</text>
        <text class="tk-lbl" x="653" y="325" text-anchor="middle">3π/2</text>
        <text class="tk-lbl" x="733" y="325" text-anchor="end">2π</text>
        <text class="ax-lbl" x="741" y="184">θ</text>
        <line class="tick" x1="492" y1="177" x2="492" y2="183" />
        <line class="tick" x1="573" y1="177" x2="573" y2="183" />
        <line class="tick" x1="653" y1="177" x2="653" y2="183" />

        <!-- Wave curve labels -->
        <text class="cos-lbl" x="730" y="54" text-anchor="end" font-size="11">cos θ</text>
        <text class="sin-lbl" x="730" y="197" text-anchor="end" font-size="11">sin θ</text>

        <!-- Curves -->
        <path class="cos-curve" :d="cosWavePath" />
        <path class="sin-curve" :d="sinWavePath" />

        <!-- Vertical cursor line at current angle -->
        <line class="cursor-line" :x1="cursorX" y1="26" :x2="cursorX" y2="334" />

        <!-- Dots on curves at current angle -->
        <circle class="cos-dot" :cx="cursorX" :cy="cosAtCursor" r="6" />
        <circle class="sin-dot" :cx="cursorX" :cy="sinAtCursor" r="6" />
      </svg>
    </div>

    <div class="tw-controls">
      <div class="tw-slider-row">
        <span class="tw-lbl">Угол θ</span>
        <input
          v-model.number="angle"
          type="range"
          min="0"
          max="360"
          step="1"
          class="tw-slider"
          aria-label="Угол θ в градусах"
        />
        <span class="tw-angle-val">{{ displayAngle }}°</span>
      </div>
      <div class="tw-btns">
        <button v-for="p in presets" :key="p" type="button" @click="angle = p">{{ p }}°</button>
      </div>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

defineProps<{ label?: string }>()

// Circle constants
const CX = 180, CY = 180, CR = 120

// Wave panel: x maps 0–360° onto WX0–WX1, y same scale as circle
const WX0 = 412, WX1 = 733, WW = WX1 - WX0
const WCY = 180, WR = 120

const svgEl = ref<SVGSVGElement | null>(null)
const dragging = ref(false)
const angle = ref(45)
const presets = [0, 30, 45, 60, 90, 180, 270, 360]

function startDrag(e: PointerEvent) {
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  updateAngle(e)
}
function onDrag(e: PointerEvent) {
  if (!dragging.value) return
  updateAngle(e)
}
function stopDrag() { dragging.value = false }
function updateAngle(e: PointerEvent) {
  const el = svgEl.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const sx = (e.clientX - rect.left) / rect.width * 740
  const sy = (e.clientY - rect.top) / rect.height * 360
  if (sx > 365) return
  let deg = Math.atan2(CY - sy, sx - CX) * 180 / Math.PI
  if (deg < 0) deg += 360
  angle.value = deg
}

const displayAngle = computed(() => Math.round(angle.value))
const normalizedAngle = computed(() => {
  const v = displayAngle.value % 360
  return v < 0 ? v + 360 : v
})
const radians = computed(() => normalizedAngle.value * Math.PI / 180)
const cosRaw = computed(() => {
  const v = Math.cos(radians.value)
  return Math.abs(v) < 1e-10 ? 0 : v
})
const sinRaw = computed(() => {
  const v = Math.sin(radians.value)
  return Math.abs(v) < 1e-10 ? 0 : v
})

const pt = computed(() => ({
  x: CX + CR * cosRaw.value,
  y: CY - CR * sinRaw.value,
}))

const arcPath = computed(() => {
  const ar = 36
  const ex = CX + ar * Math.cos(radians.value)
  const ey = CY - ar * Math.sin(radians.value)
  const la = normalizedAngle.value > 180 ? 1 : 0
  return `M ${CX + ar} ${CY} A ${ar} ${ar} 0 ${la} 0 ${ex} ${ey}`
})

const angleLblPos = computed(() => {
  const a = normalizedAngle.value
  if (a < 5 || a > 355) return { x: CX + 52, y: CY - 6 }
  const h = radians.value / 2
  return { x: Math.round(CX + 52 * Math.cos(h)), y: Math.round(CY - 52 * Math.sin(h)) }
})

const cosDisplay = computed(() => {
  const v = cosRaw.value
  return (v >= 0 ? ' ' : '') + v.toFixed(2)
})
const sinDisplay = computed(() => {
  const v = sinRaw.value
  return (v >= 0 ? ' ' : '') + v.toFixed(2)
})

// Wave
const cursorX = computed(() => WX0 + (normalizedAngle.value / 360) * WW)
const cosAtCursor = computed(() => WCY - WR * cosRaw.value)
const sinAtCursor = computed(() => WCY - WR * sinRaw.value)

function wavePath(fn: (t: number) => number): string {
  const pts: string[] = []
  for (let d = 0; d <= 360; d += 2) {
    const x = (WX0 + (d / 360) * WW).toFixed(1)
    const y = (WCY - WR * fn(d * Math.PI / 180)).toFixed(1)
    pts.push(d === 0 ? `M ${x} ${y}` : `L ${x} ${y}`)
  }
  return pts.join(' ')
}

const cosWavePath = computed(() => wavePath(Math.cos))
const sinWavePath = computed(() => wavePath(Math.sin))
</script>

<style scoped>
.tw { margin: 1.75rem 0; }

.tw-caption {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.75rem;
}

.tw-metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}

.tw-metric {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 0.75rem 1rem;
}

.tw-metric-name {
  font-size: 0.78rem;
  margin-bottom: 0.2rem;
  opacity: 0.75;
}

.tw-metric-val {
  font-size: 2rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.tw-cos-metric .tw-metric-name,
.tw-cos-metric .tw-metric-val { color: var(--vp-c-green-1); }

.tw-sin-metric .tw-metric-name,
.tw-sin-metric .tw-metric-val { color: var(--vp-c-indigo-1); }

.tw-svg-wrap {
  overflow-x: auto;
  border-radius: 8px;
}

.tw-svg {
  min-width: 500px;
  width: 100%;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  display: block;
}

/* Connecting sin line */
.connect-sin {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 1;
  stroke-dasharray: 6 4;
  opacity: 0.35;
}

/* Shared grid / axis */
.grid-line { stroke: var(--vp-c-divider); stroke-width: 1.5; }
.ax-lbl { fill: var(--vp-c-text-3); font-size: 12px; }
.tk-lbl { fill: var(--vp-c-text-3); font-size: 11px; }
.tick { stroke: var(--vp-c-text-3); stroke-width: 1.5; }
.divider { stroke: var(--vp-c-divider); stroke-width: 1; stroke-dasharray: 3 3; }

/* Circle */
.c-circle { fill: none; stroke: var(--vp-c-text-3); stroke-width: 2; }
.angle-arc { fill: none; stroke: var(--vp-c-warning-1); stroke-width: 4; stroke-linecap: round; }
.cos-proj { stroke: var(--vp-c-green-1); stroke-width: 3; stroke-linecap: round; }
.sin-proj { stroke: var(--vp-c-indigo-1); stroke-width: 3; stroke-linecap: round; }
.c-vector { stroke: var(--vp-c-brand-1); stroke-width: 3.5; stroke-linecap: round; }
.c-origin { fill: var(--vp-c-text-2); }
.c-point { fill: var(--vp-c-brand-1); stroke: var(--vp-c-bg-soft); stroke-width: 2; cursor: grab; }
.c-point:active { cursor: grabbing; }

.cos-lbl { fill: var(--vp-c-green-1); font-size: 12px; font-weight: 600; }
.sin-lbl { fill: var(--vp-c-indigo-1); font-size: 12px; font-weight: 600; }
.angle-lbl { fill: var(--vp-c-warning-1); font-size: 12px; font-weight: 600; }
.c-halo {
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 4px;
  stroke-linejoin: round;
}

/* Wave */
.cos-curve { fill: none; stroke: var(--vp-c-green-1); stroke-width: 2.5; stroke-linejoin: round; }
.sin-curve { fill: none; stroke: var(--vp-c-indigo-1); stroke-width: 2.5; stroke-linejoin: round; }
.cursor-line { stroke: var(--vp-c-warning-1); stroke-width: 1.5; stroke-dasharray: 5 4; opacity: 0.7; }
.cos-dot { fill: var(--vp-c-green-1); stroke: var(--vp-c-bg-soft); stroke-width: 2; }
.sin-dot { fill: var(--vp-c-indigo-1); stroke: var(--vp-c-bg-soft); stroke-width: 2; }

/* Controls */
.tw-controls { margin-top: 0.75rem; }

.tw-slider-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.tw-lbl {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  white-space: nowrap;
}

.tw-slider {
  flex: 1;
  accent-color: var(--vp-c-brand-1);
}

.tw-angle-val {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--vp-c-text-1);
  min-width: 3.5em;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.tw-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.5rem;
}

.tw-btns button {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-1);
  cursor: pointer;
  font-size: 0.85rem;
  padding: 0.3rem 0.55rem;
}

.tw-btns button:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}

@media (max-width: 540px) {
  .tw-metrics { grid-template-columns: 1fr; }
}
</style>
