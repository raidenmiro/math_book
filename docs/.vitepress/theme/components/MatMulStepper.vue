<template>
  <figure class="ig-figure matmul-stepper">
    <div class="mm-row" :aria-label="ariaLabel" role="img">
      <div class="mm-block">
        <div class="mm-mat" :style="{ gridTemplateColumns: `repeat(${n}, auto)` }">
          <template v-for="(row, i) in a" :key="'a' + i">
            <span
              v-for="(v, k) in row" :key="'a' + i + k"
              class="mm-cell"
              :class="{ 'is-row': i === cur.i, 'is-pair': i === cur.i && k === cur.term }"
            >{{ fmt(v) }}</span>
          </template>
        </div>
        <span class="mm-size"><i>{{ aName }}</i>: {{ m }}×<b>{{ n }}</b></span>
      </div>
      <span class="mm-op">·</span>
      <div class="mm-block">
        <div class="mm-mat" :style="{ gridTemplateColumns: `repeat(${p}, auto)` }">
          <template v-for="(row, k) in b" :key="'b' + k">
            <span
              v-for="(v, j) in row" :key="'b' + k + j"
              class="mm-cell"
              :class="{ 'is-col': j === cur.j, 'is-pair': j === cur.j && k === cur.term }"
            >{{ fmt(v) }}</span>
          </template>
        </div>
        <span class="mm-size"><i>{{ bName }}</i>: <b>{{ n }}</b>×{{ p }}</span>
      </div>
      <span class="mm-op">=</span>
      <div class="mm-block">
        <div class="mm-mat" :style="{ gridTemplateColumns: `repeat(${p}, auto)` }">
          <template v-for="(row, i) in c" :key="'c' + i">
            <button
              v-for="(v, j) in row" :key="'c' + i + j"
              type="button"
              class="mm-cell mm-cell--res"
              :class="{ 'is-cur': i === cur.i && j === cur.j, 'is-empty': !filled(i, j) }"
              :aria-label="`Клетка ${i + 1}, ${j + 1}`"
              @click="jump(i, j)"
            >{{ filled(i, j) ? fmt(v) : '?' }}</button>
          </template>
        </div>
        <span class="mm-size"><i>{{ aName }}{{ bName }}</i>: {{ m }}×{{ p }}</span>
      </div>
    </div>

    <p class="mm-calc" aria-live="polite">
      <span class="mm-calc-head">
        <span class="mm-green">строка {{ cur.i + 1 }}</span> · <span class="mm-indigo">столбец {{ cur.j + 1 }}</span>:
      </span>
      <span class="mm-terms">
        <template v-for="k in n" :key="'t' + k">
          <span :class="{ 'is-hidden': k - 1 > cur.term }">
            <span v-if="k > 1"> + </span><span class="mm-green">{{ fmt(a[cur.i][k - 1]) }}</span>·<span class="mm-indigo">{{ wrap(b[k - 1][cur.j]) }}</span>
          </span>
        </template>
        <span :class="{ 'is-hidden': !cur.done }"> = <b class="mm-res">{{ fmt(c[cur.i][cur.j]) }}</b></span>
      </span>
    </p>

    <div class="ig-controls">
      <button type="button" class="ig-btn" :disabled="playing" @click="playAll">
        ▶ проиграть всё
      </button>
      <button type="button" class="ig-btn" :disabled="playing || isLast" @click="next">
        следующая клетка →
      </button>
      <button type="button" class="ig-btn" :disabled="playing" @click="reset">
        сначала
      </button>
    </div>
    <p class="ig-hint">
      Каждая клетка результата — скалярное произведение строки левой матрицы на столбец правой.
      На клетку результата можно нажать.
    </p>
    <figcaption v-if="label" class="ig-caption caption-below">
      {{ label }}
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { fmt, wrap } from '../interactive/plane'
import { useTimeline } from '../interactive/timeline'

const props = withDefaults(defineProps<{
  a?: number[][]
  b?: number[][]
  aName?: string
  bName?: string
  label?: string
}>(), {
  a: () => [[1, 2], [3, 4]],
  b: () => [[5, 6], [7, 8]],
  aName: 'A',
  bName: 'B',
})

