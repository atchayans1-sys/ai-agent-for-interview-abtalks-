import { describe, it, expect, beforeEach, vi } from 'vitest';
import { loadCandidates, loadCurriculum, getCandidateById, getCandidateNames } from '../src/data/loader';
import { createAIProvider } from '../src/ai';
import { MockAIProvider } from '../src/ai/mock-provider';
import { InterviewService } from '../src/interview/service';
import { AdaptiveController } from '../src/interview/adaptive-controller';
import { Candidate, Curriculum, Question, AnswerEvaluation, TopicPerformance, InterviewPlan, DifficultyLevel } from '../src/types';

// Mock data for testing
const mockCandidate: Candidate = {
  member: {
    id: 'CAND-001',
    name: 'Test Candidate',
    jobRole: 'Software Engineer',
    yearsExperience: 5,
    education: 'BS Computer Science',
    status: 'COMPLETED'
  },
  missions: [
    { day: 7, title: 'Embeddings Explained', passed: true, attempts: 1 },
    { day: 8, title: 'Vector Databases Overview', passed: true, attempts: 2 },
    { day: 10, title: 'Retrieval & Matching Engine', passed: false, attempts: 4 },
    { day: 12, title: 'Prompt Engineering Fundamentals', passed: true, attempts: 1 }
  ],
  signals: { commitDays: 20, missionsCompleted: 25, missionsFirstTry: 15 }
};

const mockCurriculum: Curriculum = {
  cohort: 'Test Cohort',
  modules: [
    { n: 1, title: 'Module 1', days: [1, 2] },
    { n: 2, title: 'Module 2', days: [3, 4] }
  ],
  days: [
    { day: 1, title: 'Day 1', type: 'SETUP', tools: ['Tool 1'], objectives: ['Objective 1'] },
    { day: 2, title: 'Day 2', type: 'BUILD', tools: ['Tool 2'], objectives: ['Objective 2'] }
  ]
};

describe('Data Loader', () => {
  it('should load candidates', () => {
    const data = loadCandidates();
    expect(data).toBeDefined();
    expect(data.candidates).toBeInstanceOf(Array);
    expect(data.candidates.length).toBeGreaterThan(0);
  });

  it('should load curriculum', () => {
    const data = loadCurriculum();
    expect(data).toBeDefined();
    expect(data.modules).toBeInstanceOf(Array);
    expect(data.days).toBeInstanceOf(Array);
  });

  it('should find candidate by ID', () => {
    const data = loadCandidates();
    const candidate = getCandidateById(data, 'CAND-001');
    expect(candidate).toBeDefined();
    expect(candidate?.member.id).toBe('CAND-001');
  });

  it('should return undefined for non-existent candidate', () => {
    const data = loadCandidates();
    const candidate = getCandidateById(data, 'NONEXISTENT');
    expect(candidate).toBeUndefined();
  });

  it('should get candidate names', () => {
    const data = loadCandidates();
    const names = getCandidateNames(data);
    expect(names).toBeInstanceOf(Array);
    expect(names.length).toBe(data.candidates.length);
    expect(names[0]).toHaveProperty('id');
    expect(names[0]).toHaveProperty('name');
    expect(names[0]).toHaveProperty('role');
  });
});

describe('MockAIProvider', () => {
  let provider: MockAIProvider;

  beforeEach(() => {
    provider = new MockAIProvider();
  });

  it('should create interview plan', async () => {
    const plan = await provider.planInterview(mockCandidate, mockCurriculum);
    expect(plan).toBeDefined();
    expect(plan.focusAreas).toBeInstanceOf(Array);
    expect(plan.difficultyProgression).toBeInstanceOf(Array);
    expect(plan.questionTypes).toBeInstanceOf(Array);
    expect(plan.estimatedQuestions).toBeGreaterThan(0);
  });

  it('should generate questions', async () => {
    const plan = await provider.planInterview(mockCandidate, mockCurriculum);
    const question = await provider.generateQuestion(mockCandidate, mockCurriculum, {
      currentDifficulty: 'medium',
      coveredTopics: [],
      weakTopics: [],
      strongTopics: [],
      questionNumber: 1,
      maxQuestions: 8,
      previousQuestions: [],
      interviewPlan: plan,
      topicPerformance: []
    });
    expect(question).toBeDefined();
    expect(question.id).toBeDefined();
    expect(question.text).toBeDefined();
    expect(question.topic).toBeDefined();
    expect(question.difficulty).toBeDefined();
  });

  it('should evaluate answers', async () => {
    const question: Question = {
      id: 'q1',
      text: 'Test question',
      type: 'conceptual',
      topic: 'SQL',
      subtopic: 'Joins',
      difficulty: 'medium',
      conceptsTested: ['JOIN'],
      expectedConcepts: ['INNER JOIN', 'LEFT JOIN'],
      evaluationCriteria: ['Correct syntax']
    };

    const evaluation = await provider.evaluateAnswer(question, 'INNER JOIN returns matching rows only', mockCandidate, 'context');
    expect(evaluation).toBeDefined();
    expect(evaluation.score).toBeGreaterThanOrEqual(0);
    expect(evaluation.score).toBeLessThanOrEqual(100);
    expect(evaluation.coveredConcepts).toBeInstanceOf(Array);
    expect(evaluation.missingConcepts).toBeInstanceOf(Array);
  });

  it('should generate feedback', async () => {
    const feedback = await provider.generateFeedback(mockCandidate, {
      questionsAsked: [],
      answers: [],
      evaluations: [],
      topicPerformance: []
    });
    expect(feedback).toBeDefined();
    expect(feedback.overallScore).toBeGreaterThanOrEqual(0);
    expect(feedback.overallScore).toBeLessThanOrEqual(100);
    expect(feedback.readinessSignal).toBeDefined();
  });
});

