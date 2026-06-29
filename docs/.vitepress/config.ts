import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Учебник по математике',
  description: 'Интерактивный учебник по математике с теорией, визуализациями и задачами',
  lang: 'ru-RU',

  markdown: {
    math: true,
  },

  themeConfig: {
    nav: [
      { text: 'Главная', link: '/' },
      { text: 'Линейная алгебра', link: '/chapters/linear-algebra/' },
      { text: 'Матанализ', link: '/chapters/calculus/' },
      { text: 'Вероятность', link: '/chapters/probability/' },
      { text: 'Статистика', link: '/chapters/statistics/' },
    ],

    sidebar: {
      '/chapters/linear-algebra/': [
        {
          text: 'Линейная алгебра',
          items: [
            { text: 'Обзор раздела', link: '/chapters/linear-algebra/' },
            { text: '0. Основы тригонометрии', link: '/chapters/linear-algebra/00-trigonometry-for-vectors' },
            { text: '1. Векторы', link: '/chapters/linear-algebra/01-vectors' },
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