const m = props.a.length
const n = props.a[0].length
const p = props.b[0].length
const c = props.a.map((row) => props.b[0].map((_, j) => row.reduce((s, v, k) => s + v * props.b[k][j], 0)))

// Время сцены: на каждую клетку n+1 единиц — n слагаемых и итог.
const per = n + 1
const total = m * p * per - 1
const { t, playing, play, stop } = useTimeline(n, 450)

const cur = computed(() => {
  const T = Math.min(t.value, total)
  const idx = Math.min(Math.floor(T / per), m * p - 1)
  const phase = T - idx * per
  return { i: Math.floor(idx / p), j: idx % p, idx, term: Math.min(Math.floor(phase), n - 1), done: phase >= n }
})
const isLast = computed(() => cur.value.idx === m * p - 1 && cur.value.done)

function filled(i: number, j: number) {
  const idx = i * p + j
  return idx < cur.value.idx || (idx === cur.value.idx && cur.value.done)
}

function playAll() {
  play(0, total)
}
function next() {
  const from = cur.value.done ? (cur.value.idx + 1) * per : t.value
  const to = cur.value.done ? (cur.value.idx + 1) * per + n : cur.value.idx * per + n
  play(from, Math.min(to, total))
}
function reset() {
  stop()
  t.value = n
}
function jump(i: number, j: number) {
  stop()
  const idx = i * p + j
  play(idx * per, idx * per + n)
}

const ariaLabel = computed(() =>
  `Умножение матрицы ${props.aName} размера ${m}×${n} на матрицу ${props.bName} размера ${n}×${p}. ` +
  `Результат: ${c.map((r) => r.map(fmt).join(', ')).join('; ')}`,
)
</script>

<style scoped>
.mm-row {
  align-items: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.6rem;
  justify-content: center;
}
.mm-block {
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.mm-op {
  align-self: center;
  color: var(--vp-c-text-2);
  font-size: 1.2rem;
  margin-top: -1.3rem;
}
.mm-mat {
  border-left: 2px solid var(--vp-c-text-2);
  border-right: 2px solid var(--vp-c-text-2);
  border-radius: 10px;
  display: grid;
  gap: 0.15rem 0.2rem;
  padding: 0.3rem 0.35rem;
}
.mm-cell {
  border-radius: 6px;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  min-width: 2.6em;
  padding: 0.15rem 0.35rem;
  text-align: center;
  transition: background-color 0.25s, color 0.25s;
}
.mm-cell.is-row { background: color-mix(in srgb, var(--vp-c-green-1) 12%, transparent); color: var(--vp-c-green-1); }
.mm-cell.is-col { background: color-mix(in srgb, var(--vp-c-indigo-1) 12%, transparent); color: var(--vp-c-indigo-1); }
.mm-cell.is-pair { box-shadow: inset 0 0 0 1.5px currentColor; }
.mm-cell--res {
  border: 0;
  cursor: pointer;
  font: inherit;
  font-weight: 700;
}
.mm-cell--res:hover { background: var(--vp-c-default-soft); }
.mm-cell--res.is-empty { color: var(--vp-c-text-3); font-weight: 500; }
.mm-cell--res.is-cur { background: color-mix(in srgb, var(--vp-c-warning-1) 16%, transparent); color: var(--vp-c-warning-1); }
.mm-size {
  color: var(--vp-c-text-3);
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
}
.mm-size b { color: var(--vp-c-warning-1); }
.mm-calc {
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
  margin: 0.9rem 0 0;
  min-height: 3.2em;
  text-align: center;
}
.mm-calc-head { color: var(--vp-c-text-2); display: block; font-size: 0.85rem; }
.mm-terms .is-hidden { opacity: 0; }
.mm-terms > span { transition: opacity 0.25s; }
.mm-green { color: var(--vp-c-green-1); }
.mm-indigo { color: var(--vp-c-indigo-1); }
.mm-res { color: var(--vp-c-warning-1); }
.matmul-stepper .ig-controls { justify-content: center; }
.caption-below { margin: 0.6rem 0 0; font-style: normal; font-size: 0.8rem; color: var(--vp-c-text-3); text-align: center; }
@media (prefers-reduced-motion: reduce) {
  .mm-cell, .mm-terms > span { transition: none; }
}
</style>
