let token = localStorage.getItem('token');

// the same token as a cookie, because <img> requests for question pictures cannot send a header
const setCookie = (t) => {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `token=${t || ''}; path=/questions; max-age=${t ? 604800 : 0}; SameSite=Strict${secure}`;
};
if (token) setCookie(token);

export const setToken = (t) => {
  token = t;
  setCookie(t);
  if (t) localStorage.setItem('token', t);
  else localStorage.removeItem('token');
};

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.details?.join(', ') || data.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}
