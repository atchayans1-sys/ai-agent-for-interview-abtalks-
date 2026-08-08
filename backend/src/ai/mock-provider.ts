import { AIProvider } from './provider';
import { Question, AnswerEvaluation, Feedback, InterviewPlan, TopicPerformance } from '../types/interview';
import { Candidate } from '../types/candidate';
import { Curriculum } from '../types/curriculum';
import { v4 as uuidv4 } from 'uuid';

const MOCK_QUESTIONS: Question[] = [
  {
    id: 'q1',
    text: 'Explain the difference between INNER JOIN and LEFT JOIN in SQL. When would you use each?',
    type: 'conceptual',
    topic: 'SQL',
    subtopic: 'Joins',
    difficulty: 'medium',
    conceptsTested: ['INNER JOIN', 'LEFT JOIN', 'NULL handling'],
    expectedConcepts: ['INNER JOIN returns matching rows only', 'LEFT JOIN returns all left table rows', 'NULL values for non-matching right rows'],
    evaluationCriteria: ['Correctly distinguishes join types', 'Explains NULL handling', 'Provides practical use cases']
  },
  {
    id: 'q2',
    text: 'You have a table with 10 million rows. A query with a WHERE clause on a non-indexed column is taking 5 seconds. How would you optimize this?',
    type: 'practical',
    topic: 'Database Performance',
    subtopic: 'Indexing',
    difficulty: 'medium',
    conceptsTested: ['Indexing strategies', 'Query optimization', 'EXPLAIN plans'],
    expectedConcepts: ['Create appropriate index', 'Consider composite indexes', 'Analyze query plan', 'Monitor index usage'],
    evaluationCriteria: ['Identifies indexing as solution', 'Explains index types', 'Mentions trade-offs']
  },
  {
    id: 'q3',
    text: 'A junior developer reports that their React component re-renders excessively. How would you diagnose and fix this?',
    type: 'debugging',
    topic: 'React Performance',
    subtopic: 'Re-rendering',
    difficulty: 'medium',
    conceptsTested: ['React.memo', 'useCallback', 'useMemo', 'DevTools Profiler'],
    expectedConcepts: ['Identify cause with Profiler', 'Memoize components/props', 'Stabilize callbacks', 'Avoid inline functions'],
    evaluationCriteria: ['Systematic debugging approach', 'Knows React optimization tools', 'Provides specific solutions']
  },
  {
    id: 'q4',
    text: 'Design a system for real-time chat with 100,000 concurrent users. What architecture would you choose?',
    type: 'architecture-design',
    topic: 'System Design',
    subtopic: 'Real-time Systems',
    difficulty: 'hard',
    conceptsTested: ['WebSockets', 'Message brokers', 'Horizontal scaling', 'Presence', 'Message ordering'],
    expectedConcepts: ['WebSocket connections', 'Redis Pub/Sub or Kafka', 'Stateless workers', 'Connection affinity', 'Message acknowledgment'],
    evaluationCriteria: ['Scalable architecture', 'Handles connection management', 'Addresses message delivery guarantees']
  },
  {
    id: 'q5',
    text: 'Compare REST and GraphQL for a mobile app backend. What are the trade-offs?',
    type: 'comparison',
    topic: 'API Design',
    subtopic: 'REST vs GraphQL',
    difficulty: 'medium',
    conceptsTested: ['Over-fetching', 'Under-fetching', 'Caching', 'Type safety', 'Complexity'],
    expectedConcepts: ['GraphQL prevents over-fetching', 'REST better for caching', 'GraphQL adds complexity', 'REST simpler for simple APIs'],
    evaluationCriteria: ['Balanced comparison', 'Identifies specific trade-offs', 'Context-aware recommendation']
  },
  {
    id: 'q6',
    text: 'How do vector embeddings enable semantic search? Explain the pipeline from text to retrieval.',
    type: 'conceptual',
    topic: 'Embeddings',
    subtopic: 'Semantic Search',
    difficulty: 'medium',
    conceptsTested: ['Embedding models', 'Vector space', 'Similarity metrics', 'Vector databases'],
    expectedConcepts: ['Text to vector conversion', 'Cosine similarity', 'Approximate nearest neighbor', 'Chunking strategy'],
    evaluationCriteria: ['Explains embedding concept', 'Describes retrieval pipeline', 'Mentions similarity metrics']
  },
  {
    id: 'q7',
    text: 'A RAG system retrieves irrelevant documents for a user query. How would you debug and improve retrieval quality?',
    type: 'debugging',
    topic: 'RAG',
    subtopic: 'Retrieval Quality',
    difficulty: 'hard',
    conceptsTested: ['Chunking strategy', 'Embedding quality', 'Reranking', 'Query expansion', 'Hybrid search'],
    expectedConcepts: ['Analyze retrieved chunks', 'Adjust chunk size/overlap', 'Try different embeddings', 'Add reranker', 'Combine keyword + vector'],
    evaluationCriteria: ['Systematic debugging', 'Knows multiple improvement techniques', 'Prioritizes quick wins']
  },
  {
    id: 'q8',
    text: 'Explain how you would implement conversation memory in a chatbot that handles 10,000 token context windows.',
    type: 'practical',
    topic: 'Conversation Memory',
    subtopic: 'Context Management',
    difficulty: 'medium',
    conceptsTested: ['Token counting', 'Summarization', 'Sliding window', 'Important context preservation'],
    expectedConcepts: ['Track token usage', 'Summarize old messages', 'Keep recent context', 'Preserve key facts'],
    evaluationCriteria: ['Practical implementation', 'Handles token limits', 'Preserves important context']
  }
];

