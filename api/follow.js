// POST /api/follow  { user, target }  -> toggle suivre/ne plus suivre
const { supabase, json, requireConfig } = require('./_lib/supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  if (!requireConfig(res)) return;

  const me = (req.body && req.body.user || '').toString();
  const target = (req.body && req.body.target || '').toString();
  if (!me || !target || me === target) return json(res, 400, { error: 'bad' });

  try {
    const { data: existing } = await supabase
      .from('mangasocial_follows')
      .select('target')
      .eq('follower', me)
      .eq('target', target)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('mangasocial_follows')
        .delete()
        .eq('follower', me)
        .eq('target', target);
    } else {
      await supabase.from('mangasocial_follows').insert({ follower: me, target });
    }

    const { data: all } = await supabase
      .from('mangasocial_follows')
      .select('target')
      .eq('follower', me);
    return json(res, 200, { following: (all || []).map((x) => x.target) });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
