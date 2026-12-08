<template>
  <figure class="ig-figure vector-playground">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <MissionPanel v-if="missions" :m="m" />

    <div class="ig-layout">
      <PlaneCanvas
        :handles="[{ id: 'v', at: { ...v }, from: { x: 0, y: 0 } }]"
        :celebrate="m.wins.value"
        :aria-label="`Вектор ${fmtVec(v)} на координатной плоскости`"
        @move="(_, at) => Object.assign(v, at)"
        @dragging="busy = $event"
      >
        <PlaneTarget v-if="target" :at="target" :hit="eq(v, target)" :label="fmtVec(target)" />

        <line class="x-line" :x1="toPx(0)" :y1="toPy(0)" :x2="toPx(v.x)" :y2="toPy(0)" />
        <line class="y-line" :x1="toPx(v.x)" :y1="toPy(0)" :x2="toPx(v.x)" :y2="toPy(v.y)" />
        <PlaneArrow :to="v" />

        <text class="coord-label ig-halo" :x="coordLabel.x" :y="coordLabel.y" :text-anchor="coordLabel.anchor">
          {{ fmtVec(v) }}
        </text>
        <text v-if="v.x !== 0" class="x-comp-label ig-halo" :x="(toPx(0) + toPx(v.x)) / 2" :y="v.y >= 0 ? 198 : 166" text-anchor="middle">
          {{ fmt(v.x) }}
        </text>
        <text
          v-if="v.y !== 0"
          class="y-comp-label ig-halo"
          :x="v.x >= 0 ? toPx(v.x) + 8 : toPx(v.x) - 8"
          :y="(toPy(0) + toPy(v.y)) / 2"
          :text-anchor="v.x >= 0 ? 'start' : 'end'"
        >
          {{ fmt(v.y) }}
        </text>
      </PlaneCanvas>

      <div class="ig-panel">
        <div class="ig-stat">
          <span>Вектор</span><strong>{{ fmtVec(v) }}</strong>
        </div>
        <div class="ig-stat x-row">
          <span>Шаг по x</span><strong>{{ stepText(v.x, 'вправо', 'влево') }}</strong>
        </div>
        <div class="ig-stat y-row">
          <span>Шаг по y</span><strong>{{ stepText(v.y, 'вверх', 'вниз') }}</strong>
        </div>
        <div class="ig-stat">
          <span>‖v‖ = √(x² + y²)</span><strong>√{{ fmt(v.x * v.x + v.y * v.y) }} ≈ {{ fmt(norm(v)) }}</strong>
        </div>
        <div class="ig-stat">
          <span>Угол с осью x</span><strong>{{ Math.round(polarDeg(v)) }}°</strong>
        </div>
      </div>
    </div>

    <div v-if="!missions || m.free.value" class="ig-controls">
      <button v-for="p in presets" :key="fmtVec(p)" type="button" class="ig-btn" @click="Object.assign(v, p)">
        {{ fmtVec(p) }}
      </button>
    </div>
    <p class="ig-hint">
      Стрелку можно двигать — тяните её прямо на графике.
    </p>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import PlaneCanvas from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import PlaneTarget from '../interactive/PlaneTarget.vue'
import MissionPanel from '../interactive/MissionPanel.vue'
import { useMissions, type Mission } from '../interactive/missions'
import { fmt, fmtVec, norm, polarDeg, toPx, toPy, type Vec } from '../interactive/plane'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  label?: string
  /** Показывать задания (по умолчанию да). */
  missions?: boolean
}>(), {
  x: 3,
  y: 2,
  missions: true,
})

const v = reactive<Vec>({ x: props.x, y: props.y })
const busy = ref(false)
const eq = (p: Vec, q: Vec) => p.x === q.x && p.y === q.y

function stepText(n: number, plus: string, minus: string) {
  if (n === 0) return '0'
  return `${fmt(n)} (${fmt(Math.abs(n))} ${n > 0 ? plus : minus})`
}

// Для задания «порядок важен»: побывал ли ученик в (1, 3)
const visited13 = ref(false)
watch(v, () => { if (eq(v, { x: 1, y: 3 })) visited13.value = true })

