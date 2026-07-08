<template>
  <figure class="vector-3d">
    <figcaption v-if="label" class="v3-label">{{ label }}</figcaption>

    <div class="v3-layout">
      <svg class="v3-svg" viewBox="0 0 360 360" :aria-label="`Трёхмерный вектор (${fmt(vx)}, ${fmt(vy)}, ${fmt(vz)})`">
        <!-- сетка на плоскости xy -->
        <polyline
          v-for="g in planeGrid" :key="g.key"
          class="plane-grid" :points="g.points"
        />

        <!-- оси -->
        <line class="axis" :x1="O.x" :y1="O.y" :x2="axisX.x" :y2="axisX.y" />
        <line class="axis" :x1="O.x" :y1="O.y" :x2="axisY.x" :y2="axisY.y" />
        <line class="axis" :x1="O.x" :y1="O.y" :x2="axisZ.x" :y2="axisZ.y" />
        <text class="axis-label" :x="axisX.x + 6" :y="axisX.y + 4">x</text>
        <text class="axis-label" :x="axisY.x - 12" :y="axisY.y + 4">y</text>
        <text class="axis-label" :x="axisZ.x - 2" :y="axisZ.y - 6">z</text>

        <!-- тень конца вектора на плоскости xy и линии отсчёта -->
        <line class="shadow-line" :x1="pB.x" :y1="pB.y" :x2="pF.x" :y2="pF.y" />
        <line class="shadow-line" :x1="O.x" :y1="O.y" :x2="pF.x" :y2="pF.y" />
        <circle class="shadow" :cx="pF.x" :cy="pF.y" r="4" />

        <!-- лесенка компонент: x → y → z -->
        <line class="comp-x" :x1="O.x" :y1="O.y" :x2="pA.x" :y2="pA.y" />
        <line class="comp-y" :x1="pA.x" :y1="pA.y" :x2="pF.x" :y2="pF.y" />
        <line class="comp-z" :x1="pF.x" :y1="pF.y" :x2="pP.x" :y2="pP.y" />

        <!-- вектор -->
        <line class="vector" :x1="O.x" :y1="O.y" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <circle class="origin" :cx="O.x" :cy="O.y" r="4" />
        <circle class="tip" :cx="pP.x" :cy="pP.y" r="5" />

        <text v-if="vx" class="comp-x-label" :x="(O.x + pA.x) / 2" :y="(O.y + pA.y) / 2 + 16" text-anchor="middle">{{ fmt(vx) }}</text>
        <text v-if="vy" class="comp-y-label" :x="(pA.x + pF.x) / 2 - 6" :y="(pA.y + pF.y) / 2 + 14" text-anchor="end">{{ fmt(vy) }}</text>
        <text v-if="vz" class="comp-z-label" :x="(pF.x + pP.x) / 2 + 8" :y="(pF.y + pP.y) / 2 + 4" text-anchor="start">{{ fmt(vz) }}</text>
      </svg>

      <div class="v3-side">
        <div class="v3-values">
          <div class="value-row">
            <span>Вектор v</span>
            <strong>({{ fmt(vx) }}, {{ fmt(vy) }}, {{ fmt(vz) }})</strong>
          </div>
          <div class="value-row x-row">
            <span>x</span>
            <strong>{{ fmt(vx) }}</strong>
          </div>
          <div class="value-row y-row">
            <span>y</span>
            <strong>{{ fmt(vy) }}</strong>
          </div>
          <div class="value-row z-row">
            <span>z</span>
            <strong>{{ fmt(vz) }}</strong>
          </div>
          <div class="value-row">
            <span>‖v‖ = √(x²+y²+z²)</span>
            <strong>√{{ fmt(normSq) }} ≈ {{ fmt(norm) }}</strong>
          </div>
        </div>

        <div class="v3-slider x-slider">
          <label>x <input v-model.number="vx" type="range" min="0" max="4" step="0.5" /></label>
        </div>
        <div class="v3-slider y-slider">
          <label>y <input v-model.number="vy" type="range" min="0" max="4" step="0.5" /></label>
        </div>
        <div class="v3-slider z-slider">
          <label>z <input v-model.number="vz" type="range" min="0" max="4" step="0.5" /></label>
        </div>
        <div class="v3-slider rot-slider">
          <label>поворот <input v-model.number="azDeg" type="range" min="12" max="78" step="1" /></label>
        </div>
      </div>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  z?: number
  label?: string
}>(), {
  x: 3,
  y: 2,
  z: 2,
})

const vx = ref(props.x)
const vy = ref(props.y)
const vz = ref(props.z)
const azDeg = ref(35)

const O = { x: 172, y: 178 }
const S = 30
const k = 0.5 // сжатие плоскости xy по вертикали (взгляд сверху)

const az = computed(() => azDeg.value * Math.PI / 180)

function project(x: number, y: number, z: number) {
  const ca = Math.cos(az.value)
  const sa = Math.sin(az.value)
  const hx = x * ca - y * sa
  const hy = x * sa + y * ca
  return {
    x: O.x + hx * S,
    y: O.y - z * S + hy * S * k,
  }
}

