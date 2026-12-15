<template>
  <figure class="ig-figure ig-explore det-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <!-- единичный квадрат до преобразования -->
        <polygon class="de-unit" :points="poly([[0, 0], [1, 0], [1, 1], [0, 1]], I2)" />
        <!-- во что он превратился -->
        <polygon class="de-cell" :class="tone" :points="poly([[0, 0], [1, 0], [1, 1], [0, 1]], M)" />
        <!-- буква внутри клетки показывает ориентацию -->
        <polygon class="de-letter" :class="tone" :points="poly(F, M)" />
        <PlaneArrow :to="a1" color="green" label="a₁" />
        <PlaneArrow :to="a2" color="indigo" label="a₂" />
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          det <i>A</i> =
          <span class="ig-col-green">{{ fmt(a1.x) }}</span>·<span class="ig-col-indigo">{{ wrap(a2.y) }}</span>
          − <span class="ig-col-indigo">{{ wrap(a2.x) }}</span>·<span class="ig-col-green">{{ wrap(a1.y) }}</span>
        </p>
        <p class="ig-eq">
          = <span class="ig-res" :class="resClass">{{ fmt(det) }}</span>
        </p>
        <SignScale :value="det" :max="12" neg="перевёрнута" pos2="сохранена" :label="fmt(det)" />
        <div class="ig-stat">
          <span>площадь клетки</span><strong>|det| = {{ fmt(Math.abs(det)) }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
        <p class="ig-eq-note">
          Пунктир — единичный квадрат площади 1. Цветная клетка — он же после матрицы
          со столбцами <span class="ig-col-green"><i>a</i>₁</span> и <span class="ig-col-indigo"><i>a</i>₂</span>.
        </p>
      </div>
    </div>

    <div class="ig-controls">
      <button
        v-for="p in presets" :key="p.label" type="button" class="ig-btn"
        :class="{ active: isActive(p) }" @click="apply(p)"
      >
        {{ p.label }}
      </button>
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
import SignScale from '../interactive/SignScale.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { dot, fmt, toPx, toPy, wrap, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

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
  m21: 0,
  m22: 1.5,
  tries: true,
})

const a1 = reactive<Vec>({ x: props.m11, y: props.m21 })
const a2 = reactive<Vec>({ x: props.m12, y: props.m22 })
const busy = ref(false)

const handles = computed<Handle[]>(() => [
  { id: 'a1', at: { ...a1 }, from: { x: 0, y: 0 }, color: 'green' },
  { id: 'a2', at: { ...a2 }, from: { x: 0, y: 0 }, color: 'indigo' },
])
function onMove(id: string, at: Vec) {
  stopAnim()
  Object.assign(id === 'a1' ? a1 : a2, at)
}

type Lin = { a1: Vec; a2: Vec }
const I2: Lin = { a1: { x: 1, y: 0 }, a2: { x: 0, y: 1 } }
const M = computed<Lin>(() => ({ a1, a2 }))

// маленькая «F» внутри единичного квадрата
const F: Array<[number, number]> = [
  [0.3, 0.15], [0.45, 0.15], [0.45, 0.45], [0.65, 0.45], [0.65, 0.58], [0.45, 0.58],
  [0.45, 0.72], [0.72, 0.72], [0.72, 0.85], [0.3, 0.85],
]

function poly(pts: Array<[number, number]>, m: Lin) {
  return pts.map(([x, y]) => {
    const u = m.a1.x * x + m.a2.x * y
    const v = m.a1.y * x + m.a2.y * y
    return `${toPx(u)},${toPy(v)}`
  }).join(' ')
}

const det = computed(() => a1.x * a2.y - a2.x * a1.y)
const tone = computed(() => (Math.abs(det.value) < 1e-9 ? 'is-zero' : det.value > 0 ? 'is-pos' : 'is-neg'))
const resClass = computed(() => (Math.abs(det.value) < 1e-9 ? 'ig-col-muted' : det.value > 0 ? 'ig-col-green' : 'is-neg'))

