// lib/staffFetch.ts (browser only) — fetch for the staff dashboard. When the login has expired (401) it opens
// the sign-in page, and the promise never settles, so the page being left doesn't flash an error first.
export async function staffFetch(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (res.status !== 401) return res;
  window.location.href = "/admin/login?expired=1";
  return new Promise<Response>(() => {});
}
