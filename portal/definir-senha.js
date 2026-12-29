/* InfoPrime — Portal do Cliente: definir-senha.html */
(async () => {
  const { criarCliente, traduzErro, demo, faixaDemo } = window.Portal;
  const $ = (id) => document.getElementById(id);
  let sb;
  try { sb = await criarCliente(); }
  catch (e) { $("esperando").innerHTML = `<p class="aviso erro">${e.message}</p>`; return; }
  if (demo) faixaDemo();

  let pronto = false;
  const liberar = (session) => {
    if (pronto || !session) return;
    pronto = true;
    $("esperando").hidden = true;
    $("tela-senha").hidden = false;
    const nome = session.user?.user_metadata?.nome;
    if (nome) $("ola").textContent = `Olá, ${nome}. Escolha uma senha com pelo menos 8 caracteres.`;
    $("senha").focus();
  };

  // O link do e-mail traz a sessão na própria URL; o Supabase a lê sozinho.
  sb.auth.onAuthStateChange((_evento, session) => liberar(session));
  sb.auth.getSession().then(({ data }) => liberar(data?.session));
  setTimeout(() => {
    if (!pronto) { $("esperando").hidden = true; $("link-invalido").hidden = false; }
  }, demo ? 600 : 5000);
  if (demo) sb.auth.signInWithPassword({ email: "demo", password: "demo" }).then(() => sb.auth.getSession()).then(({ data }) => liberar(data.session));

  $("form-senha").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("msg");
    const s1 = $("senha").value, s2 = $("senha2").value;
    const erro = (t) => { msg.className = "aviso erro"; msg.textContent = t; msg.hidden = false; };
    if (s1.length < 8) return erro("A senha precisa ter pelo menos 8 caracteres.");
    if (s1 !== s2) return erro("As duas senhas não são iguais.");
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    const { error } = await sb.auth.updateUser({ password: s1 });
    if (error) { btn.disabled = false; return erro(traduzErro(error)); }
    location.replace("index.html");
  });
})();