const verdict = computed(() => {
  if (Math.abs(det.value) < 1e-9) {
    return { text: 'det = 0: плоскость сплющена, площадь пропала — обратно не развернуть', cls: 'ig-verdict--zero' }
  }
  if (det.value < 0) {
    return { text: `Площади ×${fmt(Math.abs(det.value))}, и плоскость перевёрнута, как в зеркале`, cls: 'ig-verdict--neg' }
  }
  return { text: `Все площади умножаются на ${fmt(det.value)}, ориентация сохранена`, cls: 'ig-verdict--pos' }
})

const presets = [
  { label: 'единичная', m: [1, 0, 0, 1] },
  { label: 'растяжение', m: [2, 0, 0, 1.5] },
  { label: 'сдвиг', m: [1, 1.5, 0, 1] },
  { label: 'поворот 90°', m: [0, -1, 1, 0] },
  { label: 'зеркало', m: [-1, 0, 0, 1] },
]
function isActive(p: typeof presets[number]) {
  const [m11, m12, m21, m22] = p.m
  return a1.x === m11 && a2.x === m12 && a1.y === m21 && a2.y === m22
}
// Пресет не прыгает, а плавно перестраивает клетку
const { t: tl, playing, play, stop: stopAnim } = useTimeline(1, 750)
let from = [0, 0, 0, 0]
let to = [0, 0, 0, 0]
function set(m: number[]) {
  a1.x = m[0]; a2.x = m[1]; a1.y = m[2]; a2.y = m[3]
}
watch(tl, (v) => {
  set(v >= 1 ? to : from.map((f, i) => Math.round(lerp(f, to[i], ease(v)) * 1000) / 1000))
})
function apply(p: typeof presets[number]) {
  from = [a1.x, a2.x, a1.y, a2.y]
  to = [...p.m]
  play(0, 1)
  if (!playing.value) set(to)
}
const busyAll = computed(() => busy.value || playing.value)

const ariaLabel = computed(() =>
  `Столбцы матрицы a₁ = (${fmt(a1.x)}, ${fmt(a1.y)}), a₂ = (${fmt(a2.x)}, ${fmt(a2.y)}); определитель ${fmt(det.value)}`,
)

const t = useTries('determinant', [
  {
    id: 'flat',
    text: 'Сплющи клетку в отрезок, не обнуляя ни один столбец. Чему стал равен det?',
    check: () => det.value === 0 && (a1.x !== 0 || a1.y !== 0) && (a2.x !== 0 || a2.y !== 0),
  },
  {
    id: 'flip',
    text: 'Сделай det отрицательным. Посмотри на букву F: она отразилась.',
    check: () => det.value < 0,
  },
  {
    id: 'slanted',
    text: 'Получи площадь 6 косой клеткой: столбцы не должны быть перпендикулярны.',
    check: () => Math.abs(det.value) === 6 && dot(a1, a2) !== 0,
  },
], busyAll)
</script>

<style scoped>
.de-unit {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 3 3;
  stroke-width: 1.25;
}
.de-cell {
  stroke-width: 1.25;
  stroke-linejoin: round;
}
.de-cell.is-pos { fill: var(--vp-c-green-1); fill-opacity: 0.16; stroke: var(--vp-c-green-1); stroke-opacity: 0.5; }
.de-cell.is-neg { fill: var(--vp-c-red-1); fill-opacity: 0.14; stroke: var(--vp-c-red-1); stroke-opacity: 0.5; }
.de-cell.is-zero { fill: none; stroke: var(--vp-c-text-2); stroke-width: 2.5; }
.de-letter { stroke-linejoin: round; stroke-width: 0.75; }
.de-letter.is-pos { fill: var(--vp-c-green-1); fill-opacity: 0.55; stroke: var(--vp-c-green-1); }
.de-letter.is-neg { fill: var(--vp-c-red-1); fill-opacity: 0.55; stroke: var(--vp-c-red-1); }
.de-letter.is-zero { fill: none; stroke: none; }
.det-explorer .ig-stat { margin-top: 0.3rem; }
.det-explorer .ig-verdict { margin-top: 0.5rem; min-height: 3.2em; }
.is-neg { color: var(--vp-c-red-1); }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
