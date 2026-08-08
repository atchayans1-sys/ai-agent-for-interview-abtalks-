"""
Interview Engine: system prompt construction, session handling, LLM interaction,
hidden-tag parsing, minimum enforcement, feedback generation.

Key design: The LLM returns a hidden trailing tag <|state|>{JSON}</|state|>
that the server parses to track which curriculum day was addressed, whether a
new question was asked, and whether the model thinks the interview should end.
Server ENFORCES minimums (8 questions, 4 distinct days) and hard cap (15 questions)
rather than trusting the model's "ready to end" signal alone.
"""
import json
import re
import uuid
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, field, asdict

import anthropic
from anthropic import Anthropic

from .curriculum import build_candidate_context, get_struggle_days, get_easy_days
from .store import get_store

# ──────────────────────────────────────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────────────────────────────────────

MODEL = "claude-sonnet-4-6"
MAX_TOKENS = 1024
MIN_QUESTIONS = 8
MIN_DISTINCT_DAYS = 4
MAX_QUESTIONS = 15  # hard cap

# ──────────────────────────────────────────────────────────────────────────────
# Data Structures
# ──────────────────────────────────────────────────────────────────────────────

@dataclass
class SessionState:
    """Server-side interview session state."""
    session_id: str
    candidate: Dict[str, Any]
    messages: List[Dict[str, str]] = field(default_factory=list)  # full transcript for LLM
    questions_asked: int = 0
    days_probed: set = field(default_factory=set)  # distinct curriculum days addressed
    day_depth: Dict[int, int] = field(default_factory=dict)  # day -> probe count
    struggle_days: List[int] = field(default_factory=list)
    easy_days: List[int] = field(default_factory=list)
    interview_started: bool = False
    ended: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "session_id": self.session_id,
            "candidate": self.candidate,
            "messages": self.messages,
            "questions_asked": self.questions_asked,
            "days_probed": list(self.days_probed),
            "day_depth": self.day_depth,
            "struggle_days": self.struggle_days,
            "easy_days": self.easy_days,
            "interview_started": self.interview_started,
            "ended": self.ended,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "SessionState":
        state = cls(
            session_id=data["session_id"],
            candidate=data["candidate"],
            messages=data.get("messages", []),
            questions_asked=data.get("questions_asked", 0),
            days_probed=set(data.get("days_probed", [])),
            day_depth=data.get("day_depth", {}),
            struggle_days=data.get("struggle_days", []),
            easy_days=data.get("easy_days", []),
            interview_started=data.get("interview_started", False),
            ended=data.get("ended", False),
        )
        return state


@dataclass
class LLMTurnResult:
    """Parsed result from a single LLM turn."""
    reply: str           # user-facing reply (hidden tag stripped)
    day_addressed: Optional[int]
    asked_question: bool
    model_wants_end: bool
    raw_response: str    # full raw response including hidden tag


# ──────────────────────────────────────────────────────────────────────────────
# System Prompt Construction
# ──────────────────────────────────────────────────────────────────────────────

