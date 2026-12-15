<template>
  <figure class="ig-figure ig-explore projection-explorer">
    <div class="ig-explore-grid">
      <PlaneCanvas
        :handles="handles"
        :aria-label="ariaLabel"
        @move="onMove"
        @dragging="busy = $event"
      >
        <line v-if="lineSeg" class="pe-line" :x1="toPx(lineSeg[0].x)" :y1="toPy(lineSeg[0].y)" :x2="toPx(lineSeg[1].x)" :y2="toPy(lineSeg[1].y)" />
        <!-- ошибка: от кандидата до b -->
        <line class="pe-err" :class="{ 'is-best': atBest }" :x1="toPx(cand.x)" :y1="toPy(cand.y)" :x2="toPx(b.x)" :y2="toPy(b.y)" />
        <!-- прямой угол в лучшей точке -->
        <polyline v-if="atBest && corner" class="pe-corner" :points="corner" />
        <!-- окружность: все точки на том же расстоянии от b -->
        <circle class="pe-ring" :cx="toPx(b.x)" :cy="toPy(b.y)" :r="dist * 30" />
        <PlaneArrow :to="a" color="green" label="a" />
        <PlaneArrow :to="b" color="brand" label="b" />
        <circle class="pe-cand" :class="{ 'is-best': atBest }" :cx="toPx(cand.x)" :cy="toPy(cand.y)" r="5.5" />
        <text class="pe-cand-label ig-halo" :x="toPx(cand.x) + 8" :y="toPy(cand.y) + 16">
          t·a
        </text>
      </PlaneCanvas>

      <div class="ig-readout">
        <p class="ig-eq">
          t = <span class="ig-res ig-col-warning">{{ fmt(tv) }}</span>
        </p>
        <div class="ig-stat">
          <span>‖b − t·a‖</span><strong>{{ fmt(dist) }}</strong>
        </div>
        <div class="ig-stat">
          <span>a · (b − t·a)</span><strong>{{ fmt(dotErr) }}</strong>
        </div>
        <div class="ig-stat">
          <span>лучшее t = a·b / a·a</span><strong>{{ fmt(bestT) }}</strong>
        </div>
        <div class="ig-verdict" :class="atBest ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ atBest
            ? 'Ближайшая точка: ошибка перпендикулярна прямой, a · (b − t·a) = 0'
            : dotErr > 0 ? 'Ошибка ещё смотрит вперёд вдоль a: увеличь t' : 'Ошибка смотрит назад вдоль a: уменьши t' }}
        </div>
        <p class="ig-eq-note">
          Жёлтая точка — кандидат <i>t</i>·<i>a</i> на прямой. Пунктирная окружность — все точки
          на таком же расстоянии от <i>b</i>: в лучшей точке она касается прямой.
        </p>
      </div>
    </div>

    <div class="ig-controls pe-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">t</span>
        <input v-model.number="tv" class="ig-slider" type="range" min="-3" max="3" step="0.05" aria-label="Положение кандидата на прямой" @input="onSlide" />
        <span class="ig-slider-value">{{ fmt(tv) }}</span>
      </div>
      <button type="button" class="ig-btn" :disabled="playing || atBest" @click="findBest">
        ▶ найти ближайшую точку
      </button>
    </div>
    <TryList v-if="tries" :tries="tt" />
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
import { clipLine, dot, fmt, near, toPx, toPy, type Vec } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  ax?: number
  ay?: number
  bx?: number
  by?: number
  label?: string
  tries?: boolean
}>(), { ax: 2, ay: 1, bx: 1, by: 3, tries: true })

const a = reactive<Vec>({ x: props.ax, y: props.ay })
const b = reactive<Vec>({ x: props.bx, y: props.by })
const tv = ref(0.5)
const busy = ref(false)

const handles = computed<Handle[]>(() => [
  { id: 'b', at: { ...b }, from: { x: 0, y: 0 }, color: 'brand' },
  { id: 'a', at: { ...a }, from: { x: 0, y: 0 }, color: 'green' },
])
function onMove(id: string, at: Vec) {
  stop()
  if (id === 'a' && at.x === 0 && at.y === 0) return
  Object.assign(id === 'a' ? a : b, at)
}

