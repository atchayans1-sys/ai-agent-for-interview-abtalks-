"""
Vercel serverless entry point for the FastAPI app.
This file is imported by Vercel's Python runtime.
"""
from app.main import app

# Vercel expects the FastAPI app to be available as `app`
# No additional configuration needed