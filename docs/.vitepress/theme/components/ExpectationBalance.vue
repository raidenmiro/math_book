<template>
  <figure class="ig-figure ig-explore expectation-balance">
    <div class="ig-explore-grid">
      <svg
        ref="svgEl"
        class="ig-canvas ig-plot ig-plot--drag"
        :class="{ 'is-dragging': drag !== null }"
        :viewBox="`0 0 ${W} ${H}`"
        role="img"
        :aria-label="ariaLabel"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="drag = null"
        @pointercancel="drag = null"
      >
        <!-- коромысло со столбиками поворачивается вокруг опоры -->
        <g :transform="`rotate(${angle.toFixed(2)} ${px(c)} ${BEAM})`">
          <rect
            v-for="(pr, i) in probs" :key="'b' + i" class="eb-bar"
            :x="px(i) - BW / 2" :y="BEAM - pr * HMAX" :width="BW" :height="pr * HMAX"
          />
          <text v-for="(pr, i) in probs" :key="'v' + i" class="eb-p" :x="px(i)" :y="BEAM - pr * HMAX - 4" text-anchor="middle">
            {{ pr >= 0.005 ? fmt(pr, 2) : '' }}
          </text>
          <line class="eb-beam" :x1="px(0) - 12" :y1="BEAM" :x2="px(10) + 12" :y2="BEAM" />
        </g>
        <rect v-if="balanced" class="eb-sigma" :x="px(Math.max(0, mean - sd))" :y="BEAM + 24" :width="px(Math.min(10, mean + sd)) - px(Math.max(0, mean - sd))" height="8" />
        <text v-if="balanced" class="eb-sigma-label ig-halo" :x="px(mean)" :y="BEAM + 46" text-anchor="middle">среднее ± σ</text>
        <polygon class="eb-fulcrum" :points="`${px(c)},${BEAM + 2} ${px(c) - 11},${BEAM + 20} ${px(c) + 11},${BEAM + 20}`" />
        <text v-for="i in 11" :key="'x' + i" class="ig-plot-tick" :x="px(i - 1)" :y="H - 6" text-anchor="middle">{{ i - 1 }}</text>
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <i>E</i>X = Σ <i>x</i> · <i>p</i>(<i>x</i>)
        </p>
        <div class="ig-stat">
          <span>опора <i>c</i></span><strong>{{ fmt(c, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span>перевес Σ <i>p</i>(<i>x</i>)(<i>x</i> − <i>c</i>)</span><strong>{{ fmt(mean - c, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span>среднее <i>E</i>X</span><strong class="ig-col-brand">{{ fmt(mean, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span>дисперсия Var X</span><strong>{{ fmt(variance, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span>стандартное отклонение σ</span><strong>{{ fmt(sd, 2) }}</strong>
        </div>
        <div class="ig-verdict" :class="balanced ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ balanced ? 'Равновесие: опора стоит в среднем' : mean > c ? 'Перевешивает правая сторона: сдвинь опору вправо' : 'Перевешивает левая сторона: сдвинь опору влево' }}
        </div>
        <p class="ig-eq-note">
          Столбик — вероятность значения, как груз на линейке. Тяни столбики вверх и вниз, опору — вдоль линейки.
          Вероятности всегда пересчитываются так, чтобы их сумма была 1.
        </p>
      </div>
    </div>

    <div class="ig-controls eb-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">c</span>
        <input v-model.number="c" class="ig-slider" type="range" min="0" max="10" step="0.05" aria-label="Положение опоры" @input="byButton = false" />
        <span class="ig-slider-value">{{ fmt(c, 2) }}</span>
      </div>
      <div class="ig-row">
        <button v-for="(pr, key) in PRESETS" :key="key" type="button" class="ig-btn" :class="{ active: preset === key }" @click="usePreset(key)">
          {{ pr.name }}
        </button>
        <button type="button" class="ig-btn" :disabled="playing || balanced" @click="toBalance">
          ▶ уравновесить
        </button>
      </div>
    </div>
    <TryList v-if="tries" :tries="tt" />
    <figcaption v-if="label" class="ig-caption ig-caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clamp, svgPoint } from '../interactive/calc'
import { fmt } from '../interactive/prob'
import { ease, lerp, useTimeline } from '../interactive/timeline'

type PresetKey = 'sym' | 'tail' | 'poles'
const PRESETS: Record<PresetKey, { name: string, w: number[] }> = {
  sym: { name: 'симметричное', w: [0, 0, 1, 2, 4, 6, 4, 2, 1, 0, 0] },
  tail: { name: 'с хвостом', w: [0, 6, 8, 5, 3, 2, 1, 1, 0.5, 0.5, 0.5] },
  poles: { name: 'два полюса', w: [5, 1, 0, 0, 0, 0, 0, 0, 0, 1, 3] },
}

const props = withDefaults(defineProps<{
  start?: PresetKey
  label?: string
  tries?: boolean
}>(), {
  start: 'tail',
  tries: true,
})

const W = 360
const H = 290
const BEAM = 210
const HMAX = 300
const BW = 20
const px = (x: number) => 30 + x * 30

const preset = ref<PresetKey | null>(props.start)
const w = ref([...PRESETS[props.start].w])
const c = ref(5)
const byButton = ref(false)
const tailTouched = ref(false)

const total = computed(() => w.value.reduce((a, b) => a + b, 0))
const probs = computed(() => w.value.map((v) => v / total.value))
const mean = computed(() => probs.value.reduce((a, pr, i) => a + pr * i, 0))
const variance = computed(() => probs.value.reduce((a, pr, i) => a + pr * (i - mean.value) ** 2, 0))
const sd = computed(() => Math.sqrt(variance.value))
const balanced = computed(() => Math.abs(mean.value - c.value) < 0.05)
// наклон пропорционален перевесу, но не больше 12°
const angle = computed(() => clamp((mean.value - c.value) * 4, -12, 12))

function usePreset(key: PresetKey) {
  stop()
  preset.value = key
  w.value = [...PRESETS[key].w]
}

const { t, playing, play, stop } = useTimeline(0, 900)
let from = 0
watch(t, (v) => {
  if (!playing.value && v < 1) return
  c.value = Math.round(lerp(from, mean.value, v >= 1 ? 1 : ease(v)) * 1000) / 1000
}, { flush: 'sync' })
function toBalance() {
  byButton.value = true
  from = c.value
  t.value = 0
  play(0, 1)
}

const svgEl = ref<SVGSVGElement | null>(null)
const drag = ref<number | 'c' | null>(null)
function pointer(e: PointerEvent) {
  return svgEl.value ? svgPoint(e, svgEl.value, W, H) : null
}
function onDown(e: PointerEvent) {
  const p = pointer(e)
  if (!p) return
  stop()
  if (p.y > BEAM + 4) {
    drag.value = 'c'
    byButton.value = false
  } else {
    drag.value = clamp(Math.round((p.x - 30) / 30), 0, 10)
  }
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  onMove(e)
}
function onMove(e: PointerEvent) {
  const p = pointer(e)
  if (!p || drag.value === null) return
  if (drag.value === 'c') {
    c.value = Math.round(clamp((p.x - 30) / 30, 0, 10) * 20) / 20
    return
  }
  // высота столбика задаёт его вероятность; остальные масштабируются, сумма остаётся 1
  const i = drag.value
  const target = clamp((BEAM - p.y) / HMAX, 0, 0.65)
  const others = total.value - w.value[i]
  const next = [...w.value]
  if (others <= 0) return
  next[i] = target * others / (1 - target)
  w.value = next
  preset.value = null
  if (i === 10) tailTouched.value = true
}

const ariaLabel = computed(() =>
  `Распределение на значениях 0–10: ${probs.value.map((v, i) => `${i}: ${fmt(v, 2)}`).join(', ')}. Среднее ${fmt(mean.value, 2)}, σ ${fmt(sd.value, 2)}, опора ${fmt(c.value, 2)}.`,
)

const tt = useTries('expectation-balance', [
  {
    id: 'hand',
    text: 'Найди точку равновесия сам, без кнопки. Где она относительно самого высокого столбика?',
    check: () => drag.value === null && !playing.value && !byButton.value && balanced.value,
  },
  {
    id: 'tail',
    text: 'Подними столбик у значения 10. Насколько сдвинулось среднее и насколько — σ?',
    check: () => drag.value === null && tailTouched.value,
  },
  {
    id: 'poles',
    text: 'Выбери «два полюса» и уравновесь. Часто ли случайная величина принимает значение, близкое к среднему?',
    check: () => preset.value === 'poles' && balanced.value,
  },
], playing)
</script>

<style scoped>
.eb-bar { fill: var(--vp-c-brand-1); fill-opacity: 0.7; }
.eb-p { fill: var(--vp-c-text-3); font-size: 9.5px; }
.eb-beam { stroke: var(--vp-c-text-1); stroke-width: 3; stroke-linecap: round; }
.eb-fulcrum { fill: var(--vp-c-text-2); cursor: ew-resize; }
.eb-sigma { fill: var(--vp-c-brand-1); fill-opacity: 0.25; }
.eb-sigma-label { fill: var(--vp-c-text-2); font-size: 11px; }
.eb-controls { flex-direction: column; align-items: stretch; }
.expectation-balance .ig-verdict { min-height: 3.2em; }
</style>
