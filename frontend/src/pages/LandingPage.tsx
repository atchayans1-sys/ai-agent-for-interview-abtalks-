import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { Candidate } from '../types';

export function LandingPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getCandidates()
      .then(data => {
        setCandidates(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="page items-center justify-center">
        <div className="spinner" style={{ width: 40, height: 40 }} />
        <p className="mt-4 text-muted">Loading candidates...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page items-center justify-center">
        <div className="card p-8 text-center">
          <h2 className="mb-4">Failed to load candidates</h2>
          <p className="text-muted mb-6">{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container py-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary)' }}>
            AI Technical Interview
          </h1>
          <Link to="/candidates" className="btn btn-primary">
            Start Interview
          </Link>
        </div>
      </header>

      <main className="flex-1 container py-12">
        <section className="text-center mb-12">
          <h1 className="mb-4">Adaptive AI Technical Interviewer</h1>
          <p className="text-lg text-muted max-w-2xl mx-auto mb-8">
            Experience a realistic technical interview that adapts to your responses. 
            Our AI analyzes your answers in real-time, adjusts difficulty, and provides 
            personalized feedback based on the curriculum you've studied.
          </p>
          <Link to="/candidates" className="btn btn-primary btn-lg">
            Begin Interview
          </Link>
        </section>

        <section>
          <h2 className="mb-6">Select a Candidate Profile</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {candidates.map(candidate => (
              <Link key={candidate.id} to={`/candidates/${candidate.id}`} className="card card-hover p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="font-semibold">{candidate.name}</h3>
                    <p className="text-sm text-muted">{candidate.role}</p>
                  </div>
                  <span className="badge badge-primary">{candidate.experience} yrs</span>
                </div>
                <div className="flex gap-2 text-sm text-muted">
                  <span>{candidate.education}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-6">
        <div className="container text-center text-sm text-muted">
          AI-Powered Adaptive Technical Interview Platform
        </div>
      </footer>
    </div>
  );
}