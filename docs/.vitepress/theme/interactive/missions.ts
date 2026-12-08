/* ---------------------------------------------------------------------------
 * Задания внутри интерактива: «сделай так, чтобы…» → проверка → «ага!».
 *
 * Сцена описывает список заданий (что сделать, как проверить, что понять),
 * а движок ведёт ученика по ним: показывает текущее, следит за условием,
 * празднует успех, хранит прогресс в localStorage. UI — <MissionPanel>.
 * ------------------------------------------------------------------------- */

import { computed, onMounted, ref, watch, type Ref } from 'vue'

export interface Prediction {
  /** Вопрос «как думаешь?» до действия. */
  question: string
  options: string[]
  /** Индекс верного варианта. */
  answer: number
}

export interface Mission {
  id: string
  /** Что сделать — коротко, повелительно. */
  task: string
  /** Выполнено ли задание при текущем состоянии сцены. */
  check: () => boolean
  /** Что понять: показывается после успеха. Можно HTML (<b>, <i>). */
  aha: string
  /** Подсказка по кнопке. */
  hint?: string
  /** Сначала спросить прогноз, потом дать проверить руками. */
  predict?: Prediction
  /** Расставить сцену в начале задания. */
  setup?: () => void
  /** Вызвать после успеха (например, включить проекцию). */
  onDone?: () => void
}

export type MissionStatus = 'predict' | 'play' | 'success' | 'finished'

export interface MissionsOptions {
  /** Пока true (идёт перетаскивание), условие не засчитывается. */
  busy?: Ref<boolean>
  /** Задержка перед засчитыванием, мс. */
  settle?: number
}

const STORAGE_PREFIX = 'ig-missions:'

function load(key: string): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_PREFIX + key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function save(key: string, ids: string[]) {
  try {
    globalThis.localStorage?.setItem(STORAGE_PREFIX + key, JSON.stringify(ids))
  } catch {
    // приватный режим и т.п. — прогресс просто не сохранится
  }
}

export function useMissions(key: string, missions: Mission[], opts: MissionsOptions = {}) {
  const index = ref(0)
  const status = ref<MissionStatus>('play')
  const done = ref<string[]>([])
  const prediction = ref<number | null>(null)
  const hintShown = ref(false)
  /** Счётчик побед — сцена может слушать его, чтобы устроить «салют». */
  const wins = ref(0)
  /** Свободный режим: задания скрыты, сцена — песочница. */
  const free = ref(false)

  const current = computed<Mission | null>(() =>
    status.value === 'finished' || free.value ? null : missions[index.value] ?? null,
  )
  const total = missions.length
  const predictionRight = computed(() =>
    current.value?.predict && prediction.value !== null
      ? prediction.value === current.value.predict.answer
      : null,
  )

  function start(i: number) {
    index.value = i
    prediction.value = null
    hintShown.value = false
    const m = missions[i]
    if (!m) {
      status.value = 'finished'
      return
    }
    m.setup?.()
    status.value = m.predict ? 'predict' : 'play'
  }

  function choose(option: number) {
    if (status.value !== 'predict') return
    prediction.value = option
    status.value = 'play'
  }

  function next() {
    const nextIdx = missions.findIndex((m, i) => i > index.value && !done.value.includes(m.id))
    const fallback = missions.findIndex((m) => !done.value.includes(m.id))
    const target = nextIdx >= 0 ? nextIdx : fallback
    if (target < 0) status.value = 'finished'
    else start(target)
  }

  function restart() {
    done.value = []
    save(key, [])
    free.value = false
    start(0)
  }

  function setFree(on: boolean) {
    free.value = on
    if (!on && status.value === 'finished') restart()
  }

  function goTo(i: number) {
    free.value = false
    start(i)
  }

  function showHint() {
    hintShown.value = true
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  function evaluate() {
    clearTimeout(timer)
    const m = current.value
    if (!m || status.value !== 'play' || opts.busy?.value) return
    if (!m.check()) return
    timer = setTimeout(() => {
      if (current.value !== m || status.value !== 'play' || opts.busy?.value || !m.check()) return
      status.value = 'success'
      if (!done.value.includes(m.id)) {
        done.value = [...done.value, m.id]
        save(key, done.value)
      }
      wins.value++
      m.onDone?.()
    }, opts.settle ?? 180)
  }

  // Пересчитываем условие при любом изменении сцены и при отпускании ручки.
  watch(
    () => [current.value?.check(), opts.busy?.value, status.value],
    evaluate,
  )

  onMounted(() => {
    done.value = load(key).filter((id) => missions.some((m) => m.id === id))
    if (done.value.length >= total) {
      status.value = 'finished'
      free.value = true
    } else {
      const first = missions.findIndex((m) => !done.value.includes(m.id))
      start(first < 0 ? 0 : first)
    }
  })

  return {
    missions,
    total,
    index,
    status,
    done,
    current,
    prediction,
    predictionRight,
    hintShown,
    wins,
    free,
    choose,
    next,
    restart,
    setFree,
    start,
    goTo,
    showHint,
  }
}

export type MissionsState = ReturnType<typeof useMissions>
