<template>
  <figure class="ig-figure gauss-stepper">
    <div class="gs-stage">
      <div class="gs-mat" :style="{ gridTemplateColumns: `2.6em repeat(${left}, auto) 0.5rem repeat(${rhs}, auto)` }" role="img" :aria-label="ariaLabel">
        <template v-for="(row, i) in shown" :key="'r' + i">
          <span class="gs-rname" :class="rowClass(i)">R<sub>{{ i + 1 }}</sub></span>
          <template v-for="(v, j) in row" :key="'c' + i + j">
            <span v-if="j === left" class="gs-bar" />
            <span
              class="gs-cell"
              :class="[rowClass(i), { 'is-pivot': isPivot(i, j), 'is-zeroed': isZeroed(i, j) }]"
            >{{ fmt(v) }}</span>
          </template>
        </template>
      </div>
      <div v-if="rhs === 1" class="gs-vars" aria-hidden="true">
        <span v-for="(name, j) in vars.slice(0, cols - 1)" :key="name">{{ name }}<template v-if="j < cols - 2">,</template></span>
        <span class="gs-vars-rhs">| итог</span>
      </div>
    </div>

    <p class="gs-op" aria-live="polite">
      <template v-if="cur">
        <span class="gs-op-step">Шаг {{ cur.n }} из {{ steps.length }}.</span>
        <span v-if="cur.kind === 'scale'">
          <b class="gs-target">R<sub>{{ cur.target + 1 }}</sub></b> ←
          <b class="gs-target">R<sub>{{ cur.target + 1 }}</sub></b> : {{ wrap(cur.factor) }},
          чтобы на ступеньке стояла единица.
        </span>
        <span v-else-if="cur.kind === 'swap'">
          Меняем местами <b class="gs-target">R<sub>{{ cur.target + 1 }}</sub></b>
          и <b class="gs-source">R<sub>{{ cur.source + 1 }}</sub></b>: на месте ведущего элемента стоит ноль.
        </span>
        <span v-else>
          <b class="gs-target">R<sub>{{ cur.target + 1 }}</sub></b> ←
          <b class="gs-target">R<sub>{{ cur.target + 1 }}</sub></b>
          {{ cur.factor > 0 ? '−' : '+' }} {{ fmt(Math.abs(cur.factor)) }}·<b class="gs-source">R<sub>{{ cur.source + 1 }}</sub></b>,
          чтобы {{ cur.target > cur.source ? 'под' : 'над' }} ведущим элементом {{ fmt(pivotValue) }} появился ноль.
        </span>
      </template>
      <template v-else-if="!started">
        Расширенная матрица: коэффициенты слева, правые части за чертой. Нажми «следующий шаг».
      </template>
      <template v-else>
        <template v-if="full">
          Слева {{ result.rank === left ? 'единичная матрица' : 'не получилось единичной матрицы' }}: метод Гаусса — Жордана закончен.
        </template>
        <template v-else>
          Ступенчатый вид готов: под лестницей ведущих элементов одни нули.
        </template>
      </template>
    </p>

    <div class="gs-back" :class="{ 'is-hidden': !finished }" aria-live="polite">
      <div v-if="result.kind === 'inverse'" class="ig-verdict ig-verdict--pos">
        Справа от черты стоит обратная матрица: из (A | I) получилось (I | A⁻¹).
      </div>
      <div v-else-if="result.kind === 'singular'" class="ig-verdict ig-verdict--neg">
        Ступенек {{ result.rank }} из {{ left }}: слева появилась нулевая строка, единичную матрицу не собрать. Обратной матрицы нет.
      </div>
      <div v-else-if="result.kind === 'none'" class="ig-verdict ig-verdict--neg">
        Строка «0 = {{ fmt(result.bad) }}» невозможна: у системы нет решений.
      </div>
      <div v-else-if="result.kind === 'many'" class="ig-verdict ig-verdict--zero">
        Ненулевых строк {{ result.rank }}, а неизвестных {{ left }}: часть уравнений оказалась лишней,
        и решений бесконечно много.
      </div>
      <template v-else>
        <p class="gs-back-head">
          {{ full ? 'Ответ читается сразу:' : 'Обратный ход, снизу вверх:' }}
        </p>
        <p v-for="line in result.lines" :key="line" class="gs-back-line">
          {{ line }}
        </p>
      </template>
    </div>

    <div class="ig-controls">
      <button type="button" class="ig-btn" :disabled="playing" @click="playAll">
        ▶ проиграть всё
      </button>
      <button type="button" class="ig-btn" :disabled="playing || finished" @click="next">
        следующий шаг →
      </button>
      <button type="button" class="ig-btn" :disabled="playing || t === 0" @click="reset">
        сначала
      </button>
    </div>
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { fmt, wrap } from '../interactive/plane'
import { ease, lerp, useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  /** Расширенная матрица: последний столбец — правые части. */
  m?: number[][]
  vars?: string[]
  /** Сколько столбцов справа от черты (для обратной матрицы — n). */
  rhs?: number
  /** Довести до единичной матрицы слева (метод Гаусса — Жордана). */
  full?: boolean
  label?: string
}>(), {
  rhs: 1,
  full: false,
  m: () => [[1, 1, 1, 1000], [3, 5, 9, 4800], [1, 5, 20, 6000]],
  vars: () => ['x', 'y', 'z', 'w'],
})

