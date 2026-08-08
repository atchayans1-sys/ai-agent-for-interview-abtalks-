"""
FastAPI application for AI Interview Agent.
- Serves static frontend at "/"
- Exposes POST /api/interview (main contract)
- Exposes GET /api/candidates (convenience for dropdown)
- CORS enabled for local development
"""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List

from .curriculum import load_candidates, get_candidate_by_id, get_all_candidates
from .engine import (
    start_interview,
    continue_interview,
    get_session,
    SessionState,
    MIN_QUESTIONS,
    MIN_DISTINCT_DAYS,
    MAX_QUESTIONS,
)

# ──────────────────────────────────────────────────────────────────────────────
# Pydantic Models (API Contract)
# ──────────────────────────────────────────────────────────────────────────────

class CandidateModel(BaseModel):
    """Candidate object as provided in candidates.json"""
    member: Dict[str, Any]
    missions: List[Dict[str, Any]]
    signals: Dict[str, Any]


class InterviewStartRequest(BaseModel):
    sessionId: str
    candidate: CandidateModel


class InterviewContinueRequest(BaseModel):
    sessionId: str
    message: str


class InterviewResponse(BaseModel):
    reply: str
    done: bool
    feedback: Optional[Dict[str, Any]] = None


class CandidateListItem(BaseModel):
    id: str
    name: str
    jobRole: str
    yearsExperience: int
    status: str


# ──────────────────────────────────────────────────────────────────────────────
# Lifespan & App Setup
# ──────────────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: verify data files exist
    data_dir = Path(__file__).parent.parent / "data"
    if not (data_dir / "curriculum.json").exists():
        print("WARNING: curriculum.json not found in /data")
    if not (data_dir / "candidates.json").exists():
        print("WARNING: candidates.json not found in /data")
    yield
    # Shutdown: cleanup if needed


app = FastAPI(
    title="AI Interview Agent",
    description="Adaptive technical interviewer for ABTalks AI Cohort",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS for local frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to your domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (frontend)
static_dir = Path(__file__).parent.parent / "static"
if static_dir.exists():
    app.mount("/static", StaticFiles(directory=static_dir), name="static")


# ──────────────────────────────────────────────────────────────────────────────
# API Endpoints
# ──────────────────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    """Serve the frontend HTML."""
    index_path = static_dir / "index.html"
    if index_path.exists():
        return FileResponse(index_path)
    return JSONResponse({"error": "Frontend not built"}, status_code=404)


@app.get("/api/candidates", response_model=List[CandidateListItem])
async def list_candidates():
    """Return simplified candidate list for dropdown selector."""
    return get_all_candidates()


@app.post("/api/interview", response_model=InterviewResponse)
async def interview(request: Request):
    """
    Main interview endpoint. Handles both start and continuation.
    Contract:
    - Start: { "sessionId": "...", "candidate": {...} }
    - Continue: { "sessionId": "...", "message": "..." }
    """
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    session_id = body.get("sessionId")
    if not session_id:
        raise HTTPException(status_code=400, detail="sessionId is required")

    # Determine if this is a start or continue request
    if "candidate" in body:
        # START NEW INTERVIEW
        candidate_data = body["candidate"]
        # Validate candidate exists in our data (or accept any valid structure)
        try:
            reply, state = start_interview(candidate_data)
            return InterviewResponse(reply=reply, done=False)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to start interview: {str(e)}")

    elif "message" in body:
        # CONTINUE EXISTING INTERVIEW
        user_message = body["message"]
        if not user_message or not user_message.strip():
            raise HTTPException(status_code=400, detail="message cannot be empty")

        try:
            reply, state, done, feedback = continue_interview(session_id, user_message.strip())
            return InterviewResponse(reply=reply, done=done, feedback=feedback)
        except ValueError as e:
            raise HTTPException(status_code=404, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Interview error: {str(e)}")

    else:
        raise HTTPException(status_code=400, detail="Request must contain either 'candidate' (start) or 'message' (continue)")


@app.get("/api/session/{session_id}")
async def get_session_state(session_id: str):
    """Debug endpoint: inspect session state."""
    state = get_session(session_id)
    if not state:
        raise HTTPException(status_code=404, detail="Session not found")
    return state.to_dict()


@app.delete("/api/session/{session_id}")
async def delete_session_endpoint(session_id: str):
    """Clean up a session."""
    from .engine import delete_session
    deleted = delete_session(session_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"ok": True}


# ──────────────────────────────────────────────────────────────────────────────
# Health Check
# ──────────────────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-interview-agent"}


# ──────────────────────────────────────────────────────────────────────────────
# Main Entry Point (for direct execution)
# ──────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=True)