/*
  InfoPrime — Portal do Cliente: configuração
  ------------------------------------------------------------
  Depois de criar o projeto no Supabase, abra:
    Project Settings > API (ou "Data API" / "API Keys")
  e cole abaixo:
    - Project URL           -> supabaseUrl
    - chave "anon" / public -> supabaseAnonKey

  A chave "anon" pode ficar no site: ela só dá acesso ao que as
  regras do banco (schema.sql) permitem para cada usuário logado.
  NUNCA cole aqui a chave "service_role".

  Enquanto estiver com os textos COLE_AQUI, o portal abre em
  modo demonstração, com dados fictícios.
*/
window.INFOPRIME_CONFIG = {
  supabaseUrl: "https://ntwhdicysqobeiiiubre.supabase.co",
  supabaseAnonKey: "sb_publishable_qKOJGDIpcJtXp0HtQDV6Hg_YTTEzPMg",

  // Opcional: chave do site do Cloudflare Turnstile (anti-robô no login).
  // Deixe vazio até ativar o CAPTCHA no painel do Supabase (veja o guia).
  captchaSiteKey: ""
};
