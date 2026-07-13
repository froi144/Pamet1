import { useState } from 'react';

/**
 * SRS 5.0 — Generate Reports.
 * 5.1–5.3 Reports Center split into three generation cards (Membership, CPD,
 * Organizational). Each card has a date-range picker and Export (PDF/CSV)
 * actions. Generation is mocked with a short "processing" state + toast.
 */
const REPORTS = [
  {
    key: 'membership',
    title: 'Membership Reports',
    desc: 'New registrations, renewals, active vs. inactive members, and demographics.',
    icon: 'fa-id-card',
    tone: 'green',
  },
  {
    key: 'cpd',
    title: 'CPD Reports',
    desc: 'Continuing Professional Development hours, seminars attended, and compliance.',
    icon: 'fa-graduation-cap',
    tone: 'blue',
  },
  {
    key: 'organizational',
    title: 'Organizational Reports',
    desc: 'Chapter finances, event participation, and overall engagement summaries.',
    icon: 'fa-building',
    tone: 'amber',
  },
];

export default function ReportsSection({ notify }) {
  const today = new Date().toISOString().slice(0, 10);
  const firstOfYear = `${new Date().getFullYear()}-01-01`;

  // Per-card date range + busy state.
  const [ranges, setRanges] = useState(
    Object.fromEntries(REPORTS.map((r) => [r.key, { from: firstOfYear, to: today }]))
  );
  const [busy, setBusy] = useState(null); // `${key}:${format}` | null

  function setRange(key, field, value) {
    setRanges((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  }

  function generate(report, format) {
    const range = ranges[report.key];
    if (range.from > range.to) {
      notify('Start date must be before the end date.');
      return;
    }
    const tag = `${report.key}:${format}`;
    setBusy(tag);
    // Simulate report generation before the backend exists.
    setTimeout(() => {
      setBusy(null);
      notify(`${report.title} exported as ${format.toUpperCase()} (${range.from} → ${range.to}).`);
    }, 900);
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Reports Center</h1>
          <p className="adm-section-subtitle">Generate and export membership, CPD, and organizational reports.</p>
        </div>
      </div>

      <div className="adm-report-grid">
        {REPORTS.map((report) => {
          const range = ranges[report.key];
          const pdfBusy = busy === `${report.key}:pdf`;
          const csvBusy = busy === `${report.key}:csv`;
          return (
            <div className="adm-report-card" key={report.key}>
              <div className={`adm-report-icon adm-icon-${report.tone}`}>
                <i className={`fas ${report.icon}`}></i>
              </div>
              <div>
                <h3 className="adm-report-title">{report.title}</h3>
                <p className="adm-report-desc">{report.desc}</p>
              </div>

              <div className="adm-report-body">
                <div className="adm-field" style={{ margin: 0 }}>
                  <label>Date Range</label>
                  <div className="adm-date-range">
                    <input
                      type="date"
                      value={range.from}
                      max={range.to}
                      onChange={(e) => setRange(report.key, 'from', e.target.value)}
                      aria-label={`${report.title} start date`}
                    />
                    <input
                      type="date"
                      value={range.to}
                      min={range.from}
                      onChange={(e) => setRange(report.key, 'to', e.target.value)}
                      aria-label={`${report.title} end date`}
                    />
                  </div>
                </div>
              </div>

              <div className="adm-report-foot">
                <button
                  className="adm-btn adm-btn-primary adm-btn-block"
                  disabled={pdfBusy || csvBusy}
                  onClick={() => generate(report, 'pdf')}
                >
                  <i className={`fas ${pdfBusy ? 'fa-spinner fa-spin' : 'fa-file-pdf'}`}></i>
                  {pdfBusy ? 'Generating…' : 'Export PDF'}
                </button>
                <button
                  className="adm-btn adm-btn-ghost adm-btn-block"
                  disabled={pdfBusy || csvBusy}
                  onClick={() => generate(report, 'csv')}
                >
                  <i className={`fas ${csvBusy ? 'fa-spinner fa-spin' : 'fa-file-csv'}`}></i>
                  {csvBusy ? 'Generating…' : 'Export CSV'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
