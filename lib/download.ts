// lib/download.ts (browser only) — download a staff export with fetch, so an error or an empty
// result can be shown in the dashboard instead of on a blank page.

/** Saves the file and returns null, or returns the message to show. The server names the file. */
export async function downloadExport(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.status === 401) {
      window.location.href = "/admin/login";
      return null;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return data.message || "Export failed. Please try again.";
    }
    const href = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = href;
    a.download = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "indigo-export.xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 10_000); // Safari still reads it after click()
    return null;
  } catch {
    return "Network error. Please try again.";
  }
}
