<template>
  <figure class="ig-figure ig-explore inverse-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <polygon class="ie-shape ie-shape--start" :points="points(I2)" />
        <polygon class="ie-shape ie-shape--now" :class="{ 'is-flat': singular && time > 0.5 }" :points="points(D)" />
        <template v-if="showInv && !singular">
          <PlaneArrow :to="{ x: inv[0][0], y: inv[1][0] }" color="warning" label="b₁" dashed :width="2" />
          <PlaneArrow :to="{ x: inv[0][1], y: inv[1][1] }" color="warning" label="b₂" dashed :width="2" />
        </template>
        <PlaneArrow :to="a1" color="green" label="a₁" />
        <PlaneArrow :to="a2" color="indigo" label="a₂" />
      </PlaneCanvas>

      <div class="ig-readout">
        <div class="ie-row" aria-hidden="true">
          <span class="ie-name"><i>A</i> =</span>
          <span class="ie-mat">
            <span class="ig-col-green">{{ fmt(a1.x) }}</span><span class="ig-col-indigo">{{ fmt(a2.x) }}</span>
            <span class="ig-col-green">{{ fmt(a1.y) }}</span><span class="ig-col-indigo">{{ fmt(a2.y) }}</span>
          </span>
          <span class="ie-det">det = {{ fmt(det) }}</span>
        </div>
        <div class="ie-row" aria-hidden="true">
          <span class="ie-name"><i>A</i>⁻¹ =</span>
          <template v-if="!singular">
            <span class="ie-frac"><span>1</span><span>{{ fmt(det) }}</span></span>
            <span class="ie-mat">
              <span>{{ fmt(a2.y) }}</span><span>{{ fmt(-a2.x) }}</span>
              <span>{{ fmt(-a1.y) }}</span><span>{{ fmt(a1.x) }}</span>
            </span>
          </template>
          <span v-else class="ie-none">не существует</span>
        </div>
        <div v-if="!singular" class="ie-row" aria-hidden="true">
          <span class="ie-name">=</span>
          <span class="ie-mat ie-mat--res">
            <span>{{ fmt(inv[0][0]) }}</span><span>{{ fmt(inv[0][1]) }}</span>
            <span>{{ fmt(inv[1][0]) }}</span><span>{{ fmt(inv[1][1]) }}</span>
          </span>
        </div>
        <div v-else class="ie-row ie-row--spacer" aria-hidden="true" />
        <p class="ie-stage" aria-live="polite">
          {{ stage }}
        </p>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
      </div>
    </div>

    <div class="ig-controls ie-controls">
      <div class="ie-presets">
        <button
          v-for="p in presets" :key="p.label" type="button" class="ig-btn"
          :class="{ active: isActive(p.m) }" @click="apply(p.m)"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="ie-presets">
        <button type="button" class="ig-btn" :disabled="playing" @click="replay">
          ▶ сделать A, потом A⁻¹
        </button>
        <label class="ig-toggle">
          <input v-model="showInv" type="checkbox" />
          столбцы A⁻¹
        </label>
      </div>
    </div>
    <TryList v-if="tries" :tries="t" />
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, near, toPx, toPy, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

type M2 = [[number, number], [number, number]]

const props = withDefaults(defineProps<{
  m11?: number
  m12?: number
  m21?: number
  m22?: number
  label?: string
  tries?: boolean
}>(), {
  m11: 2,
  m12: 1,
  m21: 1,
  m22: 1.5,
  tries: true,
})

const a1 = reactive<Vec>({ x: props.m11, y: props.m21 })
const a2 = reactive<Vec>({ x: props.m12, y: props.m22 })
const busy = ref(false)
const showInv = ref(false)

const handles = computed<Handle[]>(() => [
  { id: 'a1', at: { ...a1 }, from: { x: 0, y: 0 }, color: 'green' },
  { id: 'a2', at: { ...a2 }, from: { x: 0, y: 0 }, color: 'indigo' },
])

const I2: M2 = [[1, 0], [0, 1]]
const A = computed<M2>(() => [[a1.x, a2.x], [a1.y, a2.y]])
const det = computed(() => a1.x * a2.y - a2.x * a1.y)
const singular = computed(() => near(det.value, 0))
const inv = computed<M2>(() => {
  const d = det.value
  return singular.value ? I2 : [[a2.y / d, -a2.x / d], [-a1.y / d, a1.x / d]]
})

// Время: 0 → 1 действует A, 1 → 2 действует A⁻¹ (если она есть)
const { t: time, playing, play, stop } = useTimeline(1, 1000)
function mix(x: M2, y: M2, k: number): M2 {
  return [
    [lerp(x[0][0], y[0][0], k), lerp(x[0][1], y[0][1], k)],
    [lerp(x[1][0], y[1][0], k), lerp(x[1][1], y[1][1], k)],
  ]
}
const D = computed<M2>(() => {
  if (time.value <= 1) return mix(I2, A.value, ease(time.value))
  if (singular.value) return A.value
  return mix(A.value, I2, ease(time.value - 1))
})
const stage = computed(() => {
  if (playing.value) return time.value < 1 ? 'Шаг 1: действует A…' : 'Шаг 2: действует A⁻¹…'
  if (time.value >= 2) return singular.value ? 'Отменить не получилось.' : 'Фигура вернулась на место: A⁻¹A = I.'
  return 'Фигура после A.'
})

const triedSingular = ref(false)
function replay() {
  stop()
  play(0, 1, 2)
  if (singular.value) triedSingular.value = true
}
function onMove(id: string, at: Vec) {
  stop()
  time.value = 1
  Object.assign(id === 'a1' ? a1 : a2, at)
}

