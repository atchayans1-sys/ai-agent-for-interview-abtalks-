import { Routes, Route } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { CandidatePage } from './pages/CandidatePage';
import { InterviewPage } from './pages/InterviewPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/candidates" element={<LandingPage />} />
      <Route path="/candidates/:id" element={<CandidatePage />} />
      <Route path="/interview/:candidateId" element={<InterviewPage />} />
    </Routes>
  );
}