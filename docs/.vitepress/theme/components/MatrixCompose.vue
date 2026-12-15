<template>
  <figure class="ig-figure ig-explore matrix-compose">
    <div class="ig-explore-grid">
      <PlaneCanvas :aria-label="ariaLabel">
        <!-- исходная фигура -->
        <polygon class="mc-shape mc-shape--start" :points="points(I2)" />
        <!-- после первого шага: только B -->
        <polygon v-if="showStep && time >= 1" class="mc-shape mc-shape--mid" :points="points(B)" />
        <!-- фигура в движении: в конце — сначала B, потом A -->
        <polygon class="mc-shape mc-shape--end" :points="points(D)" />
        <PlaneArrow :to="{ x: D[0][0], y: D[1][0] }" color="green" label="e₁" />
        <PlaneArrow :to="{ x: D[0][1], y: D[1][1] }" color="indigo" label="e₂" />
      </PlaneCanvas>

      <div class="ig-readout">
        <div class="mc-product" aria-hidden="true">
          <span class="mc-name"><i>A</i></span>
          <span class="mc-mat">
            <span>{{ fmt(A[0][0]) }}</span><span>{{ fmt(A[0][1]) }}</span>
            <span>{{ fmt(A[1][0]) }}</span><span>{{ fmt(A[1][1]) }}</span>
          </span>
          <span class="mc-op">·</span>
          <span class="mc-name"><i>B</i></span>
          <span class="mc-mat">
            <span>{{ fmt(B[0][0]) }}</span><span>{{ fmt(B[0][1]) }}</span>
            <span>{{ fmt(B[1][0]) }}</span><span>{{ fmt(B[1][1]) }}</span>
          </span>
        </div>
        <div class="mc-product" aria-hidden="true">
          <span class="mc-op">=</span>
          <span class="mc-mat mc-mat--res">
            <span class="ig-col-green">{{ fmt(AB[0][0]) }}</span><span class="ig-col-indigo">{{ fmt(AB[0][1]) }}</span>
            <span class="ig-col-green">{{ fmt(AB[1][0]) }}</span><span class="ig-col-indigo">{{ fmt(AB[1][1]) }}</span>
          </span>
          <span class="mc-name"><i>AB</i></span>
        </div>
        <p class="mc-stage" aria-live="polite">
          {{ stage }}
        </p>
        <p class="ig-eq-note">
          <span class="ig-col-green">Первый столбец</span> <i>AB</i> — куда в итоге попал <i>e</i>₁,
          <span class="ig-col-indigo">второй</span> — куда попал <i>e</i>₂.
          Читай справа налево: сначала <i>B</i>, потом <i>A</i>.
        </p>
        <div class="ig-verdict" :class="commute ? 'ig-verdict--pos' : 'ig-verdict--neg'">
          <template v-if="commute">
            Здесь порядок не важен: <i>BA</i> = <i>AB</i>
          </template>
          <template v-else>
            Порядок важен: <i>BA</i> = ({{ fmt(BA[0][0]) }}, {{ fmt(BA[0][1]) }}; {{ fmt(BA[1][0]) }}, {{ fmt(BA[1][1]) }}) ≠ <i>AB</i>
          </template>
        </div>
      </div>
    </div>

    <div class="mc-controls">
      <div class="mc-row">
        <span class="mc-row-name">Сначала <i>B</i>:</span>
        <button
          v-for="p in PRESETS" :key="'b' + p.id" type="button" class="ig-btn"
          :class="{ active: bId === p.id }" @click="bId = p.id"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="mc-row">
        <span class="mc-row-name">Потом <i>A</i>:</span>
        <button
          v-for="p in PRESETS" :key="'a' + p.id" type="button" class="ig-btn"
          :class="{ active: aId === p.id }" @click="aId = p.id"
        >
          {{ p.label }}
        </button>
      </div>
      <div class="mc-row">
        <button type="button" class="ig-btn" :disabled="playing" @click="replay">
          ▶ проиграть
        </button>
        <button type="button" class="ig-btn" @click="swap">
          ⇄ поменять порядок
        </button>
        <label class="ig-toggle">
          <input v-model="showStep" type="checkbox" />
          промежуточный шаг (только <i>B</i>)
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
import PlaneArrow from '../interactive/PlaneArrow.vue'
import TryList from '../interactive/TryList.vue'
import { useTries } from '../interactive/tries'
import { fmt, toPx, toPy } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

type M2 = [[number, number], [number, number]]
type PresetId = 'id' | 'rot' | 'mirror' | 'stretch' | 'shear'

const PRESETS: Array<{ id: PresetId; label: string; m: M2 }> = [
  { id: 'id', label: 'ничего (I)', m: [[1, 0], [0, 1]] },
  { id: 'rot', label: 'поворот 90°', m: [[0, -1], [1, 0]] },
  { id: 'mirror', label: 'зеркало', m: [[-1, 0], [0, 1]] },
  { id: 'stretch', label: 'растяжение', m: [[2, 0], [0, 1]] },
  { id: 'shear', label: 'сдвиг', m: [[1, 1], [0, 1]] },
]

const props = withDefaults(defineProps<{
  a?: PresetId
  b?: PresetId
  label?: string
  tries?: boolean
}>(), {
  a: 'mirror',
  b: 'rot',
  tries: true,
})

const aId = ref<PresetId>(props.a)
const bId = ref<PresetId>(props.b)
const showStep = ref(true)

const I2: M2 = [[1, 0], [0, 1]]
const byId = (id: PresetId) => PRESETS.find((p) => p.id === id)!.m

