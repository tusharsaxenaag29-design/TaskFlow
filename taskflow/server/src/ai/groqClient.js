import Groq from 'groq-sdk';
import { config } from '../config/index.js';

let customClient = null;

export const setMockGroqClient = (mockClient) => {
  customClient = mockClient;
};

export const getGroqClient = (timeoutMs = 10000) => {
  if (customClient) {
    return customClient;
  }
  return new Groq({
    apiKey: config.ai.apiKey || 'placeholder-groq-key',
    timeout: timeoutMs,
    maxRetries: 0
  });
};
