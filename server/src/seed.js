/**
 * One-time seed script to create initial staff accounts.
 * Usage: node src/seed.js
 */
const supabase = require('./config/supabase');
const { hashPassword } = require('./services/auth');

const STAFF_ACCOUNTS = [
  { email: 'trustee@pametcavite.org', password: 'ChangeMe123!', role: 'trustee', full_name: 'Elena Santos' },
  { email: 'treasurer@pametcavite.org', password: 'ChangeMe123!', role: 'treasurer', full_name: 'Treasurer Account' },
  { email: 'secretary@pametcavite.org', password: 'ChangeMe123!', role: 'secretary', full_name: 'Secretary Account' },
  { email: 'pro@pametcavite.org', password: 'ChangeMe123!', role: 'pro', full_name: 'PRO Account' }
];

async function seed() {
  for (const account of STAFF_ACCOUNTS) {
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('email', account.email)
      .maybeSingle();

    if (existing) {
      console.log(`Skipping ${account.email} (already exists).`);
      continue;
    }

    const passwordHash = await hashPassword(account.password);
    const { error } = await supabase.from('users').insert({
      email: account.email,
      password_hash: passwordHash,
      role: account.role,
      full_name: account.full_name
    });

    if (error) {
      console.error(`Failed to create ${account.email}:`, error.message);
    } else {
      console.log(`Created ${account.role} account: ${account.email} / ${account.password}`);
    }
  }

  console.log('\nSeeding complete. Please change these passwords after first login.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
