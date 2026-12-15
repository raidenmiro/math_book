/* ---------------------------------------------------------------------------
 * Проигрыватель анимации для интерактивов.
 *
 * Держит «время» сцены `t` (в условных единицах) и умеет плавно провести его
 * от одного значения к другому. Сцена сама решает, что означает `t`:
 * доля пути, номер шага, значение параметра. Если пользователь просит
 * поменьше движения (prefers-reduced-motion) или окна нет (SSR, тесты),
 * `t` сразу встаёт в конечное значение.
 * ------------------------------------------------------------------------- */

import { onBeforeUnmount, ref } from 'vue'

/** Плавный старт и мягкая остановка. */
export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

export function prefersReducedMotion() {
  return typeof window === 'undefined'
    || typeof window.requestAnimationFrame !== 'function'
    || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * @param msPerUnit сколько миллисекунд занимает изменение `t` на единицу
 */
export function useTimeline(initial = 0, msPerUnit = 1000) {
  const t = ref(initial)
  const playing = ref(false)
  let raf = 0

  function stop() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    playing.value = false
  }

  /** Провести t через ключевые точки по очереди: play(0, 1, 2). */
  function play(...keys: number[]) {
    stop()
    if (!keys.length) return
    if (prefersReducedMotion() || keys.length === 1) {
      t.value = keys[keys.length - 1]
      return
    }
    const segs = keys.slice(1).map((to, i) => ({ from: keys[i], to, ms: Math.abs(to - keys[i]) * msPerUnit }))
    const total = segs.reduce((s, x) => s + x.ms, 0)
    let start = 0
    playing.value = true
    t.value = keys[0]
    const frame = (now: number) => {
      if (!start) start = now
      let el = now - start
      if (el >= total) {
        t.value = keys[keys.length - 1]
        stop()
        return
      }
      for (const s of segs) {
        if (el <= s.ms) {
          t.value = s.from + (s.to - s.from) * (s.ms ? el / s.ms : 1)
          break
        }
        el -= s.ms
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
  }

  onBeforeUnmount(stop)
  return { t, playing, play, stop }
}