const list: Mission[] = [
  {
    id: 'target-1',
    task: 'Попади концом стрелки в оранжевую мишень.',
    setup: () => Object.assign(v, { x: 3, y: 2 }),
    check: () => eq(v, { x: -2, y: 3 }),
    hint: 'Читай координаты мишени как инструкцию: первое число — шаг по x, второе — по y.',
    aha: 'Вектор (−2, 3) — это инструкция: <b>2 шага влево, 3 вверх</b>. Минус значит «в обратную сторону по оси». Пунктиры на графике — эти самые шаги.',
  },
  {
    id: 'target-2',
    task: 'Ещё одна мишень — теперь с дробной координатой.',
    setup: () => Object.assign(v, { x: -2, y: 3 }),
    check: () => eq(v, { x: 3.5, y: -1.5 }),
    aha: 'Координаты не обязаны быть целыми: 3,5 вправо и 1,5 вниз — тоже точный адрес. В данных так почти всегда: часы прослушивания, цены, доли.',
  },
  {
    id: 'order',
    predict: {
      question: 'Векторы (1, 3) и (3, 1) — это один и тот же вектор?',
      options: ['да, числа те же', 'нет, это разные стрелки'],
      answer: 1,
    },
    task: 'Поставь стрелку в (1, 3), а потом в (3, 1) — сравни.',
    setup: () => { Object.assign(v, { x: 0, y: 0 }); visited13.value = false },
    check: () => visited13.value && eq(v, { x: 3, y: 1 }),
    aha: 'Стрелки смотрят в разные стороны: <b>порядок чисел важен</b> — первое всегда шаг по x, второе по y. Поэтому вектор — <i>упорядоченный</i> набор. Аня (40, 5, 0) и (5, 40, 0) — совсем разные вкусы.',
  },
  {
    id: 'ratio',
    task: 'Направь стрелку влево-вниз так, чтобы шаг по y был ровно вдвое больше шага по x.',
    setup: () => Object.assign(v, { x: 3, y: 2 }),
    check: () => v.x < 0 && v.y === 2 * v.x,
    hint: 'Оба шага отрицательные. Например, 1 влево — значит 2 вниз.',
    aha: '(−1, −2), (−1,5, −3), (−2, −4) — все такие стрелки лежат <b>на одной прямой и смотрят в одну сторону</b>, отличаются только длиной. Направление задаёт отношение координат, а не сами числа.',
  },
]

const m = useMissions('vector-playground', props.missions ? list : [], { busy })

const target = computed<Vec | null>(() => {
  const id = m.current.value?.id
  if (id === 'target-1') return { x: -2, y: 3 }
  if (id === 'target-2') return { x: 3.5, y: -1.5 }
  return null
})

const coordLabel = computed(() => {
  const x = toPx(v.x)
  const y = toPy(v.y)
  const yPos = y <= 180 ? y - 16 : y + 28
  return x + 90 < 350 ? { x: x + 12, y: yPos, anchor: 'start' } : { x: x - 12, y: yPos, anchor: 'end' }
})

const presets: Vec[] = [
  { x: 3, y: 4 },
  { x: 4, y: 0 },
  { x: 0, y: 3 },
  { x: -2, y: 3 },
  { x: -3, y: -3 },
]
</script>

<style scoped>
.x-line {
  stroke: var(--vp-c-green-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.y-line {
  stroke: var(--vp-c-indigo-1);
  stroke-dasharray: 6 5;
  stroke-width: 2.5;
}

.coord-label,
.x-comp-label,
.y-comp-label {
  font-size: 13px;
  font-weight: 600;
}

.coord-label { fill: var(--vp-c-text-1); }
.x-comp-label { fill: var(--vp-c-green-1); }
.y-comp-label { fill: var(--vp-c-indigo-1); }

.x-row span,
.x-row strong { color: var(--vp-c-green-1); }

.y-row span,
.y-row strong { color: var(--vp-c-indigo-1); }
</style>
