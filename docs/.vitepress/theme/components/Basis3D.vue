<template>
  <figure class="basis-3d">
    <figcaption v-if="label" class="b3-label">{{ label }}</figcaption>

    <div class="b3-layout">
      <svg class="b3-svg" viewBox="0 0 360 360" :aria-label="`Разложение трёхмерного вектора (${fmt(vx)}, ${fmt(vy)}, ${fmt(vz)}) по базису`">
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

        <!-- слагаемые разложения: x·e₁ → y·e₂ → z·e₃ конец к началу -->
        <line class="comp-x" :x1="O.x" :y1="O.y" :x2="pA.x" :y2="pA.y" />
        <line class="comp-y" :x1="pA.x" :y1="pA.y" :x2="pF.x" :y2="pF.y" />
        <line class="comp-z" :x1="pF.x" :y1="pF.y" :x2="pP.x" :y2="pP.y" />

        <!-- вектор -->
        <line class="vector" :x1="O.x" :y1="O.y" :x2="shaft.x" :y2="shaft.y" />
        <polygon class="vector-head" :points="arrowHead" />

        <!-- базисные векторы: эталоны длины 1 вдоль осей -->
        <line class="basis basis-x" :x1="O.x" :y1="O.y" :x2="e1.x" :y2="e1.y" />
        <line class="basis basis-y" :x1="O.x" :y1="O.y" :x2="e2.x" :y2="e2.y" />
        <line class="basis basis-z" :x1="O.x" :y1="O.y" :x2="e3.x" :y2="e3.y" />
        <text class="basis-label-x" :x="e1.x + 4" :y="e1.y + 14">e₁</text>
        <text class="basis-label-y" :x="e2.x - 16" :y="e2.y + 14">e₂</text>
        <text class="basis-label-z" :x="e3.x - 18" :y="e3.y + 2">e₃</text>

        <circle class="origin" :cx="O.x" :cy="O.y" r="4" />
        <circle class="tip" :cx="pP.x" :cy="pP.y" r="5" />

        <text v-if="vx" class="comp-x-label" :x="(O.x + pA.x) / 2" :y="(O.y + pA.y) / 2 + 16" text-anchor="middle">{{ fmt(vx) }}·e₁</text>
        <text v-if="vy" class="comp-y-label" :x="(pA.x + pF.x) / 2 - 6" :y="(pA.y + pF.y) / 2 + 14" text-anchor="end">{{ fmt(vy) }}·e₂</text>
        <text v-if="vz" class="comp-z-label" :x="(pF.x + pP.x) / 2 + 8" :y="(pF.y + pP.y) / 2 + 4" text-anchor="start">{{ fmt(vz) }}·e₃</text>
      </svg>

      <div class="b3-side">
        <div class="b3-values">
          <div class="value-row">
            <span>Вектор v</span>
            <strong>({{ fmt(vx) }}, {{ fmt(vy) }}, {{ fmt(vz) }})</strong>
          </div>
          <div class="value-row decomp-row">
            <span>Разложение</span>
            <strong>
              <em class="cx">{{ fmt(vx) }}</em>·<em class="cx">e₁</em>
              {{ vy < 0 ? '−' : '+' }} <em class="cy">{{ fmt(Math.abs(vy)) }}</em>·<em class="cy">e₂</em>
              {{ vz < 0 ? '−' : '+' }} <em class="cz">{{ fmt(Math.abs(vz)) }}</em>·<em class="cz">e₃</em>
            </strong>
          </div>
          <div class="value-row">
            <span>‖v‖</span>
            <strong>{{ fmt(norm) }}</strong>
          </div>
          <div class="value-row hat-row">
            <span>v̂ = v / ‖v‖</span>
            <strong v-if="norm > 0.05">({{ fmt(vx / norm) }}, {{ fmt(vy / norm) }}, {{ fmt(vz / norm) }})</strong>
            <strong v-else>—</strong>
          </div>
        </div>

        <div class="b3-slider x-slider">
          <label>x <input v-model.number="vx" type="range" min="-4" max="4" step="0.5" /></label>
        </div>
        <div class="b3-slider y-slider">
          <label>y <input v-model.number="vy" type="range" min="-4" max="4" step="0.5" /></label>
        </div>
        <div class="b3-slider z-slider">
          <label>z <input v-model.number="vz" type="range" min="-4" max="4" step="0.5" /></label>
        </div>
        <div class="b3-slider rot-slider">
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
  x: 2,
  y: -1,
  z: 2,
})

