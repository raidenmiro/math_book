<template>
  <li class="lab-step" :class="{ 'is-solved': correct }">
    <div class="lab-step-head">
      <span class="lab-step-n" aria-hidden="true">{{ correct ? '✓' : n }}</span>
      <h4 class="lab-step-title">
        <span class="sr-only">Шаг {{ n }}. </span>{{ title }}
      </h4>
    </div>

    <div class="lab-step-body">
      <slot />

      <form v-if="answer" class="lab-answer" @submit.prevent="check">
        <label class="sr-only" :for="inputId">Ответ к шагу {{ n }}</label>
        <input
          :id="inputId"
          v-model="value"
          type="text"
          :placeholder="placeholder"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button type="submit" :disabled="!value.trim()">
          Сверить
        </button>
        <span v-if="attempted" class="lab-verdict" role="status">
          {{ correct ? 'Сходится.' : 'Не сходится, пересчитай.' }}
        </span>
      </form>

      <div v-if="($slots.hint || $slots.explain) && !correct" class="lab-step-actions">
        <button v-if="$slots.hint && !correct" type="button" @click="hintOpen = !hintOpen">
          {{ hintOpen ? 'Скрыть подсказку' : 'Подсказка' }}
        </button>
        <button v-if="$slots.explain && (attempted || !answer)" type="button" @click="explainOpen = !explainOpen">
          {{ explainOpen ? 'Скрыть разбор' : answer ? 'Показать ответ' : 'Сверить с разбором' }}
        </button>
      </div>

      <aside v-if="hintOpen && !correct" class="lab-hint">
        <slot name="hint" />
      </aside>
      <div v-if="$slots.explain && (explainOpen || correct)" class="lab-explain">
        <slot name="explain" />
      </div>
    </div>
  </li>
</template>

<script setup lang="ts">
import { inject, ref, useId } from 'vue'
import { matchesAnswer, type AnswerMode } from '../../components/answerCheck'
import { LAB_KEY } from './labContext'

const props = withDefaults(defineProps<{
  title: string
  /** Если задан, под шагом появляется поле для сверки. */
  answer?: string
  mode?: AnswerMode
  tolerance?: number
  placeholder?: string
}>(), {
  answer: '',
  mode: 'number',
  tolerance: 1e-6,
  placeholder: 'Твой ответ',
})

const lab = inject(LAB_KEY, undefined)
const n = lab?.nextStep() ?? 1
const value = ref('')
const attempted = ref(false)
const correct = ref(false)
const hintOpen = ref(false)
const explainOpen = ref(false)
const inputId = `lab-answer-${useId()}`

if (props.answer) lab?.report(n, false)

function check() {
  if (!value.value.trim()) return
  attempted.value = true
  correct.value = matchesAnswer(value.value, props.answer, props.mode, props.tolerance)
  lab?.report(n, correct.value)
}
</script>

<style scoped>
.lab-step + .lab-step { margin-top: 1.4rem; }
.lab-step-head {
  display: flex;
  align-items: baseline;
  gap: 0.7rem;
}
.lab-step-n {
  display: inline-grid;
  flex: none;
  width: 1.6rem;
  height: 1.6rem;
  place-items: center;
  border: 1px solid var(--vp-c-divider);
  border-radius: 50%;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 0.8rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  transform: translateY(-1px);
}
.is-solved .lab-step-n {
  border-color: color-mix(in srgb, var(--vp-c-green-1) 50%, var(--vp-c-divider));
  color: var(--vp-c-green-1);
}
.lab-step-title {
  margin: 0;
  font-size: 1.02rem;
  line-height: 1.4;
}
.lab-step-body { margin-left: 2.3rem; }
.lab-step-body :deep(> p:first-child) { margin-top: 0.4rem; }
.lab-answer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.6rem;
  margin-top: 0.8rem;
}
.lab-answer input {
  width: 12rem;
  min-width: 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 0.45rem 0.7rem;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font: inherit;
  font-size: 0.92rem;
  font-variant-numeric: tabular-nums;
}
.lab-answer input:focus { border-color: var(--vp-c-brand-1); outline: none; }
.lab-answer button {
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 8px;
  padding: 0.45rem 0.85rem;
  background: transparent;
  color: var(--vp-c-brand-1);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 650;
  cursor: pointer;
}
.lab-answer button:disabled { cursor: default; opacity: 0.45; }
.lab-verdict { color: var(--vp-c-text-2); font-size: 0.85rem; }
.is-solved .lab-verdict { color: var(--vp-c-green-1); font-weight: 600; }
.lab-step-actions { display: flex; gap: 1rem; margin-top: 0.6rem; }
.lab-step-actions button {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--vp-c-brand-1);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
}
.lab-step-actions button:hover { text-decoration: underline; }
.lab-hint,
.lab-explain {
  margin-top: 0.7rem;
  border-radius: 10px;
  padding: 0.1rem 0.9rem;
  font-size: 0.95rem;
}
.lab-hint { border-left: 3px solid var(--vp-c-warning-1); background: var(--vp-c-warning-soft); }
.lab-explain { border-left: 3px solid var(--vp-c-green-1); background: var(--vp-c-bg); }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

@media (max-width: 540px) {
  .lab-step-body { margin-left: 0; }
  .lab-answer input { flex: 1; }
}
</style>
