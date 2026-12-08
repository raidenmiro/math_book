---
name: interactive-graph
description: Создать или изменить интерактивный график-компонент учебника (SVG + панель значений + контролы). Использовать, когда просят добавить визуализацию/график/интерактив в урок или поправить существующий компонент-график.
---

# Интерактивный график

Все графики учебника — Vue-компоненты в `docs/.vitepress/theme/components/`, построенные на общей дизайн-системе `.ig-*` из `docs/.vitepress/theme/graphs.css`. Не изобретай свои панели, кнопки и брейкпоинты — используй готовые классы, тогда новый график автоматически выглядит как остальные и работает в тёмной теме и на мобильных.

## Когда что использовать

- **График функции одной переменной** — готовый `<FunctionPlot fn="..." />`, ничего писать не нужно (см. скилл new-lesson).
- **Новая интерактивная сцена** (векторы, окружности, геометрия) — новый компонент по каркасу ниже.
- **Правка существующего** — сохраняй классы `.ig-*`; scoped-стили только для элементов, специфичных для этой сцены.

## Каркас компонента

```vue
<template>
  <figure class="ig-figure my-graph">
    <figcaption v-if="label" class="ig-caption">{{ label }}</figcaption>

    <div class="ig-layout">
      <!-- 1. Полотно: квадратный viewBox 360×360, сетка -4..4, unit=30, центр (180,180) -->
      <svg
        ref="svgEl"
        class="ig-canvas ig-canvas--drag"
        viewBox="0 0 360 360"
        aria-label="Что изображено и текущие значения"
        @pointerdown="startDrag" @pointermove="onDrag"
        @pointerup="stopDrag" @pointercancel="stopDrag"
      >
        <line v-for="t in ticks" :key="'gv' + t" class="grid-line" :x1="toPx(t)" y1="30" :x2="toPx(t)" y2="330" />
        <line v-for="t in ticks" :key="'gh' + t" class="grid-line" x1="30" :y1="toPy(t)" x2="330" :y2="toPy(t)" />
        <line class="axis" x1="30" y1="180" x2="330" y2="180" />
        <line class="axis" x1="180" y1="30" x2="180" y2="330" />
        <text v-for="t in ticks" :key="'tnx' + t" class="tick-num" :x="toPx(t)" y="194" text-anchor="middle">{{ fmt(t) }}</text>
        <text v-for="t in ticks" :key="'tny' + t" class="tick-num" x="172" :y="toPy(t) + 3" text-anchor="end">{{ fmt(t) }}</text>

        <!-- сцена: линии, стрелки, ручки (circle.handle r=9) -->
      </svg>

      <!-- 2. Панель значений -->
      <div class="ig-panel">
        <div class="ig-stat"><span>Подпись</span><strong>значение</strong></div>
        <div class="ig-verdict ig-verdict--pos">вывод, меняющийся от данных</div>
        <p class="ig-note">Пояснение в одно-два предложения.</p>
      </div>
    </div>

    <!-- 3. Контролы -->
    <div class="ig-controls">
      <div class="ig-sliderline">
        <span class="ig-slider-name">Параметр</span>
        <input v-model.number="c" class="ig-slider" type="range" min="-3" max="3" step="0.1" aria-label="Параметр" />
        <span class="ig-slider-value">{{ fmt(c) }}</span>
      </div>
      <button v-for="p in presets" :key="p.label" type="button" class="ig-btn"
        :class="{ active: isActive(p) }" @click="apply(p)">{{ p.label }}</button>
      <label class="ig-toggle"><input v-model="flag" type="checkbox" /> подпись тумблера</label>
    </div>

    <!-- 4. Подсказка про интерактивность — всегда, если что-то можно тянуть -->
    <p class="ig-hint">Стрелку можно двигать — тяните её прямо на графике.</p>
  </figure>
</template>
```

Регистрация: импорт + `app.component(...)` в `docs/.vitepress/theme/index.ts`.

