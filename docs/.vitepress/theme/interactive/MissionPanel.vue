<template>
  <section class="ig-mission" :class="`ig-mission--${m.free.value ? 'free' : m.status.value}`" aria-live="polite">
    <!-- Шапка: прогресс по заданиям -->
    <header class="ig-mission-head">
      <span class="ig-mission-kicker">
        <template v-if="m.free.value">Свободный режим</template>
        <template v-else-if="m.status.value === 'finished'">Все задания пройдены</template>
        <template v-else>Задание {{ m.index.value + 1 }} из {{ m.total }}</template>
      </span>
      <span class="ig-mission-right">
        <button
          v-if="!m.free.value && m.status.value !== 'finished'"
          type="button"
          class="ig-link"
          @click="m.setFree(true)"
        >
          свободный режим
        </button>
        <span class="ig-mission-dots" aria-hidden="true">
          <button
            v-for="(mi, i) in m.missions"
            :key="mi.id"
            type="button"
            class="ig-mission-dot"
            :class="{ done: m.done.value.includes(mi.id), now: !m.free.value && i === m.index.value && m.status.value !== 'finished' }"
            :title="`Задание ${i + 1}`"
            tabindex="-1"
            @click="m.goTo(i)"
          />
        </span>
      </span>
    </header>

    <!-- Прогноз -->
    <div v-if="!m.free.value && m.status.value === 'predict' && m.current.value?.predict" class="ig-mission-body">
      <p class="ig-mission-q">
        <span class="ig-mission-tag">Как думаешь?</span> {{ m.current.value.predict.question }}
      </p>
      <div class="ig-mission-options">
        <button
          v-for="(opt, i) in m.current.value.predict.options"
          :key="opt"
          type="button"
          class="ig-btn"
          @click="m.choose(i)"
        >
          {{ opt }}
        </button>
      </div>
    </div>

    <!-- Задание в процессе -->
    <div v-else-if="!m.free.value && m.status.value === 'play' && m.current.value" class="ig-mission-body">
      <p class="ig-mission-task">
        {{ m.current.value.task }}
      </p>
      <p v-if="m.prediction.value !== null && m.current.value.predict" class="ig-mission-sub">
        Твой прогноз: «{{ m.current.value.predict.options[m.prediction.value] }}». Проверь руками.
      </p>
      <p v-if="m.hintShown.value && m.current.value.hint" class="ig-mission-hint" v-html="m.current.value.hint" />
      <div class="ig-mission-actions">
        <button v-if="m.current.value.hint && !m.hintShown.value" type="button" class="ig-link" @click="m.showHint()">
          Подсказка
        </button>
        <button type="button" class="ig-link" @click="m.next()">
          Пропустить
        </button>
      </div>
    </div>

    <!-- Успех: момент «ага!» -->
    <div v-else-if="!m.free.value && m.status.value === 'success' && m.current.value" class="ig-mission-body ig-mission-win">
      <p class="ig-mission-yes">
        <span class="ig-mission-check" aria-hidden="true">✓</span>
        Получилось!
        <span v-if="m.predictionRight.value === true" class="ig-mission-pred ok">прогноз верный</span>
        <span v-else-if="m.predictionRight.value === false" class="ig-mission-pred miss">
          верно: «{{ m.current.value.predict?.options[m.current.value.predict.answer] }}»
        </span>
      </p>
      <p class="ig-mission-aha" v-html="m.current.value.aha" />
      <div class="ig-mission-actions">
        <button type="button" class="ig-btn active" @click="m.next()">
          {{ m.done.value.length >= m.total ? 'Готово' : 'Следующее задание →' }}
        </button>
      </div>
    </div>

    <!-- Финиш или свободный режим -->
    <div v-else class="ig-mission-body">
      <p class="ig-mission-task">
        <template v-if="m.done.value.length >= m.total">
          Ты прошёл все {{ m.total }} задания. Теперь это песочница — экспериментируй сам.
        </template>
        <template v-else>
          Двигай что хочешь — задания подождут.
        </template>
      </p>
      <div class="ig-mission-actions">
        <button v-if="m.done.value.length < m.total" type="button" class="ig-btn active" @click="m.setFree(false)">
          Вернуться к заданиям
        </button>
        <button v-else type="button" class="ig-link" @click="m.restart()">
          Пройти заново
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { MissionsState } from './missions'

defineProps<{ m: MissionsState }>()
</script>
