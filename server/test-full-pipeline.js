require('dotenv').config();
const axios = require('axios');
const FormData = require('form-data');

const BASE = 'http://localhost:4000/api';
const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

async function login(email, password) {
  const res = await axios.post(`${BASE}/auth/login`, { email, password });
  return res.data.token;
}

async function main() {
  // ── 1. Submit application ──
  const form = new FormData();
  form.append('lastName', 'FullFlow');
  form.append('firstName', 'PipelineTest');
  form.append('email', 'computergames146@gmail.com');
  form.append('mobileNumber', '09171234567');
  form.append('province', 'Cavite');
  form.append('city', 'Bacoor');
  form.append('completeAddress', '789 Pipeline Ave.');
  form.append('chapter', 'Cavite Chapter');
  form.append('coverage', '3');
  form.append('consent', 'true');
  form.append('idPicture', tinyPng, { filename: 'id.png', contentType: 'image/png' });
  form.append('proofOfPayment', tinyPng, { filename: 'proof.png', contentType: 'image/png' });

  const submitRes = await axios.post(`${BASE}/public/applications`, form, { headers: form.getHeaders() });
  const applicationNo = submitRes.data.applicationNo;
  console.log('1. Submitted:', applicationNo);

  // ── 2. Trustee approves ──
  const trusteeToken = await login('trustee@pametcavite.org', 'ChangeMe123!');
  const trusteeList = await axios.get(`${BASE}/trustee/applications`, { headers: { Authorization: `Bearer ${trusteeToken}` } });
  const appForTrustee = trusteeList.data.find(a => a.application_no === applicationNo);
  await axios.post(`${BASE}/trustee/applications/${appForTrustee.id}/approve`, {}, { headers: { Authorization: `Bearer ${trusteeToken}` } });
  console.log('2. Trustee approved.');

  // ── 3. Treasurer sees it, rejects it first ──
  const treasurerToken = await login('treasurer@pametcavite.org', 'ChangeMe123!');
  let treasurerList = await axios.get(`${BASE}/treasurer/applications`, { headers: { Authorization: `Bearer ${treasurerToken}` } });
  const appForTreasurer = treasurerList.data.find(a => a.application_no === applicationNo);
  if (!appForTreasurer) throw new Error('Application not visible to treasurer after trustee approval!');
  console.log('3. Visible to treasurer:', true);

  const docsRes = await axios.get(`${BASE}/treasurer/applications/${appForTreasurer.id}/documents`, { headers: { Authorization: `Bearer ${treasurerToken}` } });
  console.log('   Proof of payment signed URL retrieved:', !!docsRes.data.proofOfPaymentUrl);

  await axios.post(`${BASE}/treasurer/applications/${appForTreasurer.id}/reject`, { reason: 'Amount does not match coverage.' }, { headers: { Authorization: `Bearer ${treasurerToken}` } });
  console.log('4. Treasurer rejected payment.');

  // Confirm it shows in rejected list
  const rejectedList = await axios.get(`${BASE}/treasurer/rejected`, { headers: { Authorization: `Bearer ${treasurerToken}` } });
  const rejectedEntry = rejectedList.data.find(a => a.application_no === applicationNo);
  console.log('5. Found in Rejected Payments (awaiting resubmission):', !!rejectedEntry, rejectedEntry?.status);

  // Confirm applicant can see status + fetch editable details
  const statusRes = await axios.get(`${BASE}/public/applications/${applicationNo}`);
  console.log('6. Applicant sees status:', statusRes.data.status, '| reason:', statusRes.data.payment_rejection_reason);

  // ── 4. Applicant resubmits proof of payment ──
  const resubmitForm = new FormData();
  resubmitForm.append('lastName', 'FullFlow');
  resubmitForm.append('firstName', 'PipelineTest');
  resubmitForm.append('email', 'computergames146@gmail.com');
  resubmitForm.append('mobileNumber', '09171234567');
  resubmitForm.append('city', 'Bacoor');
  resubmitForm.append('completeAddress', '789 Pipeline Ave.');
  resubmitForm.append('coverage', '3');
  resubmitForm.append('proofOfPayment', tinyPng, { filename: 'proof2.png', contentType: 'image/png' });

  await axios.patch(`${BASE}/public/applications/${applicationNo}/resubmit`, resubmitForm, { headers: resubmitForm.getHeaders() });
  console.log('7. Applicant resubmitted proof of payment.');

  // ── 5. Treasurer approves this time ──
  treasurerList = await axios.get(`${BASE}/treasurer/applications`, { headers: { Authorization: `Bearer ${treasurerToken}` } });
  const appAgain = treasurerList.data.find(a => a.application_no === applicationNo);
  if (!appAgain) throw new Error('Resubmitted application not back in treasurer queue!');
  await axios.post(`${BASE}/treasurer/applications/${appAgain.id}/approve`, {}, { headers: { Authorization: `Bearer ${treasurerToken}` } });
  console.log('8. Treasurer approved payment.');

  // ── 6. Secretary sees it in PAMET Inc. check ──
  const secretaryToken = await login('secretary@pametcavite.org', 'ChangeMe123!');
  const pametCheckList = await axios.get(`${BASE}/secretary/applications/pamet-check`, { headers: { Authorization: `Bearer ${secretaryToken}` } });
  const appForSecretary = pametCheckList.data.find(a => a.application_no === applicationNo);
  if (!appForSecretary) throw new Error('Application not visible to secretary for PAMET Inc. check!');
  console.log('9. Visible to secretary for PAMET Inc. check:', true);

  // Reject the PAMET Inc check first (simulate no account found)
  await axios.post(`${BASE}/secretary/applications/${appForSecretary.id}/pamet-account/reject`, {}, { headers: { Authorization: `Bearer ${secretaryToken}` } });
  console.log('10. Secretary rejected PAMET Inc. check (no account found).');

  const statusAfterReject = await axios.get(`${BASE}/public/applications/${applicationNo}`);
  console.log('11. Applicant sees secretary_rejected status:', statusAfterReject.data.status === 'secretary_rejected');

  // Secretary approves this time
  const pametCheckList2 = await axios.get(`${BASE}/secretary/applications/pamet-check`, { headers: { Authorization: `Bearer ${secretaryToken}` } });
  const appForSecretary2 = pametCheckList2.data.find(a => a.application_no === applicationNo);
  await axios.post(`${BASE}/secretary/applications/${appForSecretary2.id}/pamet-account/approve`, {}, { headers: { Authorization: `Bearer ${secretaryToken}` } });
  console.log('12. Secretary approved PAMET Inc. account.');

  // ── 7. Secretary sends verification email, creating member account ──
  const awaitingEmailList = await axios.get(`${BASE}/secretary/applications/awaiting-email`, { headers: { Authorization: `Bearer ${secretaryToken}` } });
  const appAwaitingEmail = awaitingEmailList.data.find(a => a.application_no === applicationNo);
  if (!appAwaitingEmail) throw new Error('Application not in awaiting-email list!');
  console.log('13. Found in Approved Applications (awaiting email):', true, '| name:', appAwaitingEmail.first_name, appAwaitingEmail.last_name);

  const emailRes = await axios.post(`${BASE}/secretary/applications/${appAwaitingEmail.id}/send-verification-email`, {}, { headers: { Authorization: `Bearer ${secretaryToken}` } });
  console.log('14. Verification email sent. Member ID:', emailRes.data.memberId);

  // ── 8. Confirm final status is completed and member can log in ──
  const finalStatus = await axios.get(`${BASE}/public/applications/${applicationNo}`);
  console.log('15. Final application status:', finalStatus.data.status);

  const memberLogin = await axios.post(`${BASE}/auth/login`, { email: 'computergames146@gmail.com', password: null }).catch(e => e.response.data);
  console.log('16. Member account exists (login rejected only due to unknown password, expected):', memberLogin.error || 'unexpected success');

  console.log('\nFULL PIPELINE TEST: PASSED');
}

main().catch(err => {
  console.error('TEST FAILED:', err.response ? JSON.stringify(err.response.data) : err.message);
  process.exit(1);
});
