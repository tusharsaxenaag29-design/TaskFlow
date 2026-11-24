import api from './api.js';

export const aiService = {
  parseTask: (projectId, text, timezone) => {
    return api.post('/ai/parse-task', { projectId, text, timezone });
  },
  breakdown: (projectId, goal) => {
    return api.post('/ai/breakdown', { projectId, goal });
  },
  suggest: (projectId, title, description) => {
    return api.post('/ai/suggest', { projectId, title, description });
  },
  summary: (projectId) => {
    return api.post('/ai/summary', { projectId });
  }
};
