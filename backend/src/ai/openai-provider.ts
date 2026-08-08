import OpenAI from 'openai';
import { AIProvider } from './provider';
import { Question, AnswerEvaluation, Feedback, InterviewPlan, TopicPerformance } from '../types/interview';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';
import { z } from 'zod';

const QuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  type: z.enum(['conceptual', 'practical', 'debugging', 'scenario-based', 'problem-solving', 'architecture-design', 'comparison', 'reasoning', 'targeted-followup']),
  topic: z.string(),
  subtopic: z.string(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'expert']),
  conceptsTested: z.array(z.string()),
  expectedConcepts: z.array(z.string()),
  evaluationCriteria: z.array(z.string())
});

const EvaluationSchema = z.object({
  score: z.number().min(0).max(100),
  correctness: z.number().min(0).max(100),
  technicalDepth: z.number().min(0).max(100),
  reasoning: z.number().min(0).max(100),
  relevance: z.number().min(0).max(100),
  communication: z.number().min(0).max(100),
  coveredConcepts: z.array(z.string()),
  missingConcepts: z.array(z.string()),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string())
});

const FeedbackSchema = z.object({
  overallScore: z.number().min(0).max(100),
  categoryScores: z.object({
    technicalKnowledge: z.number().min(0).max(100),
    problemSolving: z.number().min(0).max(100),
    practicalApplication: z.number().min(0).max(100),
    communication: z.number().min(0).max(100)
  }),
  topicPerformance: z.array(z.object({
    topic: z.string(),
    score: z.number().min(0).max(100),
    questionsAsked: z.number(),
    correctAnswers: z.number(),
    strengths: z.array(z.string()),
    weaknesses: z.array(z.string()),
    evidence: z.array(z.string())
  })),
  strongAreas: z.array(z.string()),
  weakAreas: z.array(z.string()),
  knowledgeGaps: z.array(z.string()),
  recommendedCurriculumTopics: z.array(z.string()),
  personalizedRecommendations: z.array(z.string()),
  interviewSummary: z.string(),
  readinessSignal: z.enum(['Strong', 'Good', 'Developing', 'Needs Improvement'])
});

const PlanSchema = z.object({
  focusAreas: z.array(z.string()),
  difficultyProgression: z.array(z.enum(['easy', 'medium', 'hard', 'expert'])),
  questionTypes: z.array(z.enum(['conceptual', 'practical', 'debugging', 'scenario-based', 'problem-solving', 'architecture-design', 'comparison', 'reasoning', 'targeted-followup'])),
  estimatedQuestions: z.number().min(1).max(20)
});

