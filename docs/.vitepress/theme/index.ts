import DefaultTheme from 'vitepress/theme'
import { defineAsyncComponent } from 'vue'
import 'katex/dist/katex.min.css'
import './custom.css'
import './graphs.css'
import './interactive/interactive.css'
import Insight from './components/Insight.vue'
import FunctionPlot from './components/FunctionPlot.vue'
import Quiz from './components/Quiz.vue'
import UnitCircle from './components/UnitCircle.vue'
import RadianDemo from './components/RadianDemo.vue'
import AngleIllustration from './components/AngleIllustration.vue'
import TrigWaveExplorer from './components/TrigWaveExplorer.vue'
import VectorPlayground from './components/VectorPlayground.vue'
import VectorArithmetic from './components/VectorArithmetic.vue'
import VectorScaling from './components/VectorScaling.vue'
import DotProductExplorer from './components/DotProductExplorer.vue'
import MathTip from './components/MathTip.vue'
import NotationTable from './components/NotationTable.vue'
import VectorTour from './components/VectorTour.vue'
import Vector3D from './components/Vector3D.vue'
import NormExplorer from './components/NormExplorer.vue'
import UnitVectorExplorer from './components/UnitVectorExplorer.vue'
import BasisDecomposition from './components/BasisDecomposition.vue'
import Basis3D from './components/Basis3D.vue'
import SolveTask from './components/SolveTask.vue'
import MatrixTransformer from './components/MatrixTransformer.vue'
import TransposeDemo from './components/TransposeDemo.vue'
import MatrixScale from './components/MatrixScale.vue'
import MatMulStepper from './components/MatMulStepper.vue'
import MatrixCompose from './components/MatrixCompose.vue'
import DeterminantExplorer from './components/DeterminantExplorer.vue'
import Lab from './features/labs/Lab.vue'
import LabStep from './features/labs/LabStep.vue'
import GaussStepper from './components/GaussStepper.vue'
import SystemLines from './components/SystemLines.vue'
import InverseExplorer from './components/InverseExplorer.vue'
import KernelExplorer from './components/KernelExplorer.vue'
import ProjectionExplorer from './components/ProjectionExplorer.vue'
import LeastSquaresFit from './components/LeastSquaresFit.vue'
import EigenExplorer from './components/EigenExplorer.vue'
import PowerSteps from './components/PowerSteps.vue'
import SvdSteps from './components/SvdSteps.vue'
import PcaExplorer from './components/PcaExplorer.vue'
import SecantTangent from './components/SecantTangent.vue'
import SlopeTracer from './components/SlopeTracer.vue'
import ChainNudge from './components/ChainNudge.vue'
import LossMinimum from './components/LossMinimum.vue'
import GradientMap from './components/GradientMap.vue'
import Descent1D from './components/Descent1D.vue'
import Descent2D from './components/Descent2D.vue'
import RegressionDescent from './components/RegressionDescent.vue'
import FrequencyRun from './components/FrequencyRun.vue'
import ConditionalSquare from './components/ConditionalSquare.vue'
import BayesGrid from './components/BayesGrid.vue'
import DistributionBars from './components/DistributionBars.vue'
import ExpectationBalance from './components/ExpectationBalance.vue'
import DensityArea from './components/DensityArea.vue'

const PythonExercisePage = defineAsyncComponent(
  () => import('./features/python-exercises/components/PythonExercisePage.vue'),
)
// Ячейка Python тянет клиент worker, поэтому грузится отдельно.
const LabCode = defineAsyncComponent(() => import('./features/labs/LabCode.vue'))
const PracticeCatalog = defineAsyncComponent(
  () => import('./features/python-exercises/components/PracticeCatalog.vue'),
)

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
    app.component('VectorPlayground', VectorPlayground)
    app.component('VectorArithmetic', VectorArithmetic)
    app.component('VectorScaling', VectorScaling)
    app.component('DotProductExplorer', DotProductExplorer)
    app.component('MathTip', MathTip)
    app.component('NotationTable', NotationTable)
    app.component('VectorTour', VectorTour)
    app.component('Vector3D', Vector3D)
    app.component('NormExplorer', NormExplorer)
    app.component('UnitVectorExplorer', UnitVectorExplorer)
    app.component('BasisDecomposition', BasisDecomposition)
    app.component('Basis3D', Basis3D)
    app.component('SolveTask', SolveTask)
    app.component('MatrixTransformer', MatrixTransformer)
    app.component('TransposeDemo', TransposeDemo)
    app.component('MatrixScale', MatrixScale)
    app.component('MatMulStepper', MatMulStepper)
    app.component('MatrixCompose', MatrixCompose)
    app.component('DeterminantExplorer', DeterminantExplorer)
    app.component('Lab', Lab)
    app.component('LabStep', LabStep)
    app.component('LabCode', LabCode)
    app.component('GaussStepper', GaussStepper)
    app.component('SystemLines', SystemLines)
    app.component('InverseExplorer', InverseExplorer)
    app.component('KernelExplorer', KernelExplorer)
    app.component('ProjectionExplorer', ProjectionExplorer)
    app.component('LeastSquaresFit', LeastSquaresFit)
    app.component('EigenExplorer', EigenExplorer)
    app.component('PowerSteps', PowerSteps)
    app.component('SvdSteps', SvdSteps)
    app.component('PcaExplorer', PcaExplorer)
    app.component('SecantTangent', SecantTangent)
    app.component('SlopeTracer', SlopeTracer)
    app.component('ChainNudge', ChainNudge)
    app.component('LossMinimum', LossMinimum)
    app.component('GradientMap', GradientMap)
    app.component('Descent1D', Descent1D)
    app.component('Descent2D', Descent2D)
    app.component('RegressionDescent', RegressionDescent)
    app.component('FrequencyRun', FrequencyRun)
    app.component('ConditionalSquare', ConditionalSquare)
    app.component('BayesGrid', BayesGrid)
    app.component('DistributionBars', DistributionBars)
    app.component('ExpectationBalance', ExpectationBalance)
    app.component('DensityArea', DensityArea)
    app.component('PythonExercisePage', PythonExercisePage)
    app.component('PracticeCatalog', PracticeCatalog)
  },
}
