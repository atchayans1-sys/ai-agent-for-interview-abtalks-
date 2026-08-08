import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { InterviewService } from '../interview/service';
import { loadCandidates, loadCurriculum, getCandidateById } from '../data/loader';
import { createAIProvider } from '../ai';
import { InterviewStartRequest, InterviewMessageRequest, InterviewResponse, ApiError } from '../types/api';

const router = Router();

// Validation schemas
const startSchema = z.object({
  sessionId: z.string().min(1),
  candidate: z.object({
    member: z.object({
      id: z.string(),
      name: z.string(),
      jobRole: z.string(),
      yearsExperience: z.number(),
      education: z.string(),
      status: z.string()
    }),
    missions: z.array(z.object({
      day: z.number(),
      title: z.string(),
      passed: z.boolean(),
      attempts: z.number(),
      skipped: z.boolean().optional()
    })),
    signals: z.object({
      commitDays: z.number(),
      missionsCompleted: z.number(),
      missionsFirstTry: z.number()
    })
  })
});

const messageSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().min(1)
});

// Initialize services
let interviewService: InterviewService;
let candidatesData: ReturnType<typeof loadCandidates>;
let curriculumData: ReturnType<typeof loadCurriculum>;

function initializeServices() {
  const ai = createAIProvider();
  interviewService = new InterviewService(ai);
  candidatesData = loadCandidates();
  curriculumData = loadCurriculum();
}

// Initialize on first request
function ensureInitialized() {
  if (!interviewService) {
    initializeServices();
  }
}

router.post('/api/interview', async (req: Request, res: Response) => {
  try {
    ensureInitialized();
    
    const body = req.body;
    
    // Check if it's a start request (has candidate) or message request
    const hasCandidate = body.candidate !== undefined;
    
    if (hasCandidate) {
      // Start interview
      const parsed = startSchema.safeParse(body);
      if (!parsed.success) {
        const error: ApiError = {
          error: 'ValidationError',
          message: parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '),
          statusCode: 400
        };
        return res.status(400).json(error);
      }

      const { sessionId, candidate } = parsed.data;
      
      // Verify candidate exists in our data
      const existingCandidate = getCandidateById(candidatesData, candidate.member.id);
      if (!existingCandidate) {
        const error: ApiError = {
          error: 'NotFound',
          message: `Candidate ${candidate.member.id} not found`,
          statusCode: 404
        };
        return res.status(404).json(error);
      }

      const result = await interviewService.startInterview(existingCandidate, curriculumData);
      
      const response: InterviewResponse = {
        reply: result.reply,
        done: false
      };
      
      return res.json(response);
    } else {
      // Continue interview
      const parsed = messageSchema.safeParse(body);
      if (!parsed.success) {
        const error: ApiError = {
          error: 'ValidationError',
          message: parsed.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '),
          statusCode: 400
        };
        return res.status(400).json(error);
      }

      const { sessionId, message } = parsed.data;
      
      const result = await interviewService.processAnswer(sessionId, message, curriculumData);
      
      const response: InterviewResponse = {
        reply: result.reply,
        done: result.done,
        feedback: result.feedback
      };
      
      return res.json(response);
    }
  } catch (error) {
    console.error('[API] Error:', error);
    
    const errorResponse: ApiError = {
      error: 'InternalError',
      message: error instanceof Error ? error.message : 'Unknown error',
      statusCode: 500
    };
    
    return res.status(500).json(errorResponse);
  }
});

// Additional endpoints for frontend
router.get('/api/candidates', (req: Request, res: Response) => {
  ensureInitialized();
  const candidates = candidatesData.candidates.map(c => ({
    id: c.member.id,
    name: c.member.name,
    role: c.member.jobRole,
    experience: c.member.yearsExperience,
    education: c.member.education
  }));
  res.json(candidates);
});

router.get('/api/candidates/:id', (req: Request, res: Response) => {
  ensureInitialized();
  const candidate = getCandidateById(candidatesData, req.params.id);
  if (!candidate) {
    return res.status(404).json({ error: 'Candidate not found' });
  }
  res.json(candidate);
});

router.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

export default router;