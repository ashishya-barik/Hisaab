// Browser helper for calling our API. Throws an Error with a readable message when something fails.
export async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  if (res.status === 401 && !/^\/(login|register)/.test(location.pathname)) location.assign('/login'); // session ended
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}