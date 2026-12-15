<template>
  <figure class="ig-figure ig-explore eigen-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <circle class="ee-circle" :cx="toPx(0)" :cy="toPy(0)" :r="R * 30" />
        <polygon class="ee-ellipse" :points="ellipse" />
        <template v-if="showEigen">
          <line
            v-for="(e, i) in eigenSegs" :key="'e' + i" class="ee-eigen"
            :x1="toPx(e[0].x)" :y1="toPy(e[0].y)" :x2="toPx(e[1].x)" :y2="toPy(e[1].y)"
          />
        </template>
        <PlaneArrow :to="Ax" color="warning" label="Ax" :width="aligned ? 3.5 : 2.5" />
        <PlaneArrow :to="x" color="brand" label="x" />
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>A</i> = ({{ fmt(m[0][0]) }}, {{ fmt(m[0][1]) }}; {{ fmt(m[1][0]) }}, {{ fmt(m[1][1]) }})
        </p>
        <div class="ig-stat">
          <span>угол между x и Ax</span><strong>{{ Math.round(angle) }}°</strong>
        </div>
        <div class="ig-stat">
          <span>‖Ax‖ / ‖x‖</span><strong>{{ fmt(ratio) }}</strong>
        </div>
        <div class="ig-stat">
          <span>собственные значения</span><strong>{{ eigText }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Синяя стрелка обходит окружность, жёлтая показывает, куда её отправляет <i>A</i>.
          Обычно <i>A</i> поворачивает вектор. Собственный вектор она только растягивает.
        </p>
      </div>
    </div>

    <div class="ig-controls ee-controls">
      <div class="ee-row">
        <button
          v-for="p in presets" :key="p.label" type="button" class="ig-btn"
          :class="{ active: preset === p.label }" @click="choose(p.label)"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">угол x</span>
        <input v-model.number="theta" class="ig-slider" type="range" min="0" max="359.5" step="0.5" aria-label="Направление вектора x в градусах" @input="stop" />
        <span class="ig-slider-value">{{ fmt(theta) }}°</span>
      </div>
      <div class="ee-row">
        <button type="button" class="ig-btn" :disabled="playing" @click="sweep">
          ▶ обойти по кругу
        </button>
        <label class="ig-toggle">
          <input v-model="showEigen" type="checkbox" />
          собственные направления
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
import { computed, ref, watch } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { angleBetween, clipLine, fmt, toPx, toPy, type Vec } from '../interactive/plane'
import { useTimeline } from '../interactive/timeline'

type M2 = [[number, number], [number, number]]

withDefaults(defineProps<{
  label?: string
  tries?: boolean
}>(), { tries: true })

const R = 1.5
const presets: Array<{ label: string; m: M2 }> = [
  { label: 'общая', m: [[1.5, 0.5], [1, 1]] },
  { label: 'симметричная', m: [[2, 1], [1, 2]] },
  { label: 'с отрицательным λ', m: [[1, 2], [2, -2]] },
  { label: 'сдвиг', m: [[1, 1], [0, 1]] },
  { label: 'поворот 90°', m: [[0, -1], [1, 0]] },
]
const preset = ref(presets[0].label)
const m = computed(() => presets.find((p) => p.label === preset.value)!.m)

const theta = ref(20)
const busy = ref(false)
const x = computed<Vec>(() => ({
  x: Math.round(R * Math.cos(theta.value * Math.PI / 180) * 1000) / 1000,
  y: Math.round(R * Math.sin(theta.value * Math.PI / 180) * 1000) / 1000,
}))
const apply = (v: Vec): Vec => ({ x: m.value[0][0] * v.x + m.value[0][1] * v.y, y: m.value[1][0] * v.x + m.value[1][1] * v.y })
const Ax = computed(() => apply(x.value))

const handles = computed<Handle[]>(() => [{ id: 'x', at: x.value, from: { x: 0, y: 0 }, color: 'brand' }])
function onMove(_id: string, at: Vec) {
  stop()
  if (at.x === 0 && at.y === 0) return
  const deg = Math.atan2(at.y, at.x) * 180 / Math.PI
  theta.value = Math.round((deg + 360) % 360)
}

// Собственные значения и направления 2×2 (только вещественные)
const eig = computed(() => {
  const [[a, b], [c, d]] = m.value
  const tr = a + d
  const det = a * d - b * c
  const disc = tr * tr / 4 - det
  if (disc < -1e-12) return [] as Array<{ l: number; v: Vec }>
  const s = Math.sqrt(Math.max(disc, 0))
  const ls = disc < 1e-12 ? [tr / 2] : [tr / 2 + s, tr / 2 - s]
  return ls.map((l) => {
    // ядро A − λI: перпендикуляр к ненулевой строке
    const r1 = { x: a - l, y: b }
    const r2 = { x: c, y: d - l }
    const r = Math.hypot(r1.x, r1.y) > 1e-9 ? r1 : r2
    const v = Math.hypot(r.x, r.y) > 1e-9 ? { x: -r.y, y: r.x } : { x: 1, y: 0 }
    return { l, v }
  })
})
const eigText = computed(() => (eig.value.length ? eig.value.map((e) => fmt(e.l)).join(' и ') : 'нет вещественных'))
const eigenSegs = computed(() => eig.value.map((e) => clipLine({ x: 0, y: 0 }, e.v)).filter((s): s is [Vec, Vec] => !!s))

const angle = computed(() => angleBetween(x.value, Ax.value))
const ratio = computed(() => Math.hypot(Ax.value.x, Ax.value.y) / R)
// вдоль собственного направления угол 0° (λ > 0) или 180° (λ < 0)
const aligned = computed(() => Math.hypot(Ax.value.x, Ax.value.y) > 1e-6 && (angle.value < 1 || angle.value > 179))
const nearest = computed(() => {
  let best: { l: number; v: Vec } | null = null
  let bestA = 999
  for (const e of eig.value) {
    const a = angleBetween(x.value, e.v)
    const d = Math.min(a, 180 - a)
    if (d < bestA) { bestA = d; best = e }
  }
  return best
})

const verdict = computed(() => {
  if (aligned.value && nearest.value) {
    const l = nearest.value.l
    return {
      cls: l < 0 ? 'ig-verdict--neg' : 'ig-verdict--pos',
      text: l < 0
        ? `Собственный вектор: Ax = ${fmt(l)}·x. A растягивает его и переворачивает`
        : `Собственный вектор: Ax = ${fmt(l)}·x. A только меняет длину, направление то же`,
    }
  }
  if (!eig.value.length) return { cls: 'ig-verdict--zero', text: 'Эта матрица поворачивает каждый вектор: вещественных собственных направлений нет' }
  return { cls: 'ig-verdict--zero', text: 'A поворачивает x. Ищи направление, где стрелки лягут на одну прямую' }
})

const ellipse = computed(() => {
  const pts: string[] = []
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2
    const p = apply({ x: R * Math.cos(a), y: R * Math.sin(a) })
    pts.push(`${toPx(p.x)},${toPy(p.y)}`)
  }
  return pts.join(' ')
})

