import { Question } from '../types/interview';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';
import { AnswerEvaluation } from '../types/interview';
import { Feedback } from '../types/interview';
import { InterviewPlan } from '../types/interview';
import { TopicPerformance } from '../types/interview';

export interface AIProvider {
  planInterview(candidate: Candidate, curriculum: Curriculum): Promise<InterviewPlan>;
  generateQuestion(
    candidate: Candidate,
    curriculum: Curriculum,
    state: {
      currentDifficulty: string;
      coveredTopics: string[];
      weakTopics: string[];
      strongTopics: string[];
      questionNumber: number;
      maxQuestions: number;
      previousQuestions: Question[];
      interviewPlan: InterviewPlan;
      topicPerformance: TopicPerformance[];
    }
  ): Promise<Question>;
  evaluateAnswer(
    question: Question,
    answer: string,
    candidate: Candidate,
    curriculumContext: string
  ): Promise<AnswerEvaluation>;
  generateFeedback(
    candidate: Candidate,
    state: {
      questionsAsked: Question[];
      answers: string[];
      evaluations: AnswerEvaluation[];
      topicPerformance: TopicPerformance[];
    }
  ): Promise<Feedback>;
  repairOutput<T>(output: string, schema: any): Promise<T>;
}