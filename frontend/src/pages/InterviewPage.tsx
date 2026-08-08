import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { CandidateDetail, Question, Feedback } from '../types';

export function InterviewPage() {
  const { candidateId } = useParams<{ candidateId: string }>();
  const navigate = useNavigate();
  
  const [candidate, setCandidate] = useState<CandidateDetail | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [maxQuestions, setMaxQuestions] = useState(8);
  const [answers, setAnswers] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'answering' | 'evaluating' | 'completed' | 'error'>('loading');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!candidateId) return;
    api.getCandidate(candidateId)
      .then(data => {
        setCandidate(data);
        startInterview(data);
      })
      .catch(err => {
        setError(err.message);
        setStatus('error');
      });
  }, [candidateId]);

  const startInterview = async (candidateData: CandidateDetail) => {
    const newSessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setSessionId(newSessionId);
    setStatus('loading');
    
    try {
      const result = await api.startInterview(newSessionId, candidateData);
      
      // Parse question from reply
      const questionMatch = result.reply.match(/\*\*Question \d+:\*\*\s*(.+)/s);
      const questionText = questionMatch ? questionMatch[1].trim() : result.reply;
      
      const q: Question = {
        id: 'q1',
        text: questionText,
        type: 'conceptual',
        topic: 'General',
        subtopic: 'Introduction',
        difficulty: 'medium',
        conceptsTested: [],
        expectedConcepts: [],
        evaluationCriteria: []
      };
      
      setQuestion(q);
      setQuestionNumber(1);
      setStatus('answering');
      
      // Focus textarea
      setTimeout(() => textareaRef.current?.focus(), 100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start interview');
      setStatus('error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAnswer.trim() || status !== 'answering') return;

    setStatus('evaluating');
    const answer = currentAnswer.trim();
    setCurrentAnswer('');

    try {
      const result = await api.sendMessage(sessionId, answer);
      
      setAnswers(prev => [...prev, answer]);
      
      if (result.done && result.feedback) {
        setFeedback(result.feedback);
        setStatus('completed');
      } else {
        // Parse next question
        const questionMatch = result.reply.match(/\*\*Question \d+:\*\*\s*(.+)/s);
        const questionText = questionMatch ? questionMatch[1].trim() : result.reply;
        
        const q: Question = {
          id: `q${questionNumber + 1}`,
          text: questionText,
          type: 'conceptual',
          topic: 'General',
          subtopic: 'Follow-up',
          difficulty: 'medium',
          conceptsTested: [],
          expectedConcepts: [],
          evaluationCriteria: []
        };
        
        setQuestion(q);
        setQuestionNumber(prev => prev + 1);
        setStatus('answering');
        
        setTimeout(() => textareaRef.current?.focus(), 100);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit answer');
      setStatus('error');
    }
  };

  const handleNewInterview = () => {
    navigate('/');
  };

  if (status === 'loading') {
    return (
      <div className="page items-center justify-center">
        <div className="card p-8 text-center">
          <div className="spinner mx-auto mb-4" style={{ width: 40, height: 40 }} />
          <h3>Preparing your interview...</h3>
          <p className="text-muted mt-2">Analyzing candidate profile and curriculum</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="page items-center justify-center">
        <div className="card p-8 text-center">
          <h2 className="mb-4" style={{ color: 'var(--color-error)' }}>Error</h2>
          <p className="text-muted mb-6">{error}</p>
          <button onClick={() => navigate('/')} className="btn btn-primary">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (status === 'completed' && feedback) {
    return <FeedbackView feedback={feedback} candidate={candidate} onNewInterview={handleNewInterview} />;
  }

  if (!candidate || !question) {
    return null;
  }

  const progress = (questionNumber / maxQuestions) * 100;

  return (
    <div className="page">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container py-4">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="font-semibold">{candidate.member.name}</h1>
              <p className="text-sm text-muted">{candidate.member.jobRole} • {candidate.member.yearsExperience} years exp</p>
            </div>
            <div className="text-right">
              <div className="flex justify-end gap-2 mb-2">
                <span className="badge badge-primary">Q{questionNumber}</span>
                <span className="badge badge-neutral">{question.difficulty}</span>
              </div>
              <div className="progress-bar" style={{ width: '200px' }}>
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-8">
        <div className="card p-8" style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="mb-6">
            <span className="badge badge-primary mb-2">{question.topic} / {question.subtopic}</span>
            <h2 className="text-xl">{question.text}</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Your Answer</label>
              <textarea
                ref={textareaRef}
                className="form-textarea"
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer here... Be thorough and explain your reasoning."
                disabled={status !== 'answering'}
                rows={8}
              />
            </div>

            <div className="flex justify-end gap-4">
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => setShowFeedback(true)}
                disabled={answers.length === 0}
              >
                View Progress
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={status !== 'answering' || !currentAnswer.trim()}
              >
                {status === 'evaluating' ? (
                  <>
                    <div className="spinner" style={{ width: 16, height: 16 }} />
                    Evaluating...
                  </>
                ) : (
                  'Submit Answer'
                )}
              </button>
            </div>
          </form>
        </div>
      </main>

      <FeedbackModal 
        isOpen={showFeedback}
        onClose={() => setShowFeedback(false)}
        candidate={candidate}
        questionsAsked={questionNumber}
        answers={answers}
      />
    </div>
  );
}

function FeedbackView({ feedback, candidate, onNewInterview }: { feedback: Feedback; candidate: CandidateDetail | null; onNewInterview: () => void }) {
  const getReadinessColor = (signal: string) => {
    switch (signal) {
      case 'Strong': return 'var(--color-success)';
      case 'Good': return 'var(--color-primary)';
      case 'Developing': return 'var(--color-warning)';
      default: return 'var(--color-error)';
    }
  };

  return (
    <div className="page" style={{ paddingBottom: '60px' }}>
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container py-4 flex justify-between items-center">
          <div>
            <h1 className="font-semibold">Interview Complete</h1>
            <p className="text-sm text-muted">{candidate?.member.name} • {candidate?.member.jobRole}</p>
          </div>
          <button onClick={onNewInterview} className="btn btn-primary">New Interview</button>
        </div>
      </header>

      <main className="container py-8">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
          <div className="card p-6">
            <h2 className="mb-4">Overall Score</h2>
            <div className="text-center py-8">
              <div className="text-6xl font-bold mb-2" style={{ color: getReadinessColor(feedback.readinessSignal) }}>
                {feedback.overallScore}
              </div>
              <div className="text-xl font-semibold mb-4">
                <span className="badge" style={{ backgroundColor: getReadinessColor(feedback.readinessSignal), color: 'white' }}>
                  {feedback.readinessSignal}
                </span>
              </div>
              <p className="text-muted">{feedback.interviewSummary}</p>
            </div>

            <div className="mt-6 space-y-4">
              <h3 className="font-medium">Category Scores</h3>
              <div className="space-y-3">
                {Object.entries(feedback.categoryScores).map(([key, value]) => (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="font-medium">{value}/100</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card p-6">
              <h3 className="mb-4" style={{ color: 'var(--color-success)' }}>Strong Areas</h3>
              <div className="flex flex-wrap gap-2">
                {feedback.strongAreas.map((area, i) => (
                  <span key={i} className="badge badge-success">{area}</span>
                ))}
              </div>
            </div>

            <div className="card p-6">
              <h3 className="mb-4" style={{ color: 'var(--color-error)' }}>Weak Areas</h3>
              <div className="flex flex-wrap gap-2">
                {feedback.weakAreas.map((area, i) => (
                  <span key={i} className="badge badge-error">{area}</span>
                ))}
              </div>
            </div>

            <div className="card p-6">
              <h3 className="mb-4" style={{ color: 'var(--color-warning)' }}>Knowledge Gaps</h3>
              <ul className="space-y-2">
                {feedback.knowledgeGaps.map((gap, i) => (
                  <li key={i} className="text-sm text-muted flex items-start gap-2">
                    <span style={{ marginTop: '4px' }}>•</span>
                    <span>{gap}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6">
              <h3 className="mb-4">Recommended Curriculum Topics</h3>
              <ul className="space-y-2">
                {feedback.recommendedCurriculumTopics.map((topic, i) => (
                  <li key={i} className="text-sm text-muted flex items-start gap-2">
                    <span style={{ marginTop: '4px' }}>•</span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6">
              <h3 className="mb-4">Personalized Recommendations</h3>
              <ul className="space-y-2">
                {feedback.personalizedRecommendations.map((rec, i) => (
                  <li key={i} className="text-sm text-muted flex items-start gap-2">
                    <span style={{ marginTop: '4px' }}>•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6">
              <h3 className="mb-4">Topic Performance</h3>
              <div className="space-y-4">
                {feedback.topicPerformance.map((tp, i) => (
                  <div key={i}>
                    <div className="flex justify-between mb-1">
                      <span className="font-medium">{tp.topic}</span>
                      <span className="font-medium">{tp.score}/100</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${tp.score}%` }} />
                    </div>
                    <div className="text-xs text-muted mt-1">
                      {tp.questionsAsked} questions • {tp.correctAnswers} correct
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function FeedbackModal({ isOpen, onClose, candidate, questionsAsked, answers }: { 
  isOpen: boolean; 
  onClose: () => void;
  candidate: CandidateDetail | null;
  questionsAsked: number;
  answers: string[];
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="card w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <h3 className="mb-4">Interview Progress</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Questions Answered</span>
                <span className="font-medium">{answers.length} / {questionsAsked}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${(answers.length / questionsAsked) * 100}%` }} />
              </div>
            </div>
            
            {candidate && (
              <div className="p-4 bg-[var(--color-bg)] rounded-lg">
                <p className="font-medium mb-2">{candidate.member.name}</p>
                <p className="text-sm text-muted">{candidate.member.jobRole}</p>
                <p className="text-sm text-muted">{candidate.member.yearsExperience} years experience</p>
              </div>
            )}
            
            <div className="flex gap-3">
              <button onClick={onClose} className="btn btn-secondary flex-1">Continue</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}