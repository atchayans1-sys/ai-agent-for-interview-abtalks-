import { AIProvider } from '../ai/provider';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';
import { Question, TopicPerformance, InterviewPlan, DifficultyLevel } from '../types/interview';

export class QuestionGenerator {
  constructor(private ai: AIProvider) {}

  async generate(
    candidate: Candidate,
    curriculum: Curriculum,
    state: {
      currentDifficulty: DifficultyLevel;
      coveredTopics: string[];
      weakTopics: string[];
      strongTopics: string[];
      questionNumber: number;
      maxQuestions: number;
      previousQuestions: Question[];
      interviewPlan: InterviewPlan;
      topicPerformance: TopicPerformance[];
    }
  ): Promise<Question> {
    return this.ai.generateQuestion(candidate, curriculum, state);
  }
}