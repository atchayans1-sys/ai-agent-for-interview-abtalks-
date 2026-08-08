import { v4 as uuidv4 } from 'uuid';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';
import { Question, AnswerEvaluation, Feedback, InterviewState, DifficultyLevel } from '../types/interview';
import { AIProvider } from '../ai/provider';
import { InterviewPlanner } from './planner';
import { QuestionGenerator } from './question-generator';
import { AnswerEvaluator } from './evaluator';
import { AdaptiveController } from './adaptive-controller';
import { FeedbackGenerator } from './feedback-generator';
import { 
  createInterviewState, 
  getInterviewState, 
  addQuestion, 
  addAnswer, 
  updateDifficulty,
  updateWeakStrongTopics,
  completeInterview
} from './state';

export class InterviewService {
  private planner: InterviewPlanner;
  private questionGenerator: QuestionGenerator;
  private evaluator: AnswerEvaluator;
  private adaptiveController: AdaptiveController;
  private feedbackGenerator: FeedbackGenerator;

  constructor(private ai: AIProvider) {
    this.planner = new InterviewPlanner(ai);
    this.questionGenerator = new QuestionGenerator(ai);
    this.evaluator = new AnswerEvaluator(ai);
    this.adaptiveController = new AdaptiveController();
    this.feedbackGenerator = new FeedbackGenerator(ai);
  }

  async startInterview(candidate: Candidate, curriculum: Curriculum): Promise<{ sessionId: string; reply: string }> {
    const sessionId = uuidv4();
    
    // Create interview plan
    const interviewPlan = await this.planner.createPlan(candidate, curriculum);
    
    // Initialize state
    const state = createInterviewState(sessionId, candidate, interviewPlan);
    
    // Generate first question
    const question = await this.generateNextQuestion(state, curriculum);
    addQuestion(state, question);
    
    return {
      sessionId,
      reply: `Welcome ${candidate.member.name}! Let's begin your technical interview for ${candidate.member.jobRole}.\n\n**Question 1:** ${question.text}`
    };
  }

  async processAnswer(sessionId: string, answer: string, curriculum: Curriculum): Promise<{ reply: string; done: boolean; feedback?: Feedback }> {
    const state = getInterviewState(sessionId);
    if (!state) {
      throw new Error('Invalid session ID');
    }

    if (state.status === 'completed') {
      throw new Error('Interview already completed');
    }

    const currentQuestion = state.currentQuestion;
    if (!currentQuestion) {
      throw new Error('No active question');
    }

    // Evaluate answer
    const evaluation = await this.evaluator.evaluate(currentQuestion, answer, state.candidate, curriculum);
    
    // Add answer and evaluation to state
    addAnswer(state, answer, evaluation);
    
    // Update weak/strong topics
    updateWeakStrongTopics(state);
    
    // Get adaptive decision
    const decision = this.adaptiveController.decideNextAction({
      currentQuestion,
      evaluations: state.evaluations,
      topicPerformance: Array.from(state.topicPerformance.values()),
      coveredTopics: state.coveredTopics,
      weakTopics: state.weakTopics,
      strongTopics: state.strongTopics,
      currentDifficulty: state.currentDifficulty,
      questionNumber: state.questionNumber,
      maxQuestions: state.maxQuestions,
      interviewPlan: state.interviewPlan
    });

    // Apply difficulty change
    if (decision.nextDifficulty !== state.currentDifficulty) {
      updateDifficulty(state, decision.nextDifficulty);
    }

    // Check if interview should finish
    if (decision.action === 'finish' || state.questionNumber >= state.maxQuestions) {
      completeInterview(state);
      const feedback = await this.feedbackGenerator.generate(state.candidate, {
        questionsAsked: state.questionsAsked,
        answers: state.answers,
        evaluations: state.evaluations,
        topicPerformance: Array.from(state.topicPerformance.values())
      });
      
      return {
        reply: `Thank you for completing the interview! Your final score is ${feedback.overallScore}/100.`,
        done: true,
        feedback
      };
    }

    // Generate next question
    const nextQuestion = await this.generateNextQuestion(state, curriculum, decision);
    addQuestion(state, nextQuestion);

    // Format reply with adaptive context
    let reply = `**Question ${state.questionNumber}:** ${nextQuestion.text}`;
    
    if (decision.action === 'followup') {
      reply = `I'd like to explore that topic further.\n\n${reply}`;
    } else if (decision.action === 'increase_difficulty') {
      reply = `Great answer! Let's try something more challenging.\n\n${reply}`;
    } else if (decision.action === 'decrease_difficulty') {
      reply = `Let's try a different approach.\n\n${reply}`;
    } else if (decision.action === 'change_topic') {
      reply = `Let's move to a different topic.\n\n${reply}`;
    }

    return { reply, done: false };
  }

  private async generateNextQuestion(
    state: InterviewState,
    curriculum: Curriculum,
    decision?: ReturnType<AdaptiveController['decideNextAction']>
  ): Promise<Question> {
    // Convert Map to Array for question generator
    const topicPerformanceArray = Array.from(state.topicPerformance.values());
    
    const question = await this.questionGenerator.generate(
      state.candidate,
      curriculum,
      {
        currentDifficulty: state.currentDifficulty,
        coveredTopics: state.coveredTopics,
        weakTopics: state.weakTopics,
        strongTopics: state.strongTopics,
        questionNumber: state.questionNumber + 1,
        maxQuestions: state.maxQuestions,
        previousQuestions: state.questionsAsked,
        interviewPlan: state.interviewPlan,
        topicPerformance: topicPerformanceArray
      }
    );

    // Apply adaptive decision if provided
    if (decision?.targetTopic) {
      // The question generator should ideally respect this, but we can note it
      console.log(`[Adaptive] Targeting topic: ${decision.targetTopic}`);
    }

    return question;
  }

  getState(sessionId: string): InterviewState | undefined {
    return getInterviewState(sessionId);
  }
}