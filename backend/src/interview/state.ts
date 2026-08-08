import { InterviewState, Question, AnswerEvaluation, TopicPerformance, Candidate, DifficultyLevel, InterviewStatus, InterviewPlan } from '../types/interview';
import { v4 as uuidv4 } from 'uuid';

const sessions = new Map<string, InterviewState>();

export function createInterviewState(
  sessionId: string,
  candidate: Candidate,
  interviewPlan: InterviewPlan
): InterviewState {
  const state: InterviewState = {
    sessionId,
    candidate,
    currentQuestion: null,
    questionsAsked: [],
    answers: [],
    evaluations: [],
    topicPerformance: new Map(),
    coveredTopics: [],
    weakTopics: [],
    strongTopics: [],
    currentDifficulty: 'medium',
    questionNumber: 0,
    maxQuestions: interviewPlan.estimatedQuestions,
    status: 'initialized',
    interviewPlan
  };
  
  sessions.set(sessionId, state);
  return state;
}

export function getInterviewState(sessionId: string): InterviewState | undefined {
  return sessions.get(sessionId);
}

export function updateInterviewState(sessionId: string, updates: Partial<InterviewState>): InterviewState | undefined {
  const state = sessions.get(sessionId);
  if (!state) return undefined;
  
  const updated = { ...state, ...updates };
  sessions.set(sessionId, updated);
  return updated;
}

export function deleteInterviewState(sessionId: string): boolean {
  return sessions.delete(sessionId);
}

export function addQuestion(state: InterviewState, question: Question): InterviewState {
  const updated = {
    ...state,
    currentQuestion: question,
    questionsAsked: [...state.questionsAsked, question],
    questionNumber: state.questionNumber + 1,
    status: 'in_progress' as InterviewStatus
  };
  
  // Track covered topic
  if (!updated.coveredTopics.includes(question.topic)) {
    updated.coveredTopics = [...updated.coveredTopics, question.topic];
  }
  
  sessions.set(state.sessionId, updated);
  return updated;
}

export function addAnswer(
  state: InterviewState,
  answer: string,
  evaluation: AnswerEvaluation
): InterviewState {
  const updated = {
    ...state,
    answers: [...state.answers, answer],
    evaluations: [...state.evaluations, evaluation],
    currentQuestion: null
  };
  
  // Update topic performance
  if (state.currentQuestion) {
    updated.topicPerformance = updateTopicPerformance(
      state.topicPerformance,
      state.currentQuestion.topic,
      evaluation
    );
  }
  
  sessions.set(state.sessionId, updated);
  return updated;
}

function updateTopicPerformance(
  topicPerformance: Map<string, TopicPerformance>,
  topic: string,
  evaluation: AnswerEvaluation
): Map<string, TopicPerformance> {
  const existing = topicPerformance.get(topic) || {
    topic,
    score: 0,
    questionsAsked: 0,
    correctAnswers: 0,
    strengths: [],
    weaknesses: [],
    evidence: []
  };
  
  const newQuestionsAsked = existing.questionsAsked + 1;
  const newCorrectAnswers = evaluation.score >= 70 ? existing.correctAnswers + 1 : existing.correctAnswers;
  const newScore = Math.round((existing.score * existing.questionsAsked + evaluation.score) / newQuestionsAsked);
  
  const updated = {
    ...existing,
    score: newScore,
    questionsAsked: newQuestionsAsked,
    correctAnswers: newCorrectAnswers,
    strengths: [...new Set([...existing.strengths, ...evaluation.strengths])],
    weaknesses: [...new Set([...existing.weaknesses, ...evaluation.weaknesses])],
    evidence: [...existing.evidence, `Q${newQuestionsAsked}: ${evaluation.score}/100`]
  };
  
  const newMap = new Map(topicPerformance);
  newMap.set(topic, updated);
  return newMap;
}

export function updateDifficulty(
  state: InterviewState,
  newDifficulty: DifficultyLevel
): InterviewState {
  const updated = { ...state, currentDifficulty: newDifficulty };
  sessions.set(state.sessionId, updated);
  return updated;
}

export function updateWeakStrongTopics(state: InterviewState): InterviewState {
  const topicPerformance = Array.from(state.topicPerformance.values());
  
  const weakTopics = topicPerformance
    .filter(tp => tp.score < 60 && tp.questionsAsked >= 1)
    .map(tp => tp.topic);
  
  const strongTopics = topicPerformance
    .filter(tp => tp.score >= 80 && tp.questionsAsked >= 1)
    .map(tp => tp.topic);
  
  const updated = { ...state, weakTopics, strongTopics };
  sessions.set(state.sessionId, updated);
  return updated;
}

export function completeInterview(state: InterviewState): InterviewState {
  const updated = { ...state, status: 'completed' as InterviewStatus };
  sessions.set(state.sessionId, updated);
  return updated;
}

export function getAllSessions(): InterviewState[] {
  return Array.from(sessions.values());
}