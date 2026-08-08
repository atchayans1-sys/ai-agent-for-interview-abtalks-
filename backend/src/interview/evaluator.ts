import { AIProvider } from '../ai/provider';
import { Question, AnswerEvaluation } from '../types/interview';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';

export class AnswerEvaluator {
  constructor(private ai: AIProvider) {}

  async evaluate(
    question: Question,
    answer: string,
    candidate: Candidate,
    curriculum: Curriculum
  ): Promise<AnswerEvaluation> {
    // Get relevant curriculum context for this question
    const curriculumContext = this.getCurriculumContext(question, curriculum);
    return this.ai.evaluateAnswer(question, answer, candidate, curriculumContext);
  }

  private getCurriculumContext(question: Question, curriculum: Curriculum): string {
    const relevantDays = curriculum.days.filter(d => 
      d.title.toLowerCase().includes(question.topic.toLowerCase()) ||
      d.title.toLowerCase().includes(question.subtopic.toLowerCase()) ||
      question.conceptsTested.some(c => d.objectives.some(o => o.toLowerCase().includes(c.toLowerCase())))
    );

    if (relevantDays.length === 0) {
      return 'General technical knowledge expected.';
    }

    return relevantDays.map(d => 
      `Day ${d.day}: ${d.title} - Objectives: ${d.objectives.join('; ')}`
    ).join('\n');
  }
}