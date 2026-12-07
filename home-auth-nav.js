'use strict';
(() => {
  const account = document.getElementById('accountNav');
  const admin = document.getElementById('adminNav');
  if (!account || !admin) return;
  const storageKey = 'sb-wgleznigipgtksrefgic-auth-token';
  let generation = 0;
  function display(session) {
    account.textContent = session?.user?.id ? '마이페이지' : '로그인 / 회원가입';
    admin.hidden = true;
  }
  if (!window.supabase) {
    account.textContent = '계정';
    return;
  }
  const client = window.supabase.createClient(
    'https://wgleznigipgtksrefgic.supabase.co',
    'sb_publishable_1Flf96eGPQRdLQUNXSvIfA_YON7dPVA',
    { auth: { storageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }
  );
  async function synchronize() {
    const request = ++generation;
    try {
      const { data, error } = await client.auth.getSession();
      if (request !== generation) return;
      const session = error ? null : data.session;
      display(session);
      if (!session?.user?.id) return;
      const { data: member, error: memberError } = await client.from('rb_members')
        .select('role,status,email_verified').eq('id', session.user.id).single();
      if (request !== generation) return;
      admin.hidden = !!memberError || !(member?.role === 'admin' && member.status === 'approved' && member.email_verified);
    } catch {
      if (request === generation) { account.textContent = '계정'; admin.hidden = true; }
    }
  }
  client.auth.onAuthStateChange((_event, session) => {
    ++generation;
    display(session);
    setTimeout(synchronize, 0);
  });
  window.addEventListener('pageshow', synchronize);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) synchronize();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') synchronize();
  });
  synchronize();
})();
