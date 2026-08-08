import fs from 'fs';
import path from 'path';
import { Candidate, CandidatesData } from '../types/candidate';
import { Curriculum } from '../types/curriculum';

const DATA_DIR = path.join(process.cwd(), 'data');

export function loadCandidates(): CandidatesData {
  const filePath = path.join(DATA_DIR, 'candidates.json');
  if (!fs.existsSync(filePath)) {
    throw new Error(`Candidates file not found at ${filePath}`);
  }
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data) as CandidatesData;
}

export function loadCurriculum(): Curriculum {
  const filePath = path.join(DATA_DIR, 'curriculum.json');
  if (!fs.existsSync(filePath)) {
    throw new Error(`Curriculum file not found at ${filePath}`);
  }
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data) as Curriculum;
}

export function getCandidateById(candidates: CandidatesData, id: string): Candidate | undefined {
  return candidates.candidates.find(c => c.member.id === id);
}

export function getCandidateNames(candidates: CandidatesData): { id: string; name: string; role: string }[] {
  return candidates.candidates.map(c => ({
    id: c.member.id,
    name: c.member.name,
    role: c.member.jobRole
  }));
}