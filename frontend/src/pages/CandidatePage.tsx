import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { CandidateDetail, Mission } from '../types';

export function CandidatePage() {
  const { id } = useParams<{ id: string }>();
  const [candidate, setCandidate] = useState<CandidateDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api.getCandidate(id)
      .then(data => {
        setCandidate(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="page items-center justify-center">
        <div className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (error || !candidate) {
    return (
      <div className="page items-center justify-center">
        <div className="card p-8 text-center">
          <h2 className="mb-4">Candidate not found</h2>
          <Link to="/candidates" className="btn btn-primary">Back to Candidates</Link>
        </div>
      </div>
    );
  }

  const passedMissions = candidate.missions.filter(m => m.passed).length;
  const failedMissions = candidate.missions.filter(m => m.passed === false).length;
  const skippedMissions = candidate.missions.filter(m => m.skipped).length;

  const strongMissions = candidate.missions
    .filter(m => m.passed && m.attempts <= 2)
    .slice(0, 5);

  const weakMissions = candidate.missions
    .filter(m => m.passed === false || m.attempts > 3)
    .slice(0, 5);

  const handleStartInterview = () => {
    window.location.href = `/interview/${candidate.member.id}`;
  };

  return (
    <div className="page">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="container py-6 flex justify-between items-center">
          <Link to="/" className="btn btn-ghost">← Back</Link>
          <h1 className="text-xl font-bold">Candidate Profile</h1>
          <button onClick={handleStartInterview} className="btn btn-primary">
            Start Interview
          </button>
        </div>
      </header>

      <main className="flex-1 container py-8">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="card p-6">
            <h2 className="mb-4">Profile</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-sm text-muted">Name</dt>
                <dd className="font-medium">{candidate.member.name}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Role</dt>
                <dd className="font-medium">{candidate.member.jobRole}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Experience</dt>
                <dd className="font-medium">{candidate.member.yearsExperience} years</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Education</dt>
                <dd className="font-medium">{candidate.member.education}</dd>
              </div>
            </dl>
          </div>

          <div className="card p-6">
            <h2 className="mb-4">Learning Signals</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
              <div className="text-center p-4 bg-[var(--color-bg)] rounded-lg">
                <div className="text-3xl font-bold" style={{ color: 'var(--color-primary)' }}>
                  {candidate.signals.commitDays}
                </div>
                <div className="text-sm text-muted">Commit Days</div>
              </div>
              <div className="text-center p-4 bg-[var(--color-bg)] rounded-lg">
                <div className="text-3xl font-bold" style={{ color: 'var(--color-success)' }}>
                  {candidate.signals.missionsCompleted}
                </div>
                <div className="text-sm text-muted">Missions Completed</div>
              </div>
              <div className="text-center p-4 bg-[var(--color-bg)] rounded-lg">
                <div className="text-3xl font-bold" style={{ color: 'var(--color-warning)' }}>
                  {candidate.signals.missionsFirstTry}
                </div>
                <div className="text-sm text-muted">First Try</div>
              </div>
            </div>
          </div>

          <div className="card p-6" style={{ gridColumn: '1 / -1' }}>
            <h2 className="mb-4">Mission History ({passedMissions} passed, {failedMissions} failed, {skippedMissions} skipped)</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
              {candidate.missions.map(mission => (
                <div key={mission.day} className="flex items-center gap-3 p-3 bg-[var(--color-bg)] rounded-lg">
                  <span className="text-sm font-medium text-muted" style={{ width: '60px' }}>
                    Day {mission.day}
                  </span>
                  <span className="flex-1 text-sm" style={{ 
                    color: mission.passed ? 'var(--color-success)' : 
                           mission.skipped ? 'var(--color-text-muted)' : 'var(--color-error)' 
                  }}>
                    {mission.title}
                  </span>
                  <span className="text-xs text-muted">
                    {mission.attempts} attempt{mission.attempts !== 1 ? 's' : ''}
                  </span>
                  {mission.skipped && <span className="badge badge-neutral">Skipped</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h3 className="mb-3" style={{ color: 'var(--color-success)' }}>Strong Areas</h3>
            <div className="flex flex-wrap gap-2">
              {strongMissions.length > 0 ? (
                strongMissions.map(m => (
                  <span key={m.day} className="badge badge-success">{m.title}</span>
                ))
              ) : (
                <span className="text-sm text-muted">No strong areas identified</span>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h3 className="mb-3" style={{ color: 'var(--color-error)' }}>Areas for Improvement</h3>
            <div className="flex flex-wrap gap-2">
              {weakMissions.length > 0 ? (
                weakMissions.map(m => (
                  <span key={m.day} className="badge badge-error">{m.title} ({m.attempts} attempts)</span>
                ))
              ) : (
                <span className="text-sm text-muted">No weak areas identified</span>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}