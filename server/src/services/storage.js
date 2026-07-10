const { v4: uuidv4 } = require('uuid');
const supabase = require('../config/supabase');
const env = require('../config/env');

/**
 * Uploads a file buffer to Supabase Storage and returns the stored path.
 * @param {Buffer} buffer
 * @param {string} originalName
 * @param {string} folder - e.g. 'id-pictures' or 'proof-of-payment'
 */
async function uploadFile(buffer, originalName, mimetype, folder) {
  const ext = originalName.split('.').pop();
  const path = `${folder}/${uuidv4()}.${ext}`;

  const { error } = await supabase.storage
    .from(env.supabaseBucket)
    .upload(path, buffer, { contentType: mimetype, upsert: false });

  if (error) throw error;
  return path;
}

/**
 * Returns a short-lived signed URL so staff can view a private document.
 */
async function getSignedUrl(path, expiresInSeconds = 300) {
  const { data, error } = await supabase.storage
    .from(env.supabaseBucket)
    .createSignedUrl(path, expiresInSeconds);

  if (error) throw error;
  return data.signedUrl;
}

module.exports = { uploadFile, getSignedUrl };
