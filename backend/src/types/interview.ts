export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  topic: string;
  subtopic: string;
  difficulty: DifficultyLevel;
  conceptsTested: string[];
  expectedConcepts: string[];
  evaluationCriteria: string[];
}

export type QuestionType = 
  | 'conceptual'
  | 'practical'
  | 'debugging'
  | 'scenario-based'
  | 'problem-solving'
  | 'architecture-design'
  | 'comparison'
  | 'reasoning'
  | 'targeted-followup';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

export interface AnswerEvaluation {
  score: number;
  correctness: number;
  technicalDepth: number;
  reasoning: number;
  relevance: number;
  communication: number;
  coveredConcepts: string[];
  missingConcepts: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface TopicPerformance {
  topic: string;
  score: number;
  questionsAsked: number;
  correctAnswers: number;
  strengths: string[];
  weaknesses: string[];
  evidence: string[];
}

export interface InterviewState {
  sessionId: string;
  candidate: Candidate;
  currentQuestion: Question | null;
  questionsAsked: Question[];
  answers: string[];
  evaluations: AnswerEvaluation[];
  topicPerformance: Map<string, TopicPerformance>;
  coveredTopics: string[];
  weakTopics: string[];
  strongTopics: string[];
  currentDifficulty: DifficultyLevel;
  questionNumber: number;
  maxQuestions: number;
  status: InterviewStatus;
  interviewPlan: InterviewPlan;
}

export type InterviewStatus = 'initialized' | 'in_progress' | 'completed' | 'error';

export interface InterviewPlan {
  focusAreas: string[];
  difficultyProgression: DifficultyLevel[];
  questionTypes: QuestionType[];
  estimatedQuestions: number;
}

export interface Feedback {
  overallScore: number;
  categoryScores: CategoryScores;
  topicPerformance: TopicPerformance[];
  strongAreas: string[];
  weakAreas: string[];
  knowledgeGaps: string[];
  recommendedCurriculumTopics: string[];
  personalizedRecommendations: string[];
  interviewSummary: string;
  readinessSignal: ReadinessSignal;
}

export interface CategoryScores {
  technicalKnowledge: number;
  problemSolving: number;
  practicalApplication: number;
  communication: number;
}

export type ReadinessSignal = 'Strong' | 'Good' | 'Developing' | 'Needs Improvement';