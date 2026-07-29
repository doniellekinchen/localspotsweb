import { ref, watch } from 'vue';
import { supabase } from '../supabase';
import { useAuth } from './useAuth';

// Supabase-backed saved matches (repurposed from the old localStorage useFavorites).
// Signed-in users persist to the `saved_matches` table; guests are prompted to sign in.
const savedIds = ref([]); // location ids as strings, for stable comparison
const loading = ref(false);
let watcherSet = false;

async function loadForUser(userId) {
  if (!userId) {
    savedIds.value = [];
    return;
  }
  loading.value = true;
  const { data, error } = await supabase
    .from('saved_matches')
    .select('location_id')
    .eq('user_id', userId);
  if (!error && data) {
    savedIds.value = data.map((r) => String(r.location_id));
  }
  loading.value = false;
}

export function useSavedMatches() {
  const { user } = useAuth();

  // Set up a single module-level watcher: reload saved ids when auth changes.
  if (!watcherSet) {
    watcherSet = true;
    watch(user, (u) => loadForUser(u?.id), { immediate: true });
  }

  const isSaved = (id) => savedIds.value.includes(String(id));

  const add = async (id) => {
    if (!user.value) return { needsAuth: true };
    const sid = String(id);
    const { error } = await supabase
      .from('saved_matches')
      .insert({ user_id: user.value.id, location_id: id });
    // 23505 = unique violation (already saved) — treat as success.
    if (error && error.code !== '23505') return { error };
    if (!savedIds.value.includes(sid)) savedIds.value = [...savedIds.value, sid];
    return { ok: true };
  };

  const remove = async (id) => {
    if (!user.value) return { needsAuth: true };
    const sid = String(id);
    const { error } = await supabase
      .from('saved_matches')
      .delete()
      .eq('user_id', user.value.id)
      .eq('location_id', id);
    if (error) return { error };
    savedIds.value = savedIds.value.filter((x) => x !== sid);
    return { ok: true };
  };

  const toggle = async (id) => (isSaved(id) ? remove(id) : add(id));

  return { savedIds, loading, isSaved, add, remove, toggle };
}
