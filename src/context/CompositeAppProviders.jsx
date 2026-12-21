import React from 'react';
import { ThemeProvider } from './ThemeContext.jsx';
import { UserProvider } from './UserContext.jsx';
import { AuthProvider } from './AuthContext.jsx';
import { WorkspaceProvider } from './WorkspaceContext.jsx';
import { CurriculumProvider } from './CurriculumContext.jsx';
import { RoadmapProvider } from './RoadmapContext.jsx';
import { SummaryProvider } from './SummaryContext.jsx';
import { QuestionBankProvider } from './QuestionBankContext.jsx';
import { HomeworkProvider } from './HomeworkContext.jsx';
import { EvaluationProvider } from './EvaluationContext.jsx';
import { TrackedBookProvider } from './TrackedBookContext.jsx';
import { StudyPlanProvider } from './StudyPlanContext.jsx';
import { GoalProvider } from './GoalContext.jsx';
import { ScheduleProvider } from './ScheduleContext.jsx';
import { CoachingProvider } from './CoachingContext.jsx';
import { ScaleProvider } from './ScaleContext.jsx';
import { ReadingProvider } from './ReadingContext.jsx';
import { StudySessionProvider } from './StudySessionContext.jsx';

const providers = [
  ThemeProvider,
  UserProvider,
  AuthProvider,
  WorkspaceProvider,
  CurriculumProvider,
  RoadmapProvider,
  SummaryProvider,
  QuestionBankProvider,
  HomeworkProvider,
  EvaluationProvider,
  TrackedBookProvider,
  StudyPlanProvider,
  GoalProvider,
  ScheduleProvider,
  CoachingProvider,
  ScaleProvider,
  ReadingProvider,
  StudySessionProvider
];

/**
 * Composite App Providers
 * Flattens the deep context pyramid into a single ordered wrapper including centralized WorkspaceProvider.
 */
export default function CompositeAppProviders({ children }) {
  return providers.reduceRight((acc, Provider) => {
    return <Provider>{acc}</Provider>;
  }, children);
}
