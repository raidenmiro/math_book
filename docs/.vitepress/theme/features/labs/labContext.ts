import type { InjectionKey, Ref } from 'vue'

export interface LabContext {
  /** Порядковый номер шага внутри лаборатории (1, 2, …). */
  nextStep(): number
  /** Шаг с ответом сообщает, сошёлся ли ответ. */
  report(step: number, solved: boolean): void
  solved: Ref<Record<number, boolean>>
}

export const LAB_KEY: InjectionKey<LabContext> = Symbol('lab')
