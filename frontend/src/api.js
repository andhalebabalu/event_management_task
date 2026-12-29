const TOKEN_KEY = 'eventboard.token';

export const tokenStore = {
  key: TOKEN_KEY,
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onSessionEnd = () => {};
export const setSessionEndHandler = (handler) => { onSessionEnd = handler; };

export class ApiError extends Error {
  constructor(message, { status = 0, code, errors = [] } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = Object.fromEntries(errors.map(({ field, message: text }) => [field, text]));
  }
}

export const api = async (path, { method = 'GET', body, signal } = {}) => {
  const token = tokenStore.get();
  const isForm = body instanceof FormData;
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body && !isForm && { 'Content-Type': 'application/json' }),
      },
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Cannot reach the server. Check your connection and try again.');
  }

  const payload = await response.json().catch(() => null);
  if (response.ok && payload) return payload;
  if (response.status === 401 && token) onSessionEnd(payload, token);
  throw new ApiError(payload?.message ?? 'The server did not respond properly. Try again.', { status: response.status, ...payload });
};