const lineSeg = computed(() => clipLine({ x: 0, y: 0 }, a))
const cand = computed(() => ({ x: tv.value * a.x, y: tv.value * a.y }))
const err = computed(() => ({ x: b.x - cand.value.x, y: b.y - cand.value.y }))
const dist = computed(() => Math.hypot(err.value.x, err.value.y))
const dotErr = computed(() => dot(a, err.value))
const bestT = computed(() => dot(a, b) / dot(a, a))
const atBest = computed(() => Math.abs(tv.value - bestT.value) < 0.026)

const corner = computed(() => {
  const la = Math.hypot(a.x, a.y)
  const le = dist.value
  if (le < 0.2) return ''
  const u = { x: a.x / la * 0.3, y: a.y / la * 0.3 }
  const v = { x: err.value.x / le * 0.3, y: err.value.y / le * 0.3 }
  const p = cand.value
  const pts = [
    { x: p.x + u.x, y: p.y + u.y },
    { x: p.x + u.x + v.x, y: p.y + u.y + v.y },
    { x: p.x + v.x, y: p.y + v.y },
  ]
  return pts.map((q) => `${toPx(q.x)},${toPy(q.y)}`).join(' ')
})

const { t: time, playing, play, stop } = useTimeline(0, 900)
let from = 0
let to = 0
const byButton = ref(false)
function findBest() {
  byButton.value = true
  from = tv.value
  to = Math.round(bestT.value * 1000) / 1000
  play(0, 1)
  if (!playing.value) tv.value = to
}
watch(time, (v) => {
  if (playing.value || v >= 1) tv.value = v >= 1 ? to : Math.round(lerp(from, to, ease(v)) * 1000) / 1000
})

function onSlide() {
  stop()
  time.value = 0
  byButton.value = false
}

const ariaLabel = computed(() =>
  `Прямая вдоль a = (${fmt(a.x)}, ${fmt(a.y)}), вектор b = (${fmt(b.x)}, ${fmt(b.y)}). ` +
  `Кандидат t = ${fmt(tv.value)}, расстояние ${fmt(dist.value)}, лучшее t = ${fmt(bestT.value)}.`,
)

const tt = useTries('projection', [
  {
    id: 'slide',
    text: 'Подведи <i>t</i> ползунком к минимуму расстояния, не нажимая кнопку. Какой угол между ошибкой и прямой?',
    check: () => atBest.value && !playing.value && !byButton.value && !near(dist.value, 0),
  },
  {
    id: 'zero',
    text: 'Поставь <i>b</i> так, чтобы лучшее <i>t</i> было равно нулю. Как <i>b</i> расположен относительно <i>a</i>?',
    check: () => near(bestT.value, 0) && !(near(b.x, 0) && near(b.y, 0)),
  },
  {
    id: 'on',
    text: 'Поставь <i>b</i> на прямую. Чему равно расстояние в лучшей точке?',
    check: () => near(a.x * b.y - a.y * b.x, 0) && !(near(b.x, 0) && near(b.y, 0)),
  },
], computed(() => busy.value || playing.value))
</script>

<style scoped>
.pe-line { stroke: var(--vp-c-green-1); stroke-opacity: 0.45; stroke-width: 1.5; }
.pe-err { stroke: var(--vp-c-red-1); stroke-width: 2; stroke-dasharray: 5 4; }
.pe-err.is-best { stroke-dasharray: none; }
.pe-corner { fill: none; stroke: var(--vp-c-red-1); stroke-width: 1.25; }
.pe-ring { fill: none; stroke: var(--vp-c-text-3); stroke-dasharray: 2 4; stroke-width: 1; }
.pe-cand { fill: var(--vp-c-warning-1); stroke: var(--vp-c-bg); stroke-width: 2; }
.pe-cand-label { fill: var(--vp-c-warning-1); font-size: 12px; font-style: italic; font-weight: 600; }
.projection-explorer .ig-verdict { min-height: 3.2em; }
.pe-controls { flex-direction: column; align-items: stretch; }
.pe-controls .ig-btn { align-self: flex-start; margin: 0; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
