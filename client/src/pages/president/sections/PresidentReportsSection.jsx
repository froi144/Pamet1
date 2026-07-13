import { useState } from 'react';

/**
 * SRS 4.0 — Executive Reports Center.
 * 4.1 Membership Reports.
 * 4.2 Collection, budget & utilization summaries.
 * 4.3 CPD & organizational reports (with date-range filters).
 * Mirrors the Admin Reports layout: three generation cards, each with a
 * date-range picker and PDF/CSV export triggers (mocked with a busy state).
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
    key: 'financial',
    title: 'Collection & Budget',
    desc: 'Fee collections, annual budget allocation, and utilization summaries.',
    icon: 'fa-sack-dollar',
    tone: 'blue',
  },
  {
    key: 'cpd',
    title: 'CPD & Organizational',
    desc: 'CPD participation, seminar attendance, and organizational activity reports.',
    icon: 'fa-graduation-cap',
    tone: 'amber',
  },
];

export default function PresidentReportsSection({ notify }) {
  const today = new Date().toISOString().slice(0, 10);
  const firstOfYear = `${new Date().getFullYear()}-01-01`;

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
    setTimeout(() => {
      setBusy(null);
      notify(`${report.title} exported as ${format.toUpperCase()} (${range.from} → ${range.to}).`);
    }, 900);
  }

  return (
    <>
      <div className="adm-section-head">
        <div className="adm-titles">
          <h1 className="adm-section-title">Executive Reports Center</h1>
          <p className="adm-section-subtitle">Generate and export chapter reports for review and record-keeping.</p>
        </div>
      </div>

      <div className="adm-report-grid">
        {REPORTS.map((report) => {
          const range = ranges[report.key];
          const pdfBusy = busy === `${report.key}:pdf`;
          const csvBusy = busy === `${report.key}:csv`;
          return (
            <div className="adm-report-card" key={report.key}>
              <div className={`adm-report-icon adm-icon-${report.tone}`}><i className={`fas ${report.icon}`}></i></div>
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
                <button className="adm-btn adm-btn-primary adm-btn-block" disabled={pdfBusy || csvBusy} onClick={() => generate(report, 'pdf')}>
                  <i className={`fas ${pdfBusy ? 'fa-spinner fa-spin' : 'fa-file-pdf'}`}></i>
                  {pdfBusy ? 'Generating…' : 'Export PDF'}
                </button>
                <button className="adm-btn adm-btn-ghost adm-btn-block" disabled={pdfBusy || csvBusy} onClick={() => generate(report, 'csv')}>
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
