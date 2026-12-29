/* InfoPrime — Portal do Cliente: entrar.html */
(async () => {
  const { criarCliente, traduzErro, demo, faixaDemo } = window.Portal;
  const $ = (id) => document.getElementById(id);
  let sb;
  try { sb = await criarCliente(); }
  catch (e) {
    const m = $("msg-login"); m.className = "aviso erro"; m.textContent = e.message; m.hidden = false;
    document.querySelectorAll("form button").forEach((b) => { b.disabled = true; });
    return;
  }

  const mostrar = (el, tipo, texto) => { el.className = `aviso ${tipo}`; el.textContent = texto; el.hidden = false; };

  // ---------------------------------------------------------------- login pelo servidor
  // O login passa pela função "entrar" do Supabase, que conta as senhas erradas.
  // Na 5ª seguida a conta fica bloqueada até o gerente ou a InfoPrime desbloquear.
  const cfg = window.INFOPRIME_CONFIG || {};
  const entrarPeloServidor = async (corpo) => {
    if (demo) return (await sb.functions.invoke("entrar", { body: corpo })).data || {};
    try {
      const r = await fetch(`${cfg.supabaseUrl.replace(/\/$/, "")}/functions/v1/entrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.supabaseAnonKey, Authorization: `Bearer ${cfg.supabaseAnonKey}` },
        body: JSON.stringify(corpo),
      });
      if (r.status === 404) return { erro: "A função de login ainda não foi publicada no Supabase (veja o guia de instalação)." };
      return await r.json().catch(() => ({ erro: "Resposta inesperada do servidor. Tente de novo." }));
    } catch {
      return { erro: "Sem conexão com o servidor. Verifique sua internet." };
    }
  };

  // ---------------------------------------------------------------- CAPTCHA (Cloudflare Turnstile), opcional
  // Liga sozinho quando "captchaSiteKey" estiver preenchido no config.js e o CAPTCHA
  // estiver ativado no painel do Supabase. Aí o próprio servidor recusa login sem ele.
  const chaveCaptcha = (window.INFOPRIME_CONFIG || {}).captchaSiteKey || "";
  const captcha = {};
  if (chaveCaptcha && !demo) {
    try {
      await new Promise((ok, falha) => {
        const s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        s.async = true; s.onload = ok; s.onerror = () => falha(new Error("Não foi possível carregar a verificação anti-robô. Verifique sua internet ou desative bloqueadores e recarregue a página."));
        document.head.appendChild(s);
      });
      for (const [form, alvo] of [["login", "captcha-login"], ["esqueci", "captcha-esqueci"]]) {
        const caixa = $(alvo); caixa.hidden = false;
        captcha[form] = { token: "", id: window.turnstile.render(caixa, {
          sitekey: chaveCaptcha, theme: "dark", language: "pt-br",
          callback: (t) => { captcha[form].token = t; },
          "expired-callback": () => { captcha[form].token = ""; },
        }) };
      }
    } catch (e) { mostrar($("msg-login"), "erro", e.message); }
  }
  const tokenCaptcha = (form) => (captcha[form] ? captcha[form].token : undefined);
  const renovarCaptcha = (form) => { if (captcha[form]) { captcha[form].token = ""; window.turnstile.reset(captcha[form].id); } };

  if (demo) {
    faixaDemo();
    $("email").value = "demonstracao@infoprime.test";
    $("senha").value = "demonstracao";
  }

  sb.auth.getSession().then(({ data }) => { if (data?.session) location.replace("index.html"); });

  $("ir-esqueci").addEventListener("click", () => {
    $("tela-login").hidden = true; $("tela-esqueci").hidden = false;
    $("email-esqueci").value = $("email").value; $("email-esqueci").focus();
  });
  $("voltar-login").addEventListener("click", () => {
    $("tela-esqueci").hidden = true; $("tela-login").hidden = false; $("email").focus();
  });

  $("form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter || e.target.querySelector("button[type=submit]");
    const msg = $("msg-login");
    const email = $("email").value.trim(), senha = $("senha").value;
    if (!email || !senha) return mostrar(msg, "erro", "Preencha e-mail e senha.");
    if (captcha.login && !tokenCaptcha("login")) return mostrar(msg, "erro", "Confirme a verificação anti-robô acima do botão.");
    btn.disabled = true; btn.textContent = "Entrando…";
    const r = await entrarPeloServidor({ email, senha, captchaToken: tokenCaptcha("login") });
    renovarCaptcha("login");
    btn.disabled = false; btn.textContent = "Entrar";
    if (r.erro) {
      const aviso = r.restantes != null && r.restantes <= 2 && !r.bloqueado
        ? ` Mais ${r.restantes} tentativa${r.restantes === 1 ? "" : "s"} e a conta será bloqueada.` : "";
      mostrar(msg, r.bloqueado ? "erro bloqueio" : "erro", r.erro + aviso);
      if (r.bloqueado) $("senha").value = "";
      return;
    }
    if (!demo) {
      const { error } = await sb.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
      if (error) return mostrar(msg, "erro", traduzErro(error));
    }
    location.replace("index.html");
  });

  $("form-esqueci").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter || e.target.querySelector("button[type=submit]");
    const msg = $("msg-esqueci");
    const email = $("email-esqueci").value.trim();
    if (!email) return mostrar(msg, "erro", "Informe seu e-mail.");
    if (captcha.esqueci && !tokenCaptcha("esqueci")) return mostrar(msg, "erro", "Confirme a verificação anti-robô acima do botão.");
    btn.disabled = true;
    const destino = new URL("definir-senha.html", location.href).href;
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: destino, captchaToken: tokenCaptcha("esqueci") });
    renovarCaptcha("esqueci");
    btn.disabled = false;
    if (error) return mostrar(msg, "erro", traduzErro(error));
    mostrar(msg, "ok", "Pronto. Se este e-mail tiver acesso, o link chega em alguns minutos. Confira também a caixa de spam.");
  });
})();
