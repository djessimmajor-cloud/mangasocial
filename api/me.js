// GET /api/me?user=...  -> { following, users }
const { supabase, json, requireConfig } = require('./_lib/supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method !== 'GET') return json(res, 405, { error: 'method' });
  if (!requireConfig(res)) return;

  const me = (req.query.user || '').toString();
  try {
    const { data: follows } = await supabase
      .from('mangasocial_follows')
      .select('target')
      .eq('follower', me);
    const { data: users } = await supabase
      .from('mangasocial_users')
      .select('name');
    return json(res, 200, {
      following: (follows || []).map((x) => x.target),
      users: (users || []).map((x) => x.name),
    });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
