// Single place that talks to the backend. Token lives in localStorage.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export const getToken = () => localStorage.getItem("token");

async function request(path, { method = "GET", body, form, auth = true, raw = false } = {}) {
  const headers = {};
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form; // FormData: browser sets the multipart boundary
  else if (body !== undefined) { headers["Content-Type"] = "application/json"; payload = JSON.stringify(body); }

  let res;
  try { res = await fetch(`${API_URL}${path}`, { method, headers, body: payload }); }
  catch { throw new Error("Cannot reach the server. Is the backend running?"); }

  if (raw) { if (!res.ok) throw new Error(`Request failed (${res.status})`); return res; }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && auth && token) window.dispatchEvent(new Event("auth:expired"));
  if (!res.ok) {
    const e = new Error(data.message || data.error || `Request failed (${res.status})`);
    e.status = res.status; e.data = data; throw e;
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: "POST", body }),
  put: (p, body) => request(p, { method: "PUT", body }),
  patch: (p, body) => request(p, { method: "PATCH", body }),
  del: (p) => request(p, { method: "DELETE" }),
  upload: (p, form, method = "POST") => request(p, { method, form }),
  publicUpload: (p, form) => request(p, { method: "POST", form, auth: false }),
  login: (body) => request("/api/users/login", { method: "POST", body, auth: false }),
  // download a protected file (PDF, CSV) and save it
  async download(p, filename) {
    const res = await request(p, { raw: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: filename || "download" });
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  },
  // fetch a protected file as an object URL (for inline preview)
  async blobUrl(p) { const res = await request(p, { raw: true }); return URL.createObjectURL(await res.blob()); },
};
