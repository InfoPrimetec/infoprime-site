/* InfoPrime — Portal do Cliente: funções compartilhadas */
(() => {
  const cfg = window.INFOPRIME_CONFIG || {};
  const configurado = /^https:\/\//.test(cfg.supabaseUrl || "") && (cfg.supabaseAnonKey || "").length > 20;

  // A biblioteca do Supabase é baixada sem travar a página: se o download falhar ou demorar, aparece um aviso.
  // Versão travada + verificação de integridade (SRI): se o arquivo no CDN for
  // alterado por alguém, o navegador se recusa a executá-lo.
  // Para atualizar: troque a versão e o hash juntos (veja o guia de instalação).
  const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js";
  const SUPABASE_SRI = "sha256-Qdi7c0qBLEG4dqVb60EP6Be185EO/6LAyuUZnv3R5HQ=";
  const carregarScript = (src, integridade = "", limiteMs = 15000) => new Promise((ok, falha) => {
    const s = document.createElement("script");
    const timer = setTimeout(() => falha(new Error("Tempo esgotado ao carregar o portal. Verifique sua internet e recarregue a página.")), limiteMs);
    s.src = src;
    if (integridade) { s.integrity = integridade; s.crossOrigin = "anonymous"; }
    s.async = true;
    s.onload = () => { clearTimeout(timer); ok(); };
    s.onerror = () => { clearTimeout(timer); falha(new Error("Não foi possível carregar o portal. Verifique sua internet ou se algum bloqueador está impedindo a página.")); };
    document.head.appendChild(s);
  });

  const criarCliente = async () => {
    if (!configurado) throw new Error("Portal em manutenção. Tente mais tarde ou fale com a InfoPrime: (22) 98808-3414.");
    if (!window.supabase?.createClient) await carregarScript(SUPABASE_CDN, SUPABASE_SRI);
    return window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  };

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fmtData = (v) => (v ? new Date(v).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—");
  const fmtDataHora = (v) => (v ? new Date(v).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
  const relativo = (v) => {
    if (!v) return "—";
    const s = (Date.now() - new Date(v).getTime()) / 1000;
    if (s < 60) return "agora";
    if (s < 3600) return `há ${Math.floor(s / 60)} min`;
    if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
    if (s < 86400 * 7) return `há ${Math.floor(s / 86400)} d`;
    return fmtData(v);
  };

  let toastTimer;
  const toast = (msg, tipo = "ok") => {
    let el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.className = `toast ${tipo}`;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4200);
  };

  // Mensagens de erro do Supabase em português simples
  // Mensagens de erro para o usuário: nunca mostra detalhes técnicos do banco
  // (nomes de tabelas, colunas, regras). Só passa adiante as mensagens que o
  // próprio portal escreveu (em português) nas regras do banco.
  const traduzErro = (e) => {
    const m = String(e?.message || e || "");
    const cod = String(e?.code || "");
    if (/Invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
    if (/Email not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
    if (/row-level security|permission denied/i.test(m) || cod === "42501") return "Você não tem permissão para fazer isso.";
    if (/JSON object requested|multiple \(or no\) rows|PGRST116/i.test(m)) return "Você não tem permissão para fazer isso ou o registro não existe mais.";
    if (/pwned|leaked|compromised|known to be weak/i.test(m)) return "Essa senha aparece em vazamentos conhecidos na internet. Escolha outra.";
    if (cod === "weak_password" || /Password should/i.test(m)) return "Senha fraca. Ela precisa cumprir todos os requisitos da lista.";
    if (cod === "same_password" || /same.*password|different from the old/i.test(m)) return "A nova senha precisa ser diferente da atual.";
    if (cod === "insufficient_aal" || /AAL2/i.test(m)) return "Confirme com o código do celular para trocar a senha.";
    if (/invalid totp/i.test(m)) return "Código incorreto ou expirado. Confira se a hora do celular está no automático e tente o código atual.";
    if (cod === "session_not_found" || /session.*missing|session.*not.*found/i.test(m)) return "O link expirou. Peça um novo em “Esqueci minha senha”.";
    if (/rate limit|too many/i.test(m) || cod === "429") return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
    if (/captcha/i.test(m)) return "Confirme que você não é um robô e tente de novo.";
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Sem conexão com o servidor. Verifique sua internet.";
    if (cod === "23514" || /check constraint/i.test(m)) return "Algum campo está inválido ou grande demais. Revise e tente de novo.";
    if (cod === "23505" || /duplicate key/i.test(m)) return "Esse registro já existe.";
    if (cod === "23503" || /foreign key/i.test(m)) return "Esse item está ligado a outro registro e não pode ser alterado assim.";
    if (cod === "22P02" || cod === "22007" || cod === "22008") return "Algum campo está num formato inválido.";
    // Mensagens escritas pelo portal (regras do banco): em português, sem termos técnicos.
    if ((cod === "P0001" || !cod) && /[áéíóúâêôãõç]|^[A-ZÀ-Ú][a-zà-ú]+ /.test(m) && !/relation|column|constraint|violates|syntax|function|null value|schema/i.test(m)) return m;
    return "Algo deu errado. Tente novamente; se continuar, fale com a InfoPrime.";
  };

  // Botão de olho para mostrar ou esconder a senha digitada
  const OLHO = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>';
  const botaoVerSenha = (area = document) => area.querySelectorAll('input[type="password"]').forEach((campo) => {
    const caixa = document.createElement("span");
    caixa.className = "campo-senha";
    campo.setAttribute("aria-label", campo.closest("label")?.textContent.trim() || "Senha");
    campo.replaceWith(caixa);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ver-senha";
    const mostrar = (visivel) => {
      campo.type = visivel ? "text" : "password";
      btn.setAttribute("aria-label", visivel ? "Esconder senha" : "Mostrar senha");
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${OLHO}${visivel ? '<path d="M4 4l16 16"/>' : ""}</svg>`;
    };
    campo.autocapitalize = "none";
    campo.spellcheck = false;
    caixa.append(campo, btn);
    mostrar(false);
    btn.addEventListener("click", () => mostrar(campo.type === "password"));
    campo.form?.addEventListener("submit", () => mostrar(false));
  });

  // Requisitos da senha: os mesmos configurados no Supabase (Authentication > Sign In / Providers > Email)
  const REGRAS_SENHA = [
    ["Pelo menos 8 caracteres", (s) => s.length >= 8],
    ["Letras maiúsculas e minúsculas", (s) => /[a-z]/.test(s) && /[A-Z]/.test(s)],
    ["Pelo menos 1 número", (s) => /[0-9]/.test(s)],
    ["Pelo menos 1 caractere especial (ex.: ! @ # $ %)", (s) => /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/.test(s)],
  ];
  const faltaNaSenha = (s) => {
    const falta = REGRAS_SENHA.filter(([, ok]) => !ok(s)).map(([t]) => t.toLowerCase());
    return falta.length ? `Falta na senha: ${falta.join("; ")}.` : null;
  };
  // Mostra a lista abaixo do campo e marca cada item enquanto a pessoa digita
  const mostrarRegrasSenha = (campo) => {
    const lista = document.createElement("ul");
    lista.className = "regras-senha";
    lista.id = "regras-senha";
    lista.innerHTML = REGRAS_SENHA.map(([t]) => `<li>${esc(t)}</li>`).join("");
    campo.closest("label").after(lista);
    campo.setAttribute("aria-describedby", lista.id);
    const marcar = () => REGRAS_SENHA.forEach(([, ok], i) => lista.children[i].classList.toggle("ok", ok(campo.value)));
    campo.addEventListener("input", marcar);
    campo.form.addEventListener("reset", () => setTimeout(marcar));
  };

  window.Portal = { faltaNaSenha, mostrarRegrasSenha, criarCliente, esc, fmtData, fmtDataHora, relativo, toast, traduzErro, botaoVerSenha };
})();
