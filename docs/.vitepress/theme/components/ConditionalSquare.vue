<template>
  <figure class="ig-figure ig-explore conditional-square">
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
        <!-- столбец B и столбец «не B»; внизу каждого — доля A -->
        <g :class="{ 'is-faded': lens === 'a' }">
          <rect class="cs-rest" :class="{ 'is-faded': lens === 'b' }" :x="X0 + wB" :y="Y0" :width="S - wB" :height="S - hNotB" />
          <rect class="cs-rest" :x="X0" :y="Y0" :width="wB" :height="S - hB" />
        </g>
        <rect class="cs-a cs-a--b" :x="X0" :y="Y1 - hB" :width="wB" :height="hB" />
        <rect class="cs-a cs-a--notb" :class="{ 'is-faded': lens === 'b' }" :x="X0 + wB" :y="Y1 - hNotB" :width="S - wB" :height="hNotB" />
        <rect class="cs-frame" :x="X0" :y="Y0" :width="S" :height="S" />
        <rect v-if="lens === 'b'" class="cs-lens" :x="X0" :y="Y0" :width="wB" :height="S" />
        <g v-if="lens === 'a'">
          <rect class="cs-lens" :x="X0" :y="Y1 - hB" :width="wB" :height="hB" />
          <rect class="cs-lens" :x="X0 + wB" :y="Y1 - hNotB" :width="S - wB" :height="hNotB" />
        </g>

        <!-- ручки: граница столбцов и верх каждой доли A -->
        <line class="cs-divider" :x1="X0 + wB" :y1="Y0" :x2="X0 + wB" :y2="Y1" />
        <circle class="ig-knob" :cx="X0 + wB" :cy="Y0 + 10" r="6.5" />
        <line class="cs-edge" :x1="X0" :y1="Y1 - hB" :x2="X0 + wB" :y2="Y1 - hB" />
        <circle class="ig-knob" :cx="X0 + wB / 2" :cy="Y1 - hB" r="6.5" />
        <line class="cs-edge" :x1="X0 + wB" :y1="Y1 - hNotB" :x2="X1" :y2="Y1 - hNotB" />
        <circle class="ig-knob" :cx="X0 + wB + (S - wB) / 2" :cy="Y1 - hNotB" r="6.5" />

        <text class="cs-col ig-halo" :x="X0 + wB / 2" :y="Y1 + 16" text-anchor="middle">{{ bShort }}</text>
        <text class="cs-col ig-halo" :x="X0 + wB + (S - wB) / 2" :y="Y1 + 16" text-anchor="middle">не {{ bShort }}</text>
        <text class="cs-col cs-col--a ig-halo" :x="X0 - 6" :y="Y1 - 4" text-anchor="end">{{ aShort }}</text>
      </svg>

      <div class="ig-readout">
        <p class="ig-eq">
          <span v-if="lens === 'all'"><i>P</i>(A) = <i>P</i>(B)·<i>P</i>(A | B)<br>+ <i>P</i>(не B)·<i>P</i>(A | не B)</span>
          <span v-else-if="lens === 'b'"><i>P</i>(A | B) = <i>P</i>(A ∩ B) / <i>P</i>(B)</span>
          <span v-else><i>P</i>(B | A) = <i>P</i>(A ∩ B) / <i>P</i>(A)</span>
        </p>
        <div class="ig-stat">
          <span><i>P</i>(B) — ширина столбца</span><strong>{{ fmt(pB, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(A | B)</span><strong class="ig-col-brand">{{ fmt(pAB, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(A | не B)</span><strong class="ig-col-warning">{{ fmt(pAnB, 2) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(A ∩ B) — площадь</span><strong>{{ fmt(joint, 4) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(A) — вся закраска</span><strong>{{ fmt(pA, 4) }}</strong>
        </div>
        <div class="ig-stat">
          <span><i>P</i>(B | A)</span><strong>{{ pA > 0 ? fmt(joint / pA, 3) : '—' }}</strong>
        </div>
        <div class="ig-verdict" :class="independent ? 'ig-verdict--pos' : 'ig-verdict--zero'">
          {{ independent
            ? 'A и B независимы: доля A одинакова в обоих столбцах'
            : pAB > pAnB ? 'Среди B доля A выше: события связаны' : 'Среди B доля A ниже: события связаны' }}
        </div>
        <p class="ig-eq-note">
          A — {{ aName }}, B — {{ bName }}. Площадь квадрата равна 1, площадь куска — его вероятность.
          Тяни границу столбцов и верх закрашенных полос.
        </p>
      </div>
    </div>

    <div class="ig-controls cs-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">P(B)</span>
        <input v-model.number="pB" class="ig-slider" type="range" min="0.05" max="0.95" step="0.01" aria-label="Вероятность B" />
        <span class="ig-slider-value">{{ fmt(pB, 2) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">P(A|B)</span>
        <input v-model.number="pAB" class="ig-slider" type="range" min="0" max="1" step="0.01" aria-label="Вероятность A при условии B" />
        <span class="ig-slider-value">{{ fmt(pAB, 2) }}</span>
      </div>
      <div class="ig-sliderline">
        <span class="ig-slider-name">P(A|не B)</span>
        <input v-model.number="pAnB" class="ig-slider" type="range" min="0" max="1" step="0.01" aria-label="Вероятность A при условии не B" />
        <span class="ig-slider-value">{{ fmt(pAnB, 2) }}</span>
      </div>
      <div class="ig-row">
        <span class="cs-lens-name">считать от:</span>
        <button type="button" class="ig-btn" :class="{ active: lens === 'all' }" @click="lens = 'all'">
          всех
        </button>
        <button type="button" class="ig-btn" :class="{ active: lens === 'b' }" @click="lens = 'b'">
          только B
        </button>
        <button type="button" class="ig-btn" :class="{ active: lens === 'a' }" @click="lens = 'a'">
          только A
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
import { computed, ref } from 'vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { clamp, svgPoint } from '../interactive/calc'
import { fmt } from '../interactive/prob'

const props = withDefaults(defineProps<{
  pB?: number
  pAgivenB?: number
  pAgivenNotB?: number
  aName?: string
  bName?: string
  aShort?: string
  bShort?: string
  label?: string
  tries?: boolean
}>(), {
  pB: 0.25,
  pAgivenB: 0.12,
  pAgivenNotB: 0.06,
  aName: 'купил',
  bName: 'открыл push',
  aShort: 'A',
  bShort: 'B',
  tries: true,
})

const W = 360
const H = 340
const X0 = 40
const Y0 = 12
const S = 300
const X1 = X0 + S
const Y1 = Y0 + S

const pB = ref(props.pB)
const pAB = ref(props.pAgivenB)
const pAnB = ref(props.pAgivenNotB)
const lens = ref<'all' | 'b' | 'a'>('all')

const wB = computed(() => pB.value * S)
const hB = computed(() => pAB.value * S)
const hNotB = computed(() => pAnB.value * S)
const joint = computed(() => pB.value * pAB.value)
const pA = computed(() => joint.value + (1 - pB.value) * pAnB.value)
const independent = computed(() => Math.abs(pAB.value - pAnB.value) < 0.005)

const svgEl = ref<SVGSVGElement | null>(null)
const drag = ref<'div' | 'b' | 'nb' | null>(null)
function pointer(e: PointerEvent) {
  return svgEl.value ? svgPoint(e, svgEl.value, W, H) : null
}
function onDown(e: PointerEvent) {
  const p = pointer(e)
  if (!p) return
  const xDiv = X0 + wB.value
  if (Math.abs(p.x - xDiv) < 12 && Math.abs(p.y - (Y0 + 10)) < 40) drag.value = 'div'
  else if (p.x < xDiv) drag.value = 'b'
  else drag.value = 'nb'
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  onMove(e)
}
function onMove(e: PointerEvent) {
  const p = pointer(e)
  if (!p || drag.value === null) return
  if (drag.value === 'div') pB.value = Math.round(clamp((p.x - X0) / S, 0.05, 0.95) * 100) / 100
  else {
    const v = Math.round(clamp((Y1 - p.y) / S, 0, 1) * 100) / 100
    if (drag.value === 'b') pAB.value = v
    else pAnB.value = v
  }
}

const ariaLabel = computed(() =>
  `P(B) = ${fmt(pB.value, 2)}, P(A | B) = ${fmt(pAB.value, 2)}, P(A | не B) = ${fmt(pAnB.value, 2)}, P(A) = ${fmt(pA.value, 3)}.`,
)

const tt = useTries('conditional-square', [
  {
    id: 'indep',
    text: 'Сделай события независимыми. Чему тогда равно <i>P</i>(A | B) по сравнению с <i>P</i>(A)?',
    check: () => drag.value === null && independent.value,
  },
  {
    id: 'wide',
    text: 'Не трогая полосы, двигай границу столбцов. Между какими числами всегда остаётся <i>P</i>(A)?',
    check: () => drag.value === null && Math.abs(pB.value - props.pB) > 0.3,
  },
  {
    id: 'flip',
    text: 'Включи «только A». Почему <i>P</i>(B | A) не равно <i>P</i>(A | B)?',
    check: () => lens.value === 'a',
  },
])
</script>

<style scoped>
.cs-rest { fill: var(--vp-c-text-3); fill-opacity: 0.08; }
.cs-a--b { fill: var(--vp-c-brand-1); fill-opacity: 0.55; }
.cs-a--notb { fill: var(--vp-c-warning-1); fill-opacity: 0.45; }
.is-faded { opacity: 0.25; }
.cs-frame { fill: none; stroke: var(--vp-c-text-3); stroke-width: 1; }
.cs-lens { fill: none; stroke: var(--vp-c-text-1); stroke-width: 2.5; }
.cs-divider { stroke: var(--vp-c-text-2); stroke-width: 1.5; }
.cs-edge { stroke: var(--vp-c-text-2); stroke-width: 1.5; }
.cs-col { fill: var(--vp-c-text-2); font-size: 12px; }
.cs-col--a { fill: var(--vp-c-brand-1); }
.cs-controls { flex-direction: column; align-items: stretch; }
.cs-controls .ig-slider-name { min-width: 5.5em; }
.cs-lens-name { color: var(--vp-c-text-3); font-size: 13px; }
.conditional-square .ig-verdict { min-height: 3.2em; }
</style>
