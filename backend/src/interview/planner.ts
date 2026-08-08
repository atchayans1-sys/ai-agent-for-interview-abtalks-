import { AIProvider } from '../ai/provider';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';
import { InterviewPlan } from '../types/interview';

export class InterviewPlanner {
  constructor(private ai: AIProvider) {}

  async createPlan(candidate: Candidate, curriculum: Curriculum): Promise<InterviewPlan> {
    return this.ai.planInterview(candidate, curriculum);
  }
}