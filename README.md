# AI Technical Interview Platform

An adaptive AI-powered technical interview platform that conducts realistic, curriculum-aware interviews with dynamic difficulty adjustment, intelligent follow-ups, and comprehensive structured feedback.

## Problem Statement

Traditional technical interviews are often inconsistent, biased, and fail to accurately assess a candidate's true capabilities. They typically:
- Ask the same questions regardless of candidate background
- Don't adapt difficulty based on performance
- Lack structured, evidence-based feedback
- Don't leverage learning history or curriculum data

## Solution

This platform creates an intelligent AI interviewer that:
1. **Analyzes candidate profiles** - Uses learning history, mission completion data, and claimed skills
2. **Grounds questions in curriculum** - Questions are sourced from the actual curriculum the candidate studied
3. **Adapts dynamically** - Adjusts difficulty, follows up on weak areas, validates strengths
4. **Provides structured feedback** - Evidence-based assessment with actionable recommendations

## Key Innovation

**Curriculum-Aware Adaptive Interviewing**: Unlike generic AI interviewers, this system:
- Retrieves relevant curriculum context for each question
- Compares claimed skills vs. demonstrated performance from learning data
- Generates targeted follow-ups when answers are incomplete
- Tracks topic-level performance throughout the interview
- Produces personalized learning recommendations mapped to curriculum days

## Features

### Core Interview Engine
- **Candidate Intelligence**: Analyzes 20 candidate profiles with mission history, signals, and skill gaps
- **Curriculum Retrieval**: 31-day, 8-module curriculum as knowledge source
- **Adaptive Difficulty**: 4 levels (easy→medium→hard→expert) with trend analysis
- **Question Types**: 9 types including conceptual, practical, debugging, scenario-based, architecture-design
- **Smart Follow-ups**: Targeted follow-ups for partial/weak answers
- **Duplicate Prevention**: Tracks asked questions and concepts

### AI Architecture
- **Provider Abstraction**: Swappable OpenAI/Mock providers
- **Structured Outputs**: Zod-validated schemas for all AI responses
- **Modular Components**: Planner, Generator, Evaluator, Controller, Feedback Generator

### Evaluation & Feedback
- **Multi-dimensional Scoring**: Correctness, technical depth, reasoning, relevance, communication
- **Topic Performance**: Per-topic scoring with evidence
- **Final Feedback**: Overall score, category scores, strengths, weaknesses, gaps, recommendations
- **Readiness Signal**: Strong/Good/Developing/Needs Improvement

### Frontend
- **Landing Page**: Candidate selection with profile preview
- **Candidate Detail**: Mission history, signals, strong/weak areas
- **Interview Dashboard**: Real-time progress, question display, answer input
- **Feedback Dashboard**: Comprehensive results with charts and actionable items

## Architecture

```mermaid
graph TB
    subgraph Frontend
        LP[Landing Page]
        CP[Candidate Page]
        IP[Interview Page]
        FP[Feedback Page]
    end

    subgraph Backend
        API[POST /api/interview]
        IS[Interview Service]
        IPLAN[Interview Planner]
        QG[Question Generator]
        AE[Answer Evaluator]
        AC[Adaptive Controller]
        FG[Feedback Generator]
        IState[Interview State Manager]
    end

    subgraph AI
        AIP[AI Provider Interface]
        OAI[OpenAI Provider]
        MOCK[Mock Provider]
    end

    subgraph Data
        CAND[Candidates JSON]
        CURR[Curriculum JSON]
    end

    LP --> API
    CP --> API
    IP --> API
    FP --> API
    
    API --> IS
    IS --> IPLAN
    IS --> QG
    IS --> AE
    IS --> AC
    IS --> FG
    IS --> IState
    
    IPLAN --> AIP
    QG --> AIP
    AE --> AIP
    FG --> AIP
    
    AIP --> OAI
    AIP --> MOCK
    
    IPLAN --> CURR
    QG --> CURR
    AE --> CURR
    FG --> CURR
    
    IS --> CAND
```

## Technology Stack

### Backend
- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: Express.js
- **AI**: OpenAI SDK (GPT-4o) with Mock fallback
- **Validation**: Zod schemas
- **Testing**: Vitest

### Frontend
- **Framework**: React 18 with TypeScript
- **Build**: Vite
- **Routing**: React Router v6
- **Styling**: Custom CSS with CSS variables

## Installation

### Prerequisites
- Node.js 20+
- npm 9+

### Backend Setup
```bash
cd backend
cp ../.env.example .env
# Edit .env with your OpenAI API key (optional - mock provider works without it)
npm install
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Environment Variables
| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend port | 3001 |
| `OPENAI_API_KEY` | OpenAI API key | - |
| `OPENAI_MODEL` | Model to use | gpt-4o |
| `USE_MOCK_AI` | Use mock provider | false |

## API Documentation

### POST /api/interview

**Start Interview**
```json
{
  "sessionId": "abc-123",
  "candidate": { ...candidate.json }
}
```
Response:
```json
{
  "reply": "Welcome. Let's begin your interview.\n\n**Question 1:** Explain SQL JOINs...",
  "done": false
}
```

**Continue Interview**
```json
{
  "sessionId": "abc-123",
  "message": "INNER JOIN returns matching rows..."
}
```
Response:
```json
{
  "reply": "Good answer! Let's try something more challenging.\n\n**Question 2:** Design a system...",
  "done": false
}
```

**End Interview**
```json
{
  "reply": "Interview completed.",
  "done": true,
  "feedback": {
    "summary": "...",
    "strengths": [],
    "gaps": [],
    "next": []
  }
}
```

### GET /api/candidates
Returns list of available candidates.

### GET /api/candidates/:id
Returns detailed candidate profile.

## Testing

```bash
# Backend tests
cd backend
npm test

# Frontend lint
cd frontend
npm run lint
```

## Demo Instructions

1. Start backend: `cd backend && npm run dev`
2. Start frontend: `cd frontend && npm run dev`
3. Open http://localhost:3000
4. Select a candidate (e.g., Sarah Johnson - CAND-001)
5. Click "Start Interview"
6. Answer questions - try both strong and weak answers
7. Observe adaptive behavior:
   - Strong answers → increased difficulty
   - Weak answers → follow-up questions
   - Weak topics → targeted testing
8. Complete interview to see structured feedback

### Demo Script (3-5 minutes)
1. **Problem**: Explain inconsistent technical interviews
2. **Select Candidate**: Choose Sarah Johnson (strong profile)
3. **Start Interview**: Show curriculum-aware first question
4. **Strong Answer**: Give detailed answer → show difficulty increase
5. **Weak Answer**: Give partial answer → show intelligent follow-up
6. **Weak Topic**: Show SQL weakness detected → targeted questions
7. **Complete**: Show personalized feedback with curriculum recommendations

## Limitations

- No persistent storage (in-memory sessions)
- No authentication/authorization
- Mock provider has limited question variety
- Single interview session per candidate at a time
- No voice interaction

## Future Improvements

- Persistent session storage (Redis/PostgreSQL)
- Vector database for curriculum retrieval
- Multi-candidate interview management
- Interview replay and comparison
- Export feedback as PDF
- Voice-based interaction
- Team/collaborative interviews

## AI Usage Log

See [docs/AI_USAGE_LOG.md](docs/AI_USAGE_LOG.md) for detailed AI development history.

## License

MIT