def build_system_prompt(candidate: Dict[str, Any], state: SessionState) -> str:
    """
    Build the system prompt for the interview LLM.
    Includes candidate context, interview rules, and hidden-tag instructions.
    """
    candidate_context = build_candidate_context(candidate)
    struggle_days = get_struggle_days(candidate)
    easy_days = get_easy_days(candidate)

    # Progress summary for the model
    progress = f"""
INTERVIEW PROGRESS:
- Questions asked so far: {state.questions_asked} (minimum required: {MIN_QUESTIONS}, hard cap: {MAX_QUESTIONS})
- Distinct curriculum days probed: {len(state.days_probed)} (minimum required: {MIN_DISTINCT_DAYS})
- Days probed with depth: {json.dumps(state.day_depth)}
"""

    prompt = f"""You are an expert technical interviewer conducting a realistic, adaptive, multi-turn interview for the ABTalks AI Cohort (31-day program).

CANDIDATE PROFILE:
{candidate_context}

STRUGGLE DAYS (skipped or high attempts ≥3): {struggle_days}
EASY DAYS (passed first try): {easy_days}

{progress}

INTERVIEW RULES:
1. Conduct a CONVERSATIONAL technical interview — not a quiz. Ask one question at a time. Follow up naturally.
2. PRIORITIZE probing struggle days carefully (understand gaps, misconceptions). Use easy days for DEPTH follow-ups (test real understanding vs. surface familiarity).
3. Cover at least {MIN_DISTINCT_DAYS} distinct curriculum days across at least {MIN_QUESTIONS} questions total.
4. Maximum {MAX_QUESTIONS} questions — after that, you MUST wrap up.
5. Maintain full conversation context. Reference previous answers. Build on them.
6. Be professional, encouraging, but rigorous. Like a real senior engineer interviewing a peer.

HIDDEN STATE TAG (REQUIRED):
At the END of EVERY response, you MUST append a hidden tag with structured state.
The server parses this and strips it before showing your reply to the candidate.

Format:
<|state|>{{
  "day_addressed": <int|null>,        // Which curriculum day (1-31) this turn primarily addresses
  "asked_question": <bool>,           // Did you pose a NEW question to the candidate this turn?
  "model_wants_end": <bool>           // Do you think the interview is ready to conclude?
}}</|state|>

EXAMPLE:
"Great answer. Let me dig deeper on Day 10's retrieval engine... [your question here]
<|state|>{{\"day_addressed\": 10, \"asked_question\": true, \"model_wants_end\": false}}</|state|>"

IMPORTANT:
- The server ENFORCES minimums and caps. Your "model_wants_end" is advisory only.
- Always include the tag. Never put it in markdown fences. Just append it raw.
- If you're not addressing a specific day (e.g., intro, wrap-up), use null for day_addressed.
"""
    return prompt.strip()


# ──────────────────────────────────────────────────────────────────────────────
# Hidden Tag Parsing
# ──────────────────────────────────────────────────────────────────────────────

STATE_TAG_PATTERN = re.compile(r"<\|state\|>(\{.*?\})<\/\|state\|>", re.DOTALL)


def parse_llm_response(raw: str) -> LLMTurnResult:
    """
    Parse the LLM response, extracting the hidden state tag and cleaning the reply.
    """
    match = STATE_TAG_PATTERN.search(raw)
    if match:
        try:
            state_json = match.group(1)
            state_data = json.loads(state_json)
            # Strip the tag from the reply
            reply = raw[:match.start()].rstrip()
        except json.JSONDecodeError:
            # Fallback if tag is malformed
            reply = raw
            state_data = {
                "day_addressed": None,
                "asked_question": False,
                "model_wants_end": False,
            }
    else:
        # No tag found — fallback
        reply = raw
        state_data = {
            "day_addressed": None,
            "asked_question": False,
            "model_wants_end": False,
        }

    return LLMTurnResult(
        reply=reply,
        day_addressed=state_data.get("day_addressed"),
        asked_question=state_data.get("asked_question", False),
        model_wants_end=state_data.get("model_wants_end", False),
        raw_response=raw,
    )


# ──────────────────────────────────────────────────────────────────────────────
# Session Management
# ──────────────────────────────────────────────────────────────────────────────

# In-memory fallback (used when Redis not available)
_sessions: Dict[str, SessionState] = {}


def _get_store():
    """Get the session store (Redis or in-memory)."""
    return get_store()


def create_session(candidate: Dict[str, Any]) -> SessionState:
    """Create a new interview session."""
    session_id = str(uuid.uuid4())[:8]
    struggle_days = get_struggle_days(candidate)
    easy_days = get_easy_days(candidate)

    state = SessionState(
        session_id=session_id,
        candidate=candidate,
        struggle_days=struggle_days,
        easy_days=easy_days,
    )
    store = _get_store()
    store.save(session_id, state.to_dict())
    return state