export class MockAIProvider implements AIProvider {
  private questionIndex = 0;

  async planInterview(candidate: Candidate, curriculum: Curriculum): Promise<InterviewPlan> {
    return {
      focusAreas: ['SQL', 'Database Performance', 'React', 'System Design', 'API Design', 'Embeddings', 'RAG'],
      difficultyProgression: ['medium', 'medium', 'medium', 'hard', 'medium', 'medium', 'hard', 'medium'],
      questionTypes: ['conceptual', 'practical', 'debugging', 'architecture-design', 'comparison', 'conceptual', 'debugging', 'practical'],
      estimatedQuestions: 8
    };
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
    // Simulate adaptive behavior
    if (state.questionNumber > MOCK_QUESTIONS.length) {
      return this.createFollowUpQuestion(state);
    }

    const question = { ...MOCK_QUESTIONS[state.questionNumber - 1] };
    return question;
  }

  private createFollowUpQuestion(state: any): Question {
    const weakTopic = state.weakTopics[0] || 'SQL';
    return {
      id: `followup-${uuidv4()}`,
      text: `Let's dive deeper into ${weakTopic}. Can you explain a specific scenario where you encountered issues with this topic?`,
      type: 'targeted-followup',
      topic: weakTopic,
      subtopic: 'Deep Dive',
      difficulty: state.currentDifficulty as any,
      conceptsTested: [weakTopic],
      expectedConcepts: ['Specific experience', 'Problem identification', 'Solution approach'],
      evaluationCriteria: ['Shows practical experience', 'Identifies root cause', 'Explains solution']
    };
  }

  async evaluateAnswer(
    question: Question,
    answer: string,
    candidate: Candidate,
    curriculumContext: string
  ): Promise<AnswerEvaluation> {
    // Simple mock evaluation based on answer length and keywords
    const length = answer.length;
    const hasKeywords = question.expectedConcepts.some(c => 
      answer.toLowerCase().includes(c.toLowerCase().substring(0, 5))
    );

    let baseScore = 50;
    if (length > 200) baseScore += 20;
    if (length > 500) baseScore += 10;
    if (hasKeywords) baseScore += 15;
    if (answer.includes('because') || answer.includes('therefore')) baseScore += 5;

    const score = Math.min(100, Math.max(0, baseScore));

    return {
      score,
      correctness: Math.min(100, score + 5),
      technicalDepth: Math.min(100, score),
      reasoning: Math.min(100, score - 5),
      relevance: Math.min(100, score + 5),
      communication: Math.min(100, score),
      coveredConcepts: question.expectedConcepts.filter(c => 
        answer.toLowerCase().includes(c.toLowerCase().substring(0, 5))
      ),
      missingConcepts: question.expectedConcepts.filter(c => 
        !answer.toLowerCase().includes(c.toLowerCase().substring(0, 5))
      ),
      strengths: score > 70 ? ['Good explanation', 'Covers key concepts'] : ['Attempted answer'],
      weaknesses: score < 70 ? ['Missing key concepts', 'Needs more depth'] : ['Could elaborate more']
    };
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
    const avgScore = state.evaluations.reduce((sum, e) => sum + e.score, 0) / state.evaluations.length;
    
    const topicPerf: TopicPerformance[] = state.topicPerformance.map(tp => ({
      ...tp,
      score: Math.round(tp.score)
    }));

    let readiness: Feedback['readinessSignal'] = 'Needs Improvement';
    if (avgScore >= 80) readiness = 'Strong';
    else if (avgScore >= 65) readiness = 'Good';
    else if (avgScore >= 50) readiness = 'Developing';

    return {
      overallScore: Math.round(avgScore),
      categoryScores: {
        technicalKnowledge: Math.round(avgScore),
        problemSolving: Math.round(avgScore - 5),
        practicalApplication: Math.round(avgScore - 3),
        communication: Math.round(avgScore + 2)
      },
      topicPerformance: topicPerf,
      strongAreas: ['Fundamental concepts', 'Problem identification'],
      weakAreas: ['Advanced optimization', 'System design trade-offs'],
      knowledgeGaps: ['Distributed systems patterns', 'Advanced RAG techniques'],
      recommendedCurriculumTopics: ['Day 28: Docker & Kubernetes', 'Day 25: Evaluation & Testing'],
      personalizedRecommendations: [
        'Practice system design interviews weekly',
        'Build a project with vector databases',
        'Study distributed caching patterns'
      ],
      interviewSummary: `${candidate.member.name} demonstrated ${avgScore > 70 ? 'strong' : 'developing'} technical knowledge across ${state.questionsAsked.length} questions. The interview covered ${state.coveredTopics.join(', ')}. Performance was consistent with ${candidate.member.yearsExperience} years of experience in ${candidate.member.jobRole}.`,
      readinessSignal: readiness
    };
  }

  async repairOutput<T>(output: string, schema: any): Promise<T> {
    try {
      return JSON.parse(output);
    } catch {
      throw new Error('Mock provider: Failed to parse output');
    }
  }
}