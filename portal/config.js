/*
  InfoPrime — Portal do Cliente: configuração
  ------------------------------------------------------------
  Endereço e chave pública do projeto no Supabase. A chave pública
  pode ficar no site: ela só dá acesso ao que as regras do banco
  permitem para cada usuário logado.
  NUNCA cole aqui a chave secreta (sb_secret_ ou service_role).
*/
window.INFOPRIME_CONFIG = {
  supabaseUrl: "https://ntwhdicysqobeiiiubre.supabase.co",
  supabaseAnonKey: "sb_publishable_qKOJGDIpcJtXp0HtQDV6Hg_YTTEzPMg",

  // Opcional: chave do site do Cloudflare Turnstile (anti-robô no login).
  // Deixe vazio até ativar o CAPTCHA no painel do Supabase (veja o guia).
  captchaSiteKey: ""
};