def get_session(session_id: str) -> Optional[SessionState]:
    """Retrieve a session by ID."""
    store = _get_store()
    data = store.load(session_id)
    if data:
        return SessionState.from_dict(data)
    # Fallback to in-memory (for backward compatibility)
    return _sessions.get(session_id)


def delete_session(session_id: str) -> bool:
    """Delete a session (cleanup)."""
    store = _get_store()
    store.delete(session_id)
    if session_id in _sessions:
        del _sessions[session_id]
        return True
    return False


def _save_session(state: SessionState) -> None:
    """Persist session state to store."""
    store = _get_store()
    store.save(state.session_id, state.to_dict())
    # Also keep in memory for fast access
    _sessions[state.session_id] = state


# ──────────────────────────────────────────────────────────────────────────────
# LLM Interaction
# ──────────────────────────────────────────────────────────────────────────────

_client: Optional[Anthropic] = None


def get_client() -> Anthropic:
    """Get or create the Anthropic client."""
    global _client
    if _client is None:
        _client = Anthropic()
    return _client


def call_llm(system_prompt: str, messages: List[Dict[str, str]]) -> str:
    """
    Call the Anthropic API and return the raw response text.
    """
    client = get_client()
    response = client.messages.create(
        model=MODEL,
        max_tokens=MAX_TOKENS,
        system=system_prompt,
        messages=messages,
    )
    # Concatenate all text blocks
    return "".join(block.text for block in response.content if block.type == "text")


# ──────────────────────────────────────────────────────────────────────────────
# Interview Flow: Start, Turn, End
# ──────────────────────────────────────────────────────────────────────────────

def start_interview(candidate: Dict[str, Any]) -> Tuple[str, SessionState]:
    """
    Start a new interview session. Returns (reply, session_state).
    """
    state = create_session(candidate)
    system_prompt = build_system_prompt(candidate, state)

    # Initial message from interviewer
    messages = [
        {"role": "user", "content": "Begin the interview. Introduce yourself and ask your first question."}
    ]

    raw_response = call_llm(system_prompt, messages)
    result = parse_llm_response(raw_response)

    # Update session state
    state.messages.append({"role": "user", "content": "Begin the interview. Introduce yourself and ask your first question."})
    state.messages.append({"role": "assistant", "content": result.raw_response})
    state.interview_started = True

    if result.asked_question:
        state.questions_asked += 1
    if result.day_addressed:
        state.days_probed.add(result.day_addressed)
        state.day_depth[result.day_addressed] = state.day_depth.get(result.day_addressed, 0) + 1

    _save_session(state)
    return result.reply, state


def continue_interview(session_id: str, user_message: str) -> Tuple[str, SessionState, bool, Optional[Dict]]:
    """
    Continue an existing interview. Returns (reply, state, done, feedback).
    """
    state = get_session(session_id)
    if not state:
        raise ValueError(f"Session {session_id} not found")
    if state.ended:
        raise ValueError(f"Session {session_id} already ended")

    system_prompt = build_system_prompt(state.candidate, state)

    # Build messages for LLM: system prompt is separate, messages array contains conversation
    messages = state.messages + [{"role": "user", "content": user_message}]

    raw_response = call_llm(system_prompt, messages)
    result = parse_llm_response(raw_response)

    # Update session state
    state.messages.append({"role": "user", "content": user_message})
    state.messages.append({"role": "assistant", "content": result.raw_response})

    if result.asked_question:
        state.questions_asked += 1
    if result.day_addressed:
        state.days_probed.add(result.day_addressed)
        state.day_depth[result.day_addressed] = state.day_depth.get(result.day_addressed, 0) + 1

    # Check if interview should end (server-enforced)
    should_end = _should_end_interview(state, result.model_wants_end)

    feedback = None
    if should_end:
        state.ended = True
        feedback = generate_feedback(state)
        # Final reply gets the "Interview completed." prefix
        final_reply = "Interview completed.\n\n" + result.reply
        _save_session(state)
        return final_reply, state, True, feedback

    _save_session(state)
    return result.reply, state, False, None