type Step =
  | { kind: 'swap'; target: number; source: number; col: number }
  | { kind: 'sub'; target: number; source: number; col: number; factor: number }
  | { kind: 'scale'; target: number; source: number; col: number; factor: number }

const EPS = 1e-9
const clean = (v: number) => (Math.abs(v) < EPS ? 0 : Math.round(v * 1e9) / 1e9)

const rows = props.m.length
const cols = props.m[0].length
/** Столбцов слева от черты (неизвестных). */
const left = cols - props.rhs

// Прямой ход метода Гаусса: снимки матрицы до и после каждого шага
const snaps: number[][][] = [props.m.map((r) => [...r])]
const steps: Step[] = []
const pivots: Array<[number, number]> = []
{
  const a = props.m.map((r) => [...r])
  let r = 0
  for (let c = 0; c < left && r < rows; c++) {
    let p = r
    while (p < rows && Math.abs(a[p][c]) < EPS) p++
    if (p === rows) continue
    if (p !== r) {
      ;[a[p], a[r]] = [a[r], a[p]]
      steps.push({ kind: 'swap', target: r, source: p, col: c })
      snaps.push(a.map((x) => [...x]))
    }
    pivots.push([r, c])
    for (let i = r + 1; i < rows; i++) {
      const f = a[i][c] / a[r][c]
      if (Math.abs(f) < EPS) continue
      a[i] = a[i].map((v, j) => clean(v - f * a[r][j]))
      steps.push({ kind: 'sub', target: i, source: r, col: c, factor: f })
      snaps.push(a.map((x) => [...x]))
    }
    r++
  }
  // Гаусс — Жордан: единицы на ступеньках и нули над ними
  if (props.full) {
    for (let k = pivots.length - 1; k >= 0; k--) {
      const [pr, c] = pivots[k]
      const v = a[pr][c]
      if (Math.abs(v - 1) > EPS) {
        a[pr] = a[pr].map((x) => clean(x / v))
        steps.push({ kind: 'scale', target: pr, source: pr, col: c, factor: v })
        snaps.push(a.map((x) => [...x]))
      }
      for (let i = pr - 1; i >= 0; i--) {
        const f = a[i][c]
        if (Math.abs(f) < EPS) continue
        a[i] = a[i].map((x, j) => clean(x - f * a[pr][j]))
        steps.push({ kind: 'sub', target: i, source: pr, col: c, factor: f })
        snaps.push(a.map((x) => [...x]))
      }
    }
  }
}
const final = snaps[snaps.length - 1]

// Что получилось: нет решений, бесконечно много или одно (с обратным ходом)
const result = computed(() => {
  if (props.rhs > 1) {
    const kind = pivots.length === left ? 'inverse' as const : 'singular' as const
    return { kind, bad: 0, rank: pivots.length, lines: [] as string[] }
  }
  const zeroLeft = (row: number[]) => row.slice(0, cols - 1).every((v) => Math.abs(v) < EPS)
  const bad = final.find((row) => zeroLeft(row) && Math.abs(row[cols - 1]) > EPS)
  if (bad) return { kind: 'none' as const, bad: bad[cols - 1], rank: pivots.length, lines: [] as string[] }
  if (pivots.length < cols - 1) return { kind: 'many' as const, bad: 0, rank: pivots.length, lines: [] as string[] }
  const x: number[] = Array(cols - 1).fill(0)
  const lines: string[] = []
  for (let k = pivots.length - 1; k >= 0; k--) {
    const [i, c] = pivots[k]
    const row = final[i]
    let rest = 0
    const terms: string[] = []
    for (let j = c + 1; j < cols - 1; j++) {
      if (Math.abs(row[j]) < EPS) continue
      rest += row[j] * x[j]
      const k = Math.abs(row[j])
      terms.push(Math.abs(k - 1) < EPS ? wrap(x[j]) : `${fmt(k)}·${wrap(x[j])}`)
    }
    x[c] = clean((row[cols - 1] - rest) / row[c])
    const lead = Math.abs(row[c] - 1) < EPS ? props.vars[c] : `${fmt(row[c])}${props.vars[c]}`
    const tail = terms.map((s, n) => {
      const j = c + 1 + n
      return ` ${row[j] < 0 ? '−' : '+'} ${s}`
    }).join('')
    lines.push(props.full
      ? `${props.vars[c]} = ${fmt(x[c])}`
      : `${lead}${tail} = ${fmt(row[cols - 1])}  ⇒  ${props.vars[c]} = ${fmt(x[c])}`)
  }
  if (props.full) lines.reverse()
  return { kind: 'one' as const, bad: 0, rank: pivots.length, lines, x }
})

