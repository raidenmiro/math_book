<template>
  <figure class="ig-figure dot-explorer">
    <figcaption v-if="label" class="ig-caption">
      {{ label }}
    </figcaption>

    <MissionPanel v-if="missions" :m="m" />

    <div class="ig-layout">
      <PlaneCanvas
        :handles="handles"
        :celebrate="m.wins.value"
        :aria-label="`Скалярное произведение векторов a = ${fmtVec(a)} и b = ${fmtVec(b)}`"
        @move="onMove"
        @dragging="busy = $event"
      >
        <path class="angle-arc" :d="arcPath" />
        <g v-if="projectionOn && normB > 0.01">
          <line class="proj-drop" :x1="toPx(a.x)" :y1="toPy(a.y)" :x2="toPx(proj.x)" :y2="toPy(proj.y)" />
          <line class="proj-segment" :x1="toPx(0)" :y1="toPy(0)" :x2="toPx(proj.x)" :y2="toPy(proj.y)" />
        </g>
        <PlaneArrow :to="b" color="green" label="b" />
        <PlaneArrow :to="a" color="brand" label="a" />
        <text class="angle-label" :x="angleLabelPos.x" :y="angleLabelPos.y" text-anchor="middle">
          {{ thetaDeg }}°
        </text>
      </PlaneCanvas>

      <div class="ig-panel">
        <div class="ig-stat a-row">
          <span>a</span><strong>{{ fmtVec(a) }}</strong>
        </div>
        <div class="ig-stat b-row">
          <span>b</span><strong>{{ fmtVec(b) }}<small v-if="bLocked" class="lock"> · закреплён</small></strong>
        </div>
        <div class="ig-stat dot-row">
          <span>a·b</span>
          <strong>{{ dotFormula }} = <span :key="sign" class="ig-pop dot-value" :class="`is-${sign}`">{{ fmt(d) }}</span></strong>
        </div>
        <div class="ig-stat">
          <span>θ</span><strong>{{ thetaDeg }}°</strong>
        </div>
        <div class="ig-stat">
          <span>cos θ</span><strong>{{ fmt(cosTheta) }}</strong>
        </div>
        <div class="ig-verdict" :class="verdict.cls">
          {{ verdict.text }}
        </div>
      </div>
    </div>

    <div class="ig-controls">
      <template v-if="!missions || m.free.value">
        <button v-for="p in presets" :key="p.label" type="button" class="ig-btn" @click="set(p.a, p.b)">
          {{ p.label }}
        </button>
      </template>
      <label class="ig-toggle proj-toggle">
        <input v-model="showProjection" type="checkbox" :disabled="forceProjection" />
        показать проекцию a на b
      </label>
    </div>
    <p class="ig-hint">
      Обе стрелки можно двигать — тяните их прямо на графике.
    </p>
  </figure>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import PlaneCanvas, { type Handle } from '../interactive/PlaneCanvas.vue'
import PlaneArrow from '../interactive/PlaneArrow.vue'
import MissionPanel from '../interactive/MissionPanel.vue'
import { useMissions, type Mission } from '../interactive/missions'
import { angleBetween, dot, fmt, fmtVec, norm, toPx, toPy, wrap, type Vec } from '../interactive/plane'

const props = withDefaults(defineProps<{
  ax?: number
  ay?: number
  bx?: number
  by?: number
  label?: string
  projection?: boolean
  /** Показывать задания (по умолчанию да). */
  missions?: boolean
}>(), {
  ax: 3,
  ay: 2,
  bx: 3,
  by: -1,
  projection: false,
  missions: true,
})

const a = reactive<Vec>({ x: props.ax, y: props.ay })
const b = reactive<Vec>({ x: props.bx, y: props.by })
const busy = ref(false)
const showProjection = ref(props.projection)

function set(na: Vec, nb: Vec) {
  Object.assign(a, na)
  Object.assign(b, nb)
}

const d = computed(() => dot(a, b))
const normA = computed(() => norm(a))
const normB = computed(() => norm(b))
const cosTheta = computed(() => (normA.value * normB.value < 1e-9 ? 0 : d.value / (normA.value * normB.value)))
const thetaDeg = computed(() => Math.round(angleBetween(a, b)))
const sign = computed(() => (Math.abs(d.value) < 1e-9 ? 'zero' : d.value > 0 ? 'pos' : 'neg'))
const dotFormula = computed(() => `${fmt(a.x)}·${wrap(b.x)} + ${fmt(a.y)}·${wrap(b.y)}`)

const verdict = computed(() => {
  if (normA.value < 0.01 || normB.value < 0.01) return { text: 'Нулевой вектор — направления нет', cls: 'ig-verdict--zero' }
  if (sign.value === 'zero') return { text: 'a·b = 0 — перпендикулярны: направления не связаны', cls: 'ig-verdict--zero' }
  if (sign.value === 'pos') return { text: 'a·b > 0 — угол острый: направления похожи', cls: 'ig-verdict--pos' }
  return { text: 'a·b < 0 — угол тупой: направления противоположны', cls: 'ig-verdict--neg' }
})

// --- Задания -----------------------------------------------------------------

const eq = (v: Vec, x: number, y: number) => v.x === x && v.y === y

