import DefaultTheme from 'vitepress/theme'
import Insight from './components/Insight.vue'
import FunctionPlot from './components/FunctionPlot.vue'
import Quiz from './components/Quiz.vue'
import UnitCircle from './components/UnitCircle.vue'
import RadianDemo from './components/RadianDemo.vue'
import AngleIllustration from './components/AngleIllustration.vue'
import TrigWaveExplorer from './components/TrigWaveExplorer.vue'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }: { app: any }) {
    app.component('Insight', Insight)
    app.component('FunctionPlot', FunctionPlot)
    app.component('Quiz', Quiz)
    app.component('UnitCircle', UnitCircle)
    app.component('RadianDemo', RadianDemo)
    app.component('AngleIllustration', AngleIllustration)
    app.component('TrigWaveExplorer', TrigWaveExplorer)
  },
}
