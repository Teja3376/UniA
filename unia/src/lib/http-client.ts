import { create } from 'axios';

import { authClient } from './auth-client';
import { ApiRequestError, normalizeError } from './errors';

// One literal base URL, like MoneyTear. The UniA API runs on port 8000.
export const API_BASE_URL = 'http://localhost:8000/api';

export const api = create({
  baseURL: API_BASE_URL,
  timeout: 20_000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

// Attach the Neon Auth JWT to every request. Neon Auth puts it in session.token
// (the same thing the SDK's getJWTToken() returns); getSession() is cached by the client.
api.interceptors.request.use(async (config) => {
  const { data } = await authClient.getSession();
  const token = data?.session?.token;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

// Every failure becomes an ApiRequestError with the API's message.
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(new ApiRequestError(normalizeError(error))),
);

export default api;
