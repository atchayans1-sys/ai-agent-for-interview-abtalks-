"""
Session storage for interview sessions.
Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
are configured, otherwise falls back to in-memory storage.
"""
import os
import json
from typing import Dict, Any, Optional
from dataclasses import asdict

# Try to import upstash_redis, but don't fail if not installed
try:
    from upstash_redis import Redis
    UPSTASH_AVAILABLE = True
except ImportError:
    UPSTASH_AVAILABLE = False
    Redis = None  # type: ignore


class SessionStore:
    """Abstract session store with Redis and in-memory implementations."""

    def __init__(self):
        self._memory_sessions: Dict[str, Dict[str, Any]] = {}
        self._redis: Optional[Redis] = None
        self._use_redis = False
        self._init_redis()

    def _init_redis(self):
        """Initialize Redis connection if credentials are available."""
        url = os.getenv("UPSTASH_REDIS_REST_URL")
        token = os.getenv("UPSTASH_REDIS_REST_TOKEN")

        if url and token and UPSTASH_AVAILABLE:
            try:
                self._redis = Redis(url=url, token=token)
                # Test connection
                self._redis.ping()
                self._use_redis = True
                print("Upstash Redis connected successfully")
            except Exception as e:
                print(f"Failed to connect to Upstash Redis: {e}. Falling back to in-memory.")
                self._redis = None
                self._use_redis = False
        else:
            if not UPSTASH_AVAILABLE:
                print("upstash-redis not installed. Using in-memory session store.")
            elif not url or not token:
                print("Upstash credentials not set. Using in-memory session store.")
            self._use_redis = False

    def _session_key(self, session_id: str) -> str:
        return f"interview:session:{session_id}"

    def save(self, session_id: str, data: Dict[str, Any]) -> bool:
        """Save session data."""
        if self._use_redis and self._redis:
            try:
                # Store as JSON string with 24h TTL
                self._redis.setex(self._session_key(session_id), 86400, json.dumps(data))
                return True
            except Exception as e:
                print(f"Redis save failed: {e}. Falling back to memory.")
                self._use_redis = False

        # In-memory fallback
        self._memory_sessions[session_id] = data
        return True

    def load(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Load session data."""
        if self._use_redis and self._redis:
            try:
                data = self._redis.get(self._session_key(session_id))
                if data:
                    return json.loads(data) if isinstance(data, str) else data
            except Exception as e:
                print(f"Redis load failed: {e}. Falling back to memory.")
                self._use_redis = False

        # In-memory fallback
        return self._memory_sessions.get(session_id)

    def delete(self, session_id: str) -> bool:
        """Delete session data."""
        if self._use_redis and self._redis:
            try:
                self._redis.delete(self._session_key(session_id))
            except Exception as e:
                print(f"Redis delete failed: {e}")

        # In-memory fallback
        if session_id in self._memory_sessions:
            del self._memory_sessions[session_id]
            return True
        return False

    def exists(self, session_id: str) -> bool:
        """Check if session exists."""
        if self._use_redis and self._redis:
            try:
                return self._redis.exists(self._session_key(session_id)) > 0
            except Exception:
                pass
        return session_id in self._memory_sessions


# Global store instance
_store: Optional[SessionStore] = None


def get_store() -> SessionStore:
    """Get or create the global session store."""
    global _store
    if _store is None:
        _store = SessionStore()
    return _store