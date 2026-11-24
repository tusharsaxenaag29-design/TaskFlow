import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.API_URL || 'http://localhost:5000/api';

export const options = {
  vus: 20,
  duration: '30s',
  thresholds: {
    // Phase 7 requirement: 20 VUs, p95 < 1s on board, task list, stats
    'http_req_duration{endpoint:board}': ['p(95)<1000'],
    'http_req_duration{endpoint:tasks}': ['p(95)<1000'],
    'http_req_duration{endpoint:stats}': ['p(95)<1000'],
    http_req_failed: ['rate<0.01']
  }
};

export function setup() {
  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({
      email: 'demo@taskflow.com',
      password: 'demo1234'
    }),
    {
      headers: { 'Content-Type': 'application/json' }
    }
  );

  check(loginRes, {
    'login succeeded (200)': (r) => r.status === 200
  });

  const loginData = loginRes.json();
  const token = loginData.token;

  // Retrieve projects to pick the first active project
  const projRes = http.get(`${BASE_URL}/projects`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  check(projRes, {
    'projects listed (200)': (r) => r.status === 200
  });

  const projects = projRes.json();
  const projectId = projects && projects.length > 0 ? projects[0].id : 1;

  return { token, projectId };
}

export default function (data) {
  const headers = {
    Authorization: `Bearer ${data.token}`,
    'Content-Type': 'application/json'
  };

  // 1. Board / Project details endpoint
  const boardRes = http.get(`${BASE_URL}/projects/${data.projectId}`, {
    headers,
    tags: { endpoint: 'board' }
  });
  check(boardRes, {
    'board status 200': (r) => r.status === 200
  });

  // 2. Task list endpoint (with sorting/filtering support)
  const tasksRes = http.get(`${BASE_URL}/projects/${data.projectId}/tasks?sortBy=position&order=asc`, {
    headers,
    tags: { endpoint: 'tasks' }
  });
  check(tasksRes, {
    'tasks status 200': (r) => r.status === 200
  });

  // 3. Stats / Analytics endpoint
  const statsRes = http.get(`${BASE_URL}/projects/${data.projectId}/stats`, {
    headers,
    tags: { endpoint: 'stats' }
  });
  check(statsRes, {
    'stats status 200': (r) => r.status === 200
  });

  sleep(1);
}
