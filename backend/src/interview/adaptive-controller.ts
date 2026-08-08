import { Question, AnswerEvaluation, TopicPerformance, DifficultyLevel, InterviewPlan } from '../types/interview';

export class AdaptiveController {
  decideNextAction(state: {
    currentQuestion: Question | null;
    evaluations: AnswerEvaluation[];
    topicPerformance: TopicPerformance[];
    coveredTopics: string[];
    weakTopics: string[];
    strongTopics: string[];
    currentDifficulty: DifficultyLevel;
    questionNumber: number;
    maxQuestions: number;
    interviewPlan: InterviewPlan;
  }): {
    action: 'continue' | 'followup' | 'change_topic' | 'increase_difficulty' | 'decrease_difficulty' | 'finish';
    nextDifficulty: DifficultyLevel;
    reasoning: string;
    targetTopic?: string;
  } {
    const { evaluations, topicPerformance, currentDifficulty, questionNumber, maxQuestions, weakTopics, strongTopics } = state;
    
    // Check if interview should end
    if (questionNumber >= maxQuestions) {
      return { action: 'finish', nextDifficulty: currentDifficulty, reasoning: 'Maximum questions reached' };
    }

    // If no evaluations yet, continue with plan
    if (evaluations.length === 0) {
      return { action: 'continue', nextDifficulty: currentDifficulty, reasoning: 'Starting interview' };
    }

    const lastEval = evaluations[evaluations.length - 1];
    const avgScore = evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length;
    const recentTrend = this.getRecentTrend(evaluations);

    // Priority 1: Weak topics need follow-up
    if (weakTopics.length > 0 && lastEval.score < 70) {
      return {
        action: 'followup',
        nextDifficulty: currentDifficulty,
        reasoning: `Candidate struggling with ${weakTopics[0]}, need targeted follow-up`,
        targetTopic: weakTopics[0]
      };
    }

    // Priority 2: Strong performance - increase difficulty
    if (lastEval.score >= 85 && recentTrend === 'improving' && currentDifficulty !== 'expert') {
      const nextDifficulty = this.increaseDifficulty(currentDifficulty);
      return {
        action: 'increase_difficulty',
        nextDifficulty,
        reasoning: `Strong performance (${lastEval.score}), increasing difficulty to ${nextDifficulty}`
      };
    }

    // Priority 3: Poor performance - decrease difficulty or change topic
    if (lastEval.score < 50) {
      if (currentDifficulty !== 'easy') {
        const nextDifficulty = this.decreaseDifficulty(currentDifficulty);
        return {
          action: 'decrease_difficulty',
          nextDifficulty,
          reasoning: `Poor performance (${lastEval.score}), decreasing difficulty to ${nextDifficulty}`
        };
      } else {
        return {
          action: 'change_topic',
          nextDifficulty: currentDifficulty,
          reasoning: `Struggling at easiest difficulty, changing topic`
        };
      }
    }

    // Priority 4: Test weak topics
    if (weakTopics.length > 0 && Math.random() < 0.3) {
      return {
        action: 'change_topic',
        nextDifficulty: currentDifficulty,
        reasoning: `Testing weak topic: ${weakTopics[0]}`,
        targetTopic: weakTopics[0]
      };
    }

    // Priority 5: Validate strong topics with harder questions
    if (strongTopics.length > 0 && lastEval.score >= 75 && Math.random() < 0.2) {
      return {
        action: 'change_topic',
        nextDifficulty: this.increaseDifficulty(currentDifficulty),
        reasoning: `Validating strong topic ${strongTopics[0]} at higher difficulty`,
        targetTopic: strongTopics[0]
      };
    }

    // Default: continue with current topic/difficulty
    return {
      action: 'continue',
      nextDifficulty: currentDifficulty,
      reasoning: `Continue with current approach (avg: ${avgScore.toFixed(1)}, trend: ${recentTrend})`
    };
  }

  private getRecentTrend(evaluations: AnswerEvaluation[]): 'improving' | 'stable' | 'declining' {
    if (evaluations.length < 3) return 'stable';
    
    const recent = evaluations.slice(-3);
    const first = recent[0].score;
    const last = recent[recent.length - 1].score;
    const diff = last - first;
    
    if (diff > 10) return 'improving';
    if (diff < -10) return 'declining';
    return 'stable';
  }

  private increaseDifficulty(current: DifficultyLevel): DifficultyLevel {
    const levels: DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert'];
    const idx = levels.indexOf(current);
    return levels[Math.min(idx + 1, levels.length - 1)];
  }

  private decreaseDifficulty(current: DifficultyLevel): DifficultyLevel {
    const levels: DifficultyLevel[] = ['easy', 'medium', 'hard', 'expert'];
    const idx = levels.indexOf(current);
    return levels[Math.max(idx - 1, 0)];
  }
}