function mul(x: M2, y: M2): M2 {
  return [
    [x[0][0] * y[0][0] + x[0][1] * y[1][0], x[0][0] * y[0][1] + x[0][1] * y[1][1]],
    [x[1][0] * y[0][0] + x[1][1] * y[1][0], x[1][0] * y[0][1] + x[1][1] * y[1][1]],
  ]
}
const same = (x: M2, y: M2) => x.every((r, i) => r.every((v, j) => v === y[i][j]))

const A = computed(() => byId(aId.value))
const B = computed(() => byId(bId.value))
const AB = computed(() => mul(A.value, B.value))
const BA = computed(() => mul(B.value, A.value))
const commute = computed(() => same(AB.value, BA.value))

// Анимация: t от 0 до 1 — действует B, от 1 до 2 — поверх действует A
const { t: time, playing, play } = useTimeline(2, 900)
function mix(x: M2, y: M2, k: number): M2 {
  return [
    [lerp(x[0][0], y[0][0], k), lerp(x[0][1], y[0][1], k)],
    [lerp(x[1][0], y[1][0], k), lerp(x[1][1], y[1][1], k)],
  ]
}
const D = computed(() => (time.value <= 1
  ? mix(I2, B.value, ease(time.value))
  : mix(B.value, AB.value, ease(time.value - 1))))
const stage = computed(() => {
  if (!playing.value) return 'Итог: сначала B, потом A.'
  return time.value < 1 ? 'Шаг 1: действует B…' : 'Шаг 2: поверх действует A…'
})
function replay() {
  play(0, 1, 2)
}
watch([aId, bId], replay)

// Несимметричная фигура «F»: по ней видно и поворот, и зеркало
const F = [
  [0, 0], [0.4, 0], [0.4, 0.8], [1, 0.8], [1, 1.2], [0.4, 1.2],
  [0.4, 1.6], [1.2, 1.6], [1.2, 2], [0, 2],
].map(([x, y]) => [x * 1.1, y * 1.1])

function points(m: M2) {
  return F.map(([x, y]) => {
    const u = m[0][0] * x + m[0][1] * y
    const v = m[1][0] * x + m[1][1] * y
    return `${toPx(u)},${toPy(v)}`
  }).join(' ')
}

function swap() {
  const t = aId.value
  aId.value = bId.value
  bId.value = t
}

const ariaLabel = computed(() =>
  `Фигура F сначала преобразуется матрицей B (${PRESETS.find((p) => p.id === bId.value)!.label}), ` +
  `потом матрицей A (${PRESETS.find((p) => p.id === aId.value)!.label}). ` +
  `Произведение AB = (${AB.value.map((r) => r.map(fmt).join(', ')).join('; ')})` +
  (commute.value ? ', BA равно AB.' : ', BA не равно AB.'),
)

// Для третьего пункта: оба порядка поворота и зеркала
const seenOrders = ref(new Set<string>())
watch([aId, bId], () => {
  const pair = [aId.value, bId.value]
  if (pair.includes('rot') && pair.includes('mirror')) seenOrders.value.add(pair.join('>'))
}, { immediate: true })

const t = useTries('matrix-compose', [
  {
    id: 'order',
    text: 'Поставь поворот и зеркало, затем поменяй порядок. Буква F оказывается в разных местах — значит, <i>AB</i> ≠ <i>BA</i>.',
    check: () => seenOrders.value.size >= 2,
  },
  {
    id: 'commute',
    text: 'Найди две <b>разные</b> матрицы без <i>I</i>, для которых порядок не важен.',
    check: () => aId.value !== bId.value && aId.value !== 'id' && bId.value !== 'id' && commute.value,
  },
  {
    id: 'undo',
    text: 'Подбери <i>A</i> и <i>B</i> без <i>I</i> так, чтобы фигура вернулась на место: <i>AB</i> = <i>I</i>.',
    check: () => aId.value !== 'id' && bId.value !== 'id' && same(AB.value, I2),
  },
])
</script>

<style scoped>
.mc-shape {
  stroke-linejoin: round;
  transition: none;
}
.mc-shape--start {
  fill: none;
  stroke: var(--vp-c-text-3);
  stroke-dasharray: 3 3;
  stroke-width: 1.25;
}
.mc-shape--mid {
  fill: var(--vp-c-warning-1);
  fill-opacity: 0.12;
  stroke: var(--vp-c-warning-1);
  stroke-opacity: 0.6;
  stroke-width: 1.25;
  stroke-dasharray: 5 3;
}
.mc-shape--end {
  fill: var(--vp-c-brand-1);
  fill-opacity: 0.22;
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.75;
}

.mc-product {
  align-items: center;
  display: flex;
  flex-wrap: nowrap;
  gap: 0.45rem;
  margin: 0 0 0.45rem;
}
.mc-name {
  color: var(--vp-c-text-1);
  font-family: 'Times New Roman', serif;
  font-size: 1.15rem;
  font-weight: 600;
}
.mc-op {
  color: var(--vp-c-text-2);
  font-size: 1.1rem;
}
.mc-mat {
  border-left: 2px solid var(--vp-c-text-2);
  border-right: 2px solid var(--vp-c-text-2);
  border-radius: 8px;
  column-gap: 0.6rem;
  display: grid;
  grid-template-columns: repeat(2, minmax(1.8em, auto));
  padding: 0.2rem 0.45rem;
}
.mc-mat span {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  text-align: center;
}
.mc-mat--res span { font-weight: 700; }

.matrix-compose .mc-stage {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  margin: 0.2rem 0 0;
}
.matrix-compose .ig-verdict { margin-top: 0.7rem; min-height: 3.2em; }

.mc-controls {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.9rem;
}
.mc-row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.mc-row-name {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  min-width: 6.2em;
}
.mc-row .ig-btn { margin: 0; }
@container (max-width: 600px) {
  .mc-row-name { width: 100%; }
}
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); }
</style>
