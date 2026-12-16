// Client for the TrackFlow API incident-analysis endpoints (services/api).
// With no VITE_API_BASE_URL, requests go to the same origin and the Vite dev
// server proxies /api to the backend (see vite.config.ts).
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export type BreakdownItem = { key: string; count: number; percentage: number };
export type InvalidRule = { rule: string; label: string; count: number };
export type InvalidRecord = { line: number; incident_id: string | null; rules: string[] };
export type ScoreBucket = { score: number; label: string; count: number };

export type IncidentAnalysis = {
  source_file: string;
  analyzed_at: string;
  totals: { total_records: number; valid_records: number; invalid_records: number };
  invalid_breakdown: InvalidRule[];
  invalid_records_detail: InvalidRecord[];
  by_category: BreakdownItem[];
  by_status: BreakdownItem[];
  by_country: BreakdownItem[];
  satisfaction: {
    closed_incidents: number;
    scored_incidents: number;
    average_score: number | null;
    max_score: number;
    distribution: ScoreBucket[];
  };
};

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") return body.detail;
  } catch {
    // Not JSON: fall through to the generic message.
  }
  return `The server answered with an error (${response.status}).`;
}

export async function analyzeIncidentFile(file: File): Promise<IncidentAnalysis> {
  const form = new FormData();
  form.append("file", file, file.name);
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/incidents/analyze`, { method: "POST", body: form });
  } catch {
    throw new Error("Cannot reach the TrackFlow API. Check that services/api is running.");
  }
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function downloadIncidentResults(): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/incidents/results/export`);
  } catch {
    throw new Error("Cannot reach the TrackFlow API. Check that services/api is running.");
  }
  if (!response.ok) throw new Error(await readError(response));
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "incidents-results.csv";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
