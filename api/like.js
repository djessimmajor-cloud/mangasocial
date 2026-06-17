// POST /api/like  { id }
const { supabase, json, requireConfig } = require('./_lib/supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  if (!requireConfig(res)) return;

  const id = (req.body && req.body.id || '').toString();
  if (!id) return json(res, 400, { error: 'id' });

  try {
    // incrément atomique via RPC, sinon lecture+écriture
    const { data: post } = await supabase
      .from('mangasocial_posts')
      .select('likes')
      .eq('id', id)
      .single();
    if (!post) return json(res, 200, { likes: 0 });

    const likes = (post.likes || 0) + 1;
    await supabase.from('mangasocial_posts').update({ likes }).eq('id', id);
    return json(res, 200, { likes });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
