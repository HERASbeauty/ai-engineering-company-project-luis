import { useRef, useState, type DragEvent } from "react";
import {
  analyzeIncidentFile,
  downloadIncidentResults,
  type BreakdownItem,
  type IncidentAnalysis,
} from "../api/incidents";
import { PageHeading } from "./PageHeading";

const CATEGORY_LABELS: Record<string, string> = {
  LOST_PARCEL: "Lost parcel",
  DELAYED_DELIVERY: "Delayed delivery",
  WRONG_ADDRESS: "Wrong address",
  RETURN_REQUEST: "Return request",
  DAMAGE: "Damage",
};
const STATUS_LABELS: Record<string, string> = { OPEN: "Open", CLOSED: "Closed", DISCARDED: "Discarded" };
const COUNTRY_LABELS: Record<string, string> = { US: "United States", ES: "Spain" };

function Breakdown({
  title,
  items,
  labels,
}: {
  title: string;
  items: BreakdownItem[];
  labels: Record<string, string>;
}) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <section className="panel incident-panel" aria-label={title}>
      <h2 className="incident-panel__title">{title}</h2>
      <ul className="bar-list">
        {items.map((item) => (
          <li key={item.key}>
            <div className="bar-list__row">
              <span>
                {labels[item.key] ?? item.key} <code>{item.key}</code>
              </span>
              <strong>
                {item.count} <span className="bar-list__pct">{item.percentage.toFixed(1)}%</span>
              </strong>
            </div>
            <div className="bar-list__track" aria-hidden="true">
              <div className="bar-list__fill" style={{ width: `${(item.count / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function IncidentAnalysisPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<IncidentAnalysis | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please choose a .csv file exported from the helpdesk.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      setAnalysis(await analyzeIncidentFile(file));
    } catch (err) {
      setAnalysis(null);
      setError(err instanceof Error ? err.message : "The analysis failed.");
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  }

  async function onDownload() {
    setDownloading(true);
    setError(null);
    try {
      await downloadIncidentResults();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The download failed.");
    } finally {
      setDownloading(false);
    }
  }

  const invalidRules = analysis?.invalid_breakdown.filter((rule) => rule.count > 0) ?? [];
  const sat = analysis?.satisfaction;
  const maxScoreCount = Math.max(1, ...(sat?.distribution.map((d) => d.count) ?? [1]));

  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER EXPERIENCE"
        title="Incident analysis"
        description="Upload a helpdesk incident export (CSV) to check data quality and see volume, status and satisfaction. The file is analysed by the TrackFlow API; customer e-mails are never shown or exported."
      />

      <div
        className={`dropzone${dragging ? " dropzone--active" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <span aria-hidden="true" className="dropzone__icon">⇪</span>
        <p>
          <strong>Drag and drop the incidents CSV here</strong>
          <br />
          or choose it from your computer
        </p>
        <button
          className="primary-button"
          disabled={loading}
          onClick={() => inputRef.current?.click()}
          type="button"
        >
          {loading ? "Analysing…" : "Choose CSV file"}
        </button>
        <input
          accept=".csv,text/csv"
          aria-label="Incident CSV file"
          className="sr-only"
          onChange={(event) => void handleFile(event.target.files?.[0])}
          ref={inputRef}
          type="file"
        />
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          <strong>Could not complete the request.</strong> {error}
        </div>
      )}

      {analysis && sat && (
        <>
          <div className="section-label incident-results-heading">
            <div>
              <p className="eyebrow">RESULTS</p>
              <h2>{analysis.source_file}</h2>
            </div>
            <button className="secondary-button" disabled={downloading} onClick={onDownload} type="button">
              {downloading ? "Preparing…" : "⤓ Download results (CSV)"}
            </button>
          </div>

          <section className="incident-metrics" aria-label="General metrics">
            <article className="metric-card">
              <span>Total records</span>
              <strong>{analysis.totals.total_records}</strong>
              <small>Rows in the file</small>
            </article>
            <article className="metric-card metric-card--good">
              <span>Valid records</span>
              <strong>{analysis.totals.valid_records}</strong>
              <small>Used for every metric below</small>
            </article>
            <article className={`metric-card${analysis.totals.invalid_records ? " metric-card--warn" : ""}`}>
              <span>Invalid / incomplete</span>
              <strong>{analysis.totals.invalid_records}</strong>
              <small>Excluded from the analysis</small>
            </article>
            <article className="metric-card">
              <span>Average satisfaction</span>
              <strong>
                {sat.average_score === null ? "n/a" : sat.average_score.toFixed(2)}
                <em> / {sat.max_score}</em>
              </strong>
              <small>
                {sat.scored_incidents} of {sat.closed_incidents} closed incidents scored
              </small>
            </article>
          </section>

          {analysis.totals.invalid_records > 0 ? (
            <section className="alert alert--warn" aria-label="Invalid records">
              <strong>
                {analysis.totals.invalid_records} invalid record
                {analysis.totals.invalid_records === 1 ? "" : "s"} found and excluded from the metrics.
              </strong>
              <ul className="invalid-list">
                {invalidRules.map((rule) => (
                  <li key={rule.rule}>
                    <span>{rule.label}</span>
                    <strong>{rule.count}</strong>
                  </li>
                ))}
              </ul>
              <details>
                <summary>Show affected rows</summary>
                <ul className="invalid-rows">
                  {analysis.invalid_records_detail.map((record) => (
                    <li key={record.line}>
                      Line {record.line}
                      {record.incident_id ? ` · ${record.incident_id}` : ""} —{" "}
                      {record.rules
                        .map((id) => analysis.invalid_breakdown.find((r) => r.rule === id)?.label ?? id)
                        .join(", ")}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          ) : (
            <div className="alert alert--ok" role="status">
              All records are valid.
            </div>
          )}

          <div className="incident-grid">
            <Breakdown title="By category" items={analysis.by_category} labels={CATEGORY_LABELS} />
            <Breakdown title="By status" items={analysis.by_status} labels={STATUS_LABELS} />
            <Breakdown title="By country" items={analysis.by_country} labels={COUNTRY_LABELS} />
            <section className="panel incident-panel" aria-label="Satisfaction index">
              <h2 className="incident-panel__title">Satisfaction index (closed incidents)</h2>
              <ul className="bar-list">
                {sat.distribution.map((bucket) => (
                  <li key={bucket.score}>
                    <div className="bar-list__row">
                      <span>
                        Score {bucket.score} · {bucket.label}
                      </span>
                      <strong>{bucket.count}</strong>
                    </div>
                    <div className="bar-list__track" aria-hidden="true">
                      <div
                        className="bar-list__fill bar-list__fill--score"
                        style={{ width: `${(bucket.count / maxScoreCount) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </>
  );
}
