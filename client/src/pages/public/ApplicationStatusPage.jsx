import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import apiClient from '../../api/client';
import ResubmitApplicationModal from './ResubmitApplicationModal';
import '../../styles/application-status.css';

const STEPS = [
  {
    key: 'submitted',
    title: 'Application Submitted',
    description: 'Your new member application has been received and is now being processed by the Cavite Chapter.',
    dotLabel: 'Submitted'
  },
  {
    key: 'requirements_review',
    title: 'Requirements Review',
    description: 'The screening committee is currently reviewing your submitted documents and ID picture.',
    pendingDescription: 'Not yet started — awaiting application submission.',
    dotLabel: 'Requirements'
  },
  {
    key: 'payment_verification',
    title: 'Payment Verification',
    description: 'The Treasurer is currently verifying your proof of payment.',
    pendingDescription: 'Not yet started — awaiting completion of requirements review before payment is confirmed.',
    dotLabel: 'Payment'
  },
  {
    key: 'secretary_check',
    title: 'Secretary Checking PAMET Inc. Account',
    description: (
      <>
        The Secretary will verify that your account on the official PAMET Inc. portal (
        <a href="https://welcome-chapter.pametinc.ph/home/" target="_blank" rel="noopener noreferrer" style={{ color: '#0c6b58', fontWeight: 600 }}>
          welcome-chapter.pametinc.ph
        </a>) has been created and is active before proceeding.
      </>
    ),
    dotLabel: 'Secretary Check'
  },
  {
    key: 'awaiting_email_verification',
    title: 'Awaiting Verification Link via Email',
    description: 'A verification link will be sent to your registered email address once all previous steps have been confirmed. Please check your inbox and spam folder.',
    dotLabel: 'Email Verification'
  }
];

// Maps a "rejected" status back to the step it belongs to.
const REJECTED_STEP_MAP = {
  requirements_rejected: 'requirements_review',
  payment_rejected: 'payment_verification',
  secretary_rejected: 'secretary_check'
};

const REJECTED_MESSAGES = {
  requirements_rejected: (reason) => reason || 'Your submitted requirements need correction.',
  payment_rejected: (reason) => reason || 'Your proof of payment could not be verified.',
  secretary_rejected: () =>
    'The Secretary could not find your account on the PAMET Inc. portal. Please create or log in to your account, then check back on this page.'
};

