import { useEffect, useState } from 'react';
import apiClient from '../../api/client';

const CAVITE_CITIES = [
  'Alfonso', 'Amadeo', 'Bacoor', 'Carmona', 'Cavite City', 'Dasmariñas',
  'General Emilio Aguinaldo', 'General Mariano Alvarez', 'General Trias',
  'Imus', 'Indang', 'Kawit', 'Magallanes', 'Maragondon', 'Mendez', 'Naic',
  'Noveleta', 'Rosario', 'Silang', 'Tagaytay', 'Tanza', 'Ternate', 'Trece Martires'
];

const ANNUAL_FEE = 450;

/**
 * Modal that lets a rejected applicant view and fix everything they
 * originally submitted, then resubmit for another review pass.
 */
export default function ResubmitApplicationModal({ applicationNo, onClose, onResubmitted }) {
  const [form, setForm] = useState(null);
  const [idPicture, setIdPicture] = useState(null);
  const [proofOfPayment, setProofOfPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    apiClient.get(`/public/applications/${encodeURIComponent(applicationNo)}/details`)
      .then(({ data }) => {
        setForm({
          lastName: data.last_name || '',
          firstName: data.first_name || '',
          middleName: data.middle_name || '',
          nameSuffix: data.name_suffix || '',
          professionSuffix: data.profession_suffix || '',
          email: data.email || '',
          mobileNumber: data.mobile_number || '',
          city: data.city || '',
          completeAddress: data.complete_address || '',
          coverage: String(data.coverage_months || 12)
        });
        setRejectionReason(data.requirements_rejection_reason || data.payment_rejection_reason || '');
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load your application details.'))
      .finally(() => setLoading(false));
  }, [applicationNo]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      if (idPicture) formData.append('idPicture', idPicture);
      if (proofOfPayment) formData.append('proofOfPayment', proofOfPayment);

      await apiClient.patch(`/public/applications/${encodeURIComponent(applicationNo)}/resubmit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      onResubmitted();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to resubmit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal" style={{ display: 'flex' }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-content" style={{ maxWidth: 720, position: 'relative' }}>
        <button className="modal-close" onClick={onClose}><i className="fas fa-times"></i></button>
        <div style={{ padding: '35px 40px', maxHeight: '85vh', overflowY: 'auto' }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#1f2937', marginBottom: 5 }}>
            <i className="fas fa-edit" style={{ color: '#0c4206', marginRight: 8 }}></i>
            Fix and Resubmit Your Application
          </h2>
          <p style={{ color: '#6b7280', marginBottom: 20, fontSize: 14 }}>
            Review the reviewer's feedback below, correct the fields that need fixing, and submit again.
          </p>

          {rejectionReason && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '12px 16px', marginBottom: 24, fontSize: 13, color: '#991b1b' }}>
              <strong>Reviewer feedback:</strong> {rejectionReason}
            </div>
          )}

          {loading && <p>Loading your application details…</p>}
          {error && <div className="form-error-banner">{error}</div>}

          {!loading && form && (
            <form onSubmit={handleSubmit}>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <label>
                  Last Name *
                  <input value={form.lastName} onChange={(e) => updateField('lastName', e.target.value)} required />
                </label>
                <label>
                  First Name *
                  <input value={form.firstName} onChange={(e) => updateField('firstName', e.target.value)} required />
                </label>
              </div>
              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
                <label>
                  Middle Name
                  <input value={form.middleName} onChange={(e) => updateField('middleName', e.target.value)} />
                </label>
                <label>
                  Name Suffix
                  <select value={form.nameSuffix} onChange={(e) => updateField('nameSuffix', e.target.value)}>
                    <option value="">Select suffix</option>
                    <option value="Jr">Jr.</option>
                    <option value="Sr">Sr.</option>
                    <option value="III">III</option>
                    <option value="IV">IV</option>
                  </select>
                </label>
                <label>
                  Profession Suffix
                  <select value={form.professionSuffix} onChange={(e) => updateField('professionSuffix', e.target.value)}>
                    <option value="">Select profession suffix</option>
                    <option value="RMT">RMT</option>
                    <option value="MT">MT</option>
                  </select>
                </label>
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <label>
                  Email *
                  <input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} required />
                </label>
                <label>
                  Mobile Number *
                  <input type="tel" value={form.mobileNumber} onChange={(e) => updateField('mobileNumber', e.target.value)} required />
                </label>
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <label>
                  City / Municipality *
                  <select value={form.city} onChange={(e) => updateField('city', e.target.value)} required>
                    <option value="">Select city / municipality</option>
                    {CAVITE_CITIES.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Coverage *
                  <select value={form.coverage} onChange={(e) => updateField('coverage', e.target.value)} required>
                    {Array.from({ length: 5 }, (_, i) => i + 1).map((year) => (
                      <option key={year} value={year * 12}>
                        {year} year{year > 1 ? 's' : ''} — ₱{(ANNUAL_FEE * year).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label style={{ display: 'block', marginBottom: 16 }}>
                Complete Address *
                <input value={form.completeAddress} onChange={(e) => updateField('completeAddress', e.target.value)} required />
              </label>

              <div className="upload-section" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                <label className="upload-box">
                  <div className="upload-icon"><i className="fas fa-cloud-upload-alt"></i></div>
                  <div className="upload-text">Replace ID Picture (optional)</div>
                  <div className="upload-note">Leave empty to keep the current file</div>
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setIdPicture(e.target.files[0] || null)} />
                  {idPicture && <div className="file-name">✔ {idPicture.name}</div>}
                </label>
                <label className="upload-box">
                  <div className="upload-icon"><i className="fas fa-cloud-upload-alt"></i></div>
                  <div className="upload-text">Replace Proof of Payment (optional)</div>
                  <div className="upload-note">Leave empty to keep the current file</div>
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setProofOfPayment(e.target.files[0] || null)} />
                  {proofOfPayment && <div className="file-name">✔ {proofOfPayment.name}</div>}
                </label>
              </div>

              <div className="modal-actions" style={{ flexWrap: 'wrap', gap: 10 }}>
                <button type="submit" className="action-button primary-action" disabled={submitting}>
                  <i className="fas fa-paper-plane"></i> {submitting ? 'Resubmitting…' : 'Resubmit Application'}
                </button>
                <button type="button" className="action-button secondary-action" onClick={onClose}>
                  <i className="fas fa-times"></i> Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
