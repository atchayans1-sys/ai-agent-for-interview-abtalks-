const API_BASE = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  getCandidates: () => request<{ id: string; name: string; role: string; experience: number; education: string }[]>('/candidates'),
  
  getCandidate: (id: string) => request<any>(`/candidates/${id}`),
  
  startInterview: (sessionId: string, candidate: any) => 
    request<{ reply: string; done: boolean }>('/interview', {
      method: 'POST',
      body: JSON.stringify({ sessionId, candidate })
    }),
  
  sendMessage: (sessionId: string, message: string) =>
    request<{ reply: string; done: boolean; feedback?: any }>('/interview', {
      method: 'POST',
      body: JSON.stringify({ sessionId, message })
    }),
  
  healthCheck: () => request<{ status: string }>('/health')
};