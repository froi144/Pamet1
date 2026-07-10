import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../../api/client';
import '../../styles/registration.css';

const CAVITE_CITIES = [
  'Alfonso', 'Amadeo', 'Bacoor', 'Carmona', 'Cavite City', 'Dasmariñas',
  'General Emilio Aguinaldo', 'General Mariano Alvarez', 'General Trias',
  'Imus', 'Indang', 'Kawit', 'Magallanes', 'Maragondon', 'Mendez', 'Naic',
  'Noveleta', 'Rosario', 'Silang', 'Tagaytay', 'Tanza', 'Ternate', 'Trece Martires'
];

const ANNUAL_FEE = 450;

export default function RegistrationPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    lastName: '', firstName: '', middleName: '', nameSuffix: '', professionSuffix: '',
    email: '', mobileNumber: '', province: 'Cavite', city: '', completeAddress: '',
    chapter: 'Cavite Chapter', coverage: '12'
  });
  const [consent, setConsent] = useState(false);
  const [idPicture, setIdPicture] = useState(null);
  const [proofOfPayment, setProofOfPayment] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  // Match the original body background/centering behavior for this page only.
  useEffect(() => {
    document.body.classList.add('registration-page-body');
    return () => document.body.classList.remove('registration-page-body');
  }, []);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validate() {
    const newErrors = {};
    if (!idPicture) newErrors.idPicture = 'This document is required.';
    if (!proofOfPayment) newErrors.proofOfPayment = 'This document is required.';
    if (!consent) newErrors.consent = 'You must agree to the Privacy Policy to proceed.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      formData.append('consent', 'true');
      formData.append('idPicture', idPicture);
      formData.append('proofOfPayment', proofOfPayment);

      const { data } = await apiClient.post('/public/applications', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      navigate(`/application-status?applicationNo=${encodeURIComponent(data.applicationNo)}`);
    } catch (err) {
      setServerError(err.response?.data?.error || 'Failed to submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const coverageYears = parseInt(form.coverage, 10) / 12;
  const amountDue = ANNUAL_FEE * coverageYears;

  return (
    <>
      <div className="bg-decoration top-left">+</div>
      <div className="bg-decoration bottom-right">+</div>

      <div className="registration-card">
        <div className="header-section">
          <a href="/" className="back-to-home-btn">
            <i className="fas fa-home"></i> Back to Home
          </a>
          <img src="/Logo/logo.jpg" alt="PAMET Logo" className="header-logo" />
          <h1 className="header-title">Fill Up The Form</h1>
          <p className="header-subtitle">Complete the form below to register as a new member.</p>
        </div>

        {serverError && <div className="form-error-banner">{serverError}</div>}

        <form onSubmit={handleSubmit}>
          {/* Personal Information */}
          <div className="form-section">
            <div className="section-header">
              <i className="fas fa-user-tie section-icon"></i>
              <span className="section-title">Personal Information</span>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Last Name <span>*</span></label>
                <input type="text" className="form-input" placeholder="Enter last name" required
                  value={form.lastName} onChange={(e) => updateField('lastName', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">First Name <span>*</span></label>
                <input type="text" className="form-input" placeholder="Enter first name" required
                  value={form.firstName} onChange={(e) => updateField('firstName', e.target.value)} />
              </div>
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">Middle Name</label>
                <input type="text" className="form-input" placeholder="Enter middle name"
                  value={form.middleName} onChange={(e) => updateField('middleName', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Name Suffix</label>
                <select className="form-select" value={form.nameSuffix} onChange={(e) => updateField('nameSuffix', e.target.value)}>
                  <option value="">Select suffix</option>
                  <option value="Jr">Jr.</option>
                  <option value="Sr">Sr.</option>
                  <option value="III">III</option>
                  <option value="IV">IV</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Profession Suffix</label>
                <select className="form-select" value={form.professionSuffix} onChange={(e) => updateField('professionSuffix', e.target.value)}>
                  <option value="">Select profession suffix</option>
                  <option value="RMT">RMT</option>
                  <option value="MT">MT</option>
                </select>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="form-section">
            <div className="section-header">
              <i className="fas fa-envelope section-icon"></i>
              <span className="section-title">Contact Information</span>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email <span>*</span></label>
                <input type="email" className="form-input" placeholder="Enter email address" required
                  value={form.email} onChange={(e) => updateField('email', e.target.value)} />
                <small style={{ fontSize: 11, color: '#dc2626', marginTop: 4, fontWeight: 600 }}>
                  Note: A verification link will be sent to this email. Please ensure it is correct and active.
                </small>
              </div>
              <div className="form-group">
                <label className="form-label">Mobile Number <span>*</span></label>
                <input type="tel" className="form-input" placeholder="Enter mobile number" required
                  value={form.mobileNumber} onChange={(e) => updateField('mobileNumber', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="form-section">
            <div className="section-header">
              <i className="fas fa-map-marker-alt section-icon"></i>
              <span className="section-title">Address</span>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Province <span>*</span></label>
                <select className="form-select" value={form.province} disabled>
                  <option value="Cavite">Cavite</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">City / Municipality <span>*</span></label>
                <select className="form-select" required value={form.city} onChange={(e) => updateField('city', e.target.value)}>
                  <option value="">Select city / municipality</option>
                  {CAVITE_CITIES.map((city) => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Complete Address <span>*</span></label>
              <input type="text" className="form-input" placeholder="Enter complete address" required
                value={form.completeAddress} onChange={(e) => updateField('completeAddress', e.target.value)} />
            </div>
          </div>

          {/* Membership Details */}
          <div className="form-section">
            <div className="section-header">
              <i className="fas fa-id-card section-icon"></i>
              <span className="section-title">Membership Details</span>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Chapter <span>*</span></label>
                <select className="form-select" value={form.chapter} disabled>
                  <option value="Cavite Chapter">Cavite Chapter</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">How many years do you want to apply? <span>*</span></label>
                <select className="form-select" required value={form.coverage} onChange={(e) => updateField('coverage', e.target.value)}>
                  {Array.from({ length: 5 }, (_, i) => i + 1).map((year) => (
                    <option key={year} value={year * 12}>
                      {year} year{year > 1 ? 's' : ''} — ₱{(ANNUAL_FEE * year).toLocaleString()}
                    </option>
                  ))}
                </select>
                <small style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>
                  Note: Membership fee is ₱450 per year. Total amount will be calculated based on your selected coverage.
                </small>
              </div>
            </div>
          </div>

          {/* Upload Documents */}
          <div className="form-section">
            <div className="section-header">
              <i className="fas fa-upload section-icon"></i>
              <span className="section-title">Upload Documents</span>
            </div>
            <div className="upload-section">
              <label className={`upload-box ${errors.idPicture ? 'has-error' : ''}`}>
                <div className="upload-icon"><i className="fas fa-cloud-upload-alt"></i></div>
                <div className="upload-text">Choose file or drag and drop</div>
                <div className="upload-note">JPEG, PNG up to 5MB</div>
                <input type="file" accept="image/*" style={{ display: 'none' }}
                  onChange={(e) => setIdPicture(e.target.files[0] || null)} />
                <div className="upload-file-label">ID Picture (with background) <span style={{ color: '#dc2626' }}>*</span></div>
                {idPicture && <div className="file-name" style={{ color: '#0c4206', fontWeight: 600, marginTop: 6, fontSize: 11 }}>✔ {idPicture.name}</div>}
                {errors.idPicture && <div className="field-error" style={{ color: '#dc2626', fontSize: 11, fontWeight: 600, marginTop: 4 }}>{errors.idPicture}</div>}
              </label>
              <label className={`upload-box ${errors.proofOfPayment ? 'has-error' : ''}`}>
                <div className="upload-icon"><i className="fas fa-cloud-upload-alt"></i></div>
                <div className="upload-text">Choose file or drag and drop</div>
                <div className="upload-note">JPEG, PNG up to 5MB</div>
                <input type="file" accept="image/*" style={{ display: 'none' }}
                  onChange={(e) => setProofOfPayment(e.target.files[0] || null)} />
                <div className="upload-file-label">Proof of Payment <span style={{ color: '#dc2626' }}>*</span></div>
                {proofOfPayment && <div className="file-name" style={{ color: '#0c4206', fontWeight: 600, marginTop: 6, fontSize: 11 }}>✔ {proofOfPayment.name}</div>}
                {errors.proofOfPayment && <div className="field-error" style={{ color: '#dc2626', fontSize: 11, fontWeight: 600, marginTop: 4 }}>{errors.proofOfPayment}</div>}
              </label>
            </div>
          </div>

          {/* Payment / Bank Details */}
          <div className="payment-section">
            <div className="payment-header">
              <i className="fas fa-university"></i>
              <span>Payment / Bank Details</span>
            </div>
            <div className="payment-details">
              <div className="payment-item">
                <i className="fas fa-university"></i>
                <div>
                  <span className="payment-item-label">Bank</span>
                  <span className="payment-item-value">BDO</span>
                </div>
              </div>
              <div className="payment-item">
                <i className="fas fa-user"></i>
                <div>
                  <span className="payment-item-label">Acct Name</span>
                  <span className="payment-item-value">PAMET INC</span>
                </div>
              </div>
              <div className="payment-item">
                <i className="fas fa-credit-card"></i>
                <div>
                  <span className="payment-item-label">Acct No</span>
                  <span className="payment-item-value">0016 8805 3710</span>
                </div>
              </div>
              <div className="payment-item">
                <i className="fas fa-bookmark"></i>
                <div>
                  <span className="payment-item-label">Reference Code</span>
                  <span className="payment-item-value">Membership-(YEAR)</span>
                </div>
              </div>
            </div>
            <p style={{ fontSize: 11, color: '#6b7280', marginTop: 12 }}>Upload your proof of payment above.</p>
          </div>

          {/* Consent */}
          <div className="consent-wrapper">
            <input type="checkbox" id="consent" className="consent-checkbox"
              checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <label htmlFor="consent" className="consent-text">
              By proceeding with this form, you consent to the processing of your personal information by PAMET, Inc. for membership purposes.{' '}
              <a href="#privacy" onClick={(e) => e.preventDefault()}>Privacy Policy</a>
            </label>
          </div>
          {errors.consent && (
            <div className="field-error" style={{ color: '#dc2626', fontSize: 11, fontWeight: 600, marginTop: -16, marginBottom: 16, marginLeft: 26 }}>
              {errors.consent}
            </div>
          )}

          {/* Submit Button */}
          <button type="submit" className="submit-btn" disabled={submitting}>
            <i className="fas fa-paper-plane"></i>
            {submitting ? 'Submitting…' : 'Submit Form'}
          </button>

          <p className="footer-text">Already have an account? <a href="/login" onClick={(e) => { e.preventDefault(); navigate('/login'); }}>Sign In</a></p>
        </form>
      </div>
    </>
  );
}
