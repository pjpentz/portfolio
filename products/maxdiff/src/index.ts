// The MaxDiff survey tool Patrick built for SimplePractice's analytics work:
// its two screens, and the real content its exports hold.
import '@portfolio/demo-engine/look.css';
import './colors.css';
import './survey.css';

export { QuestionScreen, SurveyPage, WelcomeScreen, type QuestionScreenProps, type WelcomeScreenProps } from './Survey.tsx';
export { ClockIcon, StarIcon, XIcon } from './icons.tsx';
export { answers, exportLog, metrics, results, shown, type Answer, type Metric, type Result } from './sample.ts';
