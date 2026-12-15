import { defineConfig } from 'vitepress'
import { katex } from '@mdit/plugin-katex'
import { isStrictError, katexOptions } from './math'

export default defineConfig({
  title: 'Учебник по математике',
  description: 'Интерактивный учебник по математике с теорией, визуализациями и задачами',
  lang: 'ru-RU',

  markdown: {
    // Формулы: общий движок KaTeX, настройки и макросы — в ./math.ts
    config: (md) => {
      md.use(katex, {
        ...katexOptions,
        delimiters: 'dollars',
        logger: (code: string) => (isStrictError(code) ? 'error' : 'ignore'),
      })
    },
  },

  // уроки ссылаются на ещё не написанные страницы («скоро»)
  ignoreDeadLinks: true,

  themeConfig: {
    nav: [
      // «Главная» не нужна: на неё ведёт название учебника слева
      { text: 'Линейная алгебра', link: '/chapters/linear-algebra/' },
      { text: 'Матанализ', link: '/chapters/calculus/' },
      { text: 'Вероятность', link: '/chapters/probability/' },
      { text: 'Статистика', link: '/chapters/statistics/' },
      { text: 'Практика', link: '/practice/' },
      { text: 'Обозначения', link: '/reference/notation' },
    ],

    sidebar: {
      '/chapters/linear-algebra/': [
        {
          text: 'Линейная алгебра',
          items: [
            { text: 'Обзор раздела', link: '/chapters/linear-algebra/' },
            { text: '0. Школьная база', link: '/chapters/linear-algebra/00-school-math' },
            { text: '1. Векторы как язык данных', link: '/chapters/linear-algebra/01-vectors' },
            { text: '2. Координаты, длина и расстояние', link: '/chapters/linear-algebra/02-coordinates-length-distance' },
            { text: '3. Сложение и вычитание', link: '/chapters/linear-algebra/03-vector-arithmetic' },
            { text: '4. Умножение на число', link: '/chapters/linear-algebra/04-vector-scaling' },
            { text: '5. Линейная комбинация', link: '/chapters/linear-algebra/05-linear-combination' },
            { text: '6. Базис и координаты', link: '/chapters/linear-algebra/06-basis-vectors' },
            { text: '7. Нормировка вектора', link: '/chapters/linear-algebra/07-vector-normalization' },
            { text: '8. Угол и косинус', link: '/chapters/linear-algebra/08-angle-and-cosine' },
            { text: '9. Скалярное произведение', link: '/chapters/linear-algebra/09-dot-product' },
            { text: '10. Косинусное сходство', link: '/chapters/linear-algebra/10-cosine-similarity' },
            { text: '11. Нормы и метрики', link: '/chapters/linear-algebra/11-vector-norms' },
            { text: '12. Пространство, span и размерность', link: '/chapters/linear-algebra/12-span-dependence-dimension' },
            { text: '13. Введение в матрицы', link: '/chapters/linear-algebra/13-matrices' },
            { text: '14. Умножение матриц', link: '/chapters/linear-algebra/14-matrix-multiplication' },
            { text: '15. Определитель', link: '/chapters/linear-algebra/15-determinant' },
            { text: '16. Системы уравнений и метод Гаусса', link: '/chapters/linear-algebra/16-linear-systems' },
            { text: '17. Обратная матрица', link: '/chapters/linear-algebra/17-inverse-matrix' },
            { text: '18. Ранг, образ и ядро', link: '/chapters/linear-algebra/18-rank-kernel-image' },
            { text: '19. Проекции и наименьшие квадраты', link: '/chapters/linear-algebra/19-least-squares' },
            { text: '20. Собственные векторы', link: '/chapters/linear-algebra/20-eigenvectors' },
            { text: '21. SVD и PCA', link: '/chapters/linear-algebra/21-svd-pca' },
          ],
        },
      ],
      '/chapters/calculus/': [
        {
          text: 'Математический анализ',
          items: [
            { text: 'Обзор раздела', link: '/chapters/calculus/' },
            { text: '1. Скорость изменения и производная', link: '/chapters/calculus/01-derivative' },
            { text: '2. Правила дифференцирования', link: '/chapters/calculus/02-derivative-rules' },
            { text: '3. Цепное правило', link: '/chapters/calculus/03-chain-rule' },
            { text: '4. Экстремумы', link: '/chapters/calculus/04-extrema' },
            { text: '5. Частные производные и градиент', link: '/chapters/calculus/05-gradient' },
            { text: '6. Градиентный спуск', link: '/chapters/calculus/06-gradient-descent' },
            { text: '7. Как учатся модели', link: '/chapters/calculus/07-training-models' },
          ],
        },
      ],
      '/chapters/probability/': [
        {
          text: 'Теория вероятностей',
          items: [
            { text: 'Обзор раздела', link: '/chapters/probability/' },
            { text: '1. Вероятность и события', link: '/chapters/probability/01-events' },
            { text: '2. Условная вероятность', link: '/chapters/probability/02-conditional-probability' },
            { text: '3. Формула Байеса', link: '/chapters/probability/03-bayes' },
            { text: '4. Случайные величины и распределения', link: '/chapters/probability/04-distributions' },
            { text: '5. Ожидание и дисперсия', link: '/chapters/probability/05-expectation-variance' },
            { text: '6. Нормальное распределение', link: '/chapters/probability/06-normal-distribution' },
          ],
        },
      ],
      '/chapters/statistics/': [
        {
          text: 'Статистика',
          items: [
            { text: 'Обзор раздела', link: '/chapters/statistics/' },
          ],
        },
      ],
      // Страницы /practice/ используют layout: page — навигация там своя
      // (каталог задач + тулбар плейграунда), сайдбар не рендерится.
    },

    docFooter: {
      prev: 'Предыдущий урок',
      next: 'Следующий урок',
    },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Поиск', buttonAriaLabel: 'Поиск' },
          modal: {
            displayDetails: 'Подробнее',
            resetButtonTitle: 'Очистить',
            backButtonTitle: 'Закрыть поиск',
            noResultsText: 'Ничего не нашлось по запросу',
            footer: {
              selectText: 'выбрать',
              navigateText: 'перейти',
              closeText: 'закрыть',
            },
          },
        },
      },
    },

    // Подписи интерфейса темы по-русски
    outline: { label: 'На этой странице' },
    returnToTopLabel: 'Наверх',
    sidebarMenuLabel: 'Меню',
    darkModeSwitchLabel: 'Тема',
    lightModeSwitchTitle: 'Светлая тема',
    darkModeSwitchTitle: 'Тёмная тема',
    skipToContentLabel: 'К содержанию',

    editLink: {
      pattern: 'https://github.com/raidenmiro/math_book/edit/master/docs/:path',
      text: 'Редактировать на GitHub',
    },

    footer: {
      message: 'Интерактивный учебник по математике',
    },
  },
})
