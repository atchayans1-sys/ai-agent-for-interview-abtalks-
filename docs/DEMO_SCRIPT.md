# Demo Script - AI Technical Interview Platform

**Duration**: 3-5 minutes  
**Goal**: Prove this is an adaptive AI interviewer, not a chatbot

---

## Setup (30 seconds before demo)
1. Start backend: `cd backend && npm run dev` (runs on :3001)
2. Start frontend: `cd frontend && npm run dev` (runs on :3000)
3. Open browser to http://localhost:3000
4. Have candidate answers prepared (see below)

---

## Demo Sequence

### 1. Problem Statement (30 seconds)
> "Technical interviews today are broken. They're inconsistent, don't adapt to the candidate, and give generic feedback. Our platform fixes this with an AI interviewer that knows your curriculum, tracks your learning history, and adapts in real-time."

**Action**: Show landing page with candidate cards.

### 2. Candidate Selection (30 seconds)
**Action**: Click on **Sarah Johnson (CAND-001)** - Senior Data Engineer, 9 years exp

**Narrate**: "Sarah completed 30/31 missions with 20 first-try passes. Strong in embeddings, vector DBs, RAG. Weak in Docker/K8s (skipped). The AI knows this."

**Show**: Candidate detail page - point out mission history, signals, strong/weak areas.

### 3. Start Interview (15 seconds)
**Action**: Click "Start Interview"

**Narrate**: "The AI analyzes her profile + curriculum, creates a personalized plan, and generates the first question."

**Show**: Interview dashboard - question 1, progress bar, topic badge.

### 4. Curriculum-Aware Question (15 seconds)
**Read Question**: *"Explain how vector embeddings enable semantic search. Describe the pipeline from text to retrieval."*

**Narrate**: "This comes from Day 7-10 curriculum (Embeddings & Vector Search). Not a random trivia question."

### 5. Strong Answer (45 seconds)
**Type Answer**: 
> "Vector embeddings convert text into high-dimensional vectors where semantic similarity corresponds to geometric proximity. The pipeline: 1) Chunk documents, 2) Generate embeddings via Sentence Transformers or OpenAI, 3) Store in vector DB like ChromaDB with metadata, 4) At query time, embed the question, 5) Use approximate nearest neighbor search (HNSW) with cosine similarity, 6) Retrieve top-k chunks, 7) Rerank if needed. Key considerations: chunk size affects granularity, embedding model choice affects quality, and hybrid search combines keyword + vector."

**Action**: Click Submit

**Observe**: "Great answer! Let's try something more challenging." → Difficulty increases to **Hard**

**Narrate**: "The AI evaluated: correctness 95, technical depth 90, reasoning 85. It adapts UP."

### 6. Weak Answer (45 seconds)
**Next Question**: Architecture/design question (e.g., system design)

**Type Answer**: 
> "I would use a load balancer and maybe some caches. Not sure about the details."

**Action**: Click Submit

**Observe**: "Let's try a different approach." → Difficulty decreases or topic changes

**Narrate**: "Score: 35. The AI detects weakness and adapts DOWN or switches topic."

### 7. Intelligent Follow-up (45 seconds)
**Next Question**: Targeted follow-up on weak area

**Type Answer**:
> "For the vector search, I'd use HNSW index in ChromaDB with cosine similarity..."

**Action**: Click Submit

**Observe**: Follow-up question probes the specific missing concept

**Narrate**: "This is key - the AI doesn't just move on. It generates a targeted follow-up to test the exact gap."

### 8. Weak Topic Detection (30 seconds)
**Action**: Answer a few more questions poorly on SQL/Database topics

**Observe**: "Let's explore that topic further." → SQL questions appear repeatedly

**Narrate**: "The adaptive controller tracks topic performance. SQL detected as weak (score < 60), so it keeps testing it with different question types."

### 9. Complete Interview (15 seconds)
**Action**: Continue until "Interview completed" (8 questions)

### 10. Structured Feedback (60 seconds)
**Show Feedback Dashboard**:

**Overall Score**: 72/100 → **Good** readiness

**Category Scores**:
- Technical Knowledge: 75
- Problem Solving: 70
- Practical Application: 68
- Communication: 78

**Topic Performance**:
- Embeddings: 85/100 ✓
- Vector Search: 78/100 ✓
- RAG: 70/100
- SQL: 45/100 ✗
- System Design: 65/100

**Strong Areas**: Vector embeddings, RAG pipeline, Prompt engineering
**Weak Areas**: SQL optimization, System design trade-offs, Docker/K8s
**Knowledge Gaps**: Distributed systems patterns, Advanced indexing
**Recommendations**: 
- "Review Day 28: Docker & Kubernetes Deployment"
- "Practice system design interviews weekly"
- "Build a project with vector databases"

**Narrate**: "Evidence-based. Every point references actual answers. Curriculum-mapped recommendations."

---

## Key Talking Points

| Moment | What to Emphasize |
|--------|-------------------|
| Candidate Select | "AI reads learning history, not just resume" |
| First Question | "Grounded in Day 7-10 curriculum" |
| Strong Answer | "Multi-dimensional evaluation, not just correct/incorrect" |
| Difficulty Change | "Trend analysis, not single answer" |
| Weak Answer | "Adaptive controller considers context" |
| Follow-up | "Targeted, not random - tests exact gap" |
| Topic Detection | "Tracks per-topic performance across questions" |
| Final Feedback | "Curriculum-mapped, actionable, evidence-based" |

---

## Backup Plans

### If API fails
- Use mock provider (set `USE_MOCK_AI=true` in .env)
- Mock provider has 8 pre-built questions with adaptive logic

### If frontend doesn't load
- Check Vite dev server running on :3000
- Check proxy config in vite.config.ts points to :3001

### If interview gets stuck
- Refresh page, restart (sessions are in-memory)
- Max 8 questions per interview

---

## Judge Q&A Prep

**Q: How is this different from ChatGPT?**
A: ChatGPT has no candidate context, no curriculum grounding, no adaptive difficulty, no structured evaluation, no evidence-based feedback. This system maintains interview state, retrieves relevant curriculum, adapts difficulty via trend analysis, evaluates across 5 dimensions, and produces curriculum-mapped recommendations.

**Q: How does it avoid hallucination?**
A: Curriculum retrieval provides ground truth. Zod schemas validate all AI outputs. Mock provider has deterministic questions. Temperature set low (0.2-0.4) for consistency.

**Q: Can it handle any technical domain?**
A: Currently scoped to the provided 31-day AI curriculum. Architecture supports any curriculum JSON with same schema.

**Q: What's the adaptive logic?**
A: Not simple correct=harder. Considers: score trend (3-question window), topic performance, weak/strong detection, question difficulty, curriculum coverage, max questions. Five action types: continue, followup, change_topic, increase_difficulty, decrease_difficulty, finish.