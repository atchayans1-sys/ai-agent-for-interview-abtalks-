export interface InterviewStartRequest {
  sessionId: string;
  candidate: Candidate;
}

export interface InterviewMessageRequest {
  sessionId: string;
  message: string;
}

export type InterviewRequest = InterviewStartRequest | InterviewMessageRequest;

export interface InterviewResponse {
  reply: string;
  done: boolean;
  feedback?: Feedback;
}

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

export type Candidate = import('./candidate').Candidate;
export type Feedback = import('./interview').Feedback;