export interface Candidate {
  id: string;
  name: string;
  role: string;
  experience: number;
  education: string;
}

export interface CandidateDetail {
  member: {
    id: string;
    name: string;
    jobRole: string;
    yearsExperience: number;
    education: string;
    status: string;
  };
  missions: Mission[];
  signals: {
    commitDays: number;
    missionsCompleted: number;
    missionsFirstTry: number;
  };
}

export interface Mission {
  day: number;
  title: string;
  passed: boolean;
  attempts: number;
  skipped?: boolean;
}

export interface Question {
  id: string;
  text: string;
  type: string;
  topic: string;
  subtopic: string;
  difficulty: string;
  conceptsTested: string[];
  expectedConcepts: string[];
  evaluationCriteria: string[];
}

export interface Evaluation {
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

export interface Feedback {
  overallScore: number;
  categoryScores: {
    technicalKnowledge: number;
    problemSolving: number;
    practicalApplication: number;
    communication: number;
  };
  topicPerformance: TopicPerformance[];
  strongAreas: string[];
  weakAreas: string[];
  knowledgeGaps: string[];
  recommendedCurriculumTopics: string[];
  personalizedRecommendations: string[];
  interviewSummary: string;
  readinessSignal: 'Strong' | 'Good' | 'Developing' | 'Needs Improvement';
}

export interface InterviewState {
  sessionId: string;
  candidate: CandidateDetail | null;
  currentQuestion: Question | null;
  questionNumber: number;
  maxQuestions: number;
  answers: string[];
  evaluations: Evaluation[];
  topicPerformance: TopicPerformance[];
  status: 'idle' | 'loading' | 'answering' | 'evaluating' | 'completed' | 'error';
  feedback: Feedback | null;
  error: string | null;
}