const axisX = computed(() => project(4.3, 0, 0))
const axisY = computed(() => project(0, 4.3, 0))
const axisZ = computed(() => project(0, 0, 4.3))

const pA = computed(() => project(vx.value, 0, 0))
const pB = computed(() => project(0, vy.value, 0))
const pF = computed(() => project(vx.value, vy.value, 0))
const pP = computed(() => project(vx.value, vy.value, vz.value))

const normSq = computed(() => vx.value ** 2 + vy.value ** 2 + vz.value ** 2)
const norm = computed(() => Math.sqrt(normSq.value))

const planeGrid = computed(() => {
  const lines: { key: string; points: string }[] = []
  for (let i = 0; i <= 4; i++) {
    const a = project(i, 0, 0)
    const b = project(i, 4, 0)
    lines.push({ key: 'x' + i, points: `${a.x},${a.y} ${b.x},${b.y}` })
    const c = project(0, i, 0)
    const d = project(4, i, 0)
    lines.push({ key: 'y' + i, points: `${c.x},${c.y} ${d.x},${d.y}` })
  }
  return lines
})

const shaft = computed(() => {
  const dx = pP.value.x - O.x
  const dy = pP.value.y - O.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return { x: O.x, y: O.y }
  const kk = Math.max(len - 10, 0) / len
  return { x: O.x + dx * kk, y: O.y + dy * kk }
})

const arrowHead = computed(() => {
  const dx = pP.value.x - O.x
  const dy = pP.value.y - O.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return ''
  const ux = dx / len
  const uy = dy / len
  const bx = pP.value.x - ux * 13
  const by = pP.value.y - uy * 13
  return `${pP.value.x},${pP.value.y} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}`
})

function fmt(v: number) {
  return Number(v.toFixed(2)).toString().replace('-', '−')
}
</script>

<style scoped>
.vector-3d {
  margin: 1.75rem 0;
}

.v3-label {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.5rem;
}

.v3-layout {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(190px, 250px);
  gap: 1rem;
  align-items: center;
}

.v3-svg {
  width: 100%;
  max-width: 460px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.plane-grid {
  fill: none;
  stroke: var(--vp-c-divider);
  stroke-width: 1;
  opacity: 0.6;
}

.axis {
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
}

.axis-label {
  fill: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 600;
}

.shadow-line {
  stroke: var(--vp-c-text-3);
  stroke-width: 1.5;
  stroke-dasharray: 4 4;
  opacity: 0.7;
}

.shadow {
  fill: var(--vp-c-text-3);
  opacity: 0.8;
}

.comp-x {
  stroke: var(--vp-c-green-1);
  stroke-width: 3;
  stroke-linecap: round;
}

.comp-y {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 3;
  stroke-linecap: round;
}

.comp-z {
  stroke: var(--vp-c-warning-1);
  stroke-width: 3;
  stroke-linecap: round;
}

.vector {
  stroke: var(--vp-c-brand-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.vector-head {
  fill: var(--vp-c-brand-1);
}

.origin {
  fill: var(--vp-c-text-2);
}

.tip {
  fill: var(--vp-c-brand-1);
  stroke: var(--vp-c-bg);
  stroke-width: 2;
}

.comp-x-label,
.comp-y-label,
.comp-z-label {
  font-size: 12px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 4px;
  stroke-linejoin: round;
}

.comp-x-label {
  fill: var(--vp-c-green-1);
}

.comp-y-label {
  fill: var(--vp-c-indigo-1);
}

.comp-z-label {
  fill: var(--vp-c-warning-1);
}

.v3-side {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.v3-values {
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 0.75rem 0.9rem;
}

.value-row {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  border-bottom: 1px solid var(--vp-c-divider);
  padding: 0.4rem 0;
}

.value-row:first-child {
  padding-top: 0;
}

.value-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.value-row span {
  color: var(--vp-c-text-2);
}

.value-row strong {
  color: var(--vp-c-text-1);
  font-weight: 600;
  text-align: right;
}

.x-row span,
.x-row strong { color: var(--vp-c-green-1); }
.y-row span,
.y-row strong { color: var(--vp-c-indigo-1); }
.z-row span,
.z-row strong { color: var(--vp-c-warning-1); }

.v3-slider label {
  align-items: center;
  color: var(--vp-c-text-2);
  display: grid;
  font-size: 0.8rem;
  gap: 0.5rem;
  grid-template-columns: 3.6rem 1fr;
}

.v3-slider input {
  width: 100%;
}

.x-slider input { accent-color: var(--vp-c-green-1); }
.y-slider input { accent-color: var(--vp-c-indigo-1); }
.z-slider input { accent-color: var(--vp-c-warning-1); }
.rot-slider input { accent-color: var(--vp-c-brand-1); }

@media (max-width: 720px) {
  .v3-layout {
    grid-template-columns: 1fr;
  }

  .v3-svg {
    max-width: none;
  }
}
</style>
