import { AIProvider } from '../ai/provider';
import { Candidate } from '../types/candidate';
import { Question, AnswerEvaluation, Feedback, TopicPerformance } from '../types/interview';

export class FeedbackGenerator {
  constructor(private ai: AIProvider) {}

  async generate(
    candidate: Candidate,
    state: {
      questionsAsked: Question[];
      answers: string[];
      evaluations: AnswerEvaluation[];
      topicPerformance: TopicPerformance[];
    }
  ): Promise<Feedback> {
    return this.ai.generateFeedback(candidate, state);
  }
}