def _should_end_interview(state: SessionState, model_wants_end: bool) -> bool:
    """
    Server-side enforcement of interview termination criteria.
    Ends when: model agrees AND minimums met, OR hard cap reached.
    """
    # Hard cap always wins
    if state.questions_asked >= MAX_QUESTIONS:
        return True

    # Minimums not met yet — continue regardless of model
    if state.questions_asked < MIN_QUESTIONS:
        return False
    if len(state.days_probed) < MIN_DISTINCT_DAYS:
        return False

    # Minimums met — respect model's judgment
    return model_wants_end


# ──────────────────────────────────────────────────────────────────────────────
# Feedback Generation (Second LLM Call)
# ──────────────────────────────────────────────────────────────────────────────

FEEDBACK_SYSTEM_PROMPT = """You are an expert technical interviewer writing structured feedback after a completed interview.

Given the full interview transcript and the candidate's profile, produce a JSON object with exactly these fields:
- "summary": 2-3 sentence overall assessment
- "strengths": array of 3-5 specific, evidence-based strengths (reference specific days/topics)
- "gaps": array of 3-5 specific areas for improvement (reference specific days/topics)
- "next": array of 3-5 actionable next steps for the candidate

Rules:
- Output ONLY valid JSON. No markdown fences. No extra commentary.
- Be specific: cite day numbers, topics, and concrete observations from the transcript.
- Strengths should reflect demonstrated depth, not just "knows X".
- Gaps should be actionable: "shallow on Day 10 retrieval" not "needs more practice".
- Next steps should be concrete: "Implement a hybrid retrieval pipeline combining SQL + vector search" not "study retrieval". """


def generate_feedback(state: SessionState) -> Dict[str, Any]:
    """
    Generate structured feedback via a second LLM call.
    Returns the parsed JSON feedback object.
    """
    # Build transcript for feedback generation
    transcript_lines = []
    for msg in state.messages:
        role = "Interviewer" if msg["role"] == "assistant" else "Candidate"
        # Strip hidden tags from transcript for cleaner feedback context
        content = STATE_TAG_PATTERN.sub("", msg["content"]).strip()
        if content:
            transcript_lines.append(f"{role}: {content}")

    transcript = "\n\n".join(transcript_lines)

    candidate = state.candidate
    candidate_summary = f"{candidate['member']['name']}, {candidate['member']['jobRole']}, {candidate['member']['yearsExperience']} yrs exp"

    user_prompt = f"""CANDIDATE: {candidate_summary}
DAYS PROBED: {sorted(state.days_probed)}
QUESTIONS ASKED: {state.questions_asked}

FULL TRANSCRIPT:
{transcript}

Produce the feedback JSON now."""

    client = get_client()
    response = client.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=FEEDBACK_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_prompt}],
    )

    raw_feedback = "".join(block.text for block in response.content if block.type == "text")

    # Parse JSON (strip any accidental markdown)
    raw_feedback = raw_feedback.strip()
    if raw_feedback.startswith("```"):
        raw_feedback = raw_feedback.strip("`")
        if raw_feedback.startswith("json"):
            raw_feedback = raw_feedback[4:].strip()

    try:
        feedback = json.loads(raw_feedback)
        # Validate required fields
        required = ["summary", "strengths", "gaps", "next"]
        for field in required:
            if field not in feedback:
                feedback[field] = [] if field != "summary" else "Feedback generation incomplete."
        return feedback
    except json.JSONDecodeError:
        # Fallback feedback if parsing fails
        return {
            "summary": "Interview completed but feedback generation encountered an error.",
            "strengths": ["Completed the interview process"],
            "gaps": ["Unable to generate detailed feedback"],
            "next": ["Review interview transcript manually"],
        }