const express = require('express');
const cors = require('cors');
const env = require('./config/env');

const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const trusteeRoutes = require('./routes/trustee');
const treasurerRoutes = require('./routes/treasurer');
const secretaryRoutes = require('./routes/secretary');
const memberRoutes = require('./routes/member');
const proRoutes = require('./routes/pro');

const app = express();

app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/trustee', trusteeRoutes);
app.use('/api/treasurer', treasurerRoutes);
app.use('/api/secretary', secretaryRoutes);
app.use('/api/member', memberRoutes);
app.use('/api/pro', proRoutes);

// Multer / generic error handler (must be last)
app.use((err, req, res, next) => {
  if (err.name === 'MulterError' || /Only JPEG and PNG/.test(err.message || '')) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(env.port, () => {
  console.log(`PAMET Cavite API listening on http://localhost:${env.port}`);
});
