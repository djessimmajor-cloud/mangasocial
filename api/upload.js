// POST /api/upload  -> 1 fichier brut dans le body, métadonnées dans les headers
// Stocke dans Supabase Storage (bucket public 'mangasocial').
const crypto = require('crypto');
const path = require('path');
const { supabase, BUCKET, json, readRawBody, requireConfig } = require('./_lib/supabase');

// désactive le parsing auto pour récupérer le binaire brut
module.exports.config = { api: { bodyParser: false } };

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  if (!requireConfig(res)) return;

  try {
    const buf = await readRawBody(req);
    const rawName = decodeURIComponent(req.headers['x-filename'] || 'fichier');
    const relPath = decodeURIComponent(req.headers['x-relpath'] || rawName);
    const fileId = crypto.randomBytes(8).toString('hex');
    const safeExt = path.extname(rawName);
    const stored = fileId + safeExt;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(stored, buf, {
        contentType: req.headers['content-type'] || 'application/octet-stream',
        upsert: false,
      });
    if (error) throw error;

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(stored);

    return json(res, 200, {
      file: {
        id: fileId,
        name: rawName,
        relPath,
        stored,
        url: pub.publicUrl, // URL directe Supabase
        size: buf.length,
        ext: safeExt.toLowerCase(),
      },
    });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
