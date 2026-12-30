/* InfoPrime — Portal do Cliente: aplicação (versão 1)
   Telas: visão geral, chamados, equipamentos, empresas, usuários, auditoria e perfil.
   Toda regra de acesso é garantida no banco (schema.sql). Esconder um botão aqui
   é só conforto visual, nunca a proteção. */
{
  const { criarCliente, esc, fmtData, fmtDataHora, relativo, toast, traduzErro, botaoVerSenha, faltaNaSenha, mostrarRegrasSenha } = window.Portal;
  let sb;  // cliente do Supabase, criado em iniciar()
  const raiz = document.getElementById("raiz");
  // Botões "Tentar de novo" (sem onclick no HTML, por causa da política de segurança da página)
  document.addEventListener("click", (e) => { if (e.target.closest("[data-recarregar]")) location.reload(); });

  // ---------------------------------------------------------------- rótulos
  const STATUS = { aberto: "Aberto", em_atendimento: "Em atendimento", aguardando_cliente: "Aguardando cliente", resolvido: "Resolvido", fechado: "Fechado", cancelado: "Cancelado" };
  const PRIOR = { baixa: "Baixa", media: "Média", alta: "Alta", urgente: "Urgente" };
  const CATEG = { suporte: "Suporte geral", computador: "Computador", rede: "Rede / Wi-Fi", impressora: "Impressora", backup: "Backup", email: "E-mail", seguranca: "Segurança / vírus", cameras: "Câmeras", outro: "Outro" };
  const EQ_CAT = { desktop: "Desktop", notebook: "Notebook", monitor: "Monitor", impressora: "Impressora", servidor: "Servidor", switch: "Switch", roteador: "Roteador", nobreak: "Nobreak", periferico: "Periférico", ferramenta: "Ferramenta", outro: "Outro" };
  const EQ_EST = { em_uso: "Em uso", em_manutencao: "Em manutenção", reserva: "Reserva", baixado: "Baixado" };
  const PAPEL = { master: "MASTER", tecnico: "Técnico InfoPrime", gerente: "Gerente", subusuario: "Usuário", pendente: "Pendente" };
  const ATIVOS = ["aberto", "em_atendimento", "aguardando_cliente"];

  const ICONES = {
    inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    chamados: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
    equipamentos: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    empresas: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3M3 21h18"/>',
    usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
    auditoria: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
    financeiro: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
    relatorios: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    solicitacoes: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
    duvidas: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8M12 17.2v.3"/>',
    fale: '<path d="M4 5h16v10H9l-5 4z"/><path d="M12 8.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
    indicacoes: '<circle cx="8" cy="8" r="3.2"/><path d="M2.5 19c.7-3.2 2.9-5 5.5-5s4.8 1.8 5.5 5M17 8v6M14 11h6"/>',
    sair: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4"/>'
  };
  const icone = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[n]}</svg>`;

  const tagStatus = (s) => `<span class="tag st-${esc(s)}">${esc(s === "aguardando_cliente" && !ehEquipe() ? "Aguardando você" : STATUS[s] || s)}</span>`;
  const tagPrior = (p) => `<span class="tag pr-${esc(p)}">${esc(PRIOR[p] || p)}</span>`;
  const nomeEmpresa = (e) => (e ? e.nome_fantasia || e.razao_social : "—");
  const opcoes = (mapa, sel) => Object.entries(mapa).map(([v, t]) => `<option value="${esc(v)}"${v === sel ? " selected" : ""}>${esc(t)}</option>`).join("");

  // ---------------------------------------------------------------- estado
  let eu = null;          // perfil do usuário logado (com empresa)
  let equipe = [];        // MASTER e técnicos (para atribuir chamados)
  let empresasCache = null;

  const ehMaster = () => eu?.papel === "master";
  const ehEquipe = () => ["master", "tecnico"].includes(eu?.papel);
  const ehGerente = () => eu?.papel === "gerente";
  // Permissão efetiva no cliente (só para mostrar/esconder; quem protege é o banco)
  const liberada = (k) => eu?.empresas?.permissoes_liberadas?.[k] === true;
  const minhaPermissao = (k) => (eu?.papel === "gerente" ? liberada(k) : eu?.papel === "subusuario" ? liberada(k) && eu?.permissoes?.[k] === true : false);
  const veEquipamentos = () => ehEquipe() || minhaPermissao("equipamentos_ver");
  const podeAbrirChamado = () => ehEquipe() || minhaPermissao("chamados_abrir");
  const gereUsuarios = () => ehMaster() || ehGerente() || minhaPermissao("usuarios_gerir");
  const veFinanceiroCliente = () => !ehEquipe() && minhaPermissao("financeiro_ver");
  const veRelatorios = () => ehEquipe() || minhaPermissao("relatorios_ver");

  // Catálogo de permissões do usuário do cliente
  const PERMISSOES = [
    { grupo: "Chamados", itens: [
      { k: "chamados_abrir", t: "Abrir chamados", d: "Pode abrir chamados em nome da empresa." },
      { k: "chamados_ver_empresa", t: "Ver todos os chamados da empresa", d: "Sem isso, vê só os chamados que ele mesmo abriu." },
      { k: "chamados_responder_colegas", t: "Responder chamados de colegas", d: "Pode escrever na conversa de chamados abertos por outras pessoas.", requer: "chamados_ver_empresa" },
      { k: "chamados_gerir_colegas", t: "Cancelar, confirmar ou reabrir chamados de colegas", d: "Age em nome da empresa nos chamados de outras pessoas.", requer: "chamados_ver_empresa" },
    ] },
    { grupo: "Equipamentos", itens: [
      { k: "equipamentos_ver", t: "Ver equipamentos e baixar os documentos deles", d: "Inventário da empresa, termos de responsabilidade e notas fiscais dos equipamentos." },
    ] },
    { grupo: "Financeiro", itens: [
      { k: "financeiro_ver", t: "Ver cobranças e histórico de pagamentos", d: "Mensalidades, serviços avulsos, vencimentos e o que já foi pago." },
      { k: "financeiro_documentos", t: "Baixar notas fiscais, boletos e recibos", d: "Documentos anexados pela InfoPrime em cada cobrança." },
    ] },
    { grupo: "Relatórios", itens: [
      { k: "relatorios_ver", t: "Ver relatórios de chamados", d: "Chamados por mês e categoria, tempo médio de resolução e equipamentos com mais chamados." },
    ] },
    { grupo: "Solicitações", itens: [
      { k: "solicitacoes_abrir", t: "Fazer solicitações e pedir orçamentos", d: "Relatórios específicos, consultorias, projetos e reparos. Quem aprova o orçamento é sempre o gerente." },
    ] },
    { grupo: "Administração", itens: [
      { k: "usuarios_gerir", t: "Gerenciar usuários", d: "Convidar, bloquear e ajustar permissões de colegas. Só repassa o que ele mesmo tem." },
    ] },
  ];
  const TODAS_PERMISSOES = PERMISSOES.flatMap((g) => g.itens.map((i) => i.k));
  const ROTULO_PERMISSAO = Object.fromEntries(PERMISSOES.flatMap((g) => g.itens.map((i) => [i.k, i.t])));
  const PERFIS_PRONTOS = {
    comum: { t: "Usuário comum", p: ["chamados_abrir"] },
    coordenador: { t: "Coordenador", p: ["chamados_abrir", "chamados_ver_empresa", "chamados_responder_colegas", "chamados_gerir_colegas", "equipamentos_ver", "relatorios_ver", "solicitacoes_abrir"] },
    financeiro: { t: "Financeiro", p: ["chamados_abrir", "financeiro_ver", "financeiro_documentos"] },
    leitura: { t: "Só consulta", p: ["chamados_ver_empresa", "equipamentos_ver"] },
  };

  const carregarEmpresas = async (forcar = false) => {
    if (empresasCache && !forcar) return empresasCache;
    const { data, error } = await sb.from("empresas").select("*").order("razao_social");
    if (error) throw error;
    empresasCache = data || [];
    return empresasCache;
  };

  // ---------------------------------------------------------------- estrutura
  const montarCasca = () => {
    const itens = [
      ["inicio", "Visão geral"],
      ["chamados", "Chamados"],
      veEquipamentos() ? ["equipamentos", "Equipamentos"] : null,
      veFinanceiroCliente() ? ["financeiro", "Financeiro"] : null,
      veSolicitacoes() ? ["solicitacoes", "Solicitações"] : null,
      veRelatorios() ? ["relatorios", "Relatórios"] : null,
    ].filter(Boolean);
    const ajuda = ehEquipe() ? [] : [["duvidas", "Dúvidas frequentes"], ["fale", "Reclamações e sugestões"], ["indicacoes", "Indicações"]];
    const relac = ehMaster() ? [["fale", "Reclamações e sugestões"], ["indicacoes", "Indicações"], ["duvidas", "Dúvidas frequentes"]] : ehEquipe() ? [["duvidas", "Dúvidas frequentes"]] : [];
    const admin = [
      ehMaster() ? ["empresas", "Empresas"] : null,
      ehMaster() ? ["financeiro", "Financeiro"] : null,
      gereUsuarios() ? ["usuarios", "Usuários"] : null,
      ehMaster() ? ["auditoria", "Auditoria"] : null,
    ].filter(Boolean);
    const link = ([r, t]) => `<a href="#/${r}" data-rota="${r}">${icone(r)}<span>${esc(t)}</span></a>`;
    const subt = ehEquipe() ? "Equipe InfoPrime" : nomeEmpresa(eu.empresas);

    raiz.innerHTML = `
      <div class="app">
        <aside class="lateral vidro">
          <a href="#/inicio"><img class="logo" src="../assets/logos/logo-infoprime.png" alt="InfoPrime Tecnologia" width="140" height="32"></a>
          <nav class="nav" aria-label="Menu do portal">
            ${itens.map(link).join("")}
            ${ajuda.length ? `<span class="sep">ajuda e contato</span>${ajuda.map(link).join("")}` : ""}
            ${relac.length ? `<span class="sep">relacionamento</span>${relac.map(link).join("")}` : ""}
            ${admin.length ? `<span class="sep">administração</span>${admin.map(link).join("")}` : ""}
            ${link(["perfil", "Meu perfil"])}
          </nav>
          <div class="eu">
            <div><strong>${esc(eu.nome || eu.email)}</strong><span>${esc(PAPEL[eu.papel])} · ${esc(subt)}</span></div>
            <button class="btn btn-vidro btn-peq" id="sair" type="button">${icone("sair").replace("<svg", '<svg width="16" height="16" style="fill:none;stroke:currentColor;stroke-width:1.7"')} Sair</button>
            <nav class="links-lateral" aria-label="Informações"><a href="termos.html" target="_blank" rel="noopener">Termos de uso</a><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></nav>
          </div>
        </aside>
        <main class="principal">
          <div class="barra-voltar" id="barra-voltar"></div>
          <div class="principal-conteudo" id="conteudo" tabindex="-1"></div>
        </main>
      </div>`;
    document.getElementById("sair").addEventListener("click", async () => {
      await sair();
      location.replace("entrar.html");
    });
  };

  const conteudo = () => document.getElementById("conteudo");
  const carregando = () => { conteudo().innerHTML = '<p class="carregando">Carregando…</p>'; };
  const erroTela = (e) => {
    conteudo().innerHTML = `<div class="painel vidro vazio"><strong>Não foi possível carregar.</strong>${esc(traduzErro(e))}<br><br><button class="btn btn-vidro" data-recarregar>Tentar de novo</button></div>`;
  };

  // ---------------------------------------------------------------- janela
  const abrirJanela = (titulo, corpo, aoFechar) => {
    const fundo = document.createElement("div");
    fundo.className = "janela-fundo";
    fundo.innerHTML = `<div class="janela vidro" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="janela-topo"><h2>${esc(titulo)}</h2><button class="fechar" type="button" aria-label="Fechar">×</button></div>
      <div class="janela-corpo">${corpo}</div></div>`;
    const fechar = () => { fundo.remove(); document.removeEventListener("keydown", esc_); aoFechar?.(); };
    const esc_ = (e) => { if (e.key === "Escape") fechar(); };
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
    fundo.querySelector(".fechar").addEventListener("click", fechar);
    document.addEventListener("keydown", esc_);
    document.body.appendChild(fundo);
    setTimeout(() => fundo.querySelector("input, select, textarea")?.focus(), 30);
    return { el: fundo, fechar };
  };

  const valoresForm = (form) => {
    const o = {};
    for (const el of form.elements) {
      if (!el.name) continue;
      if (el.type === "checkbox") o[el.name] = el.checked;
      else o[el.name] = el.value.trim() === "" ? null : el.value.trim();
    }
    return o;
  };

  // ================================================================ DATAS E VALORES
  // Datas no fuso de Brasília. Datas "puras" (vencimento) são texto AAAA-MM-DD.
  const hojeISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const somaDias = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const difDias = (de, ate) => Math.round((Date.parse(ate + "T12:00:00Z") - Date.parse(de + "T12:00:00Z")) / 86400000);
  const inicioDoDiaUTC = (iso) => new Date(iso + "T00:00:00-03:00").toISOString();
  const fmtDia = (iso) => (iso ? iso.split("-").reverse().join("/") : "—");
  const moeda = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const PERIODOS = { hoje: "Hoje", "7": "Últimos 7 dias", "30": "Últimos 30 dias", mes: "Este mês", "90": "Últimos 90 dias" };
  let periodo = "30";
  try { periodo = sessionStorage.getItem("infoprime-periodo") || "30"; } catch { /* sem armazenamento */ }
  const inicioPeriodo = () => {
    const hoje = hojeISO();
    if (periodo === "hoje") return hoje;
    if (periodo === "mes") return hoje.slice(0, 8) + "01";
    return somaDias(hoje, -(Number(periodo) - 1));
  };

  // Situação de uma cobrança
  const situacaoCobranca = (c, hoje = hojeISO()) => {
    if (c.cancelada) return "cancelada";
    if (c.pago_em) return c.pago_em <= c.vencimento ? "paga" : "paga_atraso";
    if (c.vencimento < hoje) return "vencida";
    if (c.vencimento === hoje) return "vence_hoje";
    return "a_vencer";
  };
  const SIT_COB = { a_vencer: "A vencer", vence_hoje: "Vence hoje", vencida: "Vencida", paga: "Paga no prazo", paga_atraso: "Paga com atraso", cancelada: "Cancelada" };
  const tagCobranca = (c) => {
    const s = situacaoCobranca(c), hoje = hojeISO();
    let texto = SIT_COB[s];
    if (s === "vencida") { const d = difDias(c.vencimento, hoje); texto = `Vencida há ${d} dia${d > 1 ? "s" : ""}`; }
    if (s === "a_vencer") { const d = difDias(hoje, c.vencimento); texto = `Vence em ${d} dia${d > 1 ? "s" : ""}`; }
    if (s === "paga_atraso") { const d = difDias(c.vencimento, c.pago_em); texto = `Paga com ${d} dia${d > 1 ? "s" : ""} de atraso`; }
    return `<span class="tag st-${s}">${esc(texto)}</span>`;
  };

  // ================================================================ VISÃO GERAL
  const telaInicio = async () => {
    carregando();
    if (ehEquipe()) return telaInicioEquipe();
    const { data, error } = await sb.from("chamados")
      .select("id, protocolo, titulo, status, prioridade, atualizado_em, tecnico_id, solicitante_nome, empresas(razao_social, nome_fantasia)")
      .order("atualizado_em", { ascending: false }).limit(300);
    if (error) return erroTela(error);
    const lista = data || [];
    const conta = (f) => lista.filter(f).length;
    let avisos = "";
    const avisosGerente = [];
    if (ehGerente()) {
      const { count } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("empresa_id", eu.empresa_id).eq("bloqueado_login", true);
      avisosGerente.push([count || 0, ["pessoa da equipe bloqueada por senha errada", "pessoas da equipe bloqueadas por senha errada"], "#/usuarios?sit=" + encodeURIComponent("Bloqueado: senha errada")]);
    }
    if (veSolicitacoes()) {
      const { data: sols } = await sb.from("solicitacoes").select("id, status").in("status", ["orcamento_enviado", "aprovada", "em_execucao"]);
      const l = sols || [];
      avisos = faixaAvisos([
        ...avisosGerente,
        [ehGerente() ? l.filter((x) => x.status === "orcamento_enviado").length : 0, ["orçamento aguardando sua aprovação", "orçamentos aguardando sua aprovação"], "#/solicitacoes?f=orcamento_enviado"],
        [l.filter((x) => ["aprovada", "em_execucao"].includes(x.status)).length, ["solicitação em andamento", "solicitações em andamento"], "#/solicitacoes?f=abertas"],
      ]);
    } else if (avisosGerente.length) avisos = faixaAvisos(avisosGerente);
    const cards = [
      ["Em andamento", conta((c) => ["aberto", "em_atendimento"].includes(c.status)), "chamados?f=ativos"],
      ["Aguardando você", conta((c) => c.status === "aguardando_cliente"), "chamados?f=aguardando_cliente", true],
      ["Resolvidos para confirmar", conta((c) => c.status === "resolvido"), "chamados?f=resolvido", true],
      ["Encerrados", conta((c) => ["fechado", "cancelado"].includes(c.status)), "chamados?f=encerrados"],
    ];
    const primeiroNome = (eu.nome || "").split(" ")[0];
    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// visão geral</p><h1>Olá${primeiroNome ? ", " + esc(primeiroNome) : ""}.</h1>
        <p>Resumo dos atendimentos de ${esc(nomeEmpresa(eu.empresas))}.</p></div>
        ${podeAbrirChamado() ? '<a class="btn btn-luz" href="#/chamados/novo">Abrir chamado</a>' : ""}
      </div>
      ${avisos}
      <section class="indicadores">
        ${cards.map(([t, n, r, alerta]) => `<a class="indicador vidro${alerta && n ? " alerta" : ""}" href="#/${r}"><strong>${n}</strong><span>${esc(t)}</span></a>`).join("")}
      </section>
      <section class="painel vidro">
        <h2>Últimas movimentações</h2>
        ${lista.length ? tabelaChamados(lista.slice(0, 6)) : `<div class="vazio"><strong>Nenhum chamado ainda.</strong>Quando precisar de ajuda, clique em “Abrir chamado”.</div>`}
      </section>`;
    ligarLinhas();
  };

  // Faixa de avisos da visão geral (só aparece o que tem algo pendente)
  const faixaAvisos = (itens) => {
    const vis = itens.filter(([n]) => n > 0);
    return vis.length ? `<div class="avisos-gerais">${vis.map(([n, [um, varios], href]) => `<a class="aviso-chip vidro" href="${href}"><b>${n}</b> ${esc(n === 1 ? um : varios)} →</a>`).join("")}</div>` : "";
  };
  const contarAvisosMaster = async () => {
    if (!ehMaster()) return [];
    const c = (t, f) => f(sb.from(t).select("id", { count: "exact", head: true }));
    const [bloq, novas, aguard, aprov, man, ind] = await Promise.all([
      c("profiles", (q) => q.eq("bloqueado_login", true)),
      c("solicitacoes", (q) => q.eq("status", "enviada")),
      c("solicitacoes", (q) => q.eq("status", "orcamento_enviado")),
      c("solicitacoes", (q) => q.eq("status", "aprovada")),
      c("manifestacoes", (q) => q.in("status", ["recebida", "em_analise"])),
      c("indicacoes", (q) => q.eq("status", "recebida")),
    ]);
    return [
      [bloq.count || 0, ["usuário bloqueado por senha errada", "usuários bloqueados por senha errada"], "#/usuarios?sit=" + encodeURIComponent("Bloqueado: senha errada")],
      [novas.count || 0, ["solicitação nova para orçar", "solicitações novas para orçar"], "#/solicitacoes?f=abertas"],
      [aprov.count || 0, ["orçamento aprovado: pode começar", "orçamentos aprovados: pode começar"], "#/solicitacoes?f=abertas"],
      [aguard.count || 0, ["orçamento aguardando o cliente", "orçamentos aguardando o cliente"], "#/solicitacoes?f=orcamento_enviado"],
      [man.count || 0, ["reclamação ou sugestão sem resposta", "reclamações ou sugestões sem resposta"], "#/fale"],
      [ind.count || 0, ["indicação nova", "indicações novas"], "#/indicacoes"],
    ];
  };

  // Visão geral da equipe InfoPrime (MASTER vê também financeiro e permissões)
  const telaInicioEquipe = async () => {
    if (ehMaster()) await carregarEmpresas().catch(() => []);
    const hoje = hojeISO();
    const desde = inicioPeriodo();
    const contar = (filtro) => filtro(sb.from("chamados").select("id", { count: "exact", head: true }));
    const consultas = [
      contar((q) => q.eq("status", "aberto").is("tecnico_id", null)),
      contar((q) => q.eq("status", "em_atendimento")),
      contar((q) => q.eq("status", "aguardando_cliente")),
      contar((q) => q.gte("resolvido_em", inicioDoDiaUTC(hoje))),
      sb.from("chamados").select("id, empresa_id, status, criado_em, empresas(razao_social, nome_fantasia)").gte("criado_em", inicioDoDiaUTC(desde)).limit(5000),
      sb.from("chamados").select("id, protocolo, titulo, status, prioridade, atualizado_em, solicitante_nome, empresas(razao_social, nome_fantasia)").order("atualizado_em", { ascending: false }).limit(5),
    ];
    if (ehMaster()) {
      consultas.push(
        sb.from("cobrancas").select("*, empresas(razao_social, nome_fantasia)").eq("cancelada", false).gte("vencimento", somaDias(hoje, -400)).order("vencimento").limit(5000),
        sb.from("auditoria").select("*").eq("tabela", "profiles").gte("criado_em", inicioDoDiaUTC(desde)).order("criado_em", { ascending: false }).limit(200),
        sb.from("profiles").select("id, nome, email, empresa_id"),
      );
    }
    const [r, avisosMaster] = await Promise.all([Promise.all(consultas), contarAvisosMaster().catch(() => [])]);
    const falha = r.find((x) => x.error);
    if (falha) return erroTela(falha.error);
    const [semResp, emAtend, aguard, resolvHoje, periodoCh, recentes, cobr, aud, perfis] = r;

    const cards = [
      ["Sem responsável", semResp.count ?? 0, "chamados?f=sem_tecnico", true],
      ["Em atendimento", emAtend.count ?? 0, "chamados?f=em_atendimento"],
      ["Aguardando cliente", aguard.count ?? 0, "chamados?f=aguardando_cliente"],
      ["Resolvidos hoje", resolvHoje.count ?? 0, "chamados?f=resolvido_hoje"],
    ];
    const primeiroNome = (eu.nome || "").split(" ")[0];
    const nomePeriodo = PERIODOS[periodo].toLowerCase();

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// visão geral · acesso ${esc(PAPEL[eu.papel])}</p><h1>Olá${primeiroNome ? ", " + esc(primeiroNome) : ""}.</h1>
        <p>O que precisa da sua atenção agora.</p></div>
        <div class="ferramentas">
          <select class="filtro" id="periodo" aria-label="Período dos painéis">${opcoes(PERIODOS, periodo)}</select>
          ${podeAbrirChamado() ? '<a class="btn btn-luz" href="#/chamados/novo">Abrir chamado</a>' : ""}
        </div>
      </div>
      ${faixaAvisos(avisosMaster)}
      <section class="indicadores">
        ${cards.map(([t, n, rota, alerta]) => `<a class="indicador vidro${alerta && n ? " alerta" : ""}" href="#/${rota}"><strong>${n}</strong><span>${esc(t)}</span></a>`).join("")}
      </section>
      <div class="grade-painel">
        <section class="painel vidro">
          <div class="topo-painel"><h2>Últimas movimentações</h2><a href="#/chamados?f=todos">Ver todos →</a></div>
          ${(recentes.data || []).length ? listaMovimentos(recentes.data) : `<div class="vazio" style="padding:20px"><strong>Nenhum chamado ainda.</strong></div>`}
        </section>
        ${painelIncidentes(periodoCh.data || [], nomePeriodo)}
      </div>
      ${ehMaster() ? `<div class="grade-painel tres">${painelVencimentos(cobr.data || [], hoje)}${painelPagamentos(cobr.data || [], hoje, desde, nomePeriodo)}${painelPermissoes(aud.data || [], perfis.data || [], nomePeriodo)}</div>` : ""}`;
    ligarLinhas();
    document.getElementById("periodo").addEventListener("change", (e) => {
      periodo = e.target.value;
      try { sessionStorage.setItem("infoprime-periodo", periodo); } catch { /* ok */ }
      telaInicio();
    });
  };

  // Lista compacta das últimas movimentações (resumo da visão geral)
  const listaMovimentos = (lista) => `<div class="lista-linhas">${lista.map((c) => `
    <a href="#/chamado/${esc(c.id)}">
      <span class="l1">${esc(c.titulo)}</span>
      <span class="dir">${tagStatus(c.status)}${["alta", "urgente"].includes(c.prioridade) ? tagPrior(c.prioridade) : ""}</span>
      <span class="l2">${esc(c.protocolo)} · ${esc(nomeEmpresa(c.empresas))} · ${esc(relativo(c.atualizado_em))}</span>
    </a>`).join("")}</div>`;
  const maisItens = (n, href, texto) => (n > 0 ? `<p class="mais-itens"><a href="${href}">+ ${n} ${texto} →</a></p>` : "");

  // Painel: vencidas e a vencer nos próximos 15 dias
  const painelVencimentos = (lista, hoje) => {
    const limite = somaDias(hoje, 15);
    const abertas = lista.filter((c) => !c.pago_em && c.vencimento <= limite);
    const vencidas = abertas.filter((c) => c.vencimento < hoje);
    const aVencer = abertas.filter((c) => c.vencimento >= hoje);
    const soma = (l) => l.reduce((t, c) => t + Number(c.valor), 0);
    const todosItens = [...vencidas, ...aVencer];
    const itens = todosItens.slice(0, 4);
    return `<section class="painel vidro">
      <div class="topo-painel"><h2>Vencimentos</h2><a href="#/financeiro?f=aberto">Abrir financeiro →</a></div>
      <p class="sub-painel">Cobranças vencidas e as que vencem nos próximos 15 dias.</p>
      <div class="resumo-num">
        <div class="ruim"><strong>${esc(moeda(soma(vencidas)))}</strong><span>${vencidas.length} vencida${vencidas.length === 1 ? "" : "s"}</span></div>
        <div class="neutro"><strong>${esc(moeda(soma(aVencer)))}</strong><span>${aVencer.length} a vencer em 15 dias</span></div>
      </div>
      ${itens.length ? `<div class="lista-linhas">${itens.map((c) => `
        <a href="#/financeiro?f=aberto&empresa=${esc(c.empresa_id)}">
          <span class="l1">${esc(nomeEmpresa(c.empresas))}</span>
          <span class="dir"><span class="valor">${esc(moeda(c.valor))}</span>${tagCobranca(c)}</span>
          <span class="l2">${esc(c.descricao)} · vence ${esc(fmtDia(c.vencimento))}</span>
        </a>`).join("")}</div>${maisItens(todosItens.length - itens.length, "#/financeiro?f=aberto", "no financeiro")}`
        : `<div class="vazio" style="padding:20px"><strong>Nada vencendo.</strong>Nenhuma cobrança em aberto nos próximos 15 dias.</div>`}
    </section>`;
  };

  // Painel: clientes que pagaram dentro do prazo (cobranças vencidas no período)
  const painelPagamentos = (lista, hoje, desde, nomePeriodo) => {
    // Entra no cálculo o que já venceu (ou foi pago). O que vence hoje e ainda não foi pago não conta como atraso.
    const doPeriodo = lista.filter((c) => c.vencimento >= desde && c.vencimento <= hoje && (c.vencimento < hoje || c.pago_em));
    const porEmpresa = new Map();
    doPeriodo.forEach((c) => {
      const e = porEmpresa.get(c.empresa_id) || { nome: nomeEmpresa(c.empresas), id: c.empresa_id, prazo: 0, atraso: 0, aberto: 0 };
      const s = situacaoCobranca(c, hoje);
      if (s === "paga") e.prazo++; else if (s === "paga_atraso") e.atraso++; else e.aberto++;
      porEmpresa.set(c.empresa_id, e);
    });
    const tot = [...porEmpresa.values()].reduce((t, e) => ({ prazo: t.prazo + e.prazo, atraso: t.atraso + e.atraso, aberto: t.aberto + e.aberto }), { prazo: 0, atraso: 0, aberto: 0 });
    const total = tot.prazo + tot.atraso + tot.aberto;
    const pct = total ? Math.round((tot.prazo / total) * 100) : 0;
    const empresas = [...porEmpresa.values()].sort((a, b) => (b.aberto + b.atraso) - (a.aberto + a.atraso) || a.nome.localeCompare(b.nome, "pt-BR"));
    return `<section class="painel vidro">
      <div class="topo-painel"><h2>Pagamentos no prazo</h2><a href="#/financeiro?f=todas">Ver cobranças →</a></div>
      <p class="sub-painel">Cobranças que venceram ${esc(nomePeriodo === "hoje" ? "hoje" : "em: " + nomePeriodo)}.</p>
      ${total ? `
        <div class="pct-grande"><strong class="${pct >= 80 ? "" : pct >= 50 ? "medio" : "baixo"}">${pct}%</strong><span>pagas dentro do prazo<br>${tot.prazo} no prazo · ${tot.atraso} com atraso · ${tot.aberto} em aberto</span></div>
        <div class="barras">${empresas.slice(0, 5).map((e) => {
          const t = e.prazo + e.atraso + e.aberto;
          return `<a class="barra-linha" href="#/financeiro?f=todas&empresa=${esc(e.id)}" title="${esc(`${e.nome}: ${e.prazo} no prazo, ${e.atraso} com atraso, ${e.aberto} em aberto`)}">
            <span class="nome">${esc(e.nome)}</span>
            <span class="trilho-b"><i class="prazo" style="width:${(e.prazo / t) * 100}%"></i><i class="atraso" style="width:${(e.atraso / t) * 100}%"></i><i class="aberto" style="width:${(e.aberto / t) * 100}%"></i></span>
            <span class="n">${Math.round((e.prazo / t) * 100)}%</span></a>`;
        }).join("")}</div>
        ${maisItens(empresas.length - 5, "#/financeiro?f=todas", "clientes")}
        <div class="legenda"><span style="--c:var(--ok)">No prazo</span><span style="--c:var(--warn)">Com atraso</span><span style="--c:var(--bad)">Em aberto</span></div>`
        : `<div class="vazio" style="padding:20px"><strong>Sem cobranças vencidas no período.</strong>Escolha um período maior no seletor acima.</div>`}
    </section>`;
  };

  // Painel: chamados abertos por cliente no período
  const painelIncidentes = (lista, nomePeriodo) => {
    const porEmpresa = new Map();
    lista.forEach((c) => {
      const e = porEmpresa.get(c.empresa_id) || { id: c.empresa_id, nome: nomeEmpresa(c.empresas), and: 0, enc: 0 };
      if (["fechado", "cancelado", "resolvido"].includes(c.status)) e.enc++; else e.and++;
      porEmpresa.set(c.empresa_id, e);
    });
    const empresas = [...porEmpresa.values()].sort((a, b) => (b.and + b.enc) - (a.and + a.enc));
    const totalEmpresas = empresas.length;
    empresas.splice(5);
    const max = Math.max(1, ...empresas.map((e) => e.and + e.enc));
    return `<section class="painel vidro">
      <div class="topo-painel"><h2>Chamados por cliente</h2><a href="#/chamados?f=todos">Ver chamados →</a></div>
      <p class="sub-painel">Chamados abertos ${esc(nomePeriodo === "hoje" ? "hoje" : "em: " + nomePeriodo)} · ${lista.length} no total.</p>
      ${empresas.length ? `<div class="barras">${empresas.map((e) => `
        <a class="barra-linha" href="#/chamados?f=todos&empresa=${esc(e.id)}" title="${esc(`${e.nome}: ${e.and} em andamento, ${e.enc} resolvidos ou encerrados`)}">
          <span class="nome">${esc(e.nome)}</span>
          <span class="trilho-b"><i class="and" style="width:${(e.and / max) * 100}%"></i><i class="enc" style="width:${(e.enc / max) * 100}%"></i></span>
          <span class="n">${e.and + e.enc}</span></a>`).join("")}</div>
        ${maisItens(totalEmpresas - empresas.length, "#/chamados?f=todos", "clientes")}
        <div class="legenda"><span style="--c:#3b82f6">Em andamento</span><span style="--c:rgba(168,179,196,.6)">Resolvidos ou encerrados</span></div>`
        : `<div class="vazio" style="padding:20px"><strong>Nenhum chamado no período.</strong></div>`}
    </section>`;
  };

  // Painel: permissões atribuídas ou removidas (auditoria de usuários)
  const descreverPermissoes = (r, nomes, empresasPorId) => {
    const alvo = nomes.get(r.registro_id) || "um usuário";
    const quem = r.ator_email ? (nomes.get(r.ator_id) || r.ator_email) : "Sistema";
    const d = r.dados || {};
    const ev = [];
    if (r.acao === "zerar_2fa") ev.push(["neutro", `${quem} zerou a verificação em duas etapas de ${alvo}`]);
    if (r.acao === "convite") ev.push(["mais", `${quem} convidou ${d.nome || d.email || alvo} como ${PAPEL[d.papel] || d.papel}`]);
    if (r.acao === "update") {
      if (d.permissoes) {
        const de = d.permissoes.de || {}, para = d.permissoes.para || {};
        TODAS_PERMISSOES.forEach((k) => {
          const antes = de[k] === true, depois = para[k] === true;
          if (!antes && depois) ev.push(["mais", `${quem} liberou “${ROTULO_PERMISSAO[k]}” para ${alvo}`]);
          if (antes && !depois) ev.push(["menos", `${quem} removeu “${ROTULO_PERMISSAO[k]}” de ${alvo}`]);
        });
      }
      // registros antigos (antes da v2.0)
      [["pode_ver_chamados_empresa", "chamados_ver_empresa"], ["pode_ver_equipamentos", "equipamentos_ver"]].forEach(([k, novo]) => {
        if (d[k]) ev.push(d[k].para ? ["mais", `${quem} liberou “${ROTULO_PERMISSAO[novo]}” para ${alvo}`] : ["menos", `${quem} removeu “${ROTULO_PERMISSAO[novo]}” de ${alvo}`]);
      });
      if (d.ativo) ev.push(d.ativo.para ? ["mais", `${quem} reativou o acesso de ${alvo}`] : ["menos", `${quem} bloqueou o acesso de ${alvo}`]);
      if (d.bloqueado_login) ev.push(d.bloqueado_login.para ? ["menos", `Acesso de ${alvo} bloqueado após 5 senhas erradas`] : ["mais", `${quem} desbloqueou o acesso de ${alvo}`]);
      if (d.papel) ev.push(["neutro", `${quem} mudou o papel de ${alvo}: ${PAPEL[d.papel.de] || d.papel.de} → ${PAPEL[d.papel.para] || d.papel.para}`]);
      if (d.empresa_id && d.empresa_id.para) ev.push(["neutro", `${quem} vinculou ${alvo} à empresa ${empresasPorId.get(d.empresa_id.para) || ""}`.trim()]);
      if (d.cargo || d.setor) ev.push(["neutro", `${quem} atualizou cargo/setor de ${alvo}`]);
    }
    return ev.map(([tipo, texto]) => ({ tipo, texto, quando: r.criado_em }));
  };

  const painelPermissoes = (aud, perfis, nomePeriodo) => {
    const nomes = new Map(perfis.map((p) => [p.id, p.nome || p.email]));
    const empresasPorId = new Map((empresasCache || []).map((e) => [e.id, nomeEmpresa(e)]));
    const eventos = aud.flatMap((r) => descreverPermissoes(r, nomes, empresasPorId));
    const mais = eventos.filter((e) => e.tipo === "mais").length, menos = eventos.filter((e) => e.tipo === "menos").length;
    return `<section class="painel vidro">
      <div class="topo-painel"><h2>Permissões de usuários</h2><a href="#/auditoria">Ver auditoria →</a></div>
      <p class="sub-painel">Acessos dados ou retirados ${esc(nomePeriodo === "hoje" ? "hoje" : "em: " + nomePeriodo)}.</p>
      <div class="resumo-num"><div class="bom"><strong>${mais}</strong><span>atribuídas</span></div><div class="ruim"><strong>${menos}</strong><span>removidas ou bloqueios</span></div></div>
      ${eventos.length ? eventos.slice(0, 4).map((e) => `
        <div class="evento"><span class="ic ${e.tipo}" aria-hidden="true">${e.tipo === "mais" ? "+" : e.tipo === "menos" ? "−" : "↻"}</span>
        <div><p>${esc(e.texto)}</p><small>${esc(relativo(e.quando))}</small></div></div>`).join("") + maisItens(eventos.length - 4, "#/auditoria", "na auditoria")
        : `<div class="vazio" style="padding:20px"><strong>Nenhuma mudança de permissão no período.</strong></div>`}
    </section>`;
  };

  // ================================================================ CHAMADOS
  const tabelaChamados = (lista) => `
    <div class="tabela-wrap"><table class="resp">
      <thead><tr><th>Protocolo</th><th>Chamado</th>${ehEquipe() ? "<th>Empresa</th>" : ""}<th>Situação</th><th>Prioridade</th><th>Atualizado</th></tr></thead>
      <tbody>${lista.map((c) => `
        <tr class="linha-click" tabindex="0" data-ir="#/chamado/${esc(c.id)}">
          <td class="mono" data-l="Protocolo">${esc(c.protocolo)}</td>
          <td class="titulo-cel"><strong>${esc(c.titulo)}</strong><span>${esc(c.solicitante_nome || "")}</span></td>
          ${ehEquipe() ? `<td data-l="Empresa">${esc(nomeEmpresa(c.empresas))}</td>` : ""}
          <td data-l="Situação">${tagStatus(c.status)}</td>
          <td data-l="Prioridade">${tagPrior(c.prioridade)}</td>
          <td class="fraco" data-l="Atualizado">${esc(relativo(c.atualizado_em))}</td>
        </tr>`).join("")}
      </tbody></table></div>`;

  const ligarLinhas = () => {
    conteudo().querySelectorAll("[data-ir]").forEach((tr) => {
      const ir = () => { location.hash = tr.dataset.ir; };
      tr.addEventListener("click", ir);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter") ir(); });
    });
  };

  const telaChamados = async (params) => {
    carregando();
    const empresas = ehEquipe() ? await carregarEmpresas().catch(() => []) : [];
    const filtroInicial = params.get("f") || "ativos";
    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// chamados</p><h1>Chamados</h1><p>${ehEquipe() ? "Todos os atendimentos das empresas clientes." : "Acompanhe suas solicitações."}</p></div>
        ${podeAbrirChamado() ? '<a class="btn btn-luz" href="#/chamados/novo">Abrir chamado</a>' : ""}
      </div>
      <div class="filtros vidro">
        <input class="filtro busca" id="f-busca" type="search" placeholder="Buscar por título ou protocolo" aria-label="Buscar">
        <select class="filtro" id="f-status" aria-label="Situação">
          <option value="ativos">Em andamento</option>
          ${ehEquipe() ? '<option value="sem_tecnico">Sem responsável</option><option value="resolvido_hoje">Resolvidos hoje</option>' : ""}
          ${opcoes(STATUS, "")}
          <option value="encerrados">Encerrados</option>
          <option value="todos">Todos</option>
        </select>
        ${ehEquipe() ? `<select class="filtro" id="f-empresa" aria-label="Empresa"><option value="">Todas as empresas</option>${empresas.map((e) => `<option value="${esc(e.id)}">${esc(nomeEmpresa(e))}</option>`).join("")}</select>` : ""}
      </div>
      <section class="painel vidro" id="lista-chamados"><p class="carregando">Carregando…</p></section>`;
    const fStatus = document.getElementById("f-status");
    fStatus.value = filtroInicial;
    if (params.get("empresa") && document.getElementById("f-empresa")) document.getElementById("f-empresa").value = params.get("empresa");
    if (ehEquipe() && STATUS.aguardando_cliente) fStatus.querySelector('option[value="aguardando_cliente"]').textContent = "Aguardando cliente";
    else fStatus.querySelector('option[value="aguardando_cliente"]').textContent = "Aguardando você";

    let timer;
    const buscar = async () => {
      const alvo = document.getElementById("lista-chamados");
      if (!alvo) return;
      let q = sb.from("chamados")
        .select("id, protocolo, titulo, status, prioridade, atualizado_em, solicitante_nome, tecnico_id, empresas(razao_social, nome_fantasia)")
        .order("atualizado_em", { ascending: false }).limit(200);
      const f = fStatus.value;
      if (f === "ativos") q = q.in("status", ATIVOS);
      else if (f === "encerrados") q = q.in("status", ["fechado", "cancelado"]);
      else if (f === "sem_tecnico") q = q.eq("status", "aberto").is("tecnico_id", null);
      else if (f === "resolvido_hoje") q = q.gte("resolvido_em", inicioDoDiaUTC(hojeISO()));
      else if (f !== "todos") q = q.eq("status", f);
      const emp = document.getElementById("f-empresa")?.value;
      if (emp) q = q.eq("empresa_id", emp);
      const termo = document.getElementById("f-busca").value.trim().replace(/[%,()]/g, " ");
      if (termo) q = q.or(`titulo.ilike.%${termo}%,protocolo.ilike.%${termo}%`);
      const { data, error } = await q;
      if (error) { alvo.innerHTML = `<div class="vazio">${esc(traduzErro(error))}</div>`; return; }
      alvo.innerHTML = data.length ? tabelaChamados(data) : `<div class="vazio"><strong>Nenhum chamado encontrado.</strong>Tente outro filtro.</div>`;
      ligarLinhas();
    };
    fStatus.addEventListener("change", buscar);
    document.getElementById("f-empresa")?.addEventListener("change", buscar);
    document.getElementById("f-busca").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(buscar, 300); });
    buscar();
  };

  // ---------------------------------------------------------------- novo chamado
  const telaNovoChamado = async (params) => {
    if (!podeAbrirChamado()) return semAcesso();
    carregando();
    const empresas = ehEquipe() ? await carregarEmpresas().catch(() => []) : [];
    const ativoInicial = params.get("ativo") || "";
    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// novo chamado</p><h1>Abrir chamado</h1><p>Conte o que está acontecendo. Quanto mais detalhe, mais rápido o atendimento.</p></div></div>
      <form class="painel vidro" id="form-chamado" novalidate>
        <div class="grade-form">
          ${ehEquipe() ? `<label class="campo inteira">Empresa
            <select name="empresa_id" required><option value="">Escolha a empresa</option>${empresas.filter((e) => e.ativa).map((e) => `<option value="${esc(e.id)}">${esc(nomeEmpresa(e))}</option>`).join("")}</select></label>` : ""}
          <label class="campo inteira">Título
            <input name="titulo" maxlength="140" required placeholder="Ex.: Impressora da recepção não imprime"></label>
          <label class="campo">Categoria<select name="categoria">${opcoes(CATEG, "suporte")}</select></label>
          <label class="campo">Prioridade<select name="prioridade">${opcoes(PRIOR, "media")}</select></label>
          <label class="campo inteira" id="campo-ativo" ${veEquipamentos() ? "" : "hidden"}>Equipamento (opcional)
            <select name="ativo_id"><option value="">Nenhum / não sei</option></select></label>
          <label class="campo inteira">Descrição
            <textarea name="descricao" rows="6" placeholder="O que aconteceu, desde quando, se aparece alguma mensagem de erro…"></textarea></label>
        </div>
        <div id="msg-form" hidden></div>
        <div class="acoes-form">
          <a class="btn btn-vidro" href="#/chamados">Cancelar</a>
          <button class="btn btn-luz" type="submit">Abrir chamado</button>
        </div>
      </form>`;
    const form = document.getElementById("form-chamado");
    const selAtivo = form.elements.ativo_id;

    const carregarAtivos = async (empresaId) => {
      selAtivo.innerHTML = '<option value="">Nenhum / não sei</option>';
      if (!veEquipamentos()) return;
      let q = sb.from("ativos").select("id, descricao, codigo_patrimonial, setor, empresa_id").neq("estado", "baixado").order("descricao");
      if (ehEquipe()) { if (!empresaId) return; q = q.eq("empresa_id", empresaId); }
      const { data } = await q;
      (data || []).forEach((a) => {
        const o = document.createElement("option");
        o.value = a.id;
        o.textContent = [a.codigo_patrimonial, a.descricao, a.setor].filter(Boolean).join(" · ");
        selAtivo.appendChild(o);
      });
      if (ativoInicial) selAtivo.value = ativoInicial;
    };
    if (ehEquipe()) {
      form.elements.empresa_id.addEventListener("change", (e) => carregarAtivos(e.target.value));
      if (ativoInicial) {
        const { data: a } = await sb.from("ativos").select("empresa_id").eq("id", ativoInicial).maybeSingle();
        if (a?.empresa_id) { form.elements.empresa_id.value = a.empresa_id; carregarAtivos(a.empresa_id); }
      }
    } else carregarAtivos();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(form);
      const msg = document.getElementById("msg-form");
      const falha = (t) => { msg.className = "aviso erro"; msg.textContent = t; msg.hidden = false; };
      if (ehEquipe() && !v.empresa_id) return falha("Escolha a empresa.");
      if (!v.titulo || v.titulo.length < 3) return falha("Escreva um título com pelo menos 3 letras.");
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = "Enviando…";
      const novo = { titulo: v.titulo, descricao: v.descricao || "", categoria: v.categoria, prioridade: v.prioridade, ativo_id: v.ativo_id };
      if (ehEquipe()) novo.empresa_id = v.empresa_id;
      else { novo.empresa_id = eu.empresa_id; novo.solicitante_id = eu.id; }
      const { data, error } = await sb.from("chamados").insert(novo).select("id, protocolo").single();
      if (error) { btn.disabled = false; btn.textContent = "Abrir chamado"; return falha(traduzErro(error)); }
      toast(`Chamado ${data.protocolo} aberto. A InfoPrime já foi avisada.`);
      location.hash = `#/chamado/${data.id}`;
    });
  };

  // ---------------------------------------------------------------- detalhe
  const telaChamado = async (id) => {
    carregando();
    const { data: c, error } = await sb.from("chamados")
      .select("*, empresas(razao_social, nome_fantasia), ativo:ativos(id, descricao, codigo_patrimonial, setor), tecnico:profiles!chamados_tecnico_id_fkey(nome, email)")
      .eq("id", id).maybeSingle();
    if (error) return erroTela(error);
    if (!c) { conteudo().innerHTML = `<div class="painel vidro vazio"><strong>Chamado não encontrado.</strong>Ele não existe ou você não tem acesso a ele.<br><br><a class="btn btn-vidro" href="#/chamados">Voltar aos chamados</a></div>`; return; }

    const { data: msgs } = await sb.from("chamado_mensagens").select("*").eq("chamado_id", id).order("criado_em", { ascending: true });
    if (ehEquipe() && !equipe.length) {
      const { data: eq } = await sb.from("profiles").select("id, nome, email").in("papel", ["master", "tecnico"]).eq("ativo", true).order("nome");
      equipe = eq || [];
    }
    const souDono = c.solicitante_id === eu.id || minhaPermissao("chamados_gerir_colegas");
    const podeResponder = ehEquipe() || c.solicitante_id === eu.id || minhaPermissao("chamados_responder_colegas");
    const encerrado = ["fechado", "cancelado"].includes(c.status);

    const acoesCliente = !ehEquipe() && souDono ? [
      c.status === "aberto" ? `<button class="btn btn-perigo" data-mudar="cancelado" type="button">Cancelar chamado</button>` : "",
      c.status === "resolvido" ? `<p class="fraco" style="margin:0">A InfoPrime marcou como resolvido. Está tudo certo?</p>
        <button class="btn btn-ok" data-mudar="fechado" type="button">Sim, confirmar solução</button>
        <button class="btn btn-vidro" data-mudar="aberto" type="button">Ainda não resolveu</button>` : "",
    ].join("") : "";

    const acoesEquipe = ehEquipe() ? `
      <form id="form-gestao" class="acoes-chamado">
        <label class="campo">Situação<select name="status">${opcoes(STATUS, c.status)}</select></label>
        <label class="campo">Prioridade<select name="prioridade">${opcoes(PRIOR, c.prioridade)}</select></label>
        <label class="campo">Responsável<select name="tecnico_id"><option value="">Sem responsável</option>${equipe.map((p) => `<option value="${esc(p.id)}"${p.id === c.tecnico_id ? " selected" : ""}>${esc(p.nome || p.email)}</option>`).join("")}</select></label>
        <label class="campo">Categoria<select name="categoria">${opcoes(CATEG, c.categoria)}</select></label>
        <button class="btn btn-luz" type="submit">Salvar alterações</button>
        ${!c.tecnico_id ? `<button class="btn btn-vidro" type="button" id="assumir">Assumir este chamado</button>` : ""}
      </form>` : "";

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// chamado ${esc(c.protocolo)}</p><h1>${esc(c.titulo)}</h1>
        <p>${tagStatus(c.status)} ${tagPrior(c.prioridade)}</p></div>
      </div>
      <div class="detalhe">
        <div style="display:grid;gap:20px">
          <section class="painel vidro">
            <h2>Descrição</h2>
            <p class="descricao">${c.descricao ? esc(c.descricao) : '<span class="fraco">Sem descrição.</span>'}</p>
          </section>
          <section class="painel vidro">
            <h2>Conversa</h2>
            <div class="conversa">
              ${(msgs || []).length ? msgs.map((m) => `
                <div class="msg${m.autor_id === eu.id ? " minha" : ""}${m.interna ? " interna" : ""}">
                  <div class="msg-topo"><span><b>${esc(m.autor_nome || "")}</b>${m.autor_equipe ? " · InfoPrime" : ""}${m.interna ? " · nota interna" : ""}</span><span>${esc(fmtDataHora(m.criado_em))}</span></div>
                  <p>${esc(m.texto)}</p>
                </div>`).join("") : '<p class="fraco" style="margin:0">Nenhuma mensagem ainda.</p>'}
            </div>
            ${encerrado ? '<p class="fraco" style="margin:18px 0 0">Chamado encerrado. Para um novo problema, abra outro chamado.</p>'
              : !podeResponder ? '<p class="fraco" style="margin:18px 0 0">Só quem abriu o chamado (ou quem tem permissão para responder chamados de colegas) pode escrever aqui.</p>' : `
            <form class="compor" id="form-msg">
              <label class="campo">Nova mensagem<textarea name="texto" rows="3" placeholder="${ehEquipe() ? "Escreva para o cliente ou uma nota interna" : "Responda ou acrescente informações"}" required></textarea></label>
              <div class="linha">
                ${ehEquipe() ? '<label class="check"><input type="checkbox" name="interna"> Nota interna <small>(o cliente não vê)</small></label>' : "<span></span>"}
                <button class="btn btn-luz" type="submit">Enviar</button>
              </div>
            </form>`}
          </section>
        </div>
        <div style="display:grid;gap:20px">
          <section class="painel vidro">
            <h2>Detalhes</h2>
            <dl class="info-lista">
              <div><dt>Protocolo</dt><dd class="mono">${esc(c.protocolo)}</dd></div>
              ${ehEquipe() ? `<div><dt>Empresa</dt><dd>${esc(nomeEmpresa(c.empresas))}</dd></div>` : ""}
              <div><dt>Solicitante</dt><dd>${esc(c.solicitante_nome || "—")}</dd></div>
              <div><dt>Categoria</dt><dd>${esc(CATEG[c.categoria] || c.categoria)}</dd></div>
              <div><dt>Equipamento</dt><dd>${c.ativo ? esc([c.ativo.codigo_patrimonial, c.ativo.descricao].filter(Boolean).join(" · ")) : "—"}</dd></div>
              <div><dt>Responsável</dt><dd>${esc(c.tecnico ? c.tecnico.nome || c.tecnico.email : "Aguardando triagem")}</dd></div>
              <div><dt>Aberto em</dt><dd>${esc(fmtDataHora(c.criado_em))}</dd></div>
              <div><dt>Atualizado</dt><dd>${esc(fmtDataHora(c.atualizado_em))}</dd></div>
              ${c.resolvido_em ? `<div><dt>Resolvido em</dt><dd>${esc(fmtDataHora(c.resolvido_em))}</dd></div>` : ""}
            </dl>
          </section>
          ${acoesEquipe || acoesCliente ? `<section class="painel vidro"><h2>${ehEquipe() ? "Atendimento" : "Ações"}</h2><div class="acoes-chamado">${acoesEquipe || acoesCliente}</div></section>` : ""}
        </div>
      </div>`;

    const atualizar = async (mudancas, aviso) => {
      const { error: e } = await sb.from("chamados").update(mudancas).eq("id", id).select("id").single();
      if (e) return toast(traduzErro(e), "erro");
      toast(aviso);
      telaChamado(id);
    };
    conteudo().querySelectorAll("[data-mudar]").forEach((b) => b.addEventListener("click", async () => {
      const s = b.dataset.mudar;
      const avisos = { cancelado: "Chamado cancelado.", fechado: "Obrigado! Chamado encerrado.", aberto: "Chamado reaberto. A InfoPrime vai retomar o atendimento." };
      if (s === "cancelado" && !(await confirmar("Cancelar este chamado? A InfoPrime deixa de atendê-lo.", "Cancelar chamado"))) return;
      atualizar({ status: s }, avisos[s]);
    }));
    document.getElementById("form-gestao")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      atualizar({ status: v.status, prioridade: v.prioridade, tecnico_id: v.tecnico_id, categoria: v.categoria }, "Chamado atualizado.");
    });
    document.getElementById("assumir")?.addEventListener("click", () =>
      atualizar({ tecnico_id: eu.id, status: c.status === "aberto" ? "em_atendimento" : c.status }, "Você assumiu o chamado."));
    document.getElementById("form-msg")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      if (!v.texto) return;
      const btn = e.target.querySelector("button");
      btn.disabled = true;
      const { error: em } = await sb.from("chamado_mensagens").insert({ chamado_id: id, autor_id: eu.id, texto: v.texto, interna: ehEquipe() && v.interna });
      btn.disabled = false;
      if (em) return toast(traduzErro(em), "erro");
      telaChamado(id);
    });
  };

  // Confirmação dentro do próprio portal (a janelinha padrão do navegador é bloqueada em alguns ambientes)
  const confirmar = (texto, botao = "Confirmar") => new Promise((resolve) => {
    const fundo = document.createElement("div");
    fundo.className = "janela-fundo";
    fundo.innerHTML = `<div class="janela vidro" role="alertdialog" aria-modal="true" style="width:min(420px,100%)">
      <p style="margin:0 0 20px;font-weight:600">${esc(texto)}</p>
      <div class="acoes-form"><button class="btn btn-vidro" type="button" data-r="nao">Voltar</button><button class="btn btn-perigo" type="button" data-r="sim">${esc(botao)}</button></div></div>`;
    const fim = (r) => { fundo.remove(); document.removeEventListener("keydown", tecla); resolve(r); };
    const tecla = (e) => { if (e.key === "Escape") fim(false); };
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fim(false); const b = e.target.closest("[data-r]"); if (b) fim(b.dataset.r === "sim"); });
    document.addEventListener("keydown", tecla);
    document.body.appendChild(fundo);
    fundo.querySelector('[data-r="sim"]').focus();
  });

  // ================================================================ EQUIPAMENTOS
  // MASTER/técnico: primeiro escolhe a empresa; depois vê o inventário dela.
  const telaEscolherEmpresaEquip = async (empresas) => {
    const { data, error } = await sb.from("ativos").select("id, empresa_id, estado, garantia_ate").limit(10000);
    if (error) return erroTela(error);
    const hoje = hojeISO(), limite = somaDias(hoje, 60);
    const resumo = new Map();
    (data || []).forEach((a) => {
      const k = a.empresa_id || "infoprime";
      const r = resumo.get(k) || { total: 0, manut: 0, garantia: 0 };
      r.total++;
      if (a.estado === "em_manutencao") r.manut++;
      if (a.garantia_ate && a.garantia_ate >= hoje && a.garantia_ate <= limite && a.estado !== "baixado") r.garantia++;
      resumo.set(k, r);
    });
    const cartao = (id, nome, sub, ativa = true) => {
      const r = resumo.get(id) || { total: 0, manut: 0, garantia: 0 };
      return `<a class="card vidro card-link" href="#/equipamentos/${esc(id)}" data-nome="${esc(nome.toLowerCase())}">
        <div class="topo-card"><strong>${esc(nome)}</strong>${ativa ? "" : '<span class="tag st-inativo">Inativa</span>'}</div>
        <span class="fraco">${esc(sub)}</span>
        <div class="metricas-card">
          <span><b>${r.total}</b> equipamento${r.total === 1 ? "" : "s"}</span>
          ${r.manut ? `<span class="alerta-amb"><b>${r.manut}</b> em manutenção</span>` : ""}
          ${r.garantia ? `<span class="alerta-azul"><b>${r.garantia}</b> garantia${r.garantia === 1 ? "" : "s"} vencendo</span>` : ""}
        </div>
        <span class="card-abrir">Abrir inventário →</span>
      </a>`;
    };
    const ordenadas = [...empresas].sort((x, y) => (y.ativa - x.ativa) || nomeEmpresa(x).localeCompare(nomeEmpresa(y), "pt-BR"));
    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// equipamentos</p><h1>Equipamentos</h1><p>Escolha a empresa para ver o inventário dela.</p></div>
        <a class="btn btn-vidro" href="#/equipamentos/todos">Buscar em todos os equipamentos</a>
      </div>
      <div class="filtros vidro"><input class="filtro busca" id="f-emp-busca" type="search" placeholder="Buscar empresa" aria-label="Buscar empresa"></div>
      <section class="lista-cards" id="cartoes-emp">
        ${ordenadas.map((e) => cartao(e.id, nomeEmpresa(e), [e.cidade, e.cnpj].filter(Boolean).join(" · ") || e.razao_social, e.ativa)).join("")}
        ${cartao("infoprime", "Estoque InfoPrime", "Equipamentos da InfoPrime que não estão em clientes")}
      </section>
      <div class="painel vidro vazio" id="sem-emp" hidden><strong>Nenhuma empresa encontrada.</strong>Tente outro nome.</div>`;
    const busca = document.getElementById("f-emp-busca");
    busca.addEventListener("input", () => {
      const t = busca.value.trim().toLowerCase();
      let visiveis = 0;
      document.querySelectorAll("#cartoes-emp .card-link").forEach((c) => { const ok = !t || c.dataset.nome.includes(t); c.hidden = !ok; if (ok) visiveis++; });
      document.getElementById("sem-emp").hidden = visiveis > 0;
    });
    busca.focus();
  };

  const telaEquipamentos = async (escolha) => {
    carregando();
    const empresas = ehEquipe() ? await carregarEmpresas().catch(() => []) : [];
    if (ehEquipe() && !escolha) return telaEscolherEmpresaEquip(empresas);

    // local: id de empresa, "infoprime" (estoque) ou "todos". Clientes veem só a própria empresa.
    const local = ehEquipe() ? escolha : null;
    const empAtual = empresas.find((e) => e.id === local);
    if (ehEquipe() && !["infoprime", "todos"].includes(local) && !empAtual) {
      conteudo().innerHTML = `<div class="painel vidro vazio"><strong>Empresa não encontrada.</strong><br><br><a class="btn btn-vidro" href="#/equipamentos">Escolher empresa</a></div>`;
      return;
    }
    const titulo = !ehEquipe() ? "Equipamentos" : local === "infoprime" ? "Estoque InfoPrime" : local === "todos" ? "Todos os equipamentos" : nomeEmpresa(empAtual);
    const descricao = !ehEquipe() ? "Computadores e equipamentos cadastrados da sua empresa."
      : local === "infoprime" ? "Equipamentos da InfoPrime guardados com você, fora dos clientes."
      : local === "todos" ? "Busca no inventário de todas as empresas e da InfoPrime."
      : `Inventário de ${empAtual.razao_social}.`;
    const mostraLocal = ehEquipe() && local === "todos";

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// equipamentos</p><h1>${esc(titulo)}</h1><p>${esc(descricao)}</p></div>
        ${ehEquipe() ? `<div class="ferramentas"><a class="btn btn-vidro" href="#/equipamentos">Trocar empresa</a><button class="btn btn-luz" id="novo-ativo" type="button">Novo equipamento</button></div>` : ""}
      </div>
      <div class="filtros vidro">
        <input class="filtro busca" id="f-busca" type="search" placeholder="Buscar por descrição, código, série ou setor" aria-label="Buscar">
        <select class="filtro" id="f-cat" aria-label="Categoria"><option value="">Todas as categorias</option>${opcoes(EQ_CAT, "")}</select>
        <select class="filtro" id="f-estado" aria-label="Situação"><option value="">Todas as situações</option>${opcoes(EQ_EST, "")}</select>
        ${mostraLocal ? `<select class="filtro" id="f-empresa" aria-label="Local"><option value="">Todos os locais</option><option value="infoprime">Estoque InfoPrime</option>${empresas.map((e) => `<option value="${esc(e.id)}">${esc(nomeEmpresa(e))}</option>`).join("")}</select>` : ""}
      </div>
      <section class="painel vidro" id="lista-ativos"><p class="carregando">Carregando…</p></section>`;

    let q = sb.from("ativos").select("*, empresas(razao_social, nome_fantasia)").order("descricao");
    if (ehEquipe() && local === "infoprime") q = q.is("empresa_id", null);
    else if (ehEquipe() && empAtual) q = q.eq("empresa_id", empAtual.id);
    const { data, error } = await q;
    if (error) return erroTela(error);
    const todos = data || [];
    const recarregar = () => telaEquipamentos(escolha);
    // Quais equipamentos já têm termo de responsabilidade anexado
    const { data: termos } = await sb.from("ativo_anexos").select("ativo_id").eq("tipo", "termo_responsabilidade");
    const comTermo = new Set((termos || []).map((t) => t.ativo_id));

    const desenhar = () => {
      const termo = document.getElementById("f-busca").value.trim().toLowerCase();
      const cat = document.getElementById("f-cat").value;
      const est = document.getElementById("f-estado").value;
      const emp = document.getElementById("f-empresa")?.value || "";
      const lista = todos.filter((a) =>
        (!cat || a.categoria === cat)
        && (!est || a.estado === est)
        && (!emp || (emp === "infoprime" ? !a.empresa_id : a.empresa_id === emp))
        && (!termo || [a.descricao, a.codigo_patrimonial, a.numero_serie, a.setor, a.modelo, a.fabricante, a.responsavel].join(" ").toLowerCase().includes(termo)));
      const alvo = document.getElementById("lista-ativos");
      alvo.innerHTML = lista.length ? `
        <div class="topo-painel"><h2>${lista.length} equipamento${lista.length === 1 ? "" : "s"}</h2></div>
        <div class="tabela-wrap"><table class="resp">
          <thead><tr><th>Código</th><th>Equipamento</th><th>Categoria</th>${mostraLocal ? "<th>Local</th>" : ""}<th>Setor</th><th>Situação</th><th>Garantia</th></tr></thead>
          <tbody>${lista.map((a) => `
            <tr class="linha-click" tabindex="0" data-ativo="${esc(a.id)}">
              <td class="mono" data-l="Código">${esc(a.codigo_patrimonial || "—")}</td>
              <td class="titulo-cel"><strong>${esc(a.descricao)}${comTermo.has(a.id) ? ' <span class="tag st-ativo tag-mini" title="Termo de responsabilidade anexado">Termo</span>' : ""}</strong><span>${esc([a.fabricante, a.modelo].filter(Boolean).join(" "))}${a.proprietario === "infoprime" && a.empresa_id ? " · da InfoPrime (emprestado)" : ""}</span></td>
              <td data-l="Categoria">${esc(EQ_CAT[a.categoria] || a.categoria)}</td>
              ${mostraLocal ? `<td data-l="Local">${a.empresa_id ? esc(nomeEmpresa(a.empresas)) : '<span class="fraco">Estoque InfoPrime</span>'}</td>` : ""}
              <td data-l="Setor">${esc(a.setor || "—")}</td>
              <td data-l="Situação"><span class="tag st-${esc(a.estado)}">${esc(EQ_EST[a.estado] || a.estado)}</span></td>
              <td class="fraco" data-l="Garantia">${a.garantia_ate ? esc(fmtDia(a.garantia_ate)) : "—"}</td>
            </tr>`).join("")}</tbody></table></div>`
        : `<div class="vazio"><strong>${todos.length ? "Nenhum equipamento encontrado." : "Nenhum equipamento cadastrado aqui ainda."}</strong>${todos.length ? "Tente outro filtro." : ehEquipe() ? "Cadastre o primeiro em “Novo equipamento”." : "A InfoPrime cadastra os equipamentos da sua empresa durante os atendimentos."}</div>`;
      alvo.querySelectorAll("[data-ativo]").forEach((tr) => {
        const abrir = () => janelaAtivo(todos.find((a) => a.id === tr.dataset.ativo), empresas, recarregar);
        tr.addEventListener("click", abrir);
        tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
      });
    };
    ["f-busca", "f-cat", "f-estado", "f-empresa"].forEach((id) => document.getElementById(id)?.addEventListener("input", desenhar));
    if (ehEquipe()) barraVoltar("equipamentos", escolha);  // atualiza a trilha com o nome da empresa
    document.getElementById("novo-ativo")?.addEventListener("click", () => janelaAtivo(null, empresas, recarregar,
      local === "infoprime" ? { proprietario: "infoprime", empresa_id: null } : empAtual ? { proprietario: "cliente", empresa_id: empAtual.id } : {}));
    desenhar();
  };

  // ---------------------------------------------------------------- anexos do equipamento
  const TIPO_ANEXO = { termo_responsabilidade: "Termo de responsabilidade", nota_fiscal: "Nota fiscal", garantia: "Garantia", foto: "Foto", outro: "Outro" };
  const MIMES_ANEXO = { "application/pdf": "PDF", "image/jpeg": "JPG", "image/png": "PNG", "image/webp": "WEBP" };
  const LIMITE_ANEXO = 10 * 1024 * 1024;
  const tamanhoLegivel = (b) => (!b ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace(".", ",")} MB`);
  const nomeSeguro = (nome) => String(nome || "arquivo").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.\-]+/g, "-").replace(/-+/g, "-").slice(-80);
  const abrirLink = (url) => { const l = document.createElement("a"); l.href = url; l.target = "_blank"; l.rel = "noopener"; document.body.appendChild(l); l.click(); l.remove(); };

  // Lista de documentos com envio (arrastar, colar, escolher), baixar e excluir.
  // cfg: { tabela, fk, id, pasta, tipos, tipoPadrao(lista), podeEditar, titulo, vazio, dica, marcarTermo }
  const montarAnexos = async (alvo, cfg) => {
    const podeEditar = cfg.podeEditar;
    const carregar = async () => {
      const { data, error } = await sb.from(cfg.tabela).select("*").eq(cfg.fk, cfg.id).order("criado_em", { ascending: false });
      if (error) { alvo.innerHTML = `<p class="aviso erro">${esc(traduzErro(error))}</p>`; return; }
      desenhar(data || []);
    };
    const desenhar = (lista) => {
      const temTermo = cfg.marcarTermo && lista.some((x) => x.tipo === "termo_responsabilidade");
      alvo.innerHTML = `
        <div class="anexos-topo"><h3>${esc(cfg.titulo)}</h3>${!cfg.marcarTermo ? "" : temTermo ? '<span class="tag st-ativo">Termo anexado</span>' : podeEditar ? '<span class="tag st-inativo">Sem termo</span>' : ""}</div>
        ${lista.length ? `<ul class="lista-anexos">${lista.map((x) => `
          <li>
            <span class="selo-arq ${x.mime === "application/pdf" ? "pdf" : "img"}" aria-hidden="true">${esc(MIMES_ANEXO[x.mime] || "ARQ")}</span>
            <div class="anexo-info"><strong>${esc(cfg.tipos[x.tipo] || x.tipo)}${x.descricao ? " · " + esc(x.descricao) : ""}</strong>
              <span>${esc(x.nome_arquivo)} · ${esc(tamanhoLegivel(x.tamanho))} · ${esc(fmtData(x.criado_em))}${x.enviado_por_nome ? " · " + esc(x.enviado_por_nome) : ""}</span></div>
            <div class="acoes-linha">
              <button class="btn btn-vidro btn-peq" type="button" data-baixar="${esc(x.id)}">Baixar</button>
              ${podeEditar ? `<button class="btn btn-perigo btn-peq" type="button" data-excluir="${esc(x.id)}">Excluir</button>` : ""}
            </div>
          </li>`).join("")}</ul>` : `<p class="fraco" style="margin:0 0 12px">${esc(podeEditar ? "Nenhum documento anexado ainda." : cfg.vazio)}</p>`}
        ${podeEditar ? `
          <div class="soltar" tabindex="0" role="button" aria-label="Anexar arquivo: arraste, cole com Ctrl+V ou clique para escolher">
            <div class="soltar-linha">
              <label class="campo">Tipo do documento<select id="anexo-tipo">${opcoes(cfg.tipos, cfg.tipoPadrao(lista))}</select></label>
              <label class="campo">Observação (opcional)<input id="anexo-desc" maxlength="120" placeholder="${esc(cfg.dica)}"></label>
            </div>
            <p class="soltar-texto"><b>Arraste o arquivo aqui</b>, cole com <kbd>Ctrl</kbd> + <kbd>V</kbd> ou <button type="button" class="link-btn" id="anexo-escolher">escolha no computador</button>.<br><span>PDF ou imagem (JPG, PNG, WEBP), até 10 MB.</span></p>
            <input type="file" id="anexo-arquivo" accept="application/pdf,image/jpeg,image/png,image/webp" hidden>
            <div id="anexo-msg" hidden></div>
          </div>` : ""}`;

      alvo.querySelectorAll("[data-baixar]").forEach((b) => b.addEventListener("click", async () => {
        const x = lista.find((y) => y.id === b.dataset.baixar);
        b.disabled = true;
        const { data, error } = await sb.storage.from("anexos").createSignedUrl(x.caminho, 120);
        b.disabled = false;
        if (error || !data?.signedUrl) return toast(error ? traduzErro(error) : "Arquivo não encontrado.", "erro");
        abrirLink(data.signedUrl);
      }));
      alvo.querySelectorAll("[data-excluir]").forEach((b) => b.addEventListener("click", async () => {
        const x = lista.find((y) => y.id === b.dataset.excluir);
        if (!(await confirmar(`Excluir "${x.nome_arquivo}"? O arquivo será apagado de vez.`, "Excluir anexo"))) return;
        const { error: e1 } = await sb.storage.from("anexos").remove([x.caminho]);
        if (e1) return toast(traduzErro(e1), "erro");
        const { error: e2 } = await sb.from(cfg.tabela).delete().eq("id", x.id);
        if (e2) return toast(traduzErro(e2), "erro");
        toast("Anexo excluído.");
        carregar();
      }));
      if (podeEditar) ligarEnvio();
    };

    const enviar = async (arquivo) => {
      const msg = alvo.querySelector("#anexo-msg");
      const aviso = (t, tipo = "erro") => { msg.className = `aviso ${tipo}`; msg.textContent = t; msg.hidden = false; };
      if (!arquivo) return;
      if (!MIMES_ANEXO[arquivo.type]) return aviso("Tipo de arquivo não aceito. Envie PDF ou imagem (JPG, PNG, WEBP).");
      if (arquivo.size > LIMITE_ANEXO) return aviso(`Arquivo muito grande (${tamanhoLegivel(arquivo.size)}). O limite é 10 MB.`);
      let nome = arquivo.name || "";
      if (!nome || /^image\.(png|jpe?g|webp)$/i.test(nome)) {
        const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" }[arquivo.type];
        nome = `print-${hojeISO()}-${new Date().toTimeString().slice(0, 5).replace(":", "")}.${ext}`;
      }
      const caminho = `${cfg.pasta}/${Date.now()}-${nomeSeguro(nome)}`;
      aviso(`Enviando ${nome}…`, "info");
      const { error: e1 } = await sb.storage.from("anexos").upload(caminho, arquivo, { contentType: arquivo.type, upsert: false });
      if (e1) return aviso("Não foi possível enviar: " + traduzErro(e1));
      const { error: e2 } = await sb.from(cfg.tabela).insert({
        [cfg.fk]: cfg.id, tipo: alvo.querySelector("#anexo-tipo").value,
        descricao: alvo.querySelector("#anexo-desc").value.trim() || null,
        nome_arquivo: nome, caminho, tamanho: arquivo.size, mime: arquivo.type,
      });
      if (e2) { await sb.storage.from("anexos").remove([caminho]); return aviso("Não foi possível registrar o anexo: " + traduzErro(e2)); }
      toast("Documento anexado.");
      carregar();
    };

    const ligarEnvio = () => {
      const zona = alvo.querySelector(".soltar"), input = alvo.querySelector("#anexo-arquivo");
      alvo.querySelector("#anexo-escolher").addEventListener("click", (e) => { e.stopPropagation(); input.click(); });
      zona.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === zona) { e.preventDefault(); input.click(); } });
      input.addEventListener("change", () => { enviar(input.files[0]); input.value = ""; });
      ["dragenter", "dragover"].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add("sobre"); }));
      ["dragleave", "drop"].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove("sobre"); }));
      zona.addEventListener("drop", (e) => enviar(e.dataTransfer?.files?.[0]));
    };
    // Colar (Ctrl+V) em qualquer ponto da janela aberta, fora dos campos de texto
    const aoColar = (e) => {
      if (!alvo.isConnected) { document.removeEventListener("paste", aoColar); return; }
      if (!podeEditar) return;
      const arq = [...(e.clipboardData?.files || [])][0];
      if (!arq) return;
      e.preventDefault();
      enviar(arq);
    };
    document.addEventListener("paste", aoColar);
    carregar();
  };

  const anexosAtivo = (alvo, ativo) => montarAnexos(alvo, {
    tabela: "ativo_anexos", fk: "ativo_id", id: ativo.id, pasta: `ativos/${ativo.empresa_id || "infoprime"}/${ativo.id}`,
    tipos: TIPO_ANEXO, tipoPadrao: (l) => (l.some((x) => x.tipo === "termo_responsabilidade") ? "nota_fiscal" : "termo_responsabilidade"),
    podeEditar: ehEquipe(), titulo: "Documentos e anexos", vazio: "Nenhum documento disponível para este equipamento.",
    dica: "Ex.: assinado por Lucas Lima", marcarTermo: true,
  });
  const TIPO_DOC_COB = { nota_fiscal: "Nota fiscal", boleto: "Boleto", recibo: "Recibo", outro: "Outro" };
  const anexosCobranca = (alvo, cob) => montarAnexos(alvo, {
    tabela: "cobranca_anexos", fk: "cobranca_id", id: cob.id, pasta: `cobrancas/${cob.empresa_id}/${cob.id}`,
    tipos: TIPO_DOC_COB, tipoPadrao: (l) => (l.some((x) => x.tipo === "nota_fiscal") ? (cob.pago_em ? "recibo" : "boleto") : "nota_fiscal"),
    podeEditar: ehMaster(), titulo: "Nota fiscal, boleto e recibo", vazio: "Nenhum documento disponível para esta cobrança.",
    dica: "Ex.: NF 1234", marcarTermo: false,
  });

  const janelaAtivo = (a, empresas, depois, padrao = {}) => {
    if (!ehEquipe()) {
      const linhas = [
        ["Código", a.codigo_patrimonial], ["Categoria", EQ_CAT[a.categoria]], ["Fabricante", a.fabricante], ["Modelo", a.modelo],
        ["Nº de série", a.numero_serie], ["Especificações", a.especificacoes], ["Setor", a.setor], ["Responsável", a.responsavel],
        ["Situação", EQ_EST[a.estado]], ["Garantia até", a.garantia_ate ? fmtData(a.garantia_ate + "T12:00:00") : null],
      ].filter(([, v]) => v);
      const j = abrirJanela(a.descricao, `
        <dl class="info-lista">${linhas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        <section class="anexos" id="anexos-ativo"></section>
        <div class="acoes-form"><a class="btn btn-luz" href="#/chamados/novo?ativo=${esc(a.id)}">Abrir chamado para este equipamento</a></div>`);
      j.el.querySelector("a.btn").addEventListener("click", () => j.fechar());
      anexosAtivo(j.el.querySelector("#anexos-ativo"), a);
      return;
    }
    const v = a || { proprietario: "cliente", categoria: "desktop", estado: "em_uso", ...padrao };
    const j = abrirJanela(a ? "Editar equipamento" : "Novo equipamento", `
      <form id="form-ativo" class="grade-form" novalidate>
        <label class="campo">Proprietário<select name="proprietario">${opcoes({ cliente: "Cliente", infoprime: "InfoPrime" }, v.proprietario)}</select></label>
        <label class="campo">Local (empresa)<select name="empresa_id"><option value="">Estoque InfoPrime</option>${empresas.map((e) => `<option value="${esc(e.id)}"${e.id === v.empresa_id ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select></label>
        <label class="campo inteira">Descrição<input name="descricao" required value="${esc(v.descricao || "")}" placeholder="Ex.: Computador da recepção"></label>
        <label class="campo">Código patrimonial<input name="codigo_patrimonial" value="${esc(v.codigo_patrimonial || "")}" placeholder="Ex.: CBE-001"></label>
        <label class="campo">Categoria<select name="categoria">${opcoes(EQ_CAT, v.categoria)}</select></label>
        <label class="campo">Fabricante<input name="fabricante" value="${esc(v.fabricante || "")}"></label>
        <label class="campo">Modelo<input name="modelo" value="${esc(v.modelo || "")}"></label>
        <label class="campo">Nº de série<input name="numero_serie" value="${esc(v.numero_serie || "")}"></label>
        <label class="campo">Situação<select name="estado">${opcoes(EQ_EST, v.estado)}</select></label>
        <label class="campo">Setor<input name="setor" value="${esc(v.setor || "")}"></label>
        <label class="campo">Responsável (usuário do portal)<select name="responsavel_id"><option value="">Nenhum</option></select></label>
        <label class="campo">Responsável (nome, se não usa o portal)<input name="responsavel" value="${esc(v.responsavel || "")}"></label>
        <label class="campo">Data de aquisição<input type="date" name="data_aquisicao" value="${esc(v.data_aquisicao || "")}"></label>
        <label class="campo">Garantia até<input type="date" name="garantia_ate" value="${esc(v.garantia_ate || "")}"></label>
        <label class="campo inteira">Especificações<textarea name="especificacoes" rows="3" placeholder="Processador, memória, disco…">${esc(v.especificacoes || "")}</textarea></label>
        <label class="campo inteira">Observações (só a equipe vê no cadastro)<textarea name="observacoes" rows="2">${esc(v.observacoes || "")}</textarea></label>
        <div id="msg-ativo" class="inteira" hidden></div>
        <div class="acoes-form inteira">
          ${a ? `<a class="btn btn-vidro" href="#/chamados/novo?ativo=${esc(a.id)}" id="chamado-ativo">Abrir chamado</a>` : ""}
          <button class="btn btn-luz" type="submit">Salvar</button>
        </div>
      </form>
      <section class="anexos" id="anexos-ativo">${a ? "" : '<p class="fraco" style="margin:0">Salve o equipamento para poder anexar o termo de responsabilidade, a nota fiscal e outros documentos.</p>'}</section>`);
    j.el.querySelector("#chamado-ativo")?.addEventListener("click", () => j.fechar());
    if (a) anexosAtivo(j.el.querySelector("#anexos-ativo"), a);
    // Responsável: usuários do portal da empresa escolhida
    const formA = j.el.querySelector("#form-ativo");
    const carregarResponsaveis = async () => {
      const sel = formA.elements.responsavel_id, empId = formA.elements.empresa_id.value;
      sel.innerHTML = '<option value="">Nenhum</option>';
      sel.disabled = !empId;
      if (!empId) return;
      const { data } = await sb.from("profiles").select("id, nome, email, cargo").eq("empresa_id", empId).in("papel", ["gerente", "subusuario"]).eq("ativo", true).order("nome");
      (data || []).forEach((u) => { const o = document.createElement("option"); o.value = u.id; o.textContent = [u.nome || u.email, u.cargo].filter(Boolean).join(" · "); sel.appendChild(o); });
      if (v.responsavel_id && v.empresa_id === empId) sel.value = v.responsavel_id;
    };
    formA.elements.empresa_id.addEventListener("change", carregarResponsaveis);
    carregarResponsaveis();
    j.el.querySelector("#form-ativo").addEventListener("submit", async (e) => {
      e.preventDefault();
      const dados = valoresForm(e.target);
      const msg = j.el.querySelector("#msg-ativo");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      if (!dados.descricao) return falha("Informe a descrição.");
      if (dados.proprietario === "cliente" && !dados.empresa_id) return falha("Equipamento de cliente precisa de uma empresa.");
      const req = a ? sb.from("ativos").update(dados).eq("id", a.id) : sb.from("ativos").insert(dados);
      const { data: salvo, error } = await req.select("*, empresas(razao_social, nome_fantasia)").single();
      if (error) return falha(/duplicate|unique/i.test(error.message) ? "Este código patrimonial já está em uso." : traduzErro(error));
      j.fechar();
      depois();
      if (a) toast("Equipamento atualizado.");
      else { toast("Equipamento cadastrado. Já dá para anexar o termo."); setTimeout(() => janelaAtivo(salvo, empresas, depois), 350); }
    });
  };

  // ================================================================ EMPRESAS (MASTER)
  const telaEmpresas = async () => {
    if (!ehMaster()) return semAcesso();
    carregando();
    let empresas;
    try { empresas = await carregarEmpresas(true); } catch (e) { return erroTela(e); }
    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// administração</p><h1>Empresas</h1><p>Clientes da InfoPrime. Cada empresa só enxerga os próprios dados.</p></div>
        <button class="btn btn-luz" id="nova-empresa" type="button">Nova empresa</button>
      </div>
      ${empresas.length ? `<section class="lista-cards">${empresas.map((e) => `
        <article class="card vidro">
          <div class="topo-card"><strong>${esc(nomeEmpresa(e))}</strong><span class="tag ${e.ativa ? "st-ativo" : "st-inativo"}">${e.ativa ? "Ativa" : "Inativa"}</span></div>
          <span class="fraco">${esc(e.razao_social)}</span>
          <span class="mono">${esc(e.cnpj || "CNPJ não informado")}</span>
          <span class="fraco">${esc([e.cidade, e.telefone].filter(Boolean).join(" · "))}</span>
          <div class="rodape-card"><button class="btn btn-vidro btn-peq" data-editar="${esc(e.id)}" type="button">Editar</button>
          <a class="btn btn-vidro btn-peq" href="#/usuarios?empresa=${esc(e.id)}">Usuários</a></div>
        </article>`).join("")}</section>`
      : `<div class="painel vidro vazio"><strong>Nenhuma empresa cadastrada.</strong>Comece cadastrando o primeiro cliente.</div>`}`;
    document.getElementById("nova-empresa").addEventListener("click", () => janelaEmpresa(null));
    conteudo().querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => janelaEmpresa(empresas.find((e) => e.id === b.dataset.editar))));
  };

  const janelaEmpresa = (e) => {
    const v = e || { ativa: true, permissoes_liberadas: Object.fromEntries(TODAS_PERMISSOES.map((k) => [k, true])) };
    const lib = v.permissoes_liberadas || {};
    const j = abrirJanela(e ? "Editar empresa" : "Nova empresa", `
      <form id="form-empresa" class="grade-form" novalidate>
        <label class="campo inteira">Razão social<input name="razao_social" required value="${esc(v.razao_social || "")}"></label>
        <label class="campo">Nome fantasia<input name="nome_fantasia" value="${esc(v.nome_fantasia || "")}"></label>
        <label class="campo">CNPJ<input name="cnpj" inputmode="numeric" value="${esc(v.cnpj || "")}" placeholder="00.000.000/0000-00"></label>
        <label class="campo">Telefone<input name="telefone" value="${esc(v.telefone || "")}"></label>
        <label class="campo">E-mail<input type="email" name="email" value="${esc(v.email || "")}"></label>
        <label class="campo">Cidade<input name="cidade" value="${esc(v.cidade || "")}"></label>
        <label class="check inteira"><input type="checkbox" name="ativa" ${v.ativa ? "checked" : ""}> Empresa ativa <small>Inativa = ninguém da empresa consegue usar o portal.</small></label>
        <div class="inteira">
          <p class="rot" style="margin:6px 0 4px">// recursos liberados para esta empresa</p>
          <p class="fraco" style="margin:0 0 10px;font-size:.85rem">O gerente tem tudo o que estiver marcado e pode repassar para a equipe dele. Desmarcar tira o recurso de todos da empresa, inclusive do gerente.</p>
          ${PERMISSOES.map((g) => `<fieldset class="grupo-perm"><legend>${esc(g.grupo)}</legend>${g.itens.map((i) => `
            <label class="check"><input type="checkbox" data-lib="${esc(i.k)}" ${lib[i.k] ? "checked" : ""}> ${esc(i.t)}</label>`).join("")}</fieldset>`).join("")}
        </div>
        <div id="msg-emp" class="inteira" hidden></div>
        <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Salvar</button></div>
      </form>`);
    const cnpj = j.el.querySelector('[name="cnpj"]');
    cnpj.addEventListener("input", () => {
      const d = cnpj.value.replace(/\D/g, "").slice(0, 14);
      cnpj.value = d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
    });
    j.el.querySelector("#form-empresa").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const dados = valoresForm(ev.target);
      dados.permissoes_liberadas = Object.fromEntries([...ev.target.querySelectorAll("[data-lib]")].map((c) => [c.dataset.lib, c.checked]));
      const msg = j.el.querySelector("#msg-emp");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      if (!dados.razao_social) return falha("Informe a razão social.");
      if (dados.cnpj && dados.cnpj.replace(/\D/g, "").length !== 14) return falha("O CNPJ precisa ter 14 números.");
      const req = e ? sb.from("empresas").update(dados).eq("id", e.id) : sb.from("empresas").insert(dados);
      const { error } = await req.select("id").single();
      if (error) return falha(/duplicate|unique/i.test(error.message) ? "Já existe uma empresa com este CNPJ." : traduzErro(error));
      j.fechar();
      toast(e ? "Empresa atualizada." : "Empresa cadastrada.");
      telaEmpresas();
    });
  };

  // ================================================================ FINANCEIRO (MASTER)
  const TIPO_COB = { mensalidade: "Mensalidade", avulso: "Serviço avulso", projeto: "Projeto", outro: "Outro" };
  const FORMA_PG = { pix: "Pix", boleto: "Boleto", transferencia: "Transferência", dinheiro: "Dinheiro", cartao: "Cartão", outro: "Outro" };
  const FILTRO_COB = { aberto: "Em aberto", vencidas: "Vencidas", a_vencer: "A vencer", pagas: "Pagas", canceladas: "Canceladas", todas: "Todas" };
  const somaMeses = (iso, n) => {
    const [a, m, d] = iso.split("-").map(Number);
    const alvo = new Date(Date.UTC(a, m - 1 + n, 1));
    const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
    alvo.setUTCDate(Math.min(d, ultimo));
    return alvo.toISOString().slice(0, 10);
  };
  const lerValor = (txt) => {
    let v = String(txt || "").trim().replace(/[R$\s]/g, "");
    if (v.includes(",")) v = v.replace(/\./g, "").replace(",", ".");
    const n = Number(v);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  };
  const valorParaCampo = (n) => (n || n === 0 ? Number(n).toFixed(2).replace(".", ",") : "");

  // Empresas abertas na lista do Financeiro (lembra enquanto o portal estiver aberto)
  const cobAbertas = new Set();

  const telaFinanceiro = async (params) => {
    if (!ehMaster()) return semAcesso();
    carregando();
    const empresas = await carregarEmpresas().catch(() => []);
    const { data, error } = await sb.from("cobrancas").select("*, empresas(razao_social, nome_fantasia)").order("vencimento", { ascending: true }).limit(5000);
    if (error) return erroTela(error);
    const todas = data || [];
    const hoje = hojeISO(), mes = hoje.slice(0, 7);
    const ativas = todas.filter((c) => !c.cancelada);
    const soma = (l) => l.reduce((t, c) => t + Number(c.valor), 0);
    const emAberto = ativas.filter((c) => !c.pago_em);
    const vencidas = emAberto.filter((c) => c.vencimento < hoje);
    const recebidoMes = ativas.filter((c) => c.pago_em && c.pago_em.slice(0, 7) === mes);
    const previstoMes = ativas.filter((c) => c.vencimento.slice(0, 7) === mes);

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// administração</p><h1>Financeiro</h1><p>Cobranças por cliente: vencimentos, pagamentos e atrasos. Não emite nota nem boleto.</p></div>
        <button class="btn btn-luz" id="nova-cobranca" type="button">Nova cobrança</button>
      </div>
      <div class="resumo-num">
        <div class="ruim vidro"><strong>${esc(moeda(soma(vencidas)))}</strong><span>${vencidas.length} vencida${vencidas.length === 1 ? "" : "s"}</span></div>
        <div class="neutro vidro"><strong>${esc(moeda(soma(emAberto)))}</strong><span>em aberto no total (${emAberto.length})</span></div>
        <div class="bom vidro"><strong>${esc(moeda(soma(recebidoMes)))}</strong><span>recebido este mês</span></div>
        <div class="vidro"><strong>${esc(moeda(soma(previstoMes)))}</strong><span>previsto para este mês</span></div>
      </div>
      <div class="filtros vidro">
        <input class="filtro busca" id="f-busca" type="search" placeholder="Buscar por descrição ou competência" aria-label="Buscar">
        <select class="filtro" id="f-sit" aria-label="Situação">${opcoes(FILTRO_COB, params.get("f") || "aberto")}</select>
        <select class="filtro" id="f-empresa" aria-label="Empresa"><option value="">Todas as empresas</option>${empresas.map((e) => `<option value="${esc(e.id)}"${e.id === params.get("empresa") ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select>
      </div>
      <section class="painel vidro" id="lista-cob"></section>`;

    const desenhar = () => {
      const f = document.getElementById("f-sit").value;
      const emp = document.getElementById("f-empresa").value;
      const termo = document.getElementById("f-busca").value.trim().toLowerCase();
      const lista = todas.filter((c) => {
        const sit = situacaoCobranca(c, hoje);
        const ok = { aberto: ["a_vencer", "vence_hoje", "vencida"], vencidas: ["vencida"], a_vencer: ["a_vencer", "vence_hoje"], pagas: ["paga", "paga_atraso"], canceladas: ["cancelada"], todas: null }[f];
        return (!ok || ok.includes(sit)) && (!emp || c.empresa_id === emp)
          && (!termo || `${c.descricao} ${c.competencia || ""}`.toLowerCase().includes(termo));
      });
      if (["pagas", "todas", "canceladas"].includes(f)) lista.reverse();
      const total = soma(lista.filter((c) => !c.cancelada));
      const alvo = document.getElementById("lista-cob");
      // Uma linha por empresa; as cobranças aparecem ao clicar.
      const porEmpresa = new Map();
      lista.forEach((c) => { if (!porEmpresa.has(c.empresa_id)) porEmpresa.set(c.empresa_id, []); porEmpresa.get(c.empresa_id).push(c); });
      const grupos = [...porEmpresa].map(([id, itens]) => {
        const abertas = itens.filter((c) => !c.pago_em && !c.cancelada);
        const atrasadas = abertas.filter((c) => c.vencimento < hoje);
        const proxima = abertas.filter((c) => c.vencimento >= hoje).map((c) => c.vencimento).sort()[0];
        return { id, itens, atrasadas, proxima, nome: nomeEmpresa(itens[0].empresas), total: soma(itens.filter((c) => !c.cancelada)) };
      }).sort((a, b) => (b.atrasadas.length > 0) - (a.atrasadas.length > 0) || a.nome.localeCompare(b.nome, "pt-BR"));
      const linhaCob = (c) => `<tr>
            <td class="mono" data-l="Vencimento">${esc(fmtDia(c.vencimento))}</td>
            <td class="titulo-cel"><strong>${esc(c.descricao)}</strong><span>${esc([TIPO_COB[c.tipo], c.competencia, c.pago_em ? "pago em " + fmtDia(c.pago_em) + (c.forma_pagamento ? " · " + FORMA_PG[c.forma_pagamento] : "") : ""].filter(Boolean).join(" · "))}</span></td>
            <td class="num" data-l="Valor"><b>${esc(moeda(c.valor))}</b></td>
            <td data-l="Situação">${tagCobranca(c)}</td>
            <td class="num"><div class="acoes-linha">
              ${!c.pago_em && !c.cancelada ? `<button class="btn btn-ok btn-peq" data-pagar="${esc(c.id)}" type="button">Registrar pagamento</button>` : ""}
              <button class="btn btn-vidro btn-peq" data-editar="${esc(c.id)}" type="button">Editar</button></div></td>
          </tr>`;
      const blocoEmpresa = (g) => `<details class="grupo-cob" data-grupo="${esc(g.id)}"${emp || termo || cobAbertas.has(g.id) ? " open" : ""}>
          <summary>
            <span class="gc-nome"><strong>${esc(g.nome)}</strong><span>${g.itens.length} cobrança${g.itens.length === 1 ? "" : "s"}${g.proxima ? ` · próxima vence em ${esc(fmtDia(g.proxima))}` : ""}</span></span>
            ${g.atrasadas.length ? `<span class="tag gc-atraso">${g.atrasadas.length} vencida${g.atrasadas.length === 1 ? "" : "s"} · ${esc(moeda(soma(g.atrasadas)))}</span>` : ""}
            <b class="gc-total">${esc(moeda(g.total))}</b>
          </summary>
          <div class="tabela-wrap"><table class="resp">
            <thead><tr><th>Vencimento</th><th>Descrição</th><th class="num">Valor</th><th>Situação</th><th class="num">Ações</th></tr></thead>
            <tbody>${g.itens.map(linhaCob).join("")}</tbody></table></div>
        </details>`;
      alvo.innerHTML = lista.length ? `
        <div class="topo-painel"><h2>${esc(FILTRO_COB[f])}</h2><span class="gc-resumo"><span class="fraco">${grupos.length} empresa${grupos.length === 1 ? "" : "s"} · ${lista.length} cobrança${lista.length === 1 ? "" : "s"} · ${esc(moeda(total))}</span>
          ${grupos.length > 1 ? '<button class="btn btn-vidro btn-peq" id="gc-todas" type="button"></button>' : ""}</span></div>
        <div class="grupos-cob">${grupos.map(blocoEmpresa).join("")}</div>`
        : `<div class="vazio"><strong>Nenhuma cobrança aqui.</strong>${todas.length ? "Tente outro filtro." : "Lance a primeira em “Nova cobrança”."}</div>`;
      const blocos = [...alvo.querySelectorAll(".grupo-cob")];
      const botaoTodas = document.getElementById("gc-todas");
      const rotuloTodas = () => { if (botaoTodas) botaoTodas.textContent = blocos.every((b) => b.open) ? "Recolher todas" : "Expandir todas"; };
      const guardar = (b, aberta) => (aberta ? cobAbertas.add(b.dataset.grupo) : cobAbertas.delete(b.dataset.grupo));
      blocos.forEach((b) => {
        b.querySelector("summary").addEventListener("click", () => guardar(b, !b.open));
        b.addEventListener("toggle", rotuloTodas);
      });
      botaoTodas?.addEventListener("click", () => {
        const abrir = !blocos.every((b) => b.open);
        blocos.forEach((b) => { b.open = abrir; guardar(b, abrir); });
        rotuloTodas();
      });
      rotuloTodas();
      alvo.querySelectorAll("[data-pagar]").forEach((b) => b.addEventListener("click", () => janelaPagamento(todas.find((c) => c.id === b.dataset.pagar), params)));
      alvo.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => janelaCobranca(todas.find((c) => c.id === b.dataset.editar), empresas, params)));
    };
    ["f-sit", "f-empresa", "f-busca"].forEach((id) => document.getElementById(id).addEventListener("input", desenhar));
    document.getElementById("nova-cobranca").addEventListener("click", () => janelaCobranca(null, empresas, params));
    desenhar();
  };

  const recarregarFinanceiro = (params) => {
    const f = document.getElementById("f-sit")?.value, e = document.getElementById("f-empresa")?.value;
    const p = new URLSearchParams(params);
    if (f) p.set("f", f);
    if (e) p.set("empresa", e); else p.delete("empresa");
    telaFinanceiro(p);
  };

  const janelaPagamento = (c, params) => {
    const j = abrirJanela("Registrar pagamento", `
      <form id="form-pg" class="grade-form" novalidate>
        <p class="inteira" style="margin:0"><b>${esc(nomeEmpresa(c.empresas))}</b> · ${esc(c.descricao)}<br><span class="fraco">${esc(moeda(c.valor))} · vencimento ${esc(fmtDia(c.vencimento))}</span></p>
        <label class="campo">Pago em<input type="date" name="pago_em" value="${esc(hojeISO())}" max="${esc(hojeISO())}" required></label>
        <label class="campo">Forma de pagamento<select name="forma_pagamento">${opcoes(FORMA_PG, "pix")}</select></label>
        <div id="msg-pg" class="inteira" hidden></div>
        <div class="acoes-form inteira"><button class="btn btn-ok" type="submit">Confirmar pagamento</button></div>
      </form>`);
    j.el.querySelector("#form-pg").addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      const msg = j.el.querySelector("#msg-pg");
      if (!v.pago_em) { msg.className = "aviso erro inteira"; msg.textContent = "Informe a data do pagamento."; msg.hidden = false; return; }
      const { error } = await sb.from("cobrancas").update({ pago_em: v.pago_em, forma_pagamento: v.forma_pagamento }).eq("id", c.id).select("id").single();
      if (error) { msg.className = "aviso erro inteira"; msg.textContent = traduzErro(error); msg.hidden = false; return; }
      j.fechar();
      toast(v.pago_em <= c.vencimento ? "Pagamento registrado: no prazo." : "Pagamento registrado: com atraso.");
      recarregarFinanceiro(params);
    });
  };

  const janelaCobranca = (c, empresas, params) => {
    const v = c || { tipo: "mensalidade", vencimento: somaDias(hojeISO(), 10), empresa_id: new URLSearchParams(params).get("empresa") || "" };
    const j = abrirJanela(c ? "Editar cobrança" : "Nova cobrança", `
      <form id="form-cob" class="grade-form" novalidate>
        <label class="campo inteira">Empresa<select name="empresa_id" required><option value="">Escolha a empresa</option>${empresas.filter((e) => e.ativa || e.id === v.empresa_id).map((e) => `<option value="${esc(e.id)}"${e.id === v.empresa_id ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select></label>
        <label class="campo">Tipo<select name="tipo">${opcoes(TIPO_COB, v.tipo)}</select></label>
        <label class="campo">Competência<input name="competencia" value="${esc(v.competencia || "")}" placeholder="Ex.: 12/2026"></label>
        <label class="campo inteira">Descrição<input name="descricao" required value="${esc(v.descricao || "")}" placeholder="Ex.: Mensalidade de suporte"></label>
        <label class="campo">Valor (R$)<input name="valor" inputmode="decimal" required value="${esc(valorParaCampo(v.valor))}" placeholder="450,00"></label>
        <label class="campo">Vencimento<input type="date" name="vencimento" required value="${esc(v.vencimento || "")}"></label>
        ${c ? "" : `<label class="campo inteira">Repetir todo mês<select name="repetir">${[1, 2, 3, 4, 5, 6, 9, 12].map((n) => `<option value="${n}">${n === 1 ? "Não repetir (só esta)" : `Criar ${n} cobranças, uma por mês`}</option>`).join("")}</select></label>`}
        <label class="campo inteira">Observações<textarea name="observacoes" rows="2">${esc(v.observacoes || "")}</textarea></label>
        ${c && c.pago_em ? `<p class="aviso ok inteira" style="margin:0">Paga em ${esc(fmtDia(c.pago_em))}${c.forma_pagamento ? " via " + esc(FORMA_PG[c.forma_pagamento]) : ""}.</p>` : ""}
        ${c && c.cancelada ? `<p class="aviso info inteira" style="margin:0">Esta cobrança está cancelada.</p>` : ""}
        <div id="msg-cob" class="inteira" hidden></div>
        ${c ? '<section class="anexos inteira" id="anexos-cob"></section>' : '<p class="fraco inteira" style="margin:0">Depois de salvar, abra a cobrança em “Editar” para anexar a nota fiscal, o boleto ou o recibo.</p>'}
        <div class="acoes-form inteira">
          ${c && c.pago_em ? '<button class="btn btn-vidro" type="button" id="desfazer-pg">Desfazer pagamento</button>' : ""}
          ${c && !c.pago_em && !c.cancelada ? '<button class="btn btn-perigo" type="button" id="cancelar-cob">Cancelar cobrança</button>' : ""}
          ${c && c.cancelada ? '<button class="btn btn-vidro" type="button" id="reativar-cob">Reativar</button>' : ""}
          <button class="btn btn-luz" type="submit">Salvar</button>
        </div>
      </form>`);
    const form = j.el.querySelector("#form-cob");
    if (c) anexosCobranca(j.el.querySelector("#anexos-cob"), c);
    const msg = j.el.querySelector("#msg-cob");
    const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
    const mudar = async (dados, aviso) => {
      const { error } = await sb.from("cobrancas").update(dados).eq("id", c.id).select("id").single();
      if (error) return falha(traduzErro(error));
      j.fechar(); toast(aviso); recarregarFinanceiro(params);
    };
    j.el.querySelector("#desfazer-pg")?.addEventListener("click", () => mudar({ pago_em: null, forma_pagamento: null }, "Pagamento desfeito."));
    j.el.querySelector("#cancelar-cob")?.addEventListener("click", async () => { if (await confirmar("Cancelar esta cobrança? Ela deixa de contar como valor a receber.", "Cancelar cobrança")) mudar({ cancelada: true }, "Cobrança cancelada."); });
    j.el.querySelector("#reativar-cob")?.addEventListener("click", () => mudar({ cancelada: false }, "Cobrança reativada."));
    // Competência sugerida a partir do vencimento (mensalidade)
    const sugerir = () => {
      if (form.elements.tipo.value !== "mensalidade" || form.elements.competencia.dataset.mexeu) return;
      const ven = form.elements.vencimento.value;
      if (ven) form.elements.competencia.value = `${ven.slice(5, 7)}/${ven.slice(0, 4)}`;
    };
    form.elements.competencia.addEventListener("input", () => { form.elements.competencia.dataset.mexeu = "1"; });
    form.elements.vencimento.addEventListener("change", sugerir);
    form.elements.tipo.addEventListener("change", sugerir);
    if (!c) sugerir();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const d = valoresForm(form);
      const valor = lerValor(d.valor);
      if (!d.empresa_id) return falha("Escolha a empresa.");
      if (!d.descricao || d.descricao.length < 2) return falha("Escreva uma descrição.");
      if (!(valor > 0)) return falha("Informe um valor maior que zero. Ex.: 450,00");
      if (!d.vencimento) return falha("Informe o vencimento.");
      const base = { empresa_id: d.empresa_id, tipo: d.tipo, descricao: d.descricao, competencia: d.competencia, valor, vencimento: d.vencimento, observacoes: d.observacoes };
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      let resp;
      if (c) resp = await sb.from("cobrancas").update(base).eq("id", c.id).select("id").single();
      else {
        const n = Number(d.repetir || 1);
        const linhas = Array.from({ length: n }, (_, i) => {
          const venc = somaMeses(d.vencimento, i);
          const comp = d.tipo === "mensalidade" && (!d.competencia || /^\d{2}\/\d{4}$/.test(d.competencia)) ? `${venc.slice(5, 7)}/${venc.slice(0, 4)}` : d.competencia;
          return { ...base, vencimento: venc, competencia: comp };
        });
        resp = await sb.from("cobrancas").insert(linhas).select("id");
      }
      btn.disabled = false;
      if (resp.error) return falha(traduzErro(resp.error));
      j.fechar();
      toast(c ? "Cobrança atualizada." : Number(d.repetir || 1) > 1 ? `${d.repetir} cobranças lançadas.` : "Cobrança lançada.");
      recarregarFinanceiro(params);
    });
  };

  // ================================================================ FINANCEIRO DO CLIENTE
  const telaFinanceiroCliente = async () => {
    if (!veFinanceiroCliente()) return semAcesso();
    carregando();
    const docsLiberados = minhaPermissao("financeiro_documentos");
    const [cob, docs] = await Promise.all([
      sb.from("cobrancas").select("*").order("vencimento", { ascending: false }).limit(1000),
      docsLiberados ? sb.from("cobranca_anexos").select("*").order("criado_em") : Promise.resolve({ data: [] }),
    ]);
    if (cob.error) return erroTela(cob.error);
    const hoje = hojeISO();
    const lista = (cob.data || []).filter((c) => !c.cancelada);
    const porCob = new Map();
    (docs.data || []).forEach((d) => { const l = porCob.get(d.cobranca_id) || []; l.push(d); porCob.set(d.cobranca_id, l); });
    const soma = (l) => l.reduce((t, c) => t + Number(c.valor), 0);
    const abertas = lista.filter((c) => !c.pago_em).sort((x, y) => x.vencimento.localeCompare(y.vencimento));
    const vencidas = abertas.filter((c) => c.vencimento < hoje);
    const pagas = lista.filter((c) => c.pago_em);
    const umAno = somaDias(hoje, -365);
    const pagas12 = pagas.filter((c) => c.pago_em >= umAno);
    const docsHtml = (c) => {
      if (!docsLiberados) return "";
      const l = porCob.get(c.id) || [];
      return l.length ? `<div class="docs-linha">${l.map((d) => `<button class="btn btn-vidro btn-peq" type="button" data-doc="${esc(d.id)}">${esc(TIPO_DOC_COB[d.tipo] || d.tipo)}</button>`).join("")}</div>` : '<span class="fraco">—</span>';
    };
    const tabela = (l, pagasTab) => `<div class="tabela-wrap"><table class="resp">
      <thead><tr><th>Vencimento</th><th>Descrição</th><th class="num">Valor</th><th>Situação</th>${pagasTab ? "<th>Pago em</th>" : ""}${docsLiberados ? "<th>Documentos</th>" : ""}</tr></thead>
      <tbody>${l.map((c) => `<tr>
        <td class="mono" data-l="Vencimento">${esc(fmtDia(c.vencimento))}</td>
        <td class="titulo-cel"><strong>${esc(c.descricao)}</strong><span>${esc([TIPO_COB[c.tipo], c.competencia].filter(Boolean).join(" · "))}</span></td>
        <td class="num" data-l="Valor"><b>${esc(moeda(c.valor))}</b></td>
        <td data-l="Situação">${tagCobranca(c)}</td>
        ${pagasTab ? `<td data-l="Pago em">${esc(fmtDia(c.pago_em))}${c.forma_pagamento ? `<br><span class="fraco">${esc(FORMA_PG[c.forma_pagamento])}</span>` : ""}</td>` : ""}
        ${docsLiberados ? `<td data-l="Documentos">${docsHtml(c)}</td>` : ""}
      </tr>`).join("")}</tbody></table></div>`;

    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// financeiro</p><h1>Financeiro</h1><p>Cobranças da InfoPrime para ${esc(nomeEmpresa(eu.empresas))}${docsLiberados ? ", com notas fiscais, boletos e recibos" : ""}.</p></div></div>
      <div class="resumo-num">
        <div class="ruim vidro"><strong>${esc(moeda(soma(vencidas)))}</strong><span>${vencidas.length} vencida${vencidas.length === 1 ? "" : "s"}</span></div>
        <div class="neutro vidro"><strong>${esc(moeda(soma(abertas)))}</strong><span>em aberto (${abertas.length})</span></div>
        <div class="bom vidro"><strong>${esc(moeda(soma(pagas12)))}</strong><span>pago nos últimos 12 meses</span></div>
        <div class="vidro"><strong>${abertas.length ? esc(fmtDia(abertas.find((c) => c.vencimento >= hoje)?.vencimento || abertas[0].vencimento)) : "—"}</strong><span>próximo vencimento</span></div>
      </div>
      <section class="painel vidro"><div class="topo-painel"><h2>Em aberto</h2></div>
        ${abertas.length ? tabela(abertas, false) : '<div class="vazio" style="padding:20px"><strong>Nada em aberto.</strong>Todas as cobranças estão pagas.</div>'}</section>
      <section class="painel vidro"><div class="topo-painel"><h2>Histórico de pagamentos</h2><span class="fraco">${pagas.length} pagamento${pagas.length === 1 ? "" : "s"}</span></div>
        ${pagas.length ? tabela(pagas.sort((x, y) => y.pago_em.localeCompare(x.pago_em)), true) : '<div class="vazio" style="padding:20px"><strong>Nenhum pagamento registrado ainda.</strong></div>'}</section>`;
    conteudo().querySelectorAll("[data-doc]").forEach((b) => b.addEventListener("click", async () => {
      const d = (docs.data || []).find((x) => x.id === b.dataset.doc);
      b.disabled = true;
      const { data, error } = await sb.storage.from("anexos").createSignedUrl(d.caminho, 120);
      b.disabled = false;
      if (error || !data?.signedUrl) return toast(error ? traduzErro(error) : "Arquivo não encontrado.", "erro");
      abrirLink(data.signedUrl);
    }));
  };

  // ================================================================ RELATÓRIOS
  const PERIODOS_REL = { "30": "Últimos 30 dias", "90": "Últimos 90 dias", "180": "Últimos 6 meses", "365": "Últimos 12 meses" };
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const barrasSimples = (itens, rotulo) => {
    const max = Math.max(1, ...itens.map((i) => i.total));
    return itens.length ? `<div class="barras">${itens.map((i) => `<div class="barra-linha"><span class="nome">${esc(rotulo(i))}</span><span class="trilho-b"><i class="and" style="width:${(i.total / max) * 100}%"></i></span><span class="n">${i.total}</span></div>`).join("")}</div>`
      : '<p class="fraco" style="margin:0">Sem dados no período.</p>';
  };
  const baixarCSV = (nome, linhas) => {
    const csv = "﻿" + linhas.map((l) => l.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const telaRelatorios = async (params) => {
    if (!veRelatorios()) return semAcesso();
    carregando();
    const equipe = ehEquipe();
    const empresas = equipe ? await carregarEmpresas().catch(() => []) : [];
    const normal = (t) => (t || "").trim().toLowerCase();
    const cidades = [...new Map(empresas.filter((e) => (e.cidade || "").trim()).map((e) => [normal(e.cidade), e.cidade.trim()])).values()].sort((x, y) => x.localeCompare(y, "pt-BR"));
    const cidade = equipe && cidades.some((c) => normal(c) === normal(params.get("cidade"))) ? params.get("cidade") : "";
    const empresasCidade = cidade ? empresas.filter((e) => normal(e.cidade) === normal(cidade)) : empresas;
    let empresaId = equipe ? params.get("empresa") || "" : eu.empresa_id;
    if (equipe && empresaId && !empresasCidade.some((e) => e.id === empresaId)) empresaId = "";
    const func = params.get("func") || "";
    const dias = PERIODOS_REL[params.get("p")] ? params.get("p") : "90";
    const desde = somaDias(hojeISO(), -(Number(dias) - 1));
    const veLista = equipe || minhaPermissao("chamados_ver_empresa");

    let qh = sb.from("chamados").select("protocolo, titulo, categoria, prioridade, status, solicitante_nome, criado_em, resolvido_em, empresas(razao_social, nome_fantasia, cidade)").gte("criado_em", inicioDoDiaUTC(desde)).order("criado_em", { ascending: false }).limit(1000);
    if (empresaId) qh = qh.eq("empresa_id", empresaId);
    else if (cidade) qh = qh.in("empresa_id", empresasCidade.map((e) => e.id).concat(["00000000-0000-0000-0000-000000000000"]));
    if (func) qh = qh.eq("solicitante_id", func);
    const [rel, hist] = await Promise.all([
      sb.rpc("relatorio_chamados", { p_empresa: empresaId || null, p_desde: desde, p_cidade: cidade || null, p_solicitante: func || null }),
      veLista ? qh : Promise.resolve({ data: null }),
    ]);
    if (rel.error) return erroTela(rel.error);
    const r = rel.data || {};
    const funcionarios = r.funcionarios || [];
    const nomeFunc = funcionarios.find((f) => f.id === func)?.nome;
    const horas = r.tempo_medio_horas;
    const tempo = horas == null ? "—" : horas < 48 ? `${String(horas).replace(".", ",")} h` : `${Math.round(horas / 24)} dias`;
    const nomeEmp = equipe ? (empresaId ? nomeEmpresa(empresas.find((e) => e.id === empresaId)) : cidade ? `Empresas de ${cidade}` : "Todas as empresas") : nomeEmpresa(eu.empresas);
    const ir = (mud) => {
      const atual = { p: dias, ...(equipe ? { empresa: empresaId, cidade } : {}), func };
      const q = new URLSearchParams(Object.entries({ ...atual, ...mud }).filter(([, v]) => v));
      location.hash = `#/relatorios?${q}`;
    };
    const variasEmpresas = equipe && !empresaId;
    const barrasFunc = (r.por_solicitante || []).slice(0, 10);

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// relatórios</p><h1>Relatórios de chamados</h1>
          <p>${esc(nomeEmp)}${nomeFunc ? ` · aberto por ${esc(nomeFunc)}` : ""} · ${esc(PERIODOS_REL[dias].toLowerCase())}</p></div>
      </div>
      <div class="filtros vidro">
        ${equipe ? `
          <label class="filtro-rot">Cidade<select class="filtro" id="r-cid"><option value="">Todas as cidades</option>${cidades.map((c) => `<option value="${esc(c)}"${normal(c) === normal(cidade) ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
          <label class="filtro-rot">Empresa<select class="filtro" id="r-emp"><option value="">${cidade ? "Todas desta cidade" : "Todas as empresas"}</option>${empresasCidade.map((e) => `<option value="${esc(e.id)}"${e.id === empresaId ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select></label>` : ""}
        <label class="filtro-rot">Funcionário<select class="filtro" id="r-func"><option value="">Todos</option>${funcionarios.map((f) => `<option value="${esc(f.id)}"${f.id === func ? " selected" : ""}>${esc(f.nome)}${variasEmpresas && f.empresa ? " · " + esc(f.empresa) : ""}</option>`).join("")}</select></label>
        <label class="filtro-rot">Período<select class="filtro" id="r-per">${opcoes(PERIODOS_REL, dias)}</select></label>
        ${cidade || (equipe && empresaId) || func ? '<button class="btn btn-vidro btn-peq" id="r-limpar" type="button">Limpar filtros</button>' : ""}
      </div>
      ${equipe && !cidades.length ? '<p class="fraco" style="margin:-6px 0 16px;font-size:.85rem">Para filtrar por cidade, preencha a cidade no cadastro das empresas.</p>' : ""}
      <section class="indicadores">
        <div class="indicador vidro"><strong>${r.total ?? 0}</strong><span>chamados abertos no período</span></div>
        <div class="indicador vidro"><strong>${r.em_andamento ?? 0}</strong><span>ainda em andamento</span></div>
        <div class="indicador vidro"><strong>${r.resolvidos ?? 0}</strong><span>resolvidos</span></div>
        <div class="indicador vidro"><strong>${esc(tempo)}</strong><span>tempo médio até resolver</span></div>
      </section>
      <div class="grade-painel">
        <section class="painel vidro"><h2>Chamados por mês</h2>${barrasSimples(r.por_mes || [], (i) => { const [a, m] = i.mes.split("-"); return `${MESES[Number(m) - 1]}/${a.slice(2)}`; })}</section>
        <section class="painel vidro"><div class="topo-painel"><h2>Por funcionário</h2>${(r.por_solicitante || []).length > 10 ? '<span class="fraco">10 que mais abriram</span>' : ""}</div>
          ${barrasFunc.length ? `<div class="barras">${barrasFunc.map((i) => `<button type="button" class="barra-linha barra-btn" data-func="${esc(i.id || "")}" title="Ver só os chamados de ${esc(i.nome)}"><span class="nome">${esc(i.nome)}${variasEmpresas && i.empresa ? `<small>${esc(i.empresa)}</small>` : ""}</span><span class="trilho-b"><i class="and" style="width:${(i.total / Math.max(1, ...barrasFunc.map((x) => x.total))) * 100}%"></i></span><span class="n">${i.total}</span></button>`).join("")}</div>` : '<p class="fraco" style="margin:0">Sem dados no período.</p>'}</section>
        ${equipe && !empresaId && !cidade ? `<section class="painel vidro"><h2>Por cidade</h2>${barrasSimples(r.por_cidade || [], (i) => i.cidade)}</section>` : ""}
        <section class="painel vidro"><h2>Por categoria</h2>${barrasSimples(r.por_categoria || [], (i) => CATEG[i.categoria] || i.categoria)}</section>
        <section class="painel vidro"><h2>Por prioridade</h2>${barrasSimples(r.por_prioridade || [], (i) => PRIOR[i.prioridade] || i.prioridade)}</section>
        <section class="painel vidro"><h2>Equipamentos com mais chamados</h2>${(r.equipamentos || []).length ? `<div class="lista-linhas">${r.equipamentos.map((e) => `<div><span class="l1">${esc(e.descricao)}</span><span class="dir"><span class="valor">${e.total}</span></span><span class="l2">${esc(e.codigo || "")}</span></div>`).join("")}</div>` : '<p class="fraco" style="margin:0">Nenhum chamado ligado a equipamento no período.</p>'}</section>
      </div>
      <section class="painel vidro">
        <div class="topo-painel"><h2>Histórico de chamados</h2>${hist.data && hist.data.length ? '<button class="btn btn-vidro btn-peq" id="exportar" type="button">Exportar planilha (CSV)</button>' : ""}</div>
        ${!veLista ? '<p class="fraco" style="margin:0">A lista completa de chamados precisa da permissão “Ver todos os chamados da empresa”.</p>'
          : hist.data.length ? `<div class="tabela-wrap"><table class="resp"><thead><tr><th>Protocolo</th><th>Chamado</th>${variasEmpresas ? "<th>Empresa</th>" : ""}<th>Categoria</th><th>Situação</th><th>Aberto em</th><th>Resolvido em</th></tr></thead><tbody>${hist.data.slice(0, 100).map((c) => `<tr>
              <td class="mono" data-l="Protocolo">${esc(c.protocolo)}</td>
              <td class="titulo-cel"><strong>${esc(c.titulo)}</strong><span>${esc(c.solicitante_nome || "")}</span></td>
              ${variasEmpresas ? `<td data-l="Empresa">${esc(nomeEmpresa(c.empresas))}${c.empresas?.cidade ? `<br><span class="fraco">${esc(c.empresas.cidade)}</span>` : ""}</td>` : ""}
              <td data-l="Categoria">${esc(CATEG[c.categoria] || c.categoria)}</td>
              <td data-l="Situação">${tagStatus(c.status)}</td>
              <td class="fraco" data-l="Aberto em">${esc(fmtData(c.criado_em))}</td>
              <td class="fraco" data-l="Resolvido em">${esc(c.resolvido_em ? fmtData(c.resolvido_em) : "—")}</td></tr>`).join("")}</tbody></table></div>
              ${hist.data.length > 100 ? `<p class="fraco" style="margin:10px 0 0">Mostrando 100 de ${hist.data.length}. A planilha traz todos.</p>` : ""}`
          : '<p class="fraco" style="margin:0">Nenhum chamado com esses filtros.</p>'}
      </section>`;
    document.getElementById("r-per").addEventListener("change", (e) => ir({ p: e.target.value }));
    document.getElementById("r-func").addEventListener("change", (e) => ir({ func: e.target.value }));
    document.getElementById("r-emp")?.addEventListener("change", (e) => ir({ empresa: e.target.value, func: "" }));
    document.getElementById("r-cid")?.addEventListener("change", (e) => ir({ cidade: e.target.value, empresa: "", func: "" }));
    document.getElementById("r-limpar")?.addEventListener("click", () => ir({ cidade: "", empresa: "", func: "" }));
    conteudo().querySelectorAll("[data-func]").forEach((b) => b.addEventListener("click", () => b.dataset.func && ir({ func: b.dataset.func })));
    document.getElementById("exportar")?.addEventListener("click", () => baixarCSV(`chamados-${nomeSeguro(nomeEmp + (nomeFunc ? "-" + nomeFunc : ""))}-${hojeISO()}.csv`, [
      ["Protocolo", "Título", "Empresa", "Cidade", "Categoria", "Prioridade", "Situação", "Solicitante", "Aberto em", "Resolvido em"],
      ...hist.data.map((c) => [c.protocolo, c.titulo, nomeEmpresa(c.empresas), c.empresas?.cidade || "", CATEG[c.categoria] || c.categoria, PRIOR[c.prioridade] || c.prioridade, STATUS[c.status] || c.status, c.solicitante_nome, fmtDataHora(c.criado_em), c.resolvido_em ? fmtDataHora(c.resolvido_em) : ""]),
    ]));
  };

  // ================================================================ SOLICITAÇÕES (v2.1)
  const TIPO_SOL = { relatorio: "Relatório específico", consultoria: "Consultoria", projeto: "Projeto", reparo: "Reparo" };
  const DESC_TIPO_SOL = {
    relatorio: "Levantamento ou laudo sob medida: inventário, situação da rede, backups, segurança.",
    consultoria: "Orientação para decidir: compra de equipamentos, sistemas, organização da TI.",
    projeto: "Algo novo: cabeamento, Wi-Fi, servidor, câmeras, mudança de escritório.",
    reparo: "Conserto fora do contrato: troca de peças, recuperação de equipamento.",
  };
  const ST_SOL = { enviada: "Enviada", em_analise: "Em análise", orcamento_enviado: "Orçamento enviado", aprovada: "Aprovada", recusada: "Recusada", em_execucao: "Em execução", concluida: "Concluída", cancelada: "Cancelada" };
  const SOL_ABERTAS = ["enviada", "em_analise", "orcamento_enviado", "aprovada", "em_execucao"];
  const tagSol = (s) => {
    const txt = s === "orcamento_enviado" && ehGerente() ? "Aguardando sua aprovação" : s === "orcamento_enviado" && !ehEquipe() ? "Aguardando o gerente" : s === "orcamento_enviado" ? "Aguardando aprovação" : ST_SOL[s] || s;
    return `<span class="tag sol-${esc(s)}">${esc(txt)}</span>`;
  };
  const ehCliente = () => ["gerente", "subusuario"].includes(eu?.papel);
  const podeSolicitar = () => ehCliente() && minhaPermissao("solicitacoes_abrir");
  const veSolicitacoes = () => ehEquipe() || ehGerente() || podeSolicitar();

  const telaSolicitacoes = async (params) => {
    if (!veSolicitacoes()) return semAcesso();
    carregando();
    const empresas = ehEquipe() ? await carregarEmpresas().catch(() => []) : [];
    const { data, error } = await sb.from("solicitacoes").select("*, empresas(razao_social, nome_fantasia)").order("atualizado_em", { ascending: false }).limit(500);
    if (error) return erroTela(error);
    const todas = data || [];
    const aguardando = todas.filter((s) => s.status === "orcamento_enviado");
    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// solicitações</p><h1>Solicitações</h1>
          <p>${ehEquipe() ? "Pedidos de relatórios, consultorias, projetos e reparos dos clientes." : "Peça relatórios, consultorias, projetos e reparos. A InfoPrime envia o orçamento e o gerente da empresa aprova antes de começar."}</p></div>
        ${podeSolicitar() ? '<a class="btn btn-luz" href="#/solicitacoes/nova">Nova solicitação</a>' : ""}
      </div>
      ${ehGerente() && aguardando.length ? `<a class="aviso-faixa" href="#/solicitacao/${esc(aguardando[0].id)}"><b>${aguardando.length} orçamento${aguardando.length === 1 ? "" : "s"} aguardando sua aprovação.</b> A InfoPrime só começa depois que você aprovar. <span>Ver →</span></a>` : ""}
      ${podeSolicitar() && !todas.length ? `<div class="tipos-sol">${Object.entries(TIPO_SOL).map(([k, t]) => `<a class="tipo-sol vidro" href="#/solicitacoes/nova?tipo=${k}"><b>${esc(t)}</b><span>${esc(DESC_TIPO_SOL[k])}</span></a>`).join("")}</div>` : ""}
      <div class="filtros vidro">
        <input class="filtro busca" id="f-busca" type="search" placeholder="Buscar por título ou número" aria-label="Buscar">
        <select class="filtro" id="f-sit" aria-label="Situação"><option value="abertas">Em andamento</option><option value="orcamento_enviado">Aguardando aprovação</option><option value="encerradas">Encerradas</option><option value="">Todas</option></select>
        <select class="filtro" id="f-tipo" aria-label="Tipo"><option value="">Todos os tipos</option>${opcoes(TIPO_SOL, "")}</select>
        ${ehEquipe() ? `<select class="filtro" id="f-empresa" aria-label="Empresa"><option value="">Todas as empresas</option>${empresas.map((e) => `<option value="${esc(e.id)}">${esc(nomeEmpresa(e))}</option>`).join("")}</select>` : ""}
      </div>
      <section class="painel vidro" id="lista-sol"></section>`;
    const fSit = document.getElementById("f-sit");
    if (params.get("f")) fSit.value = params.get("f");
    const desenhar = () => {
      const termo = document.getElementById("f-busca").value.trim().toLowerCase();
      const sit = fSit.value, tipo = document.getElementById("f-tipo").value, emp = document.getElementById("f-empresa")?.value || "";
      const lista = todas.filter((s) => (!sit || (sit === "abertas" ? SOL_ABERTAS.includes(s.status) : sit === "encerradas" ? !SOL_ABERTAS.includes(s.status) : s.status === sit))
        && (!tipo || s.tipo === tipo) && (!emp || s.empresa_id === emp)
        && (!termo || `${s.titulo} ${s.numero}`.toLowerCase().includes(termo)));
      document.getElementById("lista-sol").innerHTML = lista.length ? `<div class="tabela-wrap"><table class="resp">
        <thead><tr><th>Número</th><th>Solicitação</th>${ehEquipe() ? "<th>Empresa</th>" : ""}<th>Tipo</th><th class="num">Orçamento</th><th>Situação</th><th>Atualizado</th></tr></thead>
        <tbody>${lista.map((s) => `<tr class="linha-click" tabindex="0" data-ir="#/solicitacao/${esc(s.id)}">
          <td class="mono" data-l="Número">${esc(s.numero)}</td>
          <td class="titulo-cel"><strong>${esc(s.titulo)}</strong><span>${esc(s.solicitante_nome || "")}</span></td>
          ${ehEquipe() ? `<td data-l="Empresa">${esc(nomeEmpresa(s.empresas))}</td>` : ""}
          <td data-l="Tipo">${esc(TIPO_SOL[s.tipo] || s.tipo)}</td>
          <td class="num" data-l="Orçamento">${s.orcamento_valor != null ? `<b>${esc(moeda(s.orcamento_valor))}</b>` : '<span class="fraco">—</span>'}</td>
          <td data-l="Situação">${tagSol(s.status)}</td>
          <td class="fraco" data-l="Atualizado">${esc(relativo(s.atualizado_em))}</td></tr>`).join("")}</tbody></table></div>`
        : `<div class="vazio"><strong>${todas.length ? "Nada com esses filtros." : "Nenhuma solicitação ainda."}</strong>${podeSolicitar() && !todas.length ? "Escolha um dos tipos acima para começar." : ""}</div>`;
      ligarLinhas();
    };
    ["f-busca", "f-sit", "f-tipo", "f-empresa"].forEach((i) => document.getElementById(i)?.addEventListener("input", desenhar));
    desenhar();
  };

  const telaNovaSolicitacao = (params) => {
    if (!podeSolicitar()) return semAcesso();
    const tipo0 = TIPO_SOL[params.get("tipo")] ? params.get("tipo") : "projeto";
    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// nova solicitação</p><h1>O que você precisa?</h1>
        <p>Descreva o pedido. A InfoPrime analisa, tira dúvidas pela conversa e envia o orçamento.${ehGerente() ? " Você aprova pelo portal." : " O gerente da empresa aprova pelo portal."}</p></div></div>
      <form class="painel vidro grade-form" id="form-sol" novalidate>
        <fieldset class="inteira escolha-tipo"><legend>Tipo</legend>
          ${Object.entries(TIPO_SOL).map(([k, t]) => `<label class="tipo-opcao"><input type="radio" name="tipo" value="${k}"${k === tipo0 ? " checked" : ""}><span><b>${esc(t)}</b><small>${esc(DESC_TIPO_SOL[k])}</small></span></label>`).join("")}
        </fieldset>
        <label class="campo inteira">Título<input name="titulo" maxlength="160" required placeholder="Ex.: Wi-Fi para o segundo andar"></label>
        <label class="campo inteira">Descrição<textarea name="descricao" rows="6" required placeholder="O que precisa ser feito, onde, quantas pessoas ou equipamentos envolvidos, e qualquer detalhe que ajude no orçamento."></textarea></label>
        <label class="campo">Prazo desejado (opcional)<input type="date" name="prazo_desejado" min="${hojeISO()}"></label>
        <div id="msg-sol" class="inteira" hidden></div>
        <div class="acoes-form inteira"><a class="btn btn-vidro" href="#/solicitacoes">Cancelar</a><button class="btn btn-luz" type="submit">Enviar solicitação</button></div>
      </form>`;
    document.getElementById("form-sol").addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      const msg = document.getElementById("msg-sol");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      if (!v.titulo || v.titulo.length < 3) return falha("Dê um título com pelo menos 3 letras.");
      if (!v.descricao || v.descricao.length < 5) return falha("Descreva o que você precisa.");
      const btn = e.target.querySelector("button[type=submit]");
      btn.disabled = true;
      const { data, error } = await sb.from("solicitacoes").insert({ tipo: e.target.querySelector("[name=tipo]:checked").value, titulo: v.titulo, descricao: v.descricao, prazo_desejado: v.prazo_desejado, empresa_id: eu.empresa_id }).select("id").single();
      btn.disabled = false;
      if (error) return falha(traduzErro(error));
      toast("Solicitação enviada. A InfoPrime vai analisar.");
      location.hash = `#/solicitacao/${data.id}`;
    });
  };

  const telaSolicitacao = async (id) => {
    carregando();
    const { data: s, error } = await sb.from("solicitacoes").select("*, empresas(razao_social, nome_fantasia)").eq("id", id).maybeSingle();
    if (error) return erroTela(error);
    if (!s) { conteudo().innerHTML = `<div class="painel vidro vazio"><strong>Solicitação não encontrada.</strong>Ela não existe ou você não tem acesso a ela.<br><br><a class="btn btn-vidro" href="#/solicitacoes">Voltar</a></div>`; return; }
    const { data: msgs } = await sb.from("solicitacao_mensagens").select("*").eq("solicitacao_id", id).order("criado_em", { ascending: true });
    const encerrada = ["concluida", "cancelada"].includes(s.status);
    const temOrc = s.orcamento_valor != null;
    const travado = ["aprovada", "em_execucao", "concluida"].includes(s.status);
    const vencido = s.orcamento_validade && s.orcamento_validade < hojeISO();
    const decide = ehGerente() && s.empresa_id === eu.empresa_id && s.status === "orcamento_enviado";
    const podeCancelar = ehCliente() && (s.solicitante_id === eu.id || ehGerente()) && ["enviada", "em_analise", "orcamento_enviado"].includes(s.status);

    const blocoOrc = temOrc ? `
      <div class="orcamento">
        <div class="orc-valor"><span>Valor</span><strong>${esc(moeda(s.orcamento_valor))}</strong></div>
        <dl class="info-lista">
          ${s.orcamento_prazo ? `<div><dt>Prazo de execução</dt><dd>${esc(s.orcamento_prazo)}</dd></div>` : ""}
          ${s.orcamento_validade ? `<div><dt>Válido até</dt><dd>${esc(fmtDia(s.orcamento_validade))}${vencido && s.status === "orcamento_enviado" ? ' <span class="tag sol-recusada">vencido</span>' : ""}</dd></div>` : ""}
          <div><dt>Enviado em</dt><dd>${esc(fmtDataHora(s.orcamento_em))}</dd></div>
        </dl>
        ${s.orcamento_detalhes ? `<p class="descricao" style="margin-top:12px">${esc(s.orcamento_detalhes)}</p>` : ""}
      </div>` : `<p class="fraco" style="margin:0">${s.status === "cancelada" ? "Cancelada antes do orçamento." : "A InfoPrime ainda está analisando o pedido. O orçamento aparece aqui."}</p>`;

    const blocoDecisao = s.decisao_em ? `<div class="decisao ${s.status === "recusada" ? "recusa" : "aprova"}">
        <b>${s.status === "recusada" ? "Recusado" : "Aprovado"} por ${esc(s.decisao_por_nome || "")}</b> em ${esc(fmtDataHora(s.decisao_em))}
        ${s.decisao_obs ? `<p>${esc(s.decisao_obs)}</p>` : ""}</div>` : "";

    const blocoGerente = decide ? (vencido ? '<p class="aviso erro" style="margin:14px 0 0">Este orçamento venceu. Peça uma atualização pela conversa.</p>' : `
      <form id="form-decisao" class="compor">
        <label class="campo">Observação (opcional)<textarea name="obs" rows="2" placeholder="Ex.: pode começar na segunda; ou o motivo da recusa"></textarea></label>
        <div class="linha"><button class="btn btn-perigo" type="button" id="recusar">Recusar</button><button class="btn btn-ok" type="button" id="aprovar">Aprovar orçamento</button></div>
      </form>`) : s.status === "orcamento_enviado" && ehCliente() ? '<p class="fraco" style="margin:14px 0 0">Aguardando a aprovação do gerente da empresa.</p>' : "";

    const statusEquipe = { em_analise: "Em análise", em_execucao: "Em execução", concluida: "Concluída", cancelada: "Cancelada", enviada: "Enviada" };
    const blocoEquipe = ehEquipe() ? `
      <section class="painel vidro">
        <h2>${temOrc ? (travado ? "Orçamento aprovado" : "Atualizar orçamento") : "Enviar orçamento"}</h2>
        ${travado ? '<p class="fraco" style="margin:0 0 12px">Depois de aprovado, os valores não mudam. Se precisar, cancele e peça uma nova solicitação.</p>' : `
        <form id="form-orc" class="grade-form" novalidate>
          <label class="campo">Valor (R$)<input name="valor" inputmode="decimal" placeholder="0,00" value="${temOrc ? esc(String(s.orcamento_valor).replace(".", ",")) : ""}"></label>
          <label class="campo">Válido até<input type="date" name="validade" value="${esc(s.orcamento_validade || somaDias(hojeISO(), 15))}"></label>
          <label class="campo inteira">Prazo de execução<input name="prazo" placeholder="Ex.: 5 dias úteis após a aprovação" value="${esc(s.orcamento_prazo || "")}"></label>
          <label class="campo inteira">O que está incluído<textarea name="detalhes" rows="4" placeholder="Materiais, mão de obra, condições de pagamento…">${esc(s.orcamento_detalhes || "")}</textarea></label>
          <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">${temOrc ? "Reenviar orçamento" : "Enviar orçamento ao cliente"}</button></div>
        </form>`}
        <form id="form-sit" class="acoes-chamado" style="margin-top:14px">
          <label class="campo">Situação<select name="status">${opcoes(Object.fromEntries(Object.entries(statusEquipe).filter(([k]) => k === s.status || (travado ? ["em_execucao", "concluida", "cancelada"] : ["em_analise", "cancelada"]).includes(k))), s.status)}${!statusEquipe[s.status] ? `<option value="${esc(s.status)}" selected>${esc(ST_SOL[s.status])}</option>` : ""}</select></label>
          <button class="btn btn-vidro" type="submit">Mudar situação</button>
          ${ehMaster() && travado && !s.cobranca_id ? '<button class="btn btn-luz" type="button" id="gerar-cob">Lançar no financeiro</button>' : ""}
          ${s.cobranca_id ? `<a class="btn btn-vidro" href="#/financeiro">Ver cobrança no financeiro</a>` : ""}
        </form>
      </section>` : "";

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// solicitação ${esc(s.numero)}</p><h1>${esc(s.titulo)}</h1><p>${tagSol(s.status)} <span class="tag sol-tipo">${esc(TIPO_SOL[s.tipo])}</span></p></div>
        ${podeCancelar ? '<button class="btn btn-perigo" id="cancelar" type="button">Cancelar solicitação</button>' : ""}
      </div>
      <div class="detalhe">
        <div style="display:grid;gap:20px">
          <section class="painel vidro${decide ? " destaque" : ""}"><h2>Orçamento</h2>${blocoOrc}${blocoDecisao}${blocoGerente}</section>
          <section class="painel vidro"><h2>Pedido</h2><p class="descricao">${esc(s.descricao)}</p></section>
          <section class="painel vidro">
            <h2>Conversa</h2>
            <div class="conversa">${(msgs || []).length ? msgs.map((m) => `<div class="msg${m.autor_id === eu.id ? " minha" : ""}"><div class="msg-topo"><span><b>${esc(m.autor_nome || "")}</b>${m.autor_equipe ? " · InfoPrime" : ""}</span><span>${esc(fmtDataHora(m.criado_em))}</span></div><p>${esc(m.texto)}</p></div>`).join("") : '<p class="fraco" style="margin:0">Use a conversa para tirar dúvidas sobre o pedido ou o orçamento.</p>'}</div>
            ${encerrada ? '<p class="fraco" style="margin:18px 0 0">Solicitação encerrada.</p>' : `<form class="compor" id="form-msg-sol"><label class="campo">Nova mensagem<textarea name="texto" rows="3" required></textarea></label><div class="linha"><span></span><button class="btn btn-luz" type="submit">Enviar</button></div></form>`}
          </section>
        </div>
        <div style="display:grid;gap:20px">
          <section class="painel vidro"><h2>Detalhes</h2><dl class="info-lista">
            <div><dt>Número</dt><dd class="mono">${esc(s.numero)}</dd></div>
            ${ehEquipe() ? `<div><dt>Empresa</dt><dd>${esc(nomeEmpresa(s.empresas))}</dd></div>` : ""}
            <div><dt>Pedido por</dt><dd>${esc(s.solicitante_nome || "—")}</dd></div>
            <div><dt>Tipo</dt><dd>${esc(TIPO_SOL[s.tipo])}</dd></div>
            <div><dt>Prazo desejado</dt><dd>${esc(fmtDia(s.prazo_desejado))}</dd></div>
            <div><dt>Enviada em</dt><dd>${esc(fmtDataHora(s.criado_em))}</dd></div>
            <div><dt>Atualizada</dt><dd>${esc(fmtDataHora(s.atualizado_em))}</dd></div>
          </dl></section>
          ${blocoEquipe}
        </div>
      </div>`;

    const atualizar = async (dados, aviso) => {
      const { error: e } = await sb.from("solicitacoes").update(dados).eq("id", id).select("id").single();
      if (e) { toast(traduzErro(e), "erro"); return false; }
      toast(aviso); telaSolicitacao(id); return true;
    };
    document.getElementById("cancelar")?.addEventListener("click", async () => {
      if (await confirmar("Cancelar esta solicitação? A InfoPrime deixa de trabalhar nela.", "Cancelar solicitação")) atualizar({ status: "cancelada" }, "Solicitação cancelada.");
    });
    document.getElementById("aprovar")?.addEventListener("click", async () => {
      if (!(await confirmar(`Aprovar o orçamento de ${moeda(s.orcamento_valor)}? Com isso você autoriza a InfoPrime a executar o serviço nessas condições.`, "Aprovar"))) return;
      atualizar({ status: "aprovada", decisao_obs: document.querySelector("#form-decisao [name=obs]").value.trim() || null }, "Orçamento aprovado. A InfoPrime foi avisada.");
    });
    document.getElementById("recusar")?.addEventListener("click", async () => {
      if (!(await confirmar("Recusar este orçamento? A InfoPrime pode enviar outro se vocês conversarem.", "Recusar"))) return;
      atualizar({ status: "recusada", decisao_obs: document.querySelector("#form-decisao [name=obs]").value.trim() || null }, "Orçamento recusado.");
    });
    document.getElementById("form-orc")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      const valor = lerValor(v.valor || "");
      if (!(valor >= 0) || v.valor == null) return toast("Informe o valor do orçamento.", "erro");
      atualizar({ orcamento_valor: valor, orcamento_validade: v.validade, orcamento_prazo: v.prazo, orcamento_detalhes: v.detalhes, status: "orcamento_enviado" }, "Orçamento enviado. Agora é com o gerente da empresa.");
    });
    document.getElementById("form-sit")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const st = e.target.elements.status.value;
      if (st !== s.status) atualizar({ status: st }, "Situação atualizada.");
    });
    document.getElementById("gerar-cob")?.addEventListener("click", () => {
      const j = abrirJanela("Lançar no financeiro", `<form id="form-gc" class="grade-form" novalidate>
        <label class="campo inteira">Descrição<input name="descricao" value="${esc(`${s.numero} · ${s.titulo}`.slice(0, 160))}"></label>
        <label class="campo">Valor<input name="valor" value="${esc(String(s.orcamento_valor).replace(".", ","))}" inputmode="decimal"></label>
        <label class="campo">Vencimento<input type="date" name="vencimento" value="${esc(somaDias(hojeISO(), 10))}"></label>
        <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Lançar cobrança</button></div></form>`);
      j.el.querySelector("#form-gc").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const v = valoresForm(ev.target);
        const valor = lerValor(v.valor || "");
        if (!(valor > 0) || !v.vencimento || !v.descricao) return toast("Confira descrição, valor e vencimento.", "erro");
        const { data: cb, error: e1 } = await sb.from("cobrancas").insert({ empresa_id: s.empresa_id, descricao: v.descricao, tipo: s.tipo === "projeto" ? "projeto" : "avulso", valor, vencimento: v.vencimento }).select("id").single();
        if (e1) return toast(traduzErro(e1), "erro");
        j.fechar();
        atualizar({ cobranca_id: cb.id }, "Cobrança lançada no financeiro.");
      });
    });
    document.getElementById("form-msg-sol")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const texto = e.target.elements.texto.value.trim();
      if (!texto) return;
      const { error: em } = await sb.from("solicitacao_mensagens").insert({ solicitacao_id: id, texto });
      if (em) return toast(traduzErro(em), "erro");
      telaSolicitacao(id);
    });
  };

  // ================================================================ DÚVIDAS FREQUENTES
  const telaDuvidas = async () => {
    carregando();
    const { data, error } = await sb.from("faq").select("*").order("ordem").order("pergunta");
    if (error) return erroTela(error);
    const lista = (data || []).sort((a, b) => a.categoria.localeCompare(b.categoria, "pt-BR") || a.ordem - b.ordem || a.pergunta.localeCompare(b.pergunta, "pt-BR"));
    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// ajuda</p><h1>Dúvidas frequentes</h1><p>${ehMaster() ? "Escreva aqui as respostas que você mais repete. Só as publicadas aparecem para os clientes." : "Respostas rápidas antes de abrir um chamado."}</p></div>
        ${ehMaster() ? '<button class="btn btn-luz" id="nova-faq" type="button">Nova pergunta</button>' : ""}
      </div>
      <div class="filtros vidro"><input class="filtro busca" id="f-faq" type="search" placeholder="Digite sua dúvida: senha, impressora, backup…" aria-label="Buscar nas dúvidas"></div>
      <div id="lista-faq"></div>
      ${!ehEquipe() ? `<section class="painel vidro faq-rodape"><div><b>Não encontrou o que procurava?</b><span>Fale com a gente pelo portal.</span></div>
        <div class="ferramentas">${podeAbrirChamado() ? '<a class="btn btn-luz" href="#/chamados/novo">Abrir chamado</a>' : ""}${podeSolicitar() ? '<a class="btn btn-vidro" href="#/solicitacoes/nova">Fazer solicitação</a>' : ""}</div></section>` : ""}`;
    const sem = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const desenhar = () => {
      const termo = sem(document.getElementById("f-faq").value.trim());
      const vis = lista.filter((f) => !termo || sem(`${f.pergunta} ${f.resposta} ${f.categoria}`).includes(termo));
      const cats = [...new Set(vis.map((f) => f.categoria))];
      document.getElementById("lista-faq").innerHTML = vis.length ? cats.map((c) => `<section class="painel vidro faq-grupo"><h2>${esc(c)}</h2>${vis.filter((f) => f.categoria === c).map((f) => `
        <details class="faq-item"${termo ? " open" : ""}><summary>${esc(f.pergunta)}${!f.publicada ? ' <span class="tag sol-cancelada">rascunho</span>' : ""}</summary>
          <div class="faq-resp"><p>${esc(f.resposta)}</p>${ehMaster() ? `<button class="btn btn-vidro btn-peq" type="button" data-editar="${esc(f.id)}">Editar</button>` : ""}</div></details>`).join("")}</section>`).join("")
        : `<div class="painel vidro vazio"><strong>${lista.length ? "Nada encontrado." : "Nenhuma pergunta cadastrada ainda."}</strong>${lista.length ? "Tente outras palavras." : ""}</div>`;
      document.querySelectorAll("[data-editar]").forEach((b) => b.addEventListener("click", () => janelaFaq(lista.find((f) => f.id === b.dataset.editar), lista)));
    };
    document.getElementById("f-faq").addEventListener("input", desenhar);
    document.getElementById("nova-faq")?.addEventListener("click", () => janelaFaq(null, lista));
    desenhar();
  };

  const janelaFaq = (f, lista) => {
    const cats = [...new Set(lista.map((x) => x.categoria))];
    const j = abrirJanela(f ? "Editar pergunta" : "Nova pergunta", `
      <form id="form-faq" class="grade-form" novalidate>
        <label class="campo">Categoria<input name="categoria" list="cats-faq" value="${esc(f?.categoria || "Geral")}"><datalist id="cats-faq">${cats.map((c) => `<option value="${esc(c)}">`).join("")}</datalist></label>
        <label class="campo">Ordem<input name="ordem" type="number" value="${esc(String(f?.ordem ?? 100))}"></label>
        <label class="campo inteira">Pergunta<input name="pergunta" value="${esc(f?.pergunta || "")}" maxlength="300"></label>
        <label class="campo inteira">Resposta<textarea name="resposta" rows="7">${esc(f?.resposta || "")}</textarea></label>
        <label class="check inteira"><input type="checkbox" name="publicada"${!f || f.publicada ? " checked" : ""}> Publicada <small>(desmarque para guardar como rascunho)</small></label>
        <div class="acoes-form inteira">${f ? '<button class="btn btn-perigo" type="button" id="excluir-faq">Excluir</button>' : ""}<button class="btn btn-luz" type="submit">Salvar</button></div>
      </form>`);
    const form = j.el.querySelector("#form-faq");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(form);
      if (!v.pergunta || v.pergunta.length < 5 || !v.resposta || v.resposta.length < 5) return toast("Escreva a pergunta e a resposta.", "erro");
      const dados = { categoria: v.categoria || "Geral", ordem: Number(v.ordem) || 100, pergunta: v.pergunta, resposta: v.resposta, publicada: v.publicada };
      const { error } = f ? await sb.from("faq").update(dados).eq("id", f.id).select("id").single() : await sb.from("faq").insert(dados).select("id").single();
      if (error) return toast(traduzErro(error), "erro");
      j.fechar(); toast("Pergunta salva."); telaDuvidas();
    });
    j.el.querySelector("#excluir-faq")?.addEventListener("click", async () => {
      if (!(await confirmar("Excluir esta pergunta?", "Excluir"))) return;
      const { error } = await sb.from("faq").delete().eq("id", f.id);
      if (error) return toast(traduzErro(error), "erro");
      j.fechar(); toast("Pergunta excluída."); telaDuvidas();
    });
  };

  // ================================================================ RECLAMAÇÕES E SUGESTÕES
  const TIPO_MAN = { reclamacao: "Reclamação", sugestao: "Sugestão", elogio: "Elogio" };
  const ST_MAN = { recebida: "Recebida", em_analise: "Em análise", respondida: "Respondida", encerrada: "Encerrada" };
  const tagMan = (s) => `<span class="tag man-${esc(s)}">${esc(ST_MAN[s] || s)}</span>`;
  const tagTipoMan = (t) => `<span class="tag tipo-${esc(t)}">${esc(TIPO_MAN[t] || t)}</span>`;

  const telaFale = async (params) => {
    carregando();
    const { data, error } = await sb.from("manifestacoes").select("*, empresas(razao_social, nome_fantasia)").order("criado_em", { ascending: false }).limit(500);
    if (error) return erroTela(error);
    const lista = data || [];
    if (ehEquipe()) {
      if (!ehMaster()) return semAcesso();
      conteudo().innerHTML = `
        <div class="cabeca-pag"><div><p class="rot">// relacionamento</p><h1>Reclamações e sugestões</h1><p>Só você vê. Nem o gerente da empresa nem os técnicos têm acesso.</p></div></div>
        <div class="filtros vidro">
          <select class="filtro" id="f-tipo"><option value="">Todos os tipos</option>${opcoes(TIPO_MAN, params.get("tipo") || "")}</select>
          <select class="filtro" id="f-sit"><option value="pendentes">Sem resposta</option><option value="">Todas</option>${opcoes(ST_MAN, "")}</select>
          <label class="check" style="align-self:center"><input type="checkbox" id="f-pub"> Só elogios que posso publicar</label>
        </div>
        <section class="painel vidro" id="lista-man"></section>`;
      const desenhar = () => {
        const tipo = document.getElementById("f-tipo").value, sit = document.getElementById("f-sit").value, pub = document.getElementById("f-pub").checked;
        const vis = lista.filter((m) => (!tipo || m.tipo === tipo) && (!sit || (sit === "pendentes" ? ["recebida", "em_analise"].includes(m.status) : m.status === sit)) && (!pub || (m.tipo === "elogio" && m.autoriza_publicar)));
        document.getElementById("lista-man").innerHTML = vis.length ? `<div class="lista-man">${vis.map((m) => `
          <article class="man-item">
            <div class="man-topo">${tagTipoMan(m.tipo)} ${tagMan(m.status)} ${m.tipo === "elogio" && m.autoriza_publicar ? '<span class="tag man-pub">pode publicar no site</span>' : ""}<span class="fraco">${esc(m.numero)} · ${esc(fmtDataHora(m.criado_em))}</span></div>
            <h3>${esc(m.assunto)}</h3>
            <p class="descricao">${esc(m.texto)}</p>
            <p class="fraco" style="margin:6px 0 0">${esc(m.autor_nome || "")} · ${esc(nomeEmpresa(m.empresas))}</p>
            ${m.resposta ? `<div class="resposta-man"><b>Sua resposta</b> · ${esc(fmtDataHora(m.respondido_em))}<p>${esc(m.resposta)}</p></div>` : ""}
            <button class="btn btn-vidro btn-peq" type="button" data-responder="${esc(m.id)}">${m.resposta ? "Editar resposta" : "Responder"}</button>
          </article>`).join("")}</div>` : '<div class="vazio"><strong>Nada por aqui.</strong>Tente outro filtro.</div>';
        document.querySelectorAll("[data-responder]").forEach((b) => b.addEventListener("click", () => {
          const m = lista.find((x) => x.id === b.dataset.responder);
          const j = abrirJanela(`Responder ${TIPO_MAN[m.tipo].toLowerCase()}`, `<form id="form-resp" class="grade-form" novalidate>
            <div class="inteira"><b>${esc(m.assunto)}</b><p class="descricao" style="margin:6px 0 0">${esc(m.texto)}</p></div>
            <label class="campo inteira">Resposta para ${esc(m.autor_nome || "o cliente")}<textarea name="resposta" rows="5">${esc(m.resposta || "")}</textarea></label>
            <label class="campo">Situação<select name="status">${opcoes(ST_MAN, m.status)}</select></label>
            <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Salvar</button></div></form>`);
          j.el.querySelector("#form-resp").addEventListener("submit", async (e) => {
            e.preventDefault();
            const v = valoresForm(e.target);
            const { data: nova, error: er } = await sb.from("manifestacoes").update({ resposta: v.resposta, status: v.resposta && v.status === m.status && ["recebida", "em_analise"].includes(m.status) ? "respondida" : v.status }).eq("id", m.id).select("*, empresas(razao_social, nome_fantasia)").single();
            if (er) return toast(traduzErro(er), "erro");
            Object.assign(m, nova); j.fechar(); toast("Resposta salva."); desenhar();
          });
        }));
      };
      ["f-tipo", "f-sit", "f-pub"].forEach((i) => document.getElementById(i).addEventListener("input", desenhar));
      desenhar();
      return;
    }
    const tipo0 = TIPO_MAN[params.get("tipo")] ? params.get("tipo") : "sugestao";
    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// fale com a InfoPrime</p><h1>Reclamações e sugestões</h1><p>Conte o que pode melhorar, dê uma ideia ou deixe um elogio.</p></div></div>
      <div class="detalhe">
        <form class="painel vidro grade-form" id="form-man" novalidate>
          <fieldset class="inteira escolha-tipo tres"><legend>Tipo</legend>
            ${Object.entries(TIPO_MAN).map(([k, t]) => `<label class="tipo-opcao"><input type="radio" name="tipo" value="${k}"${k === tipo0 ? " checked" : ""}><span><b>${esc(t)}</b></span></label>`).join("")}
          </fieldset>
          <label class="campo inteira">Assunto<input name="assunto" maxlength="160"></label>
          <label class="campo inteira">Mensagem<textarea name="texto" rows="6"></textarea></label>
          <label class="check inteira" id="caixa-pub"><input type="checkbox" name="autoriza_publicar"> Autorizo a InfoPrime a publicar este elogio no site <small>(com meu primeiro nome e o nome da empresa)</small></label>
          <p class="aviso inteira" style="margin:0">🔒 Só você e a InfoPrime veem esta mensagem. O gerente da sua empresa não tem acesso.</p>
          <div id="msg-man" class="inteira" hidden></div>
          <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Enviar</button></div>
        </form>
        <section class="painel vidro"><h2>Suas mensagens</h2>
          ${lista.length ? `<div class="lista-man">${lista.map((m) => `<article class="man-item">
            <div class="man-topo">${tagTipoMan(m.tipo)} ${tagMan(m.status)}<span class="fraco">${esc(fmtData(m.criado_em))}</span></div>
            <h3>${esc(m.assunto)}</h3>
            ${m.resposta ? `<div class="resposta-man"><b>Resposta da InfoPrime</b> · ${esc(fmtDataHora(m.respondido_em))}<p>${esc(m.resposta)}</p></div>` : '<p class="fraco" style="margin:4px 0 0">Aguardando resposta.</p>'}
          </article>`).join("")}</div>` : '<p class="fraco" style="margin:0">Você ainda não enviou nenhuma mensagem.</p>'}
        </section>
      </div>`;
    const form = document.getElementById("form-man");
    const ajustar = () => { document.getElementById("caixa-pub").hidden = form.querySelector("[name=tipo]:checked").value !== "elogio"; };
    form.addEventListener("change", ajustar); ajustar();
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(form), tipo = form.querySelector("[name=tipo]:checked").value;
      const msg = document.getElementById("msg-man");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      if (!v.assunto || v.assunto.length < 3) return falha("Escreva um assunto.");
      if (!v.texto || v.texto.length < 5) return falha("Escreva a mensagem.");
      const { error: er } = await sb.from("manifestacoes").insert({ tipo, assunto: v.assunto, texto: v.texto, autoriza_publicar: tipo === "elogio" && v.autoriza_publicar });
      if (er) return falha(traduzErro(er));
      toast(tipo === "elogio" ? "Obrigado pelo elogio!" : "Mensagem enviada. A InfoPrime vai responder por aqui.");
      telaFale(new URLSearchParams());
    });
  };

  // ================================================================ INDICAÇÕES
  const ST_IND = { recebida: "Recebida", em_contato: "Em contato", virou_cliente: "Virou cliente", nao_fechou: "Não fechou" };
  const tagInd = (s) => `<span class="tag ind-${esc(s)}">${esc(ST_IND[s] || s)}</span>`;

  const telaIndicacoes = async () => {
    carregando();
    const { data, error } = await sb.from("indicacoes").select("*, empresas(razao_social, nome_fantasia)").order("criado_em", { ascending: false }).limit(500);
    if (error) return erroTela(error);
    const lista = data || [];
    if (ehEquipe()) {
      if (!ehMaster()) return semAcesso();
      const conta = (s) => lista.filter((i) => i.status === s).length;
      conteudo().innerHTML = `
        <div class="cabeca-pag"><div><p class="rot">// relacionamento</p><h1>Indicações</h1><p>Empresas indicadas pelos seus clientes. Quem indicou acompanha a situação pelo portal.</p></div></div>
        <section class="indicadores">${Object.keys(ST_IND).map((s) => `<div class="indicador vidro${s === "recebida" && conta(s) ? " alerta" : ""}"><strong>${conta(s)}</strong><span>${esc(ST_IND[s])}</span></div>`).join("")}</section>
        <section class="painel vidro">${lista.length ? `<div class="tabela-wrap"><table class="resp">
          <thead><tr><th>Empresa indicada</th><th>Contato</th><th>Indicada por</th><th>Situação</th></tr></thead>
          <tbody>${lista.map((i) => `<tr>
            <td class="titulo-cel"><strong>${esc(i.empresa_indicada)}</strong><span>${esc([i.cidade, fmtData(i.criado_em)].filter(Boolean).join(" · "))}</span>${i.observacao ? `<span class="obs-ind">${esc(i.observacao)}</span>` : ""}</td>
            <td data-l="Contato">${esc(i.contato_nome)}${i.telefone ? `<br><a href="tel:${esc(i.telefone.replace(/[^\d+]/g, ""))}">${esc(i.telefone)}</a>` : ""}${i.email ? `<br><a href="mailto:${esc(i.email)}">${esc(i.email)}</a>` : ""}</td>
            <td data-l="Indicada por">${esc(i.autor_nome || "")}<br><span class="fraco">${esc(nomeEmpresa(i.empresas))}</span></td>
            <td data-l="Situação"><select class="filtro sel-ind" data-ind="${esc(i.id)}" aria-label="Situação">${opcoes(ST_IND, i.status)}</select></td></tr>`).join("")}</tbody></table></div>`
          : '<div class="vazio"><strong>Nenhuma indicação ainda.</strong>Quando um cliente indicar alguém, aparece aqui.</div>'}</section>`;
      document.querySelectorAll("[data-ind]").forEach((sel) => sel.addEventListener("change", async () => {
        const { error: er } = await sb.from("indicacoes").update({ status: sel.value }).eq("id", sel.dataset.ind).select("id").single();
        if (er) return toast(traduzErro(er), "erro");
        toast("Situação atualizada."); telaIndicacoes();
      }));
      return;
    }
    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// indicações</p><h1>Indique a InfoPrime</h1><p>Conhece uma empresa que precisa de suporte de TI? Passe o contato e a gente fala com ela.</p></div></div>
      <div class="detalhe">
        <form class="painel vidro grade-form" id="form-ind" novalidate>
          <label class="campo inteira">Empresa indicada<input name="empresa_indicada" maxlength="160"></label>
          <label class="campo">Nome do contato<input name="contato_nome" maxlength="120"></label>
          <label class="campo">Cidade<input name="cidade"></label>
          <label class="campo">Telefone / WhatsApp<input name="telefone" inputmode="tel"></label>
          <label class="campo">E-mail<input type="email" name="email"></label>
          <label class="campo inteira">Observação (opcional)<textarea name="observacao" rows="3" placeholder="Ex.: estão com problema no Wi-Fi; melhor ligar à tarde"></textarea></label>
          <label class="check inteira"><input type="checkbox" name="consentimento"> A pessoa indicada sabe e concorda que a InfoPrime vai entrar em contato.</label>
          <div id="msg-ind" class="inteira" hidden></div>
          <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Enviar indicação</button></div>
        </form>
        <section class="painel vidro"><h2>Suas indicações</h2>
          ${lista.length ? `<div class="lista-linhas">${lista.map((i) => `<div><span class="l1">${esc(i.empresa_indicada)}</span><span class="dir">${tagInd(i.status)}</span><span class="l2">${esc(i.contato_nome)} · ${esc(fmtData(i.criado_em))}</span></div>`).join("")}</div>` : '<p class="fraco" style="margin:0">Você ainda não indicou ninguém.</p>'}
        </section>
      </div>`;
    const form = document.getElementById("form-ind");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(form);
      const msg = document.getElementById("msg-ind");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      if (!v.empresa_indicada || v.empresa_indicada.length < 2) return falha("Informe o nome da empresa.");
      if (!v.contato_nome || v.contato_nome.length < 2) return falha("Informe o nome do contato.");
      if (!v.telefone && !v.email) return falha("Informe um telefone ou e-mail.");
      if (!v.consentimento) return falha("Confirme que a pessoa sabe que vamos entrar em contato.");
      const { error: er } = await sb.from("indicacoes").insert({ empresa_indicada: v.empresa_indicada, contato_nome: v.contato_nome, cidade: v.cidade, telefone: v.telefone, email: v.email, observacao: v.observacao, consentimento: true });
      if (er) return falha(traduzErro(er));
      toast("Obrigado pela indicação!");
      telaIndicacoes();
    });
  };

  // ================================================================ USUÁRIOS
  // Painel de permissões (marcar/desmarcar). limites: { liberadas, minhas } — minhas só para o sub-gerente.
  const htmlPermissoes = (valores, { liberadas, minhas, editavel }) => PERMISSOES.map((g) => `
    <fieldset class="grupo-perm"><legend>${esc(g.grupo)}</legend>${g.itens.map((i) => {
      const naoLib = liberadas && liberadas[i.k] !== true;
      const semPoder = minhas && valores[i.k] !== true && (i.k === "usuarios_gerir" || minhas[i.k] !== true);
      const bloq = !editavel || naoLib || semPoder;
      const motivo = naoLib ? "Não liberado pela InfoPrime para esta empresa." : semPoder ? "Você só pode repassar permissões que você mesmo tem." : i.d;
      return `<label class="perm${bloq ? " desab" : ""}"><input type="checkbox" data-perm="${esc(i.k)}"${valores[i.k] === true ? " checked" : ""}${bloq ? ' disabled data-bloq="1"' : ""}${i.requer ? ` data-requer="${esc(i.requer)}"` : ""}>
        <span><b>${esc(i.t)}</b><small>${esc(motivo)}</small></span></label>`;
    }).join("")}</fieldset>`).join("");

  const ligarPermissoes = (raiz) => {
    const atualizar = () => raiz.querySelectorAll("[data-requer]").forEach((c) => {
      const base = raiz.querySelector(`[data-perm="${c.dataset.requer}"]`);
      const falta = base && !base.checked;
      if (falta) c.checked = false;
      c.disabled = falta || c.dataset.bloq === "1";
      c.closest(".perm").classList.toggle("desab", c.disabled);
    });
    raiz.addEventListener("change", (e) => { if (e.target.matches("[data-perm]")) atualizar(); });
    atualizar();
    return atualizar;
  };
  const lerPermissoes = (raiz) => Object.fromEntries([...raiz.querySelectorAll("[data-perm]")].map((c) => [c.dataset.perm, c.checked]));
  const aplicarPerfilPronto = (raiz, chave, atualizar) => {
    const alvo = new Set(PERFIS_PRONTOS[chave]?.p || []);
    raiz.querySelectorAll("[data-perm]").forEach((c) => { if (c.dataset.bloq !== "1") c.checked = alvo.has(c.dataset.perm); });
    atualizar();
  };
  const resumoPermissoes = (p) => {
    if (["master", "tecnico"].includes(p.papel)) return "Equipe InfoPrime: acesso completo";
    if (p.papel === "gerente") return "Gerente: todos os recursos liberados";
    if (p.papel !== "subusuario") return "—";
    const lib = p.empresas?.permissoes_liberadas || {};
    const grupos = PERMISSOES.filter((g) => g.itens.some((i) => p.permissoes?.[i.k] === true && lib[i.k] === true)).map((g) => g.grupo);
    return grupos.length ? grupos.join(" · ") : "Nenhuma permissão";
  };

  const situacaoUsuario = (p, ac) => {
    if (p.bloqueado_login) return ["inativo", "Bloqueado: senha errada"];
    if (!p.ativo) return ["inativo", "Bloqueado"];
    if (p.papel === "pendente") return ["aguardando_cliente", "Pendente"];
    if (ac && ac.convite_enviado_em && !ac.confirmado_em) return ["aguardando_cliente", "Convite pendente"];
    return ["ativo", "Ativo"];
  };
  const podeEditarUsuario = (p) => p.id !== eu.id && (ehMaster()
    || (gereUsuarios() && p.papel === "subusuario" && p.empresa_id === eu.empresa_id
        && !(eu.papel === "subusuario" && p.permissoes?.usuarios_gerir === true)));
  const PAPEL_OPCOES = { subusuario: "Usuário do cliente", gerente: "Gerente do cliente", tecnico: "Técnico InfoPrime", master: "MASTER" };

  const carregarAcesso = async (ids) => {
    if (!ids.length) return new Map();
    const { data } = await sb.rpc("acesso_usuarios", { ids });
    return new Map((data || []).map((x) => [x.id, x]));
  };

  const telaUsuarios = async (params) => {
    if (!gereUsuarios()) return semAcesso();
    carregando();
    const empresas = ehMaster() ? await carregarEmpresas().catch(() => []) : [];
    let q = sb.from("profiles").select("*, empresas(razao_social, nome_fantasia, permissoes_liberadas)").order("nome");
    if (!ehMaster()) q = q.eq("empresa_id", eu.empresa_id);
    const { data, error } = await q;
    if (error) return erroTela(error);
    const todos = data || [];
    const acesso = await carregarAcesso(todos.map((p) => p.id));

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// administração</p><h1>Usuários</h1><p>${ehMaster() ? "Equipe InfoPrime e usuários dos clientes." : "Pessoas da sua empresa com acesso ao portal."} Clique em alguém para ver a ficha completa.</p></div>
        <button class="btn btn-luz" id="convidar" type="button">Convidar usuário</button>
      </div>
      <div class="filtros vidro">
        <input class="filtro busca" id="f-busca" type="search" placeholder="Buscar por nome, e-mail, cargo ou setor" aria-label="Buscar">
        <select class="filtro" id="f-sit" aria-label="Situação"><option value="">Todas as situações</option><option value="Ativo">Ativos</option><option value="Convite pendente">Convite pendente</option><option value="Bloqueado">Bloqueados</option><option value="Bloqueado: senha errada">Bloqueados por senha errada</option></select>
        ${ehMaster() ? `<select class="filtro" id="f-empresa" aria-label="Empresa"><option value="">Todos</option><option value="equipe">Equipe InfoPrime</option>${empresas.map((e) => `<option value="${esc(e.id)}"${e.id === params.get("empresa") ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select>` : ""}
      </div>
      <section class="painel vidro" id="lista-usuarios"></section>`;

    const desenhar = () => {
      const termo = document.getElementById("f-busca").value.trim().toLowerCase();
      const sit = document.getElementById("f-sit").value;
      const f = document.getElementById("f-empresa")?.value || "";
      const lista = todos.filter((p) => {
        const s = situacaoUsuario(p, acesso.get(p.id))[1];
        return (!sit || s === sit)
          && (!f || (f === "equipe" ? !p.empresa_id : p.empresa_id === f))
          && (!termo || [p.nome, p.email, p.cargo, p.setor].join(" ").toLowerCase().includes(termo));
      });
      const alvo = document.getElementById("lista-usuarios");
      alvo.innerHTML = lista.length ? `
        <div class="topo-painel"><h2>${lista.length} usuário${lista.length === 1 ? "" : "s"}</h2></div>
        <div class="tabela-wrap"><table class="resp">
          <thead><tr><th>Usuário</th><th>Cargo e setor</th><th>Papel</th><th>Situação</th><th>Último acesso</th><th>Permissões</th></tr></thead>
          <tbody>${lista.map((p) => {
            const ac = acesso.get(p.id), [cls, txt] = situacaoUsuario(p, ac);
            return `<tr class="linha-click" tabindex="0" data-ir="#/usuario/${esc(p.id)}">
              <td class="titulo-cel"><strong>${esc(p.nome || "(sem nome)")}${p.id === eu.id ? " (você)" : ""}</strong><span>${esc(p.email || "")}</span></td>
              <td data-l="Cargo">${esc([p.cargo, p.setor].filter(Boolean).join(" · ") || "—")}</td>
              <td data-l="Papel">${esc(PAPEL[p.papel] || p.papel)}${ehMaster() && p.empresas ? `<br><span class="fraco">${esc(nomeEmpresa(p.empresas))}</span>` : ""}</td>
              <td data-l="Situação"><span class="tag st-${cls}">${esc(txt)}</span></td>
              <td class="fraco" data-l="Último acesso">${ac?.ultimo_acesso ? esc(relativo(ac.ultimo_acesso)) : "Nunca entrou"}</td>
              <td class="fraco" data-l="Permissões">${esc(resumoPermissoes(p))}</td>
            </tr>`;
          }).join("")}</tbody></table></div>`
        : `<div class="vazio"><strong>Ninguém encontrado.</strong>${todos.length ? "Tente outro filtro." : "Use “Convidar usuário” para dar acesso."}</div>`;
      ligarLinhas();
    };
    ["f-busca", "f-sit", "f-empresa"].forEach((id) => document.getElementById(id)?.addEventListener("input", desenhar));
    if (params.get("sit")) document.getElementById("f-sit").value = params.get("sit");
    document.getElementById("convidar").addEventListener("click", async () => {
      if (await confirmarCodigo("Para convidar alguém, confirme com o código do celular.")) janelaConvite(empresas, params.get("empresa") || "");
    });
    desenhar();
  };

  // ---------------------------------------------------------------- ficha do usuário
  const telaUsuario = async (id) => {
    if (id === eu.id) { location.hash = "#/perfil"; return; }
    if (!gereUsuarios()) return semAcesso();
    carregando();
    const empresas = ehMaster() ? await carregarEmpresas().catch(() => []) : [];
    const { data: p, error } = await sb.from("profiles").select("*, empresas(id, razao_social, nome_fantasia, permissoes_liberadas)").eq("id", id).maybeSingle();
    if (error) return erroTela(error);
    if (!p) { conteudo().innerHTML = `<div class="painel vidro vazio"><strong>Usuário não encontrado.</strong>Ele não existe ou você não tem acesso a ele.</div>`; return; }
    const veHistorico = ehMaster() || ehGerente();
    const cliente = ["gerente", "subusuario"].includes(p.papel);
    const [acesso, convidante, chamados, equipamentos, historico] = await Promise.all([
      carregarAcesso([id]),
      p.convidado_por ? sb.from("profiles").select("nome, email").eq("id", p.convidado_por).maybeSingle() : Promise.resolve({ data: null }),
      cliente ? sb.from("chamados").select("id, protocolo, titulo, status, prioridade, atualizado_em, solicitante_nome, empresas(razao_social, nome_fantasia)").eq("solicitante_id", id).order("atualizado_em", { ascending: false }).limit(200) : Promise.resolve({ data: [] }),
      cliente && (ehEquipe() || minhaPermissao("equipamentos_ver")) ? sb.from("ativos").select("id, descricao, codigo_patrimonial, categoria, estado").eq("responsavel_id", id).order("descricao") : Promise.resolve({ data: null }),
      veHistorico ? sb.rpc("historico_usuario", { alvo: id }) : Promise.resolve({ data: null }),
    ]);
    const ac = acesso.get(id);
    const [cls, txt] = situacaoUsuario(p, ac);
    const editavel = podeEditarUsuario(p);
    const podeZerarMfa = p.id !== eu.id && (ehMaster() || (ehGerente() && p.papel === "subusuario" && p.empresa_id === eu.empresa_id));
    const podeDesbloquear = p.bloqueado_login && p.id !== eu.id && (ehMaster() || (ehGerente() && p.papel === "subusuario" && p.empresa_id === eu.empresa_id));
    const lib = p.empresas?.permissoes_liberadas || {};
    const listaCh = chamados.data || [];
    const andamento = listaCh.filter((c) => ATIVOS.includes(c.status)).length;
    const nomes = new Map([[p.id, p.nome || p.email], [eu.id, eu.nome || eu.email]]);
    const atores = [...new Set((historico.data || []).map((r) => r.ator_id).filter((x) => x && !nomes.has(x)))];
    if (atores.length) { const { data: ns } = await sb.from("profiles").select("id, nome, email").in("id", atores); (ns || []).forEach((x) => nomes.set(x.id, x.nome || x.email)); }
    const eventos = (historico.data || []).flatMap((r) => descreverPermissoes(r, nomes, new Map((empresasCache || []).map((e) => [e.id, nomeEmpresa(e)]))));
    const linhaInfo = (k, v) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`;

    conteudo().innerHTML = `
      <div class="cabeca-pag">
        <div><p class="rot">// usuário</p><h1>${esc(p.nome || p.email)}</h1>
          <p>${esc(PAPEL[p.papel] || p.papel)}${p.empresas ? " · " + esc(nomeEmpresa(p.empresas)) : ""}${p.cargo ? " · " + esc(p.cargo) : ""} <span class="tag st-${cls}">${esc(txt)}</span></p></div>
        ${editavel ? `<div class="ferramentas">${p.ativo
          ? '<button class="btn btn-perigo" id="bloquear" type="button">Bloquear acesso</button>'
          : '<button class="btn btn-ok" id="reativar" type="button">Reativar acesso</button>'}</div>` : ""}
      </div>
      <div class="detalhe">
        <div style="display:grid;gap:20px">
          <form class="painel vidro grade-form" id="form-dados" novalidate>
            <h2 class="inteira" style="margin:0">Dados</h2>
            <label class="campo">Nome<input name="nome" value="${esc(p.nome || "")}" ${editavel ? "" : "disabled"}></label>
            <label class="campo">Telefone<input name="telefone" value="${esc(p.telefone || "")}" ${editavel ? "" : "disabled"}></label>
            <label class="campo">Cargo<input name="cargo" value="${esc(p.cargo || "")}" placeholder="Ex.: Recepcionista" ${editavel ? "" : "disabled"}></label>
            <label class="campo">Setor<input name="setor" value="${esc(p.setor || "")}" placeholder="Ex.: Recepção" ${editavel ? "" : "disabled"}></label>
            <label class="campo inteira">E-mail<input value="${esc(p.email || "")}" disabled></label>
            ${ehMaster() ? `
              <label class="campo">Papel<select name="papel">${opcoes(PAPEL_OPCOES, p.papel === "pendente" ? "subusuario" : p.papel)}</select></label>
              <label class="campo" id="campo-emp">Empresa<select name="empresa_id"><option value="">Escolha</option>${empresas.map((e) => `<option value="${esc(e.id)}"${e.id === p.empresa_id ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select></label>` : ""}
            <div id="msg-dados" class="inteira" hidden></div>
            ${editavel ? '<div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Salvar dados</button></div>' : ""}
          </form>

          <section class="painel vidro" id="painel-perm">
            <div class="topo-painel"><h2>Permissões</h2>${ehMaster() && p.empresa_id ? `<a href="#/empresas">Recursos da empresa →</a>` : ""}</div>
            ${p.papel === "subusuario" ? `
              ${editavel ? `<label class="campo" style="margin-bottom:14px">Aplicar um perfil pronto<select id="perfil-pronto"><option value="">Escolha para preencher as permissões…</option>${opcoes(Object.fromEntries(Object.entries(PERFIS_PRONTOS).map(([k, v]) => [k, v.t])), "")}</select></label>` : ""}
              <div id="caixas-perm">${htmlPermissoes(p.permissoes || {}, { liberadas: lib, minhas: eu.papel === "subusuario" ? eu.permissoes || {} : null, editavel })}</div>
              <div id="msg-perm" hidden></div>
              ${editavel ? '<div class="acoes-form"><button class="btn btn-luz" type="button" id="salvar-perm">Salvar permissões</button></div>' : '<p class="fraco" style="margin:10px 0 0">Somente leitura.</p>'}`
            : p.papel === "gerente" ? `<p style="margin:0 0 10px">O gerente tem todos os recursos liberados para a empresa e pode repassá-los para a equipe:</p>
              <div class="chips-perm">${TODAS_PERMISSOES.filter((k) => lib[k]).map((k) => `<span>${esc(ROTULO_PERMISSAO[k])}</span>`).join("") || '<span class="fraco">Nenhum recurso liberado.</span>'}</div>`
            : `<p class="fraco" style="margin:0">${p.papel === "pendente" ? "Escolha o papel e a empresa em “Dados” para liberar o acesso." : "Equipe InfoPrime: acesso a todas as empresas, conforme o papel."}</p>`}
          </section>
        </div>

        <div style="display:grid;gap:20px">
          <section class="painel vidro">
            <h2>Acesso</h2>
            ${p.bloqueado_login ? `<div class="aviso erro bloqueio" style="margin-bottom:14px">
              <b>Conta bloqueada por senha errada.</b> 5 senhas erradas seguidas${p.bloqueado_login_em ? ` em ${esc(fmtDataHora(p.bloqueado_login_em))}` : ""}. Antes de desbloquear, confirme com ${esc((p.nome || "a pessoa").split(" ")[0])} se foi ela mesma; se não foi, alguém pode estar tentando entrar na conta.
              ${podeDesbloquear ? '<div style="margin-top:12px"><button class="btn btn-ok" type="button" id="desbloquear">Desbloquear acesso</button></div>' : `<div style="margin-top:8px" class="fraco">Só ${p.papel === "subusuario" ? "o gerente da empresa ou a InfoPrime podem" : "a InfoPrime pode"} desbloquear.</div>`}
            </div>` : ""}
            <dl class="info-lista">
              ${linhaInfo("Situação", `<span class="tag st-${cls}">${esc(txt)}</span>`)}
              ${!p.bloqueado_login && p.falhas_login > 0 ? linhaInfo("Senhas erradas seguidas", `${p.falhas_login} de 5${p.ultima_falha_login ? ` · última ${esc(relativo(p.ultima_falha_login))}` : ""}`) : ""}
              ${linhaInfo("Verificação em duas etapas", ac?.mfa_ativo ? `<span class="tag st-ativo">Ativa</span>${ac.mfa_desde ? ` <span class="fraco">desde ${esc(fmtData(ac.mfa_desde))}</span>` : ""}` : '<span class="tag st-aguardando_cliente">Ainda não configurada</span>')}
              ${linhaInfo("Último acesso", ac?.ultimo_acesso ? esc(fmtDataHora(ac.ultimo_acesso)) : "Nunca entrou")}
              ${linhaInfo("Convite enviado", ac?.convite_enviado_em ? esc(fmtDataHora(ac.convite_enviado_em)) : "—")}
              ${linhaInfo("Convite aceito", ac?.confirmado_em ? esc(fmtDataHora(ac.confirmado_em)) : ac?.convite_enviado_em ? "Ainda não" : "—")}
              ${linhaInfo("Convidado por", esc(convidante.data ? convidante.data.nome || convidante.data.email : "—"))}
              ${linhaInfo("Cadastrado em", esc(fmtData(p.criado_em)))}
            </dl>
            ${ac?.mfa_ativo && podeZerarMfa ? '<div class="acoes-form" style="justify-content:flex-start"><button class="btn btn-vidro btn-peq" type="button" id="zerar-mfa">Zerar verificação em duas etapas</button></div><p class="fraco" style="margin:8px 0 0;font-size:.82rem">Use quando a pessoa perder ou trocar de celular. No próximo login ela configura de novo.</p>' : ""}
          </section>
          ${cliente ? `<section class="painel vidro">
            <h2>Atividade</h2>
            <div class="resumo-num"><div class="neutro"><strong>${listaCh.length}</strong><span>chamados abertos por ele</span></div><div><strong>${andamento}</strong><span>em andamento</span></div>
            ${equipamentos.data ? `<div><strong>${equipamentos.data.length}</strong><span>equipamento${equipamentos.data.length === 1 ? "" : "s"} sob responsabilidade</span></div>` : ""}</div>
            ${listaCh.length ? `<div class="lista-linhas">${listaCh.slice(0, 5).map((c) => `<a href="#/chamado/${esc(c.id)}"><span class="l1">${esc(c.titulo)}</span><span class="dir">${tagStatus(c.status)}</span><span class="l2">${esc(c.protocolo)} · ${esc(relativo(c.atualizado_em))}</span></a>`).join("")}</div>` : '<p class="fraco" style="margin:0">Nenhum chamado visível para você.</p>'}
            ${equipamentos.data && equipamentos.data.length ? `<p class="rot" style="margin:16px 0 6px">// equipamentos sob responsabilidade</p><div class="lista-linhas">${equipamentos.data.map((a) => `<div><span class="l1">${esc(a.descricao)}</span><span class="dir"><span class="tag st-${esc(a.estado)}">${esc(EQ_EST[a.estado] || a.estado)}</span></span><span class="l2">${esc([a.codigo_patrimonial, EQ_CAT[a.categoria]].filter(Boolean).join(" · "))}</span></div>`).join("")}</div>` : ""}
          </section>` : ""}
          ${veHistorico ? `<section class="painel vidro">
            <h2>Histórico do usuário</h2>
            <p class="sub-painel">Visível só para a InfoPrime e para o gerente da empresa.</p>
            ${eventos.length ? eventos.slice(0, 15).map((e) => `<div class="evento"><span class="ic ${e.tipo}" aria-hidden="true">${e.tipo === "mais" ? "+" : e.tipo === "menos" ? "−" : "↻"}</span><div><p>${esc(e.texto)}</p><small>${esc(fmtDataHora(e.quando))}</small></div></div>`).join("") : '<p class="fraco" style="margin:0">Nenhuma alteração registrada.</p>'}
          </section>` : ""}
        </div>
      </div>`;

    // dados
    const formDados = document.getElementById("form-dados");
    const ajustarPapel = () => {
      if (!ehMaster()) return;
      document.getElementById("campo-emp").hidden = ["master", "tecnico"].includes(formDados.elements.papel.value);
    };
    formDados.elements.papel?.addEventListener("change", ajustarPapel);
    ajustarPapel();
    formDados.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!editavel) return;
      const v = valoresForm(formDados);
      const msg = document.getElementById("msg-dados");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      const dados = { nome: v.nome || "", telefone: v.telefone, cargo: v.cargo, setor: v.setor };
      if (ehMaster()) {
        dados.papel = v.papel;
        if (["master", "tecnico"].includes(v.papel)) dados.empresa_id = null;
        else if (!v.empresa_id) return falha("Escolha a empresa.");
        else dados.empresa_id = v.empresa_id;
        if (p.papel === "pendente") dados.ativo = true;
      }
      const { error: err } = await sb.from("profiles").update(dados).eq("id", id).select("id").single();
      if (err) return falha(traduzErro(err));
      toast("Dados salvos.");
      equipe = [];
      telaUsuario(id);
    });
    // permissões
    const caixas = document.getElementById("caixas-perm");
    if (caixas) {
      const atualizar = ligarPermissoes(caixas);
      document.getElementById("perfil-pronto")?.addEventListener("change", (e) => { if (e.target.value) aplicarPerfilPronto(caixas, e.target.value, atualizar); });
      document.getElementById("salvar-perm")?.addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const { error: err } = await sb.from("profiles").update({ permissoes: { ...(p.permissoes || {}), ...lerPermissoes(caixas) } }).eq("id", id).select("id").single();
        btn.disabled = false;
        if (err) { const m = document.getElementById("msg-perm"); m.className = "aviso erro"; m.textContent = traduzErro(err); m.hidden = false; return; }
        toast("Permissões salvas.");
        telaUsuario(id);
      });
    }
    // bloquear / reativar
    document.getElementById("bloquear")?.addEventListener("click", async () => {
      if (!(await confirmar(`Bloquear o acesso de ${p.nome || p.email}? Ele não consegue mais entrar no portal, mas o histórico é mantido.`, "Bloquear"))) return;
      const { error: err } = await sb.from("profiles").update({ ativo: false }).eq("id", id).select("id").single();
      if (err) return toast(traduzErro(err), "erro");
      toast("Acesso bloqueado."); telaUsuario(id);
    });
    document.getElementById("zerar-mfa")?.addEventListener("click", async () => {
      if (!(await confirmar(`Zerar a verificação em duas etapas de ${p.nome || p.email}? Faça isso só se você confirmou com a própria pessoa (por telefone ou pessoalmente) que ela perdeu ou trocou de celular.`, "Zerar"))) return;
      if (!(await confirmarCodigo("Para zerar a verificação de outra pessoa, confirme com o seu código."))) return;
      const { data, error } = await sb.functions.invoke("zerar-2fa", { body: { usuario_id: id } });
      let erroMsg = error ? (data?.erro || error.message) : data?.erro;
      if (error && error.context && typeof error.context.json === "function") { try { erroMsg = (await error.context.json()).erro || erroMsg; } catch { /* mantém */ } }
      if (erroMsg) return toast(/Failed to send|not found|404/i.test(erroMsg) ? "A função zerar-2fa ainda não foi publicada no Supabase (veja o guia)." : erroMsg, "erro");
      toast("Verificação zerada. No próximo login a pessoa configura de novo."); telaUsuario(id);
    });
    document.getElementById("desbloquear")?.addEventListener("click", async () => {
      if (!(await confirmar(`Desbloquear o acesso de ${p.nome || p.email}? Ela volta a entrar com a senha atual. Se ela esqueceu a senha, peça para usar “Esqueci minha senha” depois.`, "Desbloquear"))) return;
      const { error: err } = await sb.rpc("desbloquear_usuario", { alvo: id });
      if (err) return toast(traduzErro(err), "erro");
      toast("Acesso desbloqueado."); telaUsuario(id);
    });
    document.getElementById("reativar")?.addEventListener("click", async () => {
      const { error: err } = await sb.from("profiles").update({ ativo: true }).eq("id", id).select("id").single();
      if (err) return toast(traduzErro(err), "erro");
      toast("Acesso reativado."); telaUsuario(id);
    });
  };

  // ---------------------------------------------------------------- convite
  const janelaConvite = (empresas, empInicial) => {
    const libDe = (empId) => (ehMaster() ? (empresas.find((e) => e.id === empId)?.permissoes_liberadas || {}) : eu.empresas?.permissoes_liberadas || {});
    const minhas = eu.papel === "subusuario" ? eu.permissoes || {} : null;
    const j = abrirJanela("Convidar usuário", `
      <form id="form-convite" class="grade-form" novalidate>
        <label class="campo">Nome<input name="nome" required autocomplete="off"></label>
        <label class="campo">E-mail<input type="email" name="email" required autocomplete="off"></label>
        <label class="campo">Cargo<input name="cargo" placeholder="Ex.: Coordenadora administrativa"></label>
        <label class="campo">Setor<input name="setor" placeholder="Ex.: Administrativo"></label>
        ${ehMaster() ? `
          <label class="campo">Papel<select name="papel">${opcoes(PAPEL_OPCOES, "subusuario")}</select></label>
          <label class="campo" id="campo-emp">Empresa<select name="empresa_id"><option value="">Escolha</option>${empresas.filter((e) => e.ativa).map((e) => `<option value="${esc(e.id)}"${e.id === empInicial ? " selected" : ""}>${esc(nomeEmpresa(e))}</option>`).join("")}</select></label>` : ""}
        <div class="inteira" id="bloco-perm">
          <label class="campo" style="margin-bottom:12px">Perfil pronto<select id="perfil-pronto">${opcoes(Object.fromEntries(Object.entries(PERFIS_PRONTOS).map(([k, v]) => [k, v.t])), "comum")}<option value="">Personalizado</option></select></label>
          <div id="caixas-perm"></div>
        </div>
        <p class="fraco inteira" style="margin:0">A pessoa recebe um e-mail com o link para criar a própria senha.</p>
        <div id="msg-conv" class="inteira" hidden></div>
        <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Enviar convite</button></div>
      </form>`);
    const form = j.el.querySelector("#form-convite");
    const caixas = j.el.querySelector("#caixas-perm");
    let atualizar = () => {};
    const montarCaixas = () => {
      const empId = ehMaster() ? form.elements.empresa_id.value : eu.empresa_id;
      const valores = Object.fromEntries((PERFIS_PRONTOS[j.el.querySelector("#perfil-pronto").value]?.p || ["chamados_abrir"]).map((k) => [k, true]));
      caixas.innerHTML = htmlPermissoes(valores, { liberadas: empId ? libDe(empId) : {}, minhas, editavel: true });
      atualizar = ligarPermissoes(caixas);
    };
    const ajustar = () => {
      if (!ehMaster()) return;
      const p = form.elements.papel.value;
      j.el.querySelector("#campo-emp").hidden = ["master", "tecnico"].includes(p);
      j.el.querySelector("#bloco-perm").hidden = p !== "subusuario";
    };
    form.elements.papel?.addEventListener("change", ajustar);
    form.elements.empresa_id?.addEventListener("change", montarCaixas);
    j.el.querySelector("#perfil-pronto").addEventListener("change", (e) => { if (e.target.value) aplicarPerfilPronto(caixas, e.target.value, atualizar); });
    ajustar();
    montarCaixas();
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const v = valoresForm(form);
      const msg = j.el.querySelector("#msg-conv");
      const falha = (t) => { msg.className = "aviso erro inteira"; msg.textContent = t; msg.hidden = false; };
      if (!v.nome) return falha("Informe o nome.");
      if (!v.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return falha("Informe um e-mail válido.");
      if (ehMaster() && ["gerente", "subusuario"].includes(v.papel) && !v.empresa_id) return falha("Escolha a empresa.");
      const corpo = { nome: v.nome, email: v.email, cargo: v.cargo, setor: v.setor, papel: ehMaster() ? v.papel : "subusuario", empresa_id: ehMaster() ? v.empresa_id : eu.empresa_id, permissoes: lerPermissoes(caixas) };
      const btn = form.querySelector("button[type=submit]");
      btn.disabled = true; btn.textContent = "Enviando…";
      const { data, error } = await sb.functions.invoke("convidar-usuario", { body: corpo });
      btn.disabled = false; btn.textContent = "Enviar convite";
      let erroMsg = error ? (data?.erro || error.message) : data?.erro;
      if (error && error.context && typeof error.context.json === "function") {
        try { erroMsg = (await error.context.json()).erro || erroMsg; } catch { /* mantém a mensagem */ }
      }
      if (erroMsg) return falha(/Failed to send a request|not found|404/i.test(erroMsg) ? "A função de convite ainda não foi publicada no Supabase (veja o guia de instalação)." : erroMsg);
      j.fechar();
      toast(`Convite enviado para ${v.email}.`);
      if (data?.id) location.hash = `#/usuario/${data.id}`;
      else telaUsuarios(new URLSearchParams());
    });
  };

  // ================================================================ AUDITORIA (MASTER)
  const ACAO = { insert: "Criou", update: "Alterou", delete: "Excluiu", convite: "Convidou" };
  const TABELA = { empresas: "empresa", profiles: "usuário", ativos: "equipamento", chamados: "chamado", cobrancas: "cobrança" };
  const resumoAuditoria = (r) => {
    const d = r.dados || {};
    if (r.acao === "update") return Object.entries(d).map(([k, m]) => `${k}: ${fmtValor(m?.de)} → ${fmtValor(m?.para)}`).join("; ");
    if (r.acao === "convite") return `${d.email || ""} como ${PAPEL[d.papel] || d.papel || ""}`;
    return d.titulo || d.descricao || d.razao_social || d.email || d.protocolo || "";
  };
  const fmtValor = (v) => (v === null || v === undefined ? "vazio" : typeof v === "boolean" ? (v ? "sim" : "não") : String(v).slice(0, 40));

  const telaAuditoria = async () => {
    if (!ehMaster()) return semAcesso();
    carregando();
    const { data, error } = await sb.from("auditoria").select("*").order("criado_em", { ascending: false }).limit(200);
    if (error) return erroTela(error);
    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// administração</p><h1>Auditoria</h1><p>As últimas 200 ações importantes: quem fez, o quê e quando.</p></div></div>
      <section class="painel vidro">${(data || []).length ? `
        <div class="tabela-wrap"><table class="resp">
          <thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Detalhes</th></tr></thead>
          <tbody>${data.map((r) => `<tr>
            <td class="mono" data-l="Quando">${esc(fmtDataHora(r.criado_em))}</td>
            <td data-l="Quem">${esc(r.ator_email || "Sistema")}</td>
            <td data-l="Ação">${esc((ACAO[r.acao] || r.acao) + " " + (TABELA[r.tabela] || r.tabela))}</td>
            <td class="fraco" data-l="Detalhes">${esc(resumoAuditoria(r)).slice(0, 220)}</td></tr>`).join("")}
          </tbody></table></div>` : '<div class="vazio"><strong>Nada registrado ainda.</strong></div>'}
      </section>`;
  };

  // ================================================================ PERFIL
  const telaPerfil = () => {
    conteudo().innerHTML = `
      <div class="cabeca-pag"><div><p class="rot">// meu perfil</p><h1>Meu perfil</h1><p>${esc(PAPEL[eu.papel])}${eu.empresas ? " · " + esc(nomeEmpresa(eu.empresas)) : ""}</p></div></div>
      <div class="detalhe">
        <form class="painel vidro grade-form" id="form-perfil" novalidate>
          <h2 class="inteira" style="margin:0">Seus dados</h2>
          <label class="campo">Nome<input name="nome" value="${esc(eu.nome || "")}" required></label>
          <label class="campo">Telefone<input name="telefone" value="${esc(eu.telefone || "")}"></label>
          <label class="campo">Cargo<input name="cargo" value="${esc(eu.cargo || "")}"></label>
          <label class="campo">Setor<input name="setor" value="${esc(eu.setor || "")}"></label>
          <label class="campo inteira">E-mail<input value="${esc(eu.email || "")}" disabled></label>
          <div class="acoes-form inteira"><button class="btn btn-luz" type="submit">Salvar</button></div>
        </form>
        ${["gerente", "subusuario"].includes(eu.papel) ? `<section class="painel vidro inteira-detalhe">
          <h2>Suas permissões</h2>
          <div class="chips-perm">${TODAS_PERMISSOES.filter((k) => minhaPermissao(k)).map((k) => `<span>${esc(ROTULO_PERMISSAO[k])}</span>`).join("") || '<span class="fraco">Nenhuma</span>'}</div>
          <p class="fraco" style="margin:12px 0 0;font-size:.85rem">Para mudar suas permissões, fale com ${eu.papel === "gerente" ? "a InfoPrime" : "o gerente da sua empresa"}.</p>
        </section>` : ""}
        <section class="painel vidro">
          <h2>Verificação em duas etapas</h2>
          <p style="margin:0 0 6px"><span class="tag st-ativo">Ativa</span></p>
          <p class="fraco" style="margin:0 0 14px;font-size:.88rem">Além da senha, você entra com o código do aplicativo autenticador no celular.</p>
          <button class="btn btn-vidro btn-peq" type="button" id="trocar-celular">Trocar de celular</button>
        </section>
        <form class="painel vidro grade-form" id="form-senha" novalidate>
          <h2 class="inteira" style="margin:0">Trocar senha</h2>
          <label class="campo inteira">Nova senha<input type="password" name="s1" autocomplete="new-password" minlength="8"></label>
          <label class="campo inteira">Repita a nova senha<input type="password" name="s2" autocomplete="new-password" minlength="8"></label>
          <div class="acoes-form inteira"><button class="btn btn-vidro" type="submit">Trocar senha</button></div>
        </form>
      </div>`;
    document.getElementById("form-perfil").addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      if (!v.nome) return toast("Informe seu nome.", "erro");
      const { error } = await sb.from("profiles").update({ nome: v.nome, telefone: v.telefone, cargo: v.cargo, setor: v.setor }).eq("id", eu.id).select("id").single();
      if (error) return toast(traduzErro(error), "erro");
      Object.assign(eu, { nome: v.nome, telefone: v.telefone, cargo: v.cargo, setor: v.setor });
      toast("Dados salvos.");
      montarCasca(); rotear();
    });
    document.getElementById("trocar-celular").addEventListener("click", async () => {
      if (!(await confirmar("Trocar de celular? Sua verificação atual será apagada e você sai do portal. Ao entrar de novo, com a senha, configure o aplicativo no celular novo.", "Trocar de celular"))) return;
      if (!(await confirmarCodigo("Para trocar de celular, confirme com o código do aparelho atual."))) return;
      const { data } = await sb.auth.mfa.listFactors();
      for (const f of data?.all || []) {
        const { error } = await sb.auth.mfa.unenroll({ factorId: f.id });
        if (error) return toast(traduzErro(error), "erro");
      }
      await sb.auth.signOut();
      location.replace("entrar.html");
    });
    botaoVerSenha(document.getElementById("form-senha"));
    mostrarRegrasSenha(document.querySelector("#form-senha [name=s1]"));
    document.getElementById("form-senha").addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = valoresForm(e.target);
      const falta = faltaNaSenha(v.s1 || "");
      if (falta) return toast(falta, "erro");
      if (v.s1 !== v.s2) return toast("As duas senhas não são iguais.", "erro");
      if (!(await confirmarCodigo("Para trocar a senha, confirme com o código do celular."))) return;
      const { error } = await sb.auth.updateUser({ password: v.s1 });
      if (error) return toast(traduzErro(error), "erro");
      e.target.reset();
      toast("Senha alterada.");
    });
  };

  const semAcesso = () => {
    conteudo().innerHTML = `<div class="painel vidro vazio"><strong>Área sem acesso.</strong>Seu perfil não tem permissão para esta página.<br><br><a class="btn btn-vidro" href="#/inicio">Voltar</a></div>`;
  };

  // ================================================================ ROTEADOR
  const NOMES_ROTA = { inicio: "Visão geral", chamados: "Chamados", chamado: "Chamado", equipamentos: "Equipamentos", empresas: "Empresas", financeiro: "Financeiro", relatorios: "Relatórios", solicitacoes: "Solicitações", solicitacao: "Solicitação", duvidas: "Dúvidas frequentes", fale: "Reclamações e sugestões", indicacoes: "Indicações", usuarios: "Usuários", usuario: "Usuário", auditoria: "Auditoria", perfil: "Meu perfil" };

  // Botão Voltar: volta para a tela anterior do portal; sem tela anterior, vai para a Visão geral.
  let profundidade = 0, voltando = false;
  window.addEventListener("hashchange", () => {
    if (voltando) { profundidade = Math.max(0, profundidade - 1); voltando = false; } else profundidade += 1;
  });
  const voltar = () => {
    if (profundidade > 0) { voltando = true; history.back(); }
    else location.hash = "#/inicio";
  };

  const barraVoltar = (r, id) => {
    const barra = document.getElementById("barra-voltar");
    if (!barra) return;
    const trilha = [['#/inicio', "Portal"]];
    if (r === "chamado") trilha.push(["#/chamados", "Chamados"], [null, "Detalhe"]);
    else if (r === "chamados" && id === "novo") trilha.push(["#/chamados", "Chamados"], [null, "Abrir chamado"]);
    else if (r === "solicitacao") trilha.push(["#/solicitacoes", "Solicitações"], [null, "Detalhe"]);
    else if (r === "solicitacoes" && id === "nova") trilha.push(["#/solicitacoes", "Solicitações"], [null, "Nova solicitação"]);
    else if (r === "usuario") trilha.push(["#/usuarios", "Usuários"], [null, "Ficha do usuário"]);
    else if (r === "equipamentos" && id && ehEquipe()) {
      const nomeLocal = id === "infoprime" ? "Estoque InfoPrime" : id === "todos" ? "Todos" : nomeEmpresa((empresasCache || []).find((e) => e.id === id)) ;
      trilha.push(["#/equipamentos", "Equipamentos"], [null, nomeLocal === "—" ? "Inventário" : nomeLocal]);
    }
    else if (r !== "inicio") trilha.push([null, NOMES_ROTA[r] || ""]);
    else trilha.push([null, "Visão geral"]);
    const botao = r === "inicio"
      ? `<a class="btn btn-vidro" href="../index.html">← Voltar ao site</a>`
      : `<button class="btn btn-vidro" type="button" id="btn-voltar">← Voltar</button>`;
    barra.innerHTML = `${botao}<nav class="trilha" aria-label="Você está em">${trilha.map(([h, t], i) =>
      (i ? '<span class="sep-t" aria-hidden="true">›</span>' : "") + (h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`)).join("")}</nav>`;
    document.getElementById("btn-voltar")?.addEventListener("click", voltar);
  };

  const rotear = () => {
    const [caminho, busca] = (location.hash.replace(/^#\/?/, "") || "inicio").split("?");
    const params = new URLSearchParams(busca || "");
    const [r, id] = caminho.split("/");
    document.querySelectorAll(".janela-fundo").forEach((j) => j.remove());
    document.querySelectorAll(".nav a").forEach((a) => {
      const alvo = r === "chamado" ? "chamados" : r === "usuario" ? "usuarios" : r === "solicitacao" ? "solicitacoes" : r;
      a.classList.toggle("ativo", a.dataset.rota === alvo);
      if (a.dataset.rota === alvo) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    barraVoltar(NOMES_ROTA[r] ? r : "inicio", id);
    window.scrollTo(0, 0);
    const telas = {
      inicio: () => telaInicio(),
      chamados: () => (id === "novo" ? telaNovoChamado(params) : telaChamados(params)),
      chamado: () => telaChamado(id),
      equipamentos: () => (veEquipamentos() ? telaEquipamentos(ehEquipe() ? id : null) : semAcesso()),
      empresas: () => telaEmpresas(),
      financeiro: () => (ehMaster() ? telaFinanceiro(params) : telaFinanceiroCliente()),
      relatorios: () => telaRelatorios(params),
      usuario: () => telaUsuario(id),
      solicitacoes: () => (id === "nova" ? telaNovaSolicitacao(params) : telaSolicitacoes(params)),
      solicitacao: () => telaSolicitacao(id),
      duvidas: () => telaDuvidas(),
      fale: () => telaFale(params),
      indicacoes: () => telaIndicacoes(),
      usuarios: () => telaUsuarios(params),
      auditoria: () => telaAuditoria(),
      perfil: () => telaPerfil(),
    };
    Promise.resolve().then(() => (telas[r] || telas.inicio)()).catch((e) => erroTela(e));
  };

  // ================================================================ INÍCIO
  const telaPendente = () => {
    raiz.innerHTML = `<main class="entrada"><div class="cartao-entrada vidro">
      <img class="logo" src="../assets/logos/logo-infoprime.png" alt="InfoPrime Tecnologia" width="168" height="38">
      <h1>Acesso em configuração</h1>
      <p class="sub">Seu login foi criado, mas a InfoPrime ainda está liberando o seu acesso, ou ele foi bloqueado. Se precisar, fale com a gente: (22) 98808-3414.</p>
      <button class="btn btn-vidro" id="sair" type="button">Sair</button></div></main>`;
    document.getElementById("sair").addEventListener("click", async () => { await sair(); location.replace("entrar.html"); });
  };

  const telaContaBloqueada = (perfil) => {
    const quem = perfil.papel === "subusuario" ? "o gerente da sua empresa ou a InfoPrime" : "a InfoPrime";
    raiz.innerHTML = `<main class="entrada"><div class="cartao-entrada vidro">
      <img class="logo" src="../assets/logos/logo-infoprime.png" alt="InfoPrime Tecnologia" width="168" height="38">
      <h1>Conta bloqueada</h1>
      <p class="sub">Por segurança, seu acesso foi bloqueado após 5 senhas erradas seguidas${perfil.bloqueado_login_em ? ` (${esc(fmtDataHora(perfil.bloqueado_login_em))})` : ""}. Para voltar a entrar, peça para ${esc(quem)} desbloquear. Se não foi você quem errou a senha, avise: pode ter sido alguém tentando entrar na sua conta.</p>
      <p class="sub">InfoPrime: (22) 98808-3414</p>
      <button class="btn btn-vidro" id="sair" type="button">Sair</button></div></main>`;
    document.getElementById("sair").addEventListener("click", async () => { await sair(); location.replace("entrar.html"); });
  };

  // ---------------------------------------------------------------- verificação em duas etapas (v2.4)
  const MSG_PERDEU = "Perdeu ou trocou de celular? Peça ao gerente da sua empresa ou à InfoPrime para zerar a verificação; no próximo login você configura de novo.";
  const sair = () => sb.auth.signOut({ scope: "local" });  // sai só deste aparelho
  const idSessao = async () => (await sb.auth.getSession()).data?.session?.user?.id || "";

  // Navegador confiável: dispensa o código por 1 dia. Quem confere o prazo é o banco;
  // aqui fica só o token, que sem a senha não serve para nada.
  const CONFIAR = "infoprime-confiar-";
  const lerConfianca = (uid) => {
    try {
      const c = JSON.parse(localStorage.getItem(CONFIAR + uid));
      return c && Date.parse(c.expira_em) > Date.now() ? c : null;
    } catch { return null; }
  };
  const confiarNavegador = async () => {
    try {
      const { data, error } = await sb.rpc("confiar_navegador");
      if (!error && data?.token) localStorage.setItem(CONFIAR + await idSessao(), JSON.stringify(data));
    } catch { /* sem armazenamento: só pede o código da próxima vez */ }
  };
  const usarNavegadorConfiavel = async () => {
    const uid = await idSessao(), c = lerConfianca(uid);
    if (!c) return false;
    const { data } = await sb.rpc("usar_navegador_confiavel", { p_token: c.token });
    if (data === true) return true;
    try { localStorage.removeItem(CONFIAR + uid); } catch { /* ok */ }
    return false;
  };
  const verificarCodigo = async (code) => {
    const { data } = await sb.auth.mfa.listFactors();
    const fator = (data?.totp || []).find((f) => f.status === "verified");
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fator?.id, code });
    return error ? traduzErroMfa(error) : null;
  };

  // Ações sensíveis e fim do prazo: pede o código numa janela, sem perder a tela atual.
  const confirmarCodigo = async (motivo) => {
    const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data?.currentLevel === "aal2" || data?.nextLevel !== "aal2") return true;
    return new Promise((pronto) => {
      let ok = false;
      const j = abrirJanela("Código de verificação", `<p class="fraco" style="margin:0 0 14px">${esc(motivo)}</p>
        <form id="form-mfa" novalidate><div id="msg-mfa" hidden></div>${campoCodigo}
          <div class="acoes-form"><button class="btn btn-luz" type="submit" data-texto="Confirmar">Confirmar</button></div></form>`, () => pronto(ok));
      ligarCodigo(verificarCodigo, () => { ok = true; j.fechar(); });
    });
  };
  // Sessão liberada pela confiança: quando o prazo acaba, pede o código de novo.
  const vigiarConfianca = async () => {
    const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    const c = lerConfianca(await idSessao());
    if (!c || data?.currentLevel === "aal2") return;
    const timer = setInterval(async () => {
      if (Date.now() < Date.parse(c.expira_em) - 60000) return;
      clearInterval(timer);
      if (!(await confirmarCodigo("O prazo de 1 dia deste navegador terminou. Digite o código do celular para continuar."))) location.reload();
    }, 15000);
  };
  const traduzErroMfa = (e) => (/invalid totp|invalid.*code|expired/i.test(e?.message || "") ? "Código incorreto ou expirado. Confira se a hora do celular está no automático e tente o código atual." : traduzErro(e));
  const cartaoMfa = (conteudo) => {
    raiz.innerHTML = `<main class="entrada"><div class="cartao-entrada vidro cartao-mfa">
      <a class="logo-link" href="../index.html"><img class="logo" src="../assets/logos/logo-infoprime.png" alt="InfoPrime Tecnologia" width="168" height="38"></a>
      ${conteudo}
      <div class="links-entrada"><button type="button" id="sair-mfa">Sair</button><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></div>
    </div></main>`;
    document.getElementById("sair-mfa").addEventListener("click", async () => { await sair(); location.replace("entrar.html"); });
  };
  const campoCodigo = `<label class="campo">Código de 6 números<input id="codigo-mfa" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="000000" required></label>`;
  const ligarCodigo = (aoEnviar, aoConcluir = () => location.reload()) => {
    const form = document.getElementById("form-mfa"), campo = document.getElementById("codigo-mfa"), msg = document.getElementById("msg-mfa");
    const btn = form.querySelector("button[type=submit]");
    campo.focus();
    campo.addEventListener("input", () => { campo.value = campo.value.replace(/\D/g, "").slice(0, 6); if (campo.value.length === 6) form.requestSubmit(); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!/^\d{6}$/.test(campo.value)) { msg.className = "aviso erro"; msg.textContent = "Digite os 6 números do aplicativo."; msg.hidden = false; return; }
      btn.disabled = true; btn.textContent = "Conferindo…";
      const erro = await aoEnviar(campo.value);
      if (erro) { btn.disabled = false; btn.textContent = btn.dataset.texto; msg.className = "aviso erro"; msg.textContent = erro; msg.hidden = false; campo.value = ""; campo.focus(); return; }
      aoConcluir();
    });
  };

  const telaCodigoMfa = () => {
    cartaoMfa(`<h1>Código de verificação</h1>
      <p class="sub">Abra o aplicativo autenticador no celular (Microsoft ou Google Authenticator) e digite o código da InfoPrime.</p>
      <form id="form-mfa" novalidate><div id="msg-mfa" hidden></div>
        <label class="check confiar"><input type="checkbox" id="confiar"> <span>Confiar neste navegador por 1 dia <small>Não marque em computador compartilhado.</small></span></label>
        ${campoCodigo}
        <button class="btn btn-luz" type="submit" data-texto="Entrar">Entrar</button></form>
      <p class="fraco dica-mfa">${esc(MSG_PERDEU)}</p>`);
    ligarCodigo(async (code) => {
      const erro = await verificarCodigo(code);
      if (!erro && document.getElementById("confiar").checked) await confiarNavegador();
      return erro;
    });
  };

  const telaConfigurarMfa = async () => {
    cartaoMfa(`<h1>Proteja sua conta</h1><p class="sub">Preparando…</p>`);
    try {
      const { data: lista } = await sb.auth.mfa.listFactors();
      for (const f of lista?.all || []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id }).catch(() => {});
    } catch { /* segue */ }
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", issuer: "InfoPrime", friendlyName: `Celular ${new Date().toISOString().slice(0, 16)}` });
    if (error) { cartaoMfa(`<h1>Proteja sua conta</h1><div class="aviso erro">${esc(traduzErro(error))}</div><button class="btn btn-vidro" type="button" data-recarregar>Tentar de novo</button>`); return; }
    cartaoMfa(`<h1>Proteja sua conta</h1>
      <p class="sub">No portal, além da senha, você usa um código do celular que muda a cada 30 segundos. Assim, mesmo que alguém descubra sua senha, não consegue entrar. Configure uma vez só:</p>
      <ol class="passos-mfa">
        <li>Instale no celular o <b>Microsoft Authenticator</b> ou o <b>Google Authenticator</b> (grátis na loja de aplicativos).</li>
        <li>No aplicativo, toque em <b>+</b> e escolha <b>ler QR code</b>.</li>
        <li>Digite abaixo o código de 6 números que aparecer para a InfoPrime.</li>
      </ol>
      <div class="qr-mfa"><img src="${esc(data.totp.qr_code)}" alt="QR code para cadastrar o portal no aplicativo autenticador" width="190" height="190"></div>
      <details class="chave-mfa"><summary>Não consegue ler o QR code?</summary><p>No aplicativo, escolha digitar a chave e use: <code>${esc(data.totp.secret)}</code></p></details>
      <form id="form-mfa" novalidate><div id="msg-mfa" hidden></div>${campoCodigo}
        <button class="btn btn-luz" type="submit" data-texto="Ativar e entrar">Ativar e entrar</button></form>
      <p class="fraco dica-mfa">Guarde bem o celular. ${esc(MSG_PERDEU)}</p>`);
    ligarCodigo(async (code) => {
      const { error: e } = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code });
      return e ? traduzErroMfa(e) : null;
    });
  };

  // true = pode seguir; false = mostrou a tela do código ou da configuração
  const portaoMfa = async () => {
    const { data: ok } = await sb.rpc("mfa_ok");
    if (ok === true) return true;
    const { data, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    if (data?.currentLevel === "aal2") return true;
    if (data?.nextLevel === "aal2") { if (await usarNavegadorConfiavel()) return true; telaCodigoMfa(); } else await telaConfigurarMfa();
    return false;
  };

  const iniciar = async () => {
    try { sb = await criarCliente(); }
    catch (e) {
      raiz.innerHTML = `<main class="entrada"><div class="cartao-entrada vidro"><h1>Portal indisponível</h1><p class="sub">${esc(e.message)}</p><button class="btn btn-vidro" type="button" data-recarregar>Tentar de novo</button></div></main>`;
      return;
    }
    const { data } = await sb.auth.getSession();
    const sessao = data?.session;
    if (!sessao) return location.replace("entrar.html");
    const { data: perfil, error } = await sb.from("profiles")
      .select("*, empresas(id, razao_social, nome_fantasia, permissoes_liberadas, ativa)")
      .eq("id", sessao.user.id).maybeSingle();
    if (error) { raiz.innerHTML = `<div class="entrada"><div class="cartao-entrada vidro"><h1>Erro ao carregar</h1><p class="sub">${esc(traduzErro(error))}</p><button class="btn btn-vidro" data-recarregar>Tentar de novo</button></div></div>`; return; }
    if (perfil?.bloqueado_login) return telaContaBloqueada(perfil);
    if (!perfil || !perfil.ativo || perfil.papel === "pendente") return telaPendente();
    try { if (!(await portaoMfa())) return; }
    catch (e) { raiz.innerHTML = `<div class="entrada"><div class="cartao-entrada vidro"><h1>Erro ao carregar</h1><p class="sub">${esc(traduzErro(e))}</p><button class="btn btn-vidro" data-recarregar>Tentar de novo</button></div></div>`; return; }
    // Depois do código, recarrega o perfil com a empresa (antes do código ela não aparece)
    const { data: completo } = await sb.from("profiles").select("*, empresas(id, razao_social, nome_fantasia, permissoes_liberadas, ativa)").eq("id", sessao.user.id).maybeSingle();
    const perfilOk = completo || perfil;
    if (perfilOk.empresas && perfilOk.empresas.ativa === false) return telaPendente();
    if (["gerente", "subusuario"].includes(perfilOk.papel) && !perfilOk.empresas) return telaPendente();
    eu = perfilOk;
    montarCasca();
    window.addEventListener("hashchange", rotear);
    rotear();
    vigiarConfianca();
    sb.auth.onAuthStateChange((evento) => { if (evento === "SIGNED_OUT") location.replace("entrar.html"); });
  };

  iniciar();
}
