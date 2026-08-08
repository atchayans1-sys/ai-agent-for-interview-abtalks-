import { AIProvider } from './provider';
import { OpenAIProvider } from './openai-provider';
import { MockAIProvider } from './mock-provider';

export function createAIProvider(): AIProvider {
  const useMock = process.env.USE_MOCK_AI === 'true' || !process.env.OPENAI_API_KEY;
  
  if (useMock) {
    console.log('[AI] Using MockAIProvider (demo mode)');
    return new MockAIProvider();
  }
  
  console.log('[AI] Using OpenAIProvider');
  return new OpenAIProvider();
}