const showEigen = ref(false)
const { t: time, playing, play, stop } = useTimeline(0, 6000)
let base = 0
watch(time, (v) => {
  if (playing.value) theta.value = (base + v * 360) % 360
})
function sweep() {
  base = theta.value
  play(0, 1)
}
function choose(label: string) {
  stop()
  preset.value = label
}

const ariaLabel = computed(() =>
  `Матрица ${preset.value}. Вектор x под углом ${Math.round(theta.value)}°, Ax = (${fmt(Ax.value.x)}, ${fmt(Ax.value.y)}). Собственные значения: ${eigText.value}.`,
)

const t = useTries('eigenvectors', [
  {
    id: 'find',
    text: 'Не включая подсказку, найди направление, которое «общая» матрица только растягивает. Во сколько раз?',
    check: () => preset.value === 'общая' && aligned.value && !showEigen.value,
  },
  {
    id: 'flip',
    text: 'Найди собственный вектор, который <i>A</i> переворачивает: <i>Ax</i> смотрит в обратную сторону.',
    check: () => aligned.value && !!nearest.value && nearest.value.l < 0,
  },
  {
    id: 'shear',
    text: 'У сдвига собственное направление только одно. Найди его.',
    check: () => preset.value === 'сдвиг' && aligned.value,
  },
], computed(() => busy.value || playing.value))
</script>

<style scoped>
.ee-circle { fill: none; stroke: var(--vp-c-brand-1); stroke-opacity: 0.35; stroke-dasharray: 3 3; }
.ee-ellipse { fill: var(--vp-c-warning-1); fill-opacity: 0.07; stroke: var(--vp-c-warning-1); stroke-opacity: 0.45; stroke-width: 1.25; }
.ee-eigen { stroke: var(--vp-c-green-1); stroke-width: 1.5; stroke-dasharray: 6 5; }
.eigen-explorer .ig-verdict { min-height: 4.4em; }
.ee-controls { flex-direction: column; align-items: stretch; }
.ee-row { align-items: center; display: flex; flex-wrap: wrap; gap: 0.4rem 0.6rem; }
.ee-row .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
