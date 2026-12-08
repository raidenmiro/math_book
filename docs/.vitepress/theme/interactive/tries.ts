/* ---------------------------------------------------------------------------
 * «Попробуй»: короткие вопросы под интерактивом.
 *
 * Без очков и салютов: список из 2–4 наблюдений, которые стоит сделать
 * руками. Пункт тихо отмечается, когда условие выполнено (и ученик
 * отпустил ручку). Отметки сохраняются в localStorage. UI — <TryList>.
 * ------------------------------------------------------------------------- */

import { onMounted, reactive, watch, type Ref } from 'vue'

export interface Try {
  id: string
  /** Текст пункта. Можно HTML (<b>, <i>). */
  text: string
  check: () => boolean
}

const PREFIX = 'ig-try:'

export function useTries(key: string, items: Try[], busy?: Ref<boolean>) {
  const done = reactive<Record<string, boolean>>({})

  function persist() {
    try {
      globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(Object.keys(done).filter((k) => done[k])))
    } catch { /* нет хранилища — не страшно */ }
  }

  watch(
    () => [busy?.value, ...items.map((t) => t.check())],
    () => {
      if (busy?.value) return
      let changed = false
      for (const t of items) {
        if (!done[t.id] && t.check()) { done[t.id] = true; changed = true }
      }
      if (changed) persist()
    },
  )

  onMounted(() => {
    try {
      const ids: unknown = JSON.parse(globalThis.localStorage?.getItem(PREFIX + key) ?? '[]')
      if (Array.isArray(ids)) for (const id of ids) if (items.some((t) => t.id === id)) done[id] = true
    } catch { /* битое значение — начинаем заново */ }
  })

  return { items, done }
}

export type TriesState = ReturnType<typeof useTries>
