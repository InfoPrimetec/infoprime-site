/* InfoPrime — Portal do Cliente: definir-senha.html */
(async () => {
  const { criarCliente, traduzErro, botaoVerSenha, faltaNaSenha, mostrarRegrasSenha } = window.Portal;
  botaoVerSenha();
  mostrarRegrasSenha(document.getElementById("senha"));
  const $ = (id) => document.getElementById(id);
  let sb;
  try { sb = await criarCliente(); }
  catch (e) { $("esperando").innerHTML = `<p class="aviso erro">${e.message}</p>`; return; }

  // Conta com verificação em duas etapas: o Supabase só troca a senha depois do código do celular.
  const precisaCodigo = async () => {
    const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    return data?.nextLevel === "aal2" && data?.currentLevel !== "aal2";
  };
  const conferirCodigo = async (code) => {
    const { data } = await sb.auth.mfa.listFactors();
    const fator = (data?.totp || []).find((f) => f.status === "verified");
    return (await sb.auth.mfa.challengeAndVerify({ factorId: fator?.id, code })).error;
  };

  let pronto = false;
  const liberar = (session) => {
    if (pronto || !session) return;
    pronto = true;
    $("esperando").hidden = true;
    $("tela-senha").hidden = false;
    const nome = session.user?.user_metadata?.nome;
    if (nome) $("ola").textContent = `Olá, ${nome}. Escolha a senha que você vai usar no portal.`;
    $("senha").focus();
    // fora do aviso de login: o Supabase não deixa consultar a sessão dentro dele
    setTimeout(async () => { $("campo-codigo").hidden = !(await precisaCodigo().catch(() => false)); });
  };

  // O link do e-mail traz a sessão na própria URL; o Supabase a lê sozinho.
  sb.auth.onAuthStateChange((_evento, session) => liberar(session));
  sb.auth.getSession().then(({ data }) => liberar(data?.session));
  setTimeout(() => {
    if (!pronto) { $("esperando").hidden = true; $("link-invalido").hidden = false; }
  }, 5000);

  $("form-senha").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("msg");
    const s1 = $("senha").value, s2 = $("senha2").value;
    const erro = (t) => { msg.className = "aviso erro"; msg.textContent = t; msg.hidden = false; };
    const falta = faltaNaSenha(s1);
    if (falta) return erro(falta);
    if (s1 !== s2) return erro("As duas senhas não são iguais.");
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    if (await precisaCodigo()) {
      const code = $("codigo-mfa").value.replace(/\D/g, "");
      $("campo-codigo").hidden = false;
      const falhou = code.length === 6 ? await conferirCodigo(code) : null;
      if (code.length !== 6 || falhou) {
        btn.disabled = false; $("codigo-mfa").value = ""; $("codigo-mfa").focus();
        return erro(falhou ? traduzErro(falhou) : "Digite os 6 números do aplicativo autenticador.");
      }
      $("campo-codigo").hidden = true;
    }
    const { error } = await sb.auth.updateUser({ password: s1 });
    if (error) { btn.disabled = false; return erro(traduzErro(error)); }
    location.replace("index.html");
  });
})();
