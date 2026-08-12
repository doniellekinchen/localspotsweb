import { ref } from 'vue';
import { supabase } from '../supabase';

// Module-scoped singletons so every component shares one auth state.
const user = ref(null);
const ready = ref(false);
let initialized = false;

function init() {
  if (initialized) return;
  initialized = true;

  supabase.auth
    .getSession()
    .then(({ data }) => {
      user.value = data.session?.user ?? null;
      ready.value = true;
    })
    .catch(() => {
      ready.value = true;
    });

  supabase.auth.onAuthStateChange((_event, session) => {
    user.value = session?.user ?? null;
  });
}

export function useAuth() {
  init();

  const displayName = () =>
    user.value?.user_metadata?.display_name ||
    (user.value?.email ? user.value.email.split('@')[0] : '');

  const signUp = async (email, password, name) => {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: name || '' } },
    });
  };

  const signIn = async (email, password) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signOut = async () => {
    const res = await supabase.auth.signOut();
    user.value = null;
    return res;
  };

  return { user, ready, displayName, signUp, signIn, signOut };
}
