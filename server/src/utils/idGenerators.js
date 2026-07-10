const supabase = require('../config/supabase');

/**
 * Generates a unique application number like "2026-CAV-00123".
 * Retries on collision (very unlikely, but cheap to guard).
 */
async function generateApplicationNo() {
  const year = new Date().getFullYear();

  for (let attempt = 0; attempt < 5; attempt++) {
    const randomPart = String(Math.floor(Math.random() * 99999)).padStart(5, '0');
    const candidate = `${year}-CAV-${randomPart}`;

    const { data, error } = await supabase
      .from('applications')
      .select('id')
      .eq('application_no', candidate)
      .maybeSingle();

    if (error) throw error;
    if (!data) return candidate;
  }

  throw new Error('Failed to generate a unique application number after several attempts.');
}

/**
 * Generates a member ID like "PAMET-CAV-2026-00123" from an application number.
 */
function memberIdFromApplicationNo(applicationNo) {
  const [year, , seq] = applicationNo.split('-');
  return `PAMET-CAV-${year}-${seq}`;
}

// Coverage is sold in whole-year increments only; coverageMonths is always
// a multiple of 12 (12, 24, 36, 48, 60 for 1-5 years).
const ANNUAL_FEE = 450;

function calculateAmountDue(coverageMonths) {
  return ANNUAL_FEE * (coverageMonths / 12);
}

/**
 * Generates a unique renewal number like "2026-REN-00123".
 */
async function generateRenewalNo() {
  const year = new Date().getFullYear();

  for (let attempt = 0; attempt < 5; attempt++) {
    const randomPart = String(Math.floor(Math.random() * 99999)).padStart(5, '0');
    const candidate = `${year}-REN-${randomPart}`;

    const { data, error } = await supabase
      .from('renewals')
      .select('id')
      .eq('renewal_no', candidate)
      .maybeSingle();

    if (error) throw error;
    if (!data) return candidate;
  }

  throw new Error('Failed to generate a unique renewal number after several attempts.');
}

module.exports = {
  generateApplicationNo, memberIdFromApplicationNo, calculateAmountDue, ANNUAL_FEE,
  generateRenewalNo
};
