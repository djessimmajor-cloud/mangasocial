// POST /api/post  { author, text, files }
const crypto = require('crypto');
const { supabase, json, requireConfig } = require('./_lib/supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  if (!requireConfig(res)) return;

  const body = req.body || {};
  const author = (body.author || 'anonyme').toString().slice(0, 40);
  const text = (body.text || '').toString().slice(0, 5000);
  const files = Array.isArray(body.files) ? body.files.slice(0, 50) : [];
  if (!text && files.length === 0) return json(res, 400, { error: 'vide' });

  const post = {
    id: crypto.randomBytes(8).toString('hex'),
    author,
    text,
    files,
    ts: Date.now(),
    likes: 0,
  };

  try {
    const { error } = await supabase.from('mangasocial_posts').insert(post);
    if (error) throw error;
    // crée l'utilisateur s'il n'existe pas
    await supabase
      .from('mangasocial_users')
      .upsert({ name: author, joined: Date.now() }, { onConflict: 'name', ignoreDuplicates: true });
    return json(res, 200, { post });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
