<template>
  <figure class="ig-figure ig-explore pca-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas :aria-label="ariaLabel">
        <line v-if="axisSeg" class="pc-axis" :x1="toPx(axisSeg[0].x)" :y1="toPy(axisSeg[0].y)" :x2="toPx(axisSeg[1].x)" :y2="toPy(axisSeg[1].y)" />
        <line v-if="showSecond && secondSeg" class="pc-axis2" :x1="toPx(secondSeg[0].x)" :y1="toPy(secondSeg[0].y)" :x2="toPx(secondSeg[1].x)" :y2="toPy(secondSeg[1].y)" />
        <line
          v-for="(p, i) in pts" :key="'r' + i" class="pc-res"
          :x1="toPx(p.x)" :y1="toPy(p.y)" :x2="toPx(feet[i].x)" :y2="toPy(feet[i].y)"
        />
        <circle v-for="(f, i) in feet" :key="'f' + i" class="pc-foot" :cx="toPx(f.x)" :cy="toPy(f.y)" r="3.5" />
        <circle v-for="(p, i) in pts" :key="'p' + i" class="pc-point" :cx="toPx(p.x)" :cy="toPy(p.y)" r="4" />
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          ось под углом <span class="ig-res ig-col-warning">{{ fmt(phi) }}°</span>
        </p>
        <div class="ig-stat">
          <span class="ig-col-warning">разброс вдоль оси</span><strong>{{ fmt(along) }}</strong>
        </div>
        <div class="ig-stat">
          <span class="pc-red">разброс поперёк</span><strong>{{ fmt(across) }}</strong>
        </div>
        <div class="ig-stat">
          <span>сумма (не меняется)</span><strong>{{ fmt(total) }}</strong>
        </div>
        <div class="ig-stat">
          <span>доля вдоль оси</span><strong>{{ Math.round(along / total * 100) }}%</strong>
        </div>
        <div class="ig-verdict" :class="isBest ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ isBest
            ? `Первая главная компонента: максимум разброса вдоль оси и минимум поперёк`
            : 'Поворачивай ось: жёлтые проекции должны разойтись как можно шире' }}
        </div>
      </div>
    </div>

    <div class="ig-controls pc-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">угол оси</span>
        <input v-model.number="phi" class="ig-slider" type="range" min="0" max="179.5" step="0.5" aria-label="Угол оси в градусах" @input="onSlide" />
        <span class="ig-slider-value">{{ fmt(phi) }}°</span>
      </div>
      <div class="pc-row">
        <button type="button" class="ig-btn" :disabled="playing || isBest" @click="findBest">
          ▶ найти главную компоненту
        </button>
        <label class="ig-toggle">
          <input v-model="showSecond" type="checkbox" />
          вторая компонента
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
import PlaneCanvas from '../interactive/PlaneCanvas.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clipLine, fmt, type Vec, toPx, toPy } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  /** Точки облака; среднее вычитается автоматически. */
  points?: Array<[number, number]>
  label?: string
  tries?: boolean
}>(), {
  points: () => [
    [-3, -2], [-2, -2], [-2, -1], [-1, -1.5], [-1, 0], [0, -0.5],
    [0, 0.5], [1, 0], [1, 1.5], [2, 1], [2, 2], [3, 2],
  ],
  tries: true,
})

// центрируем
const n = props.points.length
const mx = props.points.reduce((s, p) => s + p[0], 0) / n
const my = props.points.reduce((s, p) => s + p[1], 0) / n
const pts: Vec[] = props.points.map(([x, y]) => ({ x: x - mx, y: y - my }))

// ковариационная матрица (делим на n − 1, как в pandas и NumPy по умолчанию)
const sxx = pts.reduce((s, p) => s + p.x * p.x, 0) / (n - 1)
const syy = pts.reduce((s, p) => s + p.y * p.y, 0) / (n - 1)
const sxy = pts.reduce((s, p) => s + p.x * p.y, 0) / (n - 1)
const total = sxx + syy
let bestDeg = 0.5 * Math.atan2(2 * sxy, sxx - syy) * 180 / Math.PI
if (bestDeg < 0) bestDeg += 180

const phi = ref(150)
const dir = computed<Vec>(() => ({ x: Math.cos(phi.value * Math.PI / 180), y: Math.sin(phi.value * Math.PI / 180) }))
const feet = computed(() => pts.map((p) => {
  const k = p.x * dir.value.x + p.y * dir.value.y
  return { x: k * dir.value.x, y: k * dir.value.y }
}))
const along = computed(() => pts.reduce((s, p) => s + (p.x * dir.value.x + p.y * dir.value.y) ** 2, 0) / (n - 1))
const across = computed(() => total - along.value)
const isBest = computed(() => {
  const d = Math.abs(phi.value - bestDeg)
  return Math.min(d, 180 - d) < 0.6
})
const axisSeg = computed(() => clipLine({ x: 0, y: 0 }, dir.value))
const secondSeg = computed(() => clipLine({ x: 0, y: 0 }, { x: -dir.value.y, y: dir.value.x }))
const showSecond = ref(false)

const { t: time, playing, play, stop } = useTimeline(0, 1200)
let from = 0
let to = 0
const norm180 = (d: number) => ((d % 180) + 180) % 180
watch(time, (v) => {
  if (!playing.value && v < 1) return
  const d = lerp(from, to, v >= 1 ? 1 : ease(v))
  phi.value = Math.round((v >= 1 ? norm180(d) : d) * 100) / 100
})
const byButton = ref(false)
function findBest() {
  byButton.value = true
  from = phi.value
  // идём кратчайшим путём (ось без направления: период 180°)
  let target = bestDeg
  while (target - from > 90) target -= 180
  while (from - target > 90) target += 180
  to = target
  play(0, 1)
}

function onSlide() {
  stop()
  time.value = 0
  byButton.value = false
}

const ariaLabel = computed(() =>
  `Облако из ${n} точек и ось под углом ${fmt(phi.value)}°. Разброс вдоль оси ${fmt(along.value)} из ${fmt(total)}.`,
)

const seenMin = ref(false)
watch(phi, () => {
  const d = Math.abs(phi.value - (bestDeg + 90) % 180)
  if (Math.min(d, 180 - d) < 0.6) seenMin.value = true
})
const t = useTries('pca', [
  {
    id: 'hand',
    text: 'Найди главную компоненту ползунком, без кнопки. Какая доля разброса на ней?',
    check: () => isBest.value && !playing.value && !byButton.value,
  },
  {
    id: 'worst',
    text: 'Поставь ось так, чтобы разброс вдоль неё был наименьшим. Как она расположена относительно главной?',
    check: () => seenMin.value,
  },
], playing)
</script>

<style scoped>
.pc-axis { stroke: var(--vp-c-warning-1); stroke-width: 2; }
.pc-axis2 { stroke: var(--vp-c-text-3); stroke-width: 1.25; stroke-dasharray: 6 5; }
.pc-res { stroke: var(--vp-c-red-1); stroke-opacity: 0.6; stroke-width: 1.25; stroke-dasharray: 3 2; }
.pc-foot { fill: var(--vp-c-warning-1); }
.pc-point { fill: var(--vp-c-text-1); stroke: var(--vp-c-bg); stroke-width: 1.5; }
.pc-red { color: var(--vp-c-red-1); }
.pca-explorer .ig-verdict { min-height: 3.2em; }
.pc-controls { flex-direction: column; align-items: stretch; }
.pc-row { align-items: center; display: flex; flex-wrap: wrap; gap: 0.6rem; }
.pc-row .ig-btn { margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
