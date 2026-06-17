// GET /api/feed?user=...&mode=all|following
const { supabase, json, requireConfig } = require('./_lib/supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method !== 'GET') return json(res, 405, { error: 'method' });
  if (!requireConfig(res)) return;

  const me = (req.query.user || '').toString();
  const mode = (req.query.mode || 'all').toString();

  try {
    let following = [];
    if (mode === 'following' && me) {
      const { data: f } = await supabase
        .from('mangasocial_follows')
        .select('target')
        .eq('follower', me);
      following = (f || []).map((x) => x.target);
      following.push(me);
    }

    let query = supabase
      .from('mangasocial_posts')
      .select('*')
      .order('ts', { ascending: false })
      .limit(200);

    if (mode === 'following' && me) {
      query = query.in('author', following.length ? following : ['__none__']);
    }

    const { data, error } = await query;
    if (error) throw error;
    return json(res, 200, { posts: data || [] });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