// Время сцены: t ∈ [k, k+1] — идёт шаг k
const { t, playing, play, stop } = useTimeline(0, 900)
const started = computed(() => t.value > 0)
const finished = computed(() => t.value >= steps.length)
const curIndex = computed(() => (t.value <= 0 ? -1 : Math.min(Math.ceil(t.value) - 1, steps.length - 1)))
const cur = computed(() => {
  if (finished.value && !playing.value) return null
  const k = curIndex.value
  return k < 0 ? null : { ...steps[k], n: k + 1 }
})
const pivotValue = computed(() => {
  const s = cur.value
  return s ? snaps[curIndex.value][s.source][s.col] : 0
})

const shown = computed(() => {
  const k = curIndex.value
  if (k < 0) return snaps[0]
  const from = snaps[k]
  const to = snaps[k + 1]
  const f = ease(Math.min(Math.max(t.value - k, 0), 1))
  return from.map((row, i) => row.map((v, j) => Math.round(lerp(v, to[i][j], f) * 100) / 100))
})

function rowClass(i: number) {
  const s = cur.value
  if (!s) return ''
  return i === s.target ? 'is-target' : i === s.source ? 'is-source' : ''
}
function isPivot(i: number, j: number) {
  if (!finished.value || playing.value) {
    const s = cur.value
    return !!s && s.kind === 'sub' && i === s.source && j === s.col
  }
  return pivots.some(([r, c]) => r === i && c === j)
}
function isZeroed(i: number, j: number) {
  return finished.value && pivots.some(([r, c]) => i > r && j === c)
}

function playAll() {
  play(0, steps.length)
}
function next() {
  const k = Math.floor(t.value + 1e-6)
  play(k, Math.min(k + 1, steps.length))
}
function reset() {
  stop()
  t.value = 0
}

const ariaLabel = computed(() =>
  'Расширенная матрица системы: ' + shown.value.map((r) => r.map(fmt).join(', ')).join('; '),
)
</script>

<style scoped>
.gs-stage {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.gs-mat {
  align-items: center;
  border-left: 2px solid var(--vp-c-text-2);
  border-right: 2px solid var(--vp-c-text-2);
  border-radius: 10px;
  column-gap: 0.2rem;
  display: grid;
  padding: 0.35rem 0.4rem;
  row-gap: 0.2rem;
}
.gs-rname {
  color: var(--vp-c-text-3);
  font-size: 0.8rem;
  padding-right: 0.3rem;
  text-align: right;
}
.gs-bar {
  align-self: stretch;
  border-left: 1.5px solid var(--vp-c-text-3);
  height: 100%;
  justify-self: center;
}
.gs-cell {
  border-radius: 6px;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  min-width: 3.4em;
  padding: 0.18rem 0.35rem;
  text-align: right;
  transition: background-color 0.25s, color 0.25s;
}
.is-target { color: var(--vp-c-warning-1); }
.gs-cell.is-target { background: color-mix(in srgb, var(--vp-c-warning-1) 13%, transparent); }
.is-source { color: var(--vp-c-green-1); }
.gs-cell.is-source { background: color-mix(in srgb, var(--vp-c-green-1) 11%, transparent); }
.gs-cell.is-pivot { box-shadow: inset 0 0 0 1.5px var(--vp-c-green-1); }
.gs-cell.is-zeroed { color: var(--vp-c-text-3); font-weight: 500; }
.gs-vars {
  color: var(--vp-c-text-3);
  display: flex;
  font-size: 0.78rem;
  gap: 0.35rem;
}
.gs-vars span { font-style: italic; }
.gs-vars .gs-vars-rhs { font-style: normal; }
.gauss-stepper .gs-op {
  color: var(--vp-c-text-2);
  font-size: 0.92rem;
  line-height: 1.55;
  margin: 0.8rem auto 0;
  max-width: 34rem;
  min-height: 3.1em;
  text-align: center;
}
.gs-op-step { color: var(--vp-c-text-3); margin-right: 0.3rem; }
.gs-target { color: var(--vp-c-warning-1); }
.gs-source { color: var(--vp-c-green-1); }
.gs-back {
  margin: 0.4rem auto 0;
  max-width: 30rem;
  min-height: 5.6em;
  transition: opacity 0.3s;
}
.gs-back.is-hidden { opacity: 0; }
.gauss-stepper .gs-back-head {
  color: var(--vp-c-text-3);
  font-size: 0.8rem;
  margin: 0 0 0.15rem;
}
.gauss-stepper .gs-back-line {
  font-variant-numeric: tabular-nums;
  margin: 0;
  white-space: pre-wrap;
}
.gauss-stepper .ig-controls { justify-content: center; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); text-align: center; }
@media (prefers-reduced-motion: reduce) {
  .gs-cell, .gs-back { transition: none; }
}
</style>
