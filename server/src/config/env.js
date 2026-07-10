require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  port: process.env.PORT || 4000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',

  supabaseUrl: required('SUPABASE_URL'),
  supabaseServiceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),
  supabaseBucket: process.env.SUPABASE_STORAGE_BUCKET || 'applications',

  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  brevoApiKey: required('BREVO_API_KEY'),
  brevoSenderEmail: process.env.BREVO_SENDER_EMAIL || 'noreply@pametcavite.org',
  brevoSenderName: process.env.BREVO_SENDER_NAME || 'PAMET Cavite Chapter',

  appTrackingBaseUrl: process.env.APP_TRACKING_BASE_URL || 'http://localhost:5173/application-status'
};
