import { useState, useCallback, useEffect } from 'react';
import { api } from '../utils/api';
import { Candidate, CandidateDetail, Question, Evaluation, TopicPerformance, Feedback, InterviewState } from '../types';

const MAX_QUESTIONS = 8;

export function useInterview() {
  const [state, setState] = useState<InterviewState>({
    sessionId: '',
    candidate: null,
    currentQuestion: null,
    questionNumber: 0,
    maxQuestions: MAX_QUESTIONS,
    answers: [],
    evaluations: [],
    topicPerformance: [],
    status: 'idle',
    feedback: null,
    error: null
  });

  const startInterview = useCallback(async (candidate: CandidateDetail) => {
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    setState(prev => ({
      ...prev,
      sessionId,
      candidate,
      status: 'loading',
      error: null
    }));

    try {
      const result = await api.startInterview(sessionId, candidate);
      
      // Parse the first question from the reply
      // The reply format is: "Welcome ...\n\n**Question 1:** Question text"
      const questionMatch = result.reply.match(/\*\*Question \d+:\*\*\s*(.+)/s);
      const questionText = questionMatch ? questionMatch[1].trim() : result.reply;
      
      const question: Question = {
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

      setState(prev => ({
        ...prev,
        currentQuestion: question,
        questionNumber: 1,
        status: 'answering'
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'Failed to start interview'
      }));
    }
  }, []);

  const submitAnswer = useCallback(async (answer: string) => {
    if (!state.sessionId || state.status !== 'answering') return;

    setState(prev => ({ ...prev, status: 'evaluating' }));

    try {
      const result = await api.sendMessage(state.sessionId, answer);
      
      // Add answer to history
      const newAnswers = [...state.answers, answer];
      
      if (result.done && result.feedback) {
        // Interview completed
        setState(prev => ({
          ...prev,
          answers: newAnswers,
          status: 'completed',
          feedback: result.feedback
        }));
      } else {
        // Continue interview - parse next question
        const questionMatch = result.reply.match(/\*\*Question \d+:\*\*\s*(.+)/s);
        const questionText = questionMatch ? questionMatch[1].trim() : result.reply;
        
        const question: Question = {
          id: `q${state.questionNumber + 1}`,
          text: questionText,
          type: 'conceptual',
          topic: 'General',
          subtopic: 'Follow-up',
          difficulty: 'medium',
          conceptsTested: [],
          expectedConcepts: [],
          evaluationCriteria: []
        };

        setState(prev => ({
          ...prev,
          answers: newAnswers,
          currentQuestion: question,
          questionNumber: prev.questionNumber + 1,
          status: 'answering'
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        status: 'error',
        error: error instanceof Error ? error.message : 'Failed to submit answer'
      }));
    }
  }, [state.sessionId, state.questionNumber, state.answers]);

  const resetInterview = useCallback(() => {
    setState({
      sessionId: '',
      candidate: null,
      currentQuestion: null,
      questionNumber: 0,
      maxQuestions: MAX_QUESTIONS,
      answers: [],
      evaluations: [],
      topicPerformance: [],
      status: 'idle',
      feedback: null,
      error: null
    });
  }, []);

  return {
    state,
    startInterview,
    submitAnswer,
    resetInterview
  };
}