## Классы дизайн-системы (graphs.css)

| Класс | Назначение |
|---|---|
| `ig-figure` | корень `<figure>`; контейнер для container queries |
| `ig-caption` | подпись сверху (курсив, приглушённая) |
| `ig-layout` | сетка «график + панель»; сама складывается в колонку при ширине фигуры < 560px |
| `ig-canvas` | SVG-полотно: фон, рамка, `touch-action: none`; модификаторы `--drag` (курсор grab) и `--aim` (crosshair) |
| `grid-line`, `axis`, `tick-num`, `axis-label`, `origin`, `handle` | элементы сцены внутри `ig-canvas`, стилизованы глобально |
| `ig-halo` | текст поверх линий с «ореолом» под цвет полотна |
| `ig-panel` | боковая панель значений |
| `ig-stat` | строка «подпись — значение»; длинное значение переносится, числа моноширинные |
| `ig-note` | пояснение внутри панели (отделяется пунктиром) |
| `ig-verdict` + `--pos/--neg/--zero` | цветная плашка-вывод |
| `ig-metrics`, `ig-metric`, `ig-metric-name`, `ig-metric-val` | крупные плитки-метрики над широким графиком |
| `ig-controls` | ряд контролов под графиком |
| `ig-btn` (+ `.active`) | кнопка-пресет |
| `ig-sliderline`, `ig-slider-name`, `ig-slider`, `ig-slider-value` | слайдер с подписью и текущим значением |
| `ig-sliderrow` | компактный слайдер «подпись | ползунок» (колонкой, как в 3D) |
| `ig-toggle` | чекбокс-тумблер |
| `ig-hint` | мелкая подсказка про интерактивность |

## Семантика цветов (только переменные VitePress)

- `--vp-c-brand-1` — главный вектор/объект.
- `--vp-c-green-1` — второй объект или компонента x.
- `--vp-c-indigo-1` — компонента y.
- `--vp-c-warning-1` — результат, угол, третья компонента (z).
- `--vp-c-text-3` / `--vp-c-divider` — вспомогательная геометрия.

Никаких хардкодных hex (исключение — радужные сегменты, где нужен фиксированный набор). Подписи, лежащие на линиях, делай с ореолом (`ig-halo` или `paint-order: stroke fill; stroke: var(--vp-c-bg-soft)`).

## Драг: устоявшийся паттерн

Смотри реализацию в `VectorPlayground.vue` и копируй её целиком:
- pointer events на самом SVG + `setPointerCapture`;
- захват за древко без прыжка (запоминается смещение `grab`);
- координаты из `getBoundingClientRect()` с пересчётом в viewBox;
- снап к шагу 0.5 и clamp по полю;
- `circle.handle r="9"` на перетаскиваемых концах.

Для двух векторов — выбор ближайшего по расстоянию до отрезка (`DotProductExplorer.vue`).

## Чеклист UX перед завершением

1. Подпись `ig-caption` говорит, что делать: «Тяни …, смотри …».
2. Есть `ig-hint`, если на графике есть скрытая интерактивность.
3. Панель не переполняется на самых длинных значениях (проверь отрицательные: −4.5).
4. `aria-label` на SVG и слайдерах; у кнопок текст.
5. Числа и панель не «прыгают» при драге и слайдерах: `ig-stat` всегда в одну строку (не возвращай перенос), `ig-verdict` держит место под две строки. Если значение бывает дробью — добавь панели `ig-panel--frac`. Список, длина которого меняется (легенда и т.п.), — резервируй `min-height` под максимум. Проверка: прогони слайдер от min до max и убедись, что высота фигуры и положение слайдера не меняются.
6. Тёмная тема: только переменные `--vp-c-*`.
7. Анимация? Уважай `prefers-reduced-motion` (пример — `NormExplorer.vue`).
8. Проверка: `npm run build` проходит; посмотри страницу в браузере на ширинах ~1440 и ~390.