const list: Mission[] = [
  {
    id: 'zero',
    task: 'Поверни a так, чтобы a·b стало ровно 0. Вектор b закреплён.',
    setup: () => set({ x: 3, y: 2 }, { x: 3, y: -1 }),
    check: () => d.value === 0 && normA.value > 0,
    hint: 'Следи за углом θ: ноль получается ровно при 90°. Попробуй точку (1, 3).',
    aha: 'Угол ровно 90°, cos θ = 0 — и произведение обнулилось. Посмотри на числа: b = (3, −1), а a пропорционален (1, 3) — <b>координаты переставлены, у одной сменён знак</b>. Так быстро строят перпендикуляр к любому вектору на плоскости.',
  },
  {
    id: 'flip',
    predict: {
      question: 'Сейчас a·b = 7. Что будет, если развернуть a в обратную сторону?',
      options: ['вырастет', 'станет −7', 'не изменится'],
      answer: 1,
    },
    task: 'Разверни a: поставь его конец в точку (−3, −2).',
    setup: () => set({ x: 3, y: 2 }, { x: 3, y: -1 }),
    check: () => eq(a, -3, -2),
    aha: 'Было 7, стало −7: та же величина, противоположный знак. Развернуть вектор — значит умножить его на −1, и скалярное произведение умножается на −1 вместе с ним.',
  },
  {
    id: 'big',
    task: 'Разгони a·b до 20 или больше. Двигать можно обе стрелки.',
    setup: () => set({ x: 2, y: 1 }, { x: -1, y: 2 }),
    check: () => d.value >= 20,
    hint: 'Нужны две вещи сразу: длинные векторы и маленький угол между ними.',
    aha: 'Скалярное произведение растёт <b>и от согласия направлений, и от длин</b>. Поэтому, когда важно только направление (похожи ли вкусы), сравнивают косинус: он делит на длины и убирает их влияние.',
  },
  {
    id: 'shadow',
    predict: {
      question: 'b = (4, 0), a = (2, 3). Если поднимать конец a вверх, что будет с a·b?',
      options: ['вырастет', 'уменьшится', 'не изменится'],
      answer: 2,
    },
    task: 'Подними или опусти конец a (x оставь равным 2). Следи за a·b и фиолетовой тенью.',
    setup: () => set({ x: 2, y: 3 }, { x: 4, y: 0 }),
    check: () => a.x === 2 && a.y !== 3 && eq(b, 4, 0),
    aha: 'a·b = 8 при любой высоте: в дело идёт только <b>тень a на b</b> (фиолетовая, длина 2). Длина b × длина тени = 4 × 2 = 8. Это и есть геометрический смысл скалярного произведения.',
  },
]

const m = useMissions('dot-product', props.missions ? list : [], { busy })

const bLocked = computed(() => ['zero', 'flip', 'shadow'].includes(m.current.value?.id ?? ''))
const forceProjection = computed(() => m.current.value?.id === 'shadow')
const projectionOn = computed(() => showProjection.value || forceProjection.value)

const handles = computed<Handle[]>(() => [
  { id: 'b', at: { ...b }, from: { x: 0, y: 0 }, color: 'green', locked: bLocked.value },
  { id: 'a', at: { ...a }, from: { x: 0, y: 0 }, color: 'brand' },
])

function onMove(id: string, at: Vec) {
  Object.assign(id === 'a' ? a : b, at)
}

// --- Геометрия сцены ------------------------------------------------------------

const proj = computed(() => {
  const nb2 = b.x * b.x + b.y * b.y
  if (nb2 < 1e-9) return { x: 0, y: 0 }
  const k = d.value / nb2
  return { x: k * b.x, y: k * b.y }
})

function shortDelta() {
  let delta = Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)
  while (delta > Math.PI) delta -= 2 * Math.PI
  while (delta < -Math.PI) delta += 2 * Math.PI
  return delta
}

const arcPath = computed(() => {
  if (normA.value < 0.01 || normB.value < 0.01) return ''
  const r = 34
  const start = Math.atan2(b.y, b.x)
  const delta = shortDelta()
  const sx = 180 + r * Math.cos(start)
  const sy = 180 - r * Math.sin(start)
  const ex = 180 + r * Math.cos(start + delta)
  const ey = 180 - r * Math.sin(start + delta)
  return `M ${sx} ${sy} A ${r} ${r} 0 0 ${delta > 0 ? 0 : 1} ${ex} ${ey}`
})

const angleLabelPos = computed(() => {
  const mid = Math.atan2(b.y, b.x) + shortDelta() / 2
  return { x: 180 + 56 * Math.cos(mid), y: 180 - 56 * Math.sin(mid) + 4 }
})

const presets = [
  { label: 'сонаправлены', a: { x: 3, y: 1.5 }, b: { x: 2, y: 1 } },
  { label: 'острый угол', a: { x: 3, y: 2 }, b: { x: 3, y: -1 } },
  { label: 'перпендикулярны', a: { x: 2, y: 3 }, b: { x: 3, y: -2 } },
  { label: 'противоположны', a: { x: 3, y: 1 }, b: { x: -3, y: -1 } },
]
</script>

<style scoped>
.angle-arc {
  fill: none;
  stroke: var(--vp-c-warning-1);
  stroke-width: 4;
  stroke-linecap: round;
}

.angle-label {
  fill: var(--vp-c-warning-1);
  font-size: 14px;
  font-weight: 600;
  paint-order: stroke fill;
  stroke: var(--vp-c-bg-soft);
  stroke-width: 5px;
  stroke-linejoin: round;
}

.proj-drop {
  stroke: var(--vp-c-text-3);
  stroke-width: 2;
  stroke-dasharray: 5 5;
}

.proj-segment {
  stroke: var(--vp-c-indigo-1);
  stroke-width: 6;
  stroke-linecap: round;
  opacity: 0.75;
}

.a-row span,
.a-row strong { color: var(--vp-c-brand-1); }

.b-row span,
.b-row strong { color: var(--vp-c-green-1); }

.lock { color: var(--vp-c-text-3); font-weight: 400; }
.dot-value { font-weight: 700; }
.dot-value.is-pos { color: var(--vp-c-green-1); }
.dot-value.is-neg { color: var(--vp-c-red-1); }

.proj-toggle input { accent-color: var(--vp-c-indigo-1); }
</style>