export default function ApplicationStatusPage() {
  const [searchParams] = useSearchParams();
  const [applicationNo, setApplicationNo] = useState(searchParams.get('applicationNo') || '');
  const [lookupInput, setLookupInput] = useState(applicationNo);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResubmitModal, setShowResubmitModal] = useState(false);

  useEffect(() => {
    document.body.classList.add('app-status-body');
    return () => document.body.classList.remove('app-status-body');
  }, []);

  useEffect(() => {
    if (applicationNo) fetchStatus(applicationNo);
  }, [applicationNo]);

  async function fetchStatus(no) {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get(`/public/applications/${encodeURIComponent(no)}`);
      setData(data);
    } catch (err) {
      setData(null);
      setError(err.response?.data?.error || 'Application not found. Please check your application number.');
    } finally {
      setLoading(false);
    }
  }

  function handleLookup(e) {
    e.preventDefault();
    setApplicationNo(lookupInput.trim());
  }

  const isRejected = data && Boolean(REJECTED_STEP_MAP[data.status]);
  const currentStepKey = isRejected ? REJECTED_STEP_MAP[data.status] : data?.status;
  const currentStepIndex = STEPS.findIndex((s) => s.key === currentStepKey);
  const isCompleted = data?.status === 'completed';

  // Matches the original demo's mapping (20% at Requirements Review, 80% at Email Verification).
  const percent = isCompleted ? 100 : Math.max(currentStepIndex, 0) * 20;

  const rejectionReason = data && isRejected
    ? REJECTED_MESSAGES[data.status](
        data.status === 'requirements_rejected' ? data.requirements_rejection_reason :
        data.status === 'payment_rejected' ? data.payment_rejection_reason : null
      )
    : null;

  const showCreateAccountBanner = data?.status === 'secretary_check' && !isRejected;

  return (
    <div className="app-status-container app-status-page">
      <h1 className="greeting">Magandang araw, {data?.first_name || 'Applicant'}.</h1>
      <p className="subtitle">Here's the current status of your new membership application.</p>

      {!data && (
        <form onSubmit={handleLookup} className="lookup-form">
          <label>
            Enter your Application No.
            <input
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="e.g. 2026-CAV-00123"
              required
            />
          </label>
          <button type="submit">Track Application</button>
        </form>
      )}

      {loading && <p style={{ fontFamily: "'Segoe UI', sans-serif" }}>Loading…</p>}
      {error && <div className="app-status-error-banner">{error}</div>}

      {data && (
        <>
          {isRejected && (
            <div className="create-account-banner" style={{ borderLeftColor: '#dc2626', background: '#fff5f5' }}>
              <div className="banner-left">
                <div className="banner-icon" style={{ background: '#fee2e2' }}>
                  <i className="fas fa-exclamation-triangle" style={{ color: '#dc2626', fontSize: 22 }}></i>
                </div>
                <div className="banner-text">
                  <h3>Action Needed</h3>
                  <p>{rejectionReason}</p>
                </div>
              </div>
              {(data.status === 'requirements_rejected' || data.status === 'payment_rejected') && (
                <div className="banner-actions">
                  <button
                    className="btn-create-account"
                    style={{ background: 'linear-gradient(90deg,#dc2626,#b91c1c)', border: 'none', cursor: 'pointer' }}
                    onClick={() => setShowResubmitModal(true)}
                  >
                    <i className="fas fa-edit"></i> Fix and Resubmit
                  </button>
                </div>
              )}
            </div>
          )}

          {showCreateAccountBanner && (
            <div className="create-account-banner">
              <div className="banner-left">
                <div className="banner-icon">
                  <i className="fas fa-user-plus" style={{ color: '#0c6b58', fontSize: 22 }}></i>
                </div>
                <div className="banner-text">
                  <h3>Action Required: Create Your Account at PAMET Inc.</h3>
                  <p>
                    Before your membership can be fully processed, you must register an account on the
                    official PAMET Inc. portal.<br />
                    Visit: <a href="https://welcome-chapter.pametinc.ph/home/" target="_blank" rel="noopener noreferrer">
                      https://welcome-chapter.pametinc.ph/home/
                    </a>
                  </p>
                </div>
              </div>
              <div className="banner-actions">
                <a href="https://welcome-chapter.pametinc.ph/home/" target="_blank" rel="noopener noreferrer" className="btn-create-account">
                  <i className="fas fa-external-link-alt"></i> Go to PAMET Inc.
                </a>
              </div>
            </div>
          )}

          <div className="status-card">
            <div className="status-header-wrapper">
              <div className="status-title-section">
                <span className="application-number">Application No. {data.application_no}</span>
                <h2 className="status-title">Application Status</h2>
              </div>
              <img src="/Logo/logo.jpg" alt="PAMET Logo" className="status-logo" />
            </div>
            <p className="status-meta">
              New Member Application — Membership Year {new Date(data.filed_at).getFullYear()} · Filed{' '}
              {new Date(data.filed_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>

            <div className="progress-header">
              <span className="progress-label">Overall progress</span>
              <span className="progress-percentage">{percent}% complete</span>
            </div>
            <div className="progress-bar-container">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${percent}%`,
                  background: `linear-gradient(90deg, #0c6b58 0%, #0c6b58 ${percent}%, #e17055 ${percent}%, #e17055 ${Math.min(percent + 15, 100)}%, #dfe6e9 ${Math.min(percent + 15, 100)}%)`
                }}
              ></div>
            </div>

            <div className="progress-steps">
              {STEPS.map((step, idx) => {
                let dotClass = '';
                if (idx < currentStepIndex || isCompleted) dotClass = 'done';
                else if (idx === currentStepIndex) dotClass = 'active';
                return (
                  <div className="progress-step" key={step.key}>
                    <div className={`progress-step-dot ${dotClass}`}></div>
                    <div className={`progress-step-label ${dotClass}`}>{step.dotLabel}</div>
                  </div>
                );
              })}
            </div>

            <div className="timeline">
              {STEPS.map((step, idx) => {
                const isDone = idx < currentStepIndex || isCompleted;
                const isActive = idx === currentStepIndex && !isRejected;
                const isThisRejected = idx === currentStepIndex && isRejected;
                const isPending = !isDone && !isActive && !isThisRejected;

                let stateClass = 'pending';
                if (isThisRejected) stateClass = 'rejected';
                else if (isDone) stateClass = 'completed';
                else if (isActive) stateClass = 'in-progress';

                let icon = <i className="fas fa-circle" style={{ fontSize: 10 }}></i>;
                if (isDone) icon = <i className="fas fa-check"></i>;
                else if (isActive) icon = <i className="fas fa-spinner fa-spin" style={{ fontSize: 16 }}></i>;
                else if (isThisRejected) icon = <i className="fas fa-times"></i>;

                let badgeClass = 'badge-pending';
                let badgeIcon = <i className="fas fa-clock"></i>;
                let badgeText = 'Pending';
                if (isDone) { badgeClass = 'badge-done'; badgeIcon = <i className="fas fa-check-circle"></i>; badgeText = 'Completed'; }
                else if (isActive) { badgeClass = 'badge-active'; badgeIcon = <i className="fas fa-hourglass-half"></i>; badgeText = 'In Progress'; }
                else if (isThisRejected) { badgeClass = 'badge-rejected-notice'; badgeIcon = <i className="fas fa-times-circle"></i>; badgeText = 'Action Needed'; }

                const description = isThisRejected
                  ? rejectionReason
                  : isPending
                    ? (step.pendingDescription || step.description)
                    : step.description;

                return (
                  <div className={`timeline-item ${stateClass}`} key={step.key}>
                    <div className="timeline-icon-wrapper">
                      <div className={`timeline-icon ${stateClass}`}>{icon}</div>
                      <div className="timeline-line"></div>
                    </div>
                    <div className="timeline-content">
                      <span className={`timeline-badge ${badgeClass}`}>{badgeIcon} {badgeText}</span>
                      <h3 className={`timeline-title ${isPending ? 'pending-title' : ''} ${isThisRejected ? 'rejected-title' : ''}`}>
                        {step.title}
                      </h3>
                      <p className={`timeline-description ${isActive ? 'active-desc' : ''} ${isThisRejected ? 'rejected-desc' : ''}`}>
                        {description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            className="app-status-track-different"
            onClick={() => { setData(null); setApplicationNo(''); setLookupInput(''); }}
          >
            <i className="fas fa-search"></i> Track a Different Application
          </button>
        </>
      )}

      {showResubmitModal && data && (
        <ResubmitApplicationModal
          applicationNo={data.application_no}
          onClose={() => setShowResubmitModal(false)}
          onResubmitted={() => {
            setShowResubmitModal(false);
            fetchStatus(data.application_no);
          }}
        />
      )}
    </div>
  );
}