const vx = ref(props.x)
const vy = ref(props.y)
const vz = ref(props.z)
const azDeg = ref(35)

const O = { x: 180, y: 190 }
const S = 26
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

const axisX = computed(() => project(4.5, 0, 0))
const axisY = computed(() => project(0, 4.5, 0))
const axisZ = computed(() => project(0, 0, 4.5))

const e1 = computed(() => project(1, 0, 0))
const e2 = computed(() => project(0, 1, 0))
const e3 = computed(() => project(0, 0, 1))

const pA = computed(() => project(vx.value, 0, 0))
const pF = computed(() => project(vx.value, vy.value, 0))
const pP = computed(() => project(vx.value, vy.value, vz.value))

const norm = computed(() => Math.hypot(vx.value, vy.value, vz.value))

const planeGrid = computed(() => {
  const lines: { key: string; points: string }[] = []
  for (let i = -4; i <= 4; i += 2) {
    const a = project(i, -4, 0)
    const b = project(i, 4, 0)
    lines.push({ key: 'x' + i, points: `${a.x},${a.y} ${b.x},${b.y}` })
    const c = project(-4, i, 0)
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
.basis-3d {
  margin: 1.75rem 0;
}

.b3-label {
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  font-style: italic;
  margin-bottom: 0.5rem;
}

.b3-layout {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) minmax(200px, 270px);
  gap: 1rem;
  align-items: center;
}

.b3-svg {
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

.basis {
  stroke-width: 6;
  stroke-linecap: round;
}

.basis-x { stroke: var(--vp-c-green-1); }
.basis-y { stroke: var(--vp-c-indigo-1); }
.basis-z { stroke: var(--vp-c-warning-1); }

.basis-label-x,
.basis-label-y,
.basis-label-z {
  font-size: 13px;
  font-weight: 700;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 4px;
  stroke-linejoin: round;
}

.basis-label-x { fill: var(--vp-c-green-1); }
.basis-label-y { fill: var(--vp-c-indigo-1); }
.basis-label-z { fill: var(--vp-c-warning-1); }

.comp-x {
  stroke: var(--vp-c-green-1);
  stroke-width: 3;
  stroke-linecap: round;
  opacity: 0.6;
}

.comp-y {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 3;
  stroke-linecap: round;
  opacity: 0.6;
}

.comp-z {
  stroke: var(--vp-c-warning-1);
  stroke-width: 3;
  stroke-linecap: round;
  opacity: 0.6;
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

.comp-x-label { fill: var(--vp-c-green-1); }
.comp-y-label { fill: var(--vp-c-indigo-1); }
.comp-z-label { fill: var(--vp-c-warning-1); }

.b3-side {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.b3-values {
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
  flex-wrap: wrap;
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

.decomp-row strong em {
  font-style: normal;
}

.decomp-row .cx { color: var(--vp-c-green-1); }
.decomp-row .cy { color: var(--vp-c-indigo-1); }
.decomp-row .cz { color: var(--vp-c-warning-1); }

.hat-row span,
.hat-row strong {
  color: var(--vp-c-green-1);
}

.b3-slider label {
  align-items: center;
  color: var(--vp-c-text-2);
  display: grid;
  font-size: 0.8rem;
  gap: 0.5rem;
  grid-template-columns: 3.6rem 1fr;
}

.b3-slider input {
  width: 100%;
}

.x-slider input { accent-color: var(--vp-c-green-1); }
.y-slider input { accent-color: var(--vp-c-indigo-1); }
.z-slider input { accent-color: var(--vp-c-warning-1); }
.rot-slider input { accent-color: var(--vp-c-brand-1); }

@media (max-width: 720px) {
  .b3-layout {
    grid-template-columns: 1fr;
  }

  .b3-svg {
    max-width: none;
  }
}
</style>
