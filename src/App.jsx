import { AnimatePresence, motion } from 'motion/react'
import { useRamble } from './context/RambleContext.jsx'
import Nav from './components/Nav.jsx'
import CaptureScreen from './screens/CaptureScreen.jsx'
import ProcessingScreen from './screens/ProcessingScreen.jsx'
import ReviewScreen from './screens/ReviewScreen.jsx'
import TaskListScreen from './screens/TaskListScreen.jsx'
import MemoHistoryScreen from './screens/MemoHistoryScreen.jsx'

const SCREENS = {
  capture: CaptureScreen,
  processing: ProcessingScreen,
  review: ReviewScreen,
  tasks: TaskListScreen,
  history: MemoHistoryScreen,
}

// Processing and Capture are focal, full-bleed flow screens — no nav chrome.
const NAVLESS = new Set(['processing'])

export default function App() {
  const { screen } = useRamble()
  const Screen = SCREENS[screen] ?? TaskListScreen
  const showNav = !NAVLESS.has(screen)

  return (
    <div className="relative min-h-[100dvh] sm:pl-[76px]">
      <AnimatePresence mode="wait">
        <motion.main
          key={screen}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <Screen />
        </motion.main>
      </AnimatePresence>

      {showNav && <Nav />}
    </div>
  )
}