export class OpenAIProvider implements AIProvider {
  private client: OpenAI;
  private model: string;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.model = process.env.OPENAI_MODEL || 'gpt-4o';
  }

  async planInterview(candidate: Candidate, curriculum: Curriculum): Promise<InterviewPlan> {
    const curriculumSummary = this.summarizeCurriculum(curriculum);
    const candidateSummary = this.summarizeCandidate(candidate);

    const prompt = `You are an expert technical interviewer. Create an interview plan for this candidate.

CANDIDATE:
${candidateSummary}

CURRICULUM:
${curriculumSummary}

Create a focused interview plan that:
1. Identifies 4-6 key focus areas from the curriculum relevant to the candidate's role
2. Plans a difficulty progression (start medium, adapt based on performance)
3. Selects appropriate question types for a technical interview
4. Estimates 8-12 questions total

Return ONLY valid JSON matching the schema.`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: 'You are an expert technical interviewer. Output only valid JSON.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0].message.content || '{}';
    return this.repairOutput(content, PlanSchema);
  }

  async generateQuestion(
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
  ): Promise<Question> {
    const curriculumContext = this.getRelevantCurriculumContext(curriculum, state);
    const candidateSummary = this.summarizeCandidate(candidate);
    const previousQuestionsSummary = state.previousQuestions
      .map(q => `- ${q.topic}/${q.subtopic} (${q.difficulty}): ${q.text.substring(0, 100)}...`)
      .join('\n');

    const prompt = `You are an expert technical interviewer. Generate the NEXT interview question.

CANDIDATE:
${candidateSummary}

INTERVIEW STATE:
- Question ${state.questionNumber} of ${state.maxQuestions}
- Current difficulty: ${state.currentDifficulty}
- Covered topics: ${state.coveredTopics.join(', ') || 'none'}
- Weak topics: ${state.weakTopics.join(', ') || 'none'}
- Strong topics: ${state.strongTopics.join(', ') || 'none'}
- Previous questions:\n${previousQuestionsSummary || 'none'}

INTERVIEW PLAN:
- Focus areas: ${state.interviewPlan.focusAreas.join(', ')}
- Difficulty progression: ${state.interviewPlan.difficultyProgression.join(' -> ')}
- Question types: ${state.interviewPlan.questionTypes.join(', ')}

RELEVANT CURRICULUM CONTEXT:
${curriculumContext}

DECISION LOGIC:
- If weak topics exist, prioritize testing them with targeted follow-ups
- If strong topics exist, validate with harder questions
- Avoid repeating topics/concepts already well-covered
- Match question type to topic (conceptual for theory, practical for coding, etc.)
- Progress difficulty based on performance trend

Generate ONE question that is:
1. Relevant to the curriculum and candidate's role
2. Appropriate difficulty for current state
3. Tests a specific concept not yet thoroughly evaluated
4. Uses an appropriate question type

Return ONLY valid JSON matching the Question schema.`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: 'You are an expert technical interviewer. Output only valid JSON.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.4,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0].message.content || '{}';
    return this.repairOutput(content, QuestionSchema);
  }

  async evaluateAnswer(
    question: Question,
    answer: string,
    candidate: Candidate,
    curriculumContext: string
  ): Promise<AnswerEvaluation> {
    const prompt = `You are an expert technical interviewer. Evaluate this candidate's answer.

QUESTION:
- Topic: ${question.topic}/${question.subtopic}
- Type: ${question.type}
- Difficulty: ${question.difficulty}
- Text: ${question.text}
- Concepts tested: ${question.conceptsTested.join(', ')}
- Expected concepts: ${question.expectedConcepts.join(', ')}
- Evaluation criteria: ${question.evaluationCriteria.join(', ')}

CANDIDATE ANSWER:
${answer}

CURRICULUM CONTEXT:
${curriculumContext}

Evaluate across these dimensions (0-100 each):
1. correctness - factual accuracy
2. technicalDepth - depth of understanding shown
3. reasoning - logical thinking and problem-solving
4. relevance - how well answer addresses the question
5. communication - clarity and structure

Also identify:
- coveredConcepts: concepts from expectedConcepts that were addressed
- missingConcepts: expected concepts not addressed
- strengths: what the candidate did well
- weaknesses: areas for improvement

Calculate overall score as weighted average.
Be strict but fair. A perfect answer gets 90-100, good 70-89, partial 50-69, poor <50.

Return ONLY valid JSON matching the Evaluation schema.`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: 'You are an expert technical interviewer. Output only valid JSON.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.2,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0].message.content || '{}';
    return this.repairOutput(content, EvaluationSchema);
  }

  async generateFeedback(
    candidate: Candidate,
    state: {
      questionsAsked: Question[];
      answers: string[];
      evaluations: AnswerEvaluation[];
      topicPerformance: TopicPerformance[];
    }
  ): Promise<Feedback> {
    const prompt = `You are an expert technical interviewer. Generate comprehensive final feedback.

CANDIDATE:
${this.summarizeCandidate(candidate)}

INTERVIEW RESULTS:
- Questions asked: ${state.questionsAsked.length}
- Questions and evaluations:
${state.questionsAsked.map((q, i) => `
  Q${i+1}: ${q.topic}/${q.subtopic} (${q.difficulty})
  Score: ${state.evaluations[i]?.score || 0}/100
  Correctness: ${state.evaluations[i]?.correctness || 0}
  Technical Depth: ${state.evaluations[i]?.technicalDepth || 0}
  Reasoning: ${state.evaluations[i]?.reasoning || 0}
  Covered: ${state.evaluations[i]?.coveredConcepts.join(', ') || 'none'}
  Missing: ${state.evaluations[i]?.missingConcepts.join(', ') || 'none'}
`).join('\n')}

TOPIC PERFORMANCE:
${state.topicPerformance.map(tp => `
  ${tp.topic}: ${tp.score}/100 (${tp.correctAnswers}/${tp.questionsAsked} correct)
  Strengths: ${tp.strengths.join(', ') || 'none'}
  Weaknesses: ${tp.weaknesses.join(', ') || 'none'}
`).join('\n')}

Generate feedback with:
1. overallScore (0-100)
2. categoryScores: technicalKnowledge, problemSolving, practicalApplication, communication
3. topicPerformance: for each topic with score, strengths, weaknesses, evidence
4. strongAreas: 3-5 areas of demonstrated strength
5. weakAreas: 3-5 areas needing improvement
6. knowledgeGaps: specific concepts missing
7. recommendedCurriculumTopics: specific curriculum days/modules to review
8. personalizedRecommendations: actionable next steps
9. interviewSummary: 2-3 paragraph narrative
10. readinessSignal: Strong/Good/Developing/Needs Improvement

Be evidence-based. Reference specific answers. This is an educational assessment.

Return ONLY valid JSON matching the Feedback schema.`;

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: 'You are an expert technical interviewer. Output only valid JSON.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0].message.content || '{}';
    return this.repairOutput(content, FeedbackSchema);
  }

  async repairOutput<T>(output: string, schema: z.ZodSchema<T>): Promise<T> {
    try {
      const parsed = JSON.parse(output);
      return schema.parse(parsed);
    } catch (e) {
      // Attempt to extract JSON from markdown code blocks
      const jsonMatch = output.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          return schema.parse(parsed);
        } catch {
          // Fall through to error
        }
      }
      throw new Error(`Failed to parse AI output: ${e instanceof Error ? e.message : 'Unknown error'}`);
    }
  }

  private summarizeCandidate(candidate: Candidate): string {
    const passedMissions = candidate.missions.filter(m => m.passed).length;
    const failedMissions = candidate.missions.filter(m => m.passed === false).length;
    const skippedMissions = candidate.missions.filter(m => m.skipped).length;
    const avgAttempts = candidate.missions.reduce((sum, m) => sum + m.attempts, 0) / candidate.missions.length;

    const strongTopics = candidate.missions
      .filter(m => m.passed && m.attempts <= 2)
      .map(m => m.title)
      .slice(0, 5);

    const weakTopics = candidate.missions
      .filter(m => m.passed === false || m.attempts > 3)
      .map(m => m.title)
      .slice(0, 5);

    return `
Name: ${candidate.member.name}
Role: ${candidate.member.jobRole}
Experience: ${candidate.member.yearsExperience} years
Education: ${candidate.member.education}
Missions: ${passedMissions} passed, ${failedMissions} failed, ${skippedMissions} skipped
Avg attempts per mission: ${avgAttempts.toFixed(1)}
Commit days: ${candidate.signals.commitDays}/31
Strong topics: ${strongTopics.join(', ') || 'none identified'}
Weak topics: ${weakTopics.join(', ') || 'none identified'}
    `.trim();
  }

  private summarizeCurriculum(curriculum: Curriculum): string {
    return curriculum.modules.map(m => {
      const days = curriculum.days.filter(d => m.days.includes(d.day));
      return `Module ${m.n}: ${m.title}
  Days: ${days.map(d => `Day ${d.day} - ${d.title} (${d.type})`).join('; ')}`;
    }).join('\n\n');
  }

  private getRelevantCurriculumContext(curriculum: Curriculum, state: any): string {
    const relevantDays = curriculum.days.filter(d => 
      state.weakTopics.some((wt: string) => d.title.toLowerCase().includes(wt.toLowerCase())) ||
      state.coveredTopics.some((ct: string) => d.title.toLowerCase().includes(ct.toLowerCase())) ||
      state.interviewPlan.focusAreas.some((fa: string) => d.title.toLowerCase().includes(fa.toLowerCase()))
    );

    if (relevantDays.length === 0) {
      return curriculum.days.slice(0, 10).map(d => 
        `Day ${d.day}: ${d.title} (${d.type}) - Objectives: ${d.objectives.join('; ')}`
      ).join('\n');
    }

    return relevantDays.map(d => 
      `Day ${d.day}: ${d.title} (${d.type}) - Tools: ${d.tools.join(', ')} - Objectives: ${d.objectives.join('; ')}`
    ).join('\n');
  }
}