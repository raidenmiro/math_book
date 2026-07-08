import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Учебник по математике',
  description: 'Интерактивный учебник по математике с теорией, визуализациями и задачами',
  lang: 'ru-RU',

  markdown: {
    math: true,
  },

  // уроки ссылаются на ещё не написанные страницы («скоро»)
  ignoreDeadLinks: true,

  themeConfig: {
    nav: [
      { text: 'Главная', link: '/' },
      { text: 'Линейная алгебра', link: '/chapters/linear-algebra/' },
      { text: 'Матанализ', link: '/chapters/calculus/' },
      { text: 'Вероятность', link: '/chapters/probability/' },
      { text: 'Статистика', link: '/chapters/statistics/' },
      { text: 'Обозначения', link: '/reference/notation' },
    ],

    sidebar: {
      '/chapters/linear-algebra/': [
        {
          text: 'Линейная алгебра',
          items: [
            { text: 'Обзор раздела', link: '/chapters/linear-algebra/' },
            { text: '0. Основы тригонометрии', link: '/chapters/linear-algebra/00-trigonometry-for-vectors' },
            { text: '1. Что такое вектор', link: '/chapters/linear-algebra/01-vectors' },
            { text: '2. Сложение и вычитание', link: '/chapters/linear-algebra/02-vector-arithmetic' },
            { text: '3. Умножение на число', link: '/chapters/linear-algebra/03-vector-scaling' },
            { text: '4. Базис и нормированные векторы', link: '/chapters/linear-algebra/04-basis-vectors' },
            { text: '5. Скалярное произведение', link: '/chapters/linear-algebra/05-dot-product' },
            { text: '6. Косинусное сходство', link: '/chapters/linear-algebra/06-cosine-similarity' },
          ],
        },
      ],
      '/chapters/calculus/': [
        {
          text: 'Математический анализ',
          items: [
            { text: 'Обзор раздела', link: '/chapters/calculus/' },
          ],
        },
      ],
      '/chapters/probability/': [
        {
          text: 'Теория вероятностей',
          items: [
            { text: 'Обзор раздела', link: '/chapters/probability/' },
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
    },

    docFooter: {
      prev: 'Предыдущий урок',
      next: 'Следующий урок',
    },

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://github.com/your-repo/math-book/edit/main/docs/:path',
      text: 'Редактировать на GitHub',
    },

    footer: {
      message: 'Интерактивный учебник по математике',
    },
  },
})