describe('AdaptiveController', () => {
  let controller: AdaptiveController;

  beforeEach(() => {
    controller = new AdaptiveController();
  });

  it('should continue on first question', () => {
    const decision = controller.decideNextAction({
      currentQuestion: null,
      evaluations: [],
      topicPerformance: [],
      coveredTopics: [],
      weakTopics: [],
      strongTopics: [],
      currentDifficulty: 'medium',
      questionNumber: 1,
      maxQuestions: 8,
      interviewPlan: {
        focusAreas: [],
        difficultyProgression: ['medium'],
        questionTypes: ['conceptual'],
        estimatedQuestions: 8
      }
    });

    expect(decision.action).toBe('continue');
  });

  it('should finish when max questions reached', () => {
    const decision = controller.decideNextAction({
      currentQuestion: null,
      evaluations: [{ score: 80 } as AnswerEvaluation],
      topicPerformance: [],
      coveredTopics: [],
      weakTopics: [],
      strongTopics: [],
      currentDifficulty: 'medium',
      questionNumber: 8,
      maxQuestions: 8,
      interviewPlan: {
        focusAreas: [],
        difficultyProgression: ['medium'],
        questionTypes: ['conceptual'],
        estimatedQuestions: 8
      }
    });

    expect(decision.action).toBe('finish');
  });

  it('should follow up on weak topics with low score', () => {
    const decision = controller.decideNextAction({
      currentQuestion: { topic: 'SQL' } as Question,
      evaluations: [{ score: 40 } as AnswerEvaluation],
      topicPerformance: [{ topic: 'SQL', score: 40, questionsAsked: 1, correctAnswers: 0, strengths: [], weaknesses: [], evidence: [] }],
      coveredTopics: ['SQL'],
      weakTopics: ['SQL'],
      strongTopics: [],
      currentDifficulty: 'medium',
      questionNumber: 2,
      maxQuestions: 8,
      interviewPlan: {
        focusAreas: [],
        difficultyProgression: ['medium'],
        questionTypes: ['conceptual'],
        estimatedQuestions: 8
      }
    });

    expect(decision.action).toBe('followup');
    expect(decision.targetTopic).toBe('SQL');
  });

  it('should increase difficulty on strong performance', () => {
    const decision = controller.decideNextAction({
      currentQuestion: { topic: 'SQL' } as Question,
      evaluations: [
        { score: 70 } as AnswerEvaluation,
        { score: 80 } as AnswerEvaluation,
        { score: 90 } as AnswerEvaluation
      ],
      topicPerformance: [],
      coveredTopics: [],
      weakTopics: [],
      strongTopics: [],
      currentDifficulty: 'medium',
      questionNumber: 4,
      maxQuestions: 8,
      interviewPlan: {
        focusAreas: [],
        difficultyProgression: ['medium', 'hard'],
        questionTypes: ['conceptual'],
        estimatedQuestions: 8
      }
    });

    expect(decision.action).toBe('increase_difficulty');
    expect(decision.nextDifficulty).toBe('hard');
  });

  it('should decrease difficulty on poor performance', () => {
    const decision = controller.decideNextAction({
      currentQuestion: { topic: 'SQL' } as Question,
      evaluations: [{ score: 30 } as AnswerEvaluation],
      topicPerformance: [],
      coveredTopics: [],
      weakTopics: [],
      strongTopics: [],
      currentDifficulty: 'hard',
      questionNumber: 2,
      maxQuestions: 8,
      interviewPlan: {
        focusAreas: [],
        difficultyProgression: ['medium', 'hard'],
        questionTypes: ['conceptual'],
        estimatedQuestions: 8
      }
    });

    expect(decision.action).toBe('decrease_difficulty');
    expect(decision.nextDifficulty).toBe('medium');
  });
});

describe('InterviewService', () => {
  let service: InterviewService;
  let mockProvider: MockAIProvider;

  beforeEach(() => {
    mockProvider = new MockAIProvider();
    service = new InterviewService(mockProvider);
  });

  it('should start interview and return session', async () => {
    const result = await service.startInterview(mockCandidate, mockCurriculum);
    expect(result.sessionId).toBeDefined();
    expect(result.reply).toContain('Welcome');
    expect(result.reply).toContain('Question 1');
  });

  it('should process answer and continue interview', async () => {
    const startResult = await service.startInterview(mockCandidate, mockCurriculum);
    const sessionId = startResult.sessionId;

    const result = await service.processAnswer(sessionId, 'This is a test answer with sufficient length to pass evaluation.', mockCurriculum);
    
    expect(result.reply).toBeDefined();
    expect(typeof result.done).toBe('boolean');
  });

  it('should complete interview after max questions', async () => {
    const startResult = await service.startInterview(mockCandidate, mockCurriculum);
    const sessionId = startResult.sessionId;

    // Answer enough questions to complete
    for (let i = 0; i < 8; i++) {
      const result = await service.processAnswer(sessionId, `Answer ${i + 1} with enough detail to be evaluated properly.`, mockCurriculum);
      if (result.done) {
        expect(result.feedback).toBeDefined();
        expect(result.feedback!.overallScore).toBeGreaterThanOrEqual(0);
        break;
      }
    }
  });

  it('should throw error for invalid session', async () => {
    await expect(service.processAnswer('invalid-session', 'answer', mockCurriculum))
      .rejects.toThrow('Invalid session ID');
  });
});