const presets: Array<{ label: string; m: number[] }> = [
  { label: 'растяжение', m: [2, 0, 0, 0.5] },
  { label: 'сдвиг', m: [1, 1, 0, 1] },
  { label: 'поворот 90°', m: [0, -1, 1, 0] },
  { label: 'почти сплющена', m: [2, 1.5, 1, 1] },
  { label: 'сплющена', m: [2, 1, 1, 0.5] },
]
const isActive = (m: number[]) => a1.x === m[0] && a2.x === m[1] && a1.y === m[2] && a2.y === m[3]
function apply(m: number[]) {
  a1.x = m[0]; a2.x = m[1]; a1.y = m[2]; a2.y = m[3]
  replay()
}
watch(singular, () => { if (!singular.value) triedSingular.value = false })

const verdict = computed(() => {
  if (singular.value) {
    return { cls: 'ig-verdict--neg', text: 'det = 0: плоскость сплющена в прямую. Разные точки слились, вернуть их нельзя.' }
  }
  const s = Math.abs(det.value)
  if (s < 1) {
    return { cls: 'ig-verdict--pos', text: `A сжимает площади в ${fmt(1 / s)} раза, поэтому A⁻¹ растягивает их во столько же` }
  }
  return { cls: 'ig-verdict--pos', text: `A умножает площади на ${fmt(s)}, A⁻¹ — на 1/${fmt(s)} = ${fmt(1 / s)}` }
})

// Несимметричная F: видно и поворот, и отражение
const F = [
  [0, 0], [0.4, 0], [0.4, 0.8], [1, 0.8], [1, 1.2], [0.4, 1.2],
  [0.4, 1.6], [1.2, 1.6], [1.2, 2], [0, 2],
].map(([x, y]) => [x * 1.1, y * 1.1])
function points(m: M2) {
  return F.map(([x, y]) => `${toPx(m[0][0] * x + m[0][1] * y)},${toPy(m[1][0] * x + m[1][1] * y)}`).join(' ')
}

const ariaLabel = computed(() =>
  `Матрица A со столбцами (${fmt(a1.x)}, ${fmt(a1.y)}) и (${fmt(a2.x)}, ${fmt(a2.y)}), определитель ${fmt(det.value)}. ` +
  (singular.value ? 'Обратной матрицы нет.' : `Обратная матрица (${inv.value.map((r) => r.map(fmt).join(', ')).join('; ')}).`),
)

const isSelfInverse = () => {
  const m = A.value
  const sq = [
    [m[0][0] * m[0][0] + m[0][1] * m[1][0], m[0][0] * m[0][1] + m[0][1] * m[1][1]],
    [m[1][0] * m[0][0] + m[1][1] * m[1][0], m[1][0] * m[0][1] + m[1][1] * m[1][1]],
  ]
  const isI = (x: number[][]) => near(x[0][0], 1) && near(x[0][1], 0) && near(x[1][0], 0) && near(x[1][1], 1)
  return isI(sq) && !isI(m)
}

const t = useTries('inverse-matrix', [
  {
    id: 'half',
    text: 'Сделай так, чтобы <i>A</i> уменьшала площади вдвое. Во сколько раз их растягивает <i>A</i>⁻¹?',
    check: () => near(Math.abs(det.value), 0.5),
  },
  {
    id: 'self',
    text: 'Найди матрицу, которая сама себе обратная: <i>A</i>⁻¹ = <i>A</i>, но <i>A</i> ≠ <i>I</i>.',
    check: isSelfInverse,
  },
  {
    id: 'flat',
    text: 'Сплющи плоскость и нажми «сделать <i>A</i>, потом <i>A</i>⁻¹». Почему фигура не вернулась?',
    check: () => triedSingular.value && singular.value && time.value >= 2,
  },
], computed(() => busy.value || playing.value))
</script>

<style scoped>
.ie-shape { stroke-linejoin: round; }
.ie-shape--start {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 3 3;
  stroke-width: 1.25;
}
.ie-shape--now {
  fill: var(--vp-c-brand-1);
  fill-opacity: 0.22;
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.75;
}
.ie-shape--now.is-flat { stroke: var(--vp-c-red-1); stroke-width: 2.5; }
.ie-row {
  align-items: center;
  display: flex;
  gap: 0.45rem;
  margin: 0 0 0.45rem;
  min-height: 2.9rem;
}
.ie-row--spacer { visibility: hidden; }
.ie-name {
  color: var(--vp-c-text-1);
  font-family: 'Times New Roman', serif;
  font-size: 1.1rem;
  font-weight: 600;
  min-width: 2.6em;
}
.ie-mat {
  border-left: 2px solid var(--vp-c-text-2);
  border-right: 2px solid var(--vp-c-text-2);
  border-radius: 8px;
  column-gap: 0.6rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(2.4em, auto));
  padding: 0.2rem 0.45rem;
}
.ie-mat span {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  text-align: center;
}
.ie-mat--res span { color: var(--vp-c-warning-1); font-weight: 700; }
.ie-frac {
  align-items: center;
  display: inline-flex;
  flex-direction: column;
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
.ie-frac span:first-child { border-bottom: 1px solid currentColor; padding: 0 0.2rem; }
.ie-det { color: var(--vp-c-text-2); font-size: 0.85rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
.ie-none { color: var(--vp-c-red-1); font-size: 0.95rem; }
.inverse-explorer .ie-stage { color: var(--vp-c-text-2); font-size: 0.85rem; margin: 0.1rem 0 0; }
.inverse-explorer .ig-verdict { margin-top: 0.6rem; min-height: 4.4em; }
.ie-controls { flex-direction: column; align-items: stretch; }
.ie-presets { align-items: center; display: flex; flex-wrap: wrap; gap: 0.4rem; }
.ie-presets .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
