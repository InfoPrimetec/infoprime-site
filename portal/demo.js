/* InfoPrime — Portal do Cliente: MODO DEMONSTRAÇÃO
   Imita o Supabase com dados fictícios guardados só nesta aba do navegador.
   Usado automaticamente enquanto o config.js não estiver preenchido,
   ou ao abrir qualquer página do portal com ?demo no endereço.
   As regras de acesso daqui são uma aproximação visual; a proteção real
   está no banco (supabase/schema.sql). */
(() => {
  const CHAVE = "infoprime-demo-v7";
  const PDF_EXEMPLO = "data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1OTUgODQyXSAvQ29udGVudHMgNCAwIFIgL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvRjEgNSAwIFIgPj4gPj4gPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCAzMDUgPj4Kc3RyZWFtCkJUIC9GMSAxMiBUZiA2MCA3NjAgVGQgMTYgVEwgKFRFUk1PIERFIFJFU1BPTlNBQklMSURBREUgLSBFWEVNUExPIChNT0RPIERFTU9OU1RSQUNBTykpIFRqIFQqICgpIFRqIFQqIChFcXVpcGFtZW50bzogQ29tcHV0YWRvciBkYSByZWNlcGNhbyAoQ0JWLTAwMSkpIFRqIFQqIChFbXByZXNhOiBDbGluaWNhIEJlbSBWaXZlciAoZmljdGljaWEpKSBUaiBUKiAoUmVzcG9uc2F2ZWw6IEx1Y2FzIExpbWEpIFRqIFQqICgpIFRqIFQqIChEb2N1bWVudG8gZmljdGljaW8gZ2VyYWRvIHBhcmEgZGVtb25zdHJhciBvIHBvcnRhbC4pIFRqIFQqIEVUCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgPj4KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDI0MSAwMDAwMCBuIAowMDAwMDAwNTk3IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNjY3CiUlRU9G";
  const agora = Date.now();
  const h = (horas) => new Date(agora - horas * 3600e3).toISOString();
  const hojeSP = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const dia = (n) => { const d = new Date(hojeSP + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const comp = (iso) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  const A = "emp-clinica", B = "emp-contab", C = "emp-padaria";
  const FAQ_INICIAL = [
    { categoria: "Portal", ordem: 10, pergunta: "Qual a diferença entre chamado e solicitação?", resposta: "Chamado é para quando algo parou ou está com problema: computador, impressora, internet, e-mail. Solicitação é para pedir um serviço novo ou fora do contrato: um relatório específico, uma consultoria, um projeto ou um reparo. A solicitação recebe um orçamento antes de começar." },
    { categoria: "Portal", ordem: 20, pergunta: "Quem aprova os orçamentos?", resposta: "Sempre o gerente da empresa. Quem tem permissão pode fazer uma solicitação, mas a InfoPrime só começa o serviço depois que o gerente aprova o orçamento pelo portal. A aprovação fica registrada com nome, data e hora." },
    { categoria: "Portal", ordem: 30, pergunta: "Esqueci minha senha. E agora?", resposta: "Na tela de entrada do portal, clique em “Esqueci minha senha” e informe seu e-mail. Você recebe um link para criar uma senha nova." },
    { categoria: "Portal", ordem: 40, pergunta: "Não vejo alguma opção do menu. Por quê?", resposta: "Cada pessoa vê só o que tem permissão para usar. Quem libera as permissões é o gerente da sua empresa. Se precisar de acesso a algo, peça a ele." },
    { categoria: "Portal", ordem: 50, pergunta: "Quem vê minhas reclamações e sugestões?", resposta: "Só você e a InfoPrime. O gerente da sua empresa e os técnicos não têm acesso ao que você escreve lá." },
    { categoria: "Chamados", ordem: 10, pergunta: "Como acompanho meu chamado?", resposta: "Em “Chamados”, clique no chamado para ver a situação e a conversa com a InfoPrime. Você pode escrever ali para acrescentar informações." },
    { categoria: "Chamados", ordem: 20, pergunta: "O que significa “Aguardando você”?", resposta: "A InfoPrime precisa de uma resposta ou de uma informação sua para continuar. Abra o chamado e responda na conversa: ele volta para atendimento automaticamente." },
    { categoria: "Chamados", ordem: 30, pergunta: "O chamado foi marcado como resolvido. O que eu faço?", resposta: "Confira se está tudo funcionando. Se estiver, clique em “Sim, confirmar solução”. Se não, clique em “Ainda não resolveu” e o chamado é reaberto." },
  ];
  const TODAS = () => ({ chamados_abrir: true, chamados_ver_empresa: true, chamados_responder_colegas: true, chamados_gerir_colegas: true, equipamentos_ver: true, financeiro_ver: true, financeiro_documentos: true, relatorios_ver: true, usuarios_gerir: true, solicitacoes_abrir: true });

  const inicial = () => ({
    seq: 7, seqSol: 4, seqMan: 3,
    empresas: [
      { id: A, razao_social: "Clínica Bem Viver Ltda", nome_fantasia: "Clínica Bem Viver", cnpj: "12.345.678/0001-90", telefone: "(22) 3500-0000", email: "contato@bemviver.exemplo", cidade: "Nova Friburgo", ativa: true, permissoes_liberadas: TODAS(), criado_em: h(900) },
      { id: B, razao_social: "Serra Azul Contabilidade ME", nome_fantasia: "Serra Azul Contabilidade", cnpj: "98.765.432/0001-10", telefone: "(22) 3500-1111", email: "adm@serraazul.exemplo", cidade: "Teresópolis", ativa: true, permissoes_liberadas: { ...TODAS(), equipamentos_ver: false }, criado_em: h(700) },
      { id: C, razao_social: "Padaria Pão da Serra Ltda", nome_fantasia: "Pão da Serra", cnpj: "11.222.333/0001-44", telefone: "", email: "", cidade: "Cordeiro", ativa: false, permissoes_liberadas: TODAS(), criado_em: h(400) },
    ],
    profiles: [
      { id: "u-master", nome: "Rafael", email: "contato@infoprimetec.com.br", telefone: "(22) 98808-3414", cargo: "Técnico responsável", setor: "", papel: "master", empresa_id: null, ativo: true, permissoes: {}, convidado_por: null, convidado_em: null, criado_em: h(2000) },
      { id: "u-ger-a", nome: "Mariana Costa", email: "mariana@bemviver.exemplo", telefone: "(22) 99999-0001", cargo: "Gerente administrativa", setor: "Administração", papel: "gerente", empresa_id: A, ativo: true, permissoes: {}, convidado_por: "u-master", convidado_em: h(900), criado_em: h(900) },
      { id: "u-sub-a", nome: "Lucas Lima", email: "recepcao@bemviver.exemplo", telefone: "", cargo: "Recepcionista", setor: "Recepção", papel: "subusuario", empresa_id: A, ativo: true, permissoes: { chamados_abrir: true, equipamentos_ver: true, solicitacoes_abrir: true }, convidado_por: "u-master", convidado_em: h(72), criado_em: h(72) },
      { id: "u-sub-a3", nome: "Paula Nunes", email: "financeiro@bemviver.exemplo", telefone: "", cargo: "Coordenadora financeira", setor: "Financeiro", papel: "subusuario", empresa_id: A, ativo: true, permissoes: { chamados_abrir: true, financeiro_ver: true, financeiro_documentos: true, relatorios_ver: true }, convidado_por: "u-ger-a", convidado_em: h(20), criado_em: h(20) },
      { id: "u-sub-a2", nome: "Júlia Ramos", email: "julia@bemviver.exemplo", telefone: "", cargo: "Auxiliar", setor: "Recepção", papel: "subusuario", empresa_id: A, ativo: false, permissoes: { chamados_abrir: true }, convidado_por: "u-ger-a", convidado_em: h(600), criado_em: h(600) },
      { id: "u-ger-b", nome: "Carlos Mendes", email: "carlos@serraazul.exemplo", telefone: "", cargo: "Sócio-diretor", setor: "Diretoria", papel: "gerente", empresa_id: B, ativo: true, permissoes: {}, convidado_por: "u-master", convidado_em: h(700), criado_em: h(700) },
      { id: "u-sub-b", nome: "Ana Souza", email: "ana@serraazul.exemplo", telefone: "", cargo: "Assistente contábil", setor: "Contábil", papel: "subusuario", empresa_id: B, ativo: true, falhas_login: 5, ultima_falha_login: h(3), bloqueado_login: true, bloqueado_login_em: h(3), permissoes: { chamados_abrir: true, chamados_ver_empresa: true }, convidado_por: "u-ger-b", convidado_em: h(500), criado_em: h(500) },
      { id: "u-sub-b2", nome: "Bruno Alves", email: "bruno@serraazul.exemplo", telefone: "", cargo: "Estagiário", setor: "Contábil", papel: "subusuario", empresa_id: B, ativo: true, permissoes: { chamados_abrir: true }, convidado_por: "u-ger-b", convidado_em: h(30), criado_em: h(30) },
    ],
    ativos: [
      { id: "at-1", proprietario: "cliente", empresa_id: A, codigo_patrimonial: "CBV-001", categoria: "desktop", descricao: "Computador da recepção", fabricante: "Dell", modelo: "OptiPlex 3080", numero_serie: "7XK2PL3", especificacoes: "Core i5 10ª geração, 8 GB RAM, SSD 256 GB, Windows 11 Pro", setor: "Recepção", responsavel: "Lucas Lima", responsavel_id: "u-sub-a", data_aquisicao: "2022-03-10", garantia_ate: "2025-03-10", estado: "em_uso", observacoes: "" },
      { id: "at-2", proprietario: "cliente", empresa_id: A, codigo_patrimonial: "CBV-002", categoria: "impressora", descricao: "Impressora laser da recepção", fabricante: "HP", modelo: "LaserJet Pro M428fdw", numero_serie: "PHB8L12345", especificacoes: "Multifuncional, rede cabeada", setor: "Recepção", responsavel: "", data_aquisicao: "2021-08-02", garantia_ate: null, estado: "em_uso", observacoes: "" },
      { id: "at-3", proprietario: "cliente", empresa_id: A, codigo_patrimonial: "CBV-003", categoria: "notebook", descricao: "Notebook do consultório 1", fabricante: "Lenovo", modelo: "IdeaPad 3", numero_serie: "PF3ABCDE", especificacoes: "Ryzen 5, 8 GB RAM, SSD 512 GB", setor: "Consultório 1", responsavel: "Dra. Paula", data_aquisicao: "2023-05-20", garantia_ate: "2026-05-20", estado: "em_uso", observacoes: "" },
      { id: "at-4", proprietario: "cliente", empresa_id: A, codigo_patrimonial: "CBV-004", categoria: "roteador", descricao: "Roteador Wi-Fi principal", fabricante: "TP-Link", modelo: "Archer AX23", numero_serie: "", especificacoes: "Wi-Fi 6", setor: "Rack", responsavel: "", data_aquisicao: null, garantia_ate: null, estado: "em_uso", observacoes: "" },
      { id: "at-5", proprietario: "cliente", empresa_id: A, codigo_patrimonial: "CBV-005", categoria: "nobreak", descricao: "Nobreak do rack", fabricante: "SMS", modelo: "Net4+ 1400VA", numero_serie: "", especificacoes: "", setor: "Rack", responsavel: "", data_aquisicao: "2020-01-15", garantia_ate: null, estado: "em_manutencao", observacoes: "Bateria em troca" },
      { id: "at-6", proprietario: "cliente", empresa_id: B, codigo_patrimonial: "SAC-001", categoria: "servidor", descricao: "Servidor de arquivos", fabricante: "Dell", modelo: "PowerEdge T150", numero_serie: "J8K2M33", especificacoes: "Xeon E-2314, 16 GB, 2x 2 TB em espelho", setor: "Sala técnica", responsavel: "", data_aquisicao: "2023-02-01", garantia_ate: "2026-02-01", estado: "em_uso", observacoes: "" },
      { id: "at-7", proprietario: "cliente", empresa_id: B, codigo_patrimonial: "SAC-002", categoria: "desktop", descricao: "Computador do Carlos", fabricante: "Positivo", modelo: "Master D580", numero_serie: "", especificacoes: "Core i3, 4 GB RAM, HD 500 GB", setor: "Diretoria", responsavel: "Carlos Mendes", data_aquisicao: "2018-06-01", garantia_ate: null, estado: "em_uso", observacoes: "Candidato a troca" },
      { id: "at-8", proprietario: "infoprime", empresa_id: B, codigo_patrimonial: "IP-002", categoria: "switch", descricao: "Switch 8 portas (emprestado)", fabricante: "TP-Link", modelo: "TL-SG108", numero_serie: "", especificacoes: "Gigabit", setor: "Sala técnica", responsavel: "", data_aquisicao: null, garantia_ate: null, estado: "em_uso", observacoes: "Comodato até a troca do switch do cliente" },
      { id: "at-9", proprietario: "infoprime", empresa_id: null, codigo_patrimonial: "IP-001", categoria: "notebook", descricao: "Notebook reserva para empréstimo", fabricante: "Dell", modelo: "Inspiron 15", numero_serie: "", especificacoes: "Core i5, 8 GB, SSD 256 GB", setor: "", responsavel: "", data_aquisicao: null, garantia_ate: null, estado: "reserva", observacoes: "" },
    ],
    chamados: [
      { id: "ch-1", protocolo: "IP2026-00007", empresa_id: A, solicitante_id: "u-sub-a", solicitante_nome: "Lucas Lima", titulo: "Impressora da recepção não imprime", descricao: "Desde hoje cedo a impressora aparece como offline. Já desliguei e liguei de novo.", categoria: "impressora", prioridade: "alta", status: "aguardando_cliente", ativo_id: "at-2", tecnico_id: "u-master", criado_em: h(5), atualizado_em: h(1), resolvido_em: null },
      { id: "ch-2", protocolo: "IP2026-00006", empresa_id: A, solicitante_id: "u-ger-a", solicitante_nome: "Mariana Costa", titulo: "Wi-Fi caindo no consultório 2", descricao: "O sinal cai várias vezes por dia, principalmente à tarde.", categoria: "rede", prioridade: "media", status: "em_atendimento", ativo_id: "at-4", tecnico_id: "u-master", criado_em: h(30), atualizado_em: h(6), resolvido_em: null },
      { id: "ch-3", protocolo: "IP2026-00005", empresa_id: A, solicitante_id: "u-sub-a", solicitante_nome: "Lucas Lima", titulo: "Instalar certificado digital no computador da recepção", descricao: "Chegou o novo certificado A1 da clínica.", categoria: "suporte", prioridade: "baixa", status: "resolvido", ativo_id: "at-1", tecnico_id: "u-master", criado_em: h(50), atualizado_em: h(20), resolvido_em: h(20) },
      { id: "ch-4", protocolo: "IP2026-00002", empresa_id: A, solicitante_id: "u-ger-a", solicitante_nome: "Mariana Costa", titulo: "Backup não rodou no fim de semana", descricao: "", categoria: "backup", prioridade: "alta", status: "fechado", ativo_id: null, tecnico_id: "u-master", criado_em: h(300), atualizado_em: h(280), resolvido_em: h(282) },
      { id: "ch-5", protocolo: "IP2026-00004", empresa_id: B, solicitante_id: "u-ger-b", solicitante_nome: "Carlos Mendes", titulo: "Computador muito lento para abrir o sistema contábil", descricao: "Demora uns 5 minutos para abrir o sistema.", categoria: "computador", prioridade: "media", status: "aberto", ativo_id: "at-7", tecnico_id: null, criado_em: h(3), atualizado_em: h(3), resolvido_em: null },
      { id: "ch-7", protocolo: "IP2026-00008", empresa_id: B, solicitante_id: "u-sub-b", solicitante_nome: "Ana Souza", titulo: "Pasta compartilhada sumiu do computador da Ana", descricao: "", categoria: "rede", prioridade: "media", status: "resolvido", ativo_id: null, tecnico_id: "u-master", criado_em: h(4), atualizado_em: h(1.5), resolvido_em: h(1.5) },
      { id: "ch-8", protocolo: "IP2026-00001", empresa_id: B, solicitante_id: "u-ger-b", solicitante_nome: "Carlos Mendes", titulo: "Servidor de arquivos lento", descricao: "", categoria: "rede", prioridade: "alta", status: "fechado", ativo_id: "at-6", tecnico_id: "u-master", criado_em: h(500), atualizado_em: h(480), resolvido_em: h(482) },
      { id: "ch-9", protocolo: "IP2026-00009", empresa_id: A, solicitante_id: "u-ger-a", solicitante_nome: "Mariana Costa", titulo: "Trocar toner da impressora", descricao: "", categoria: "impressora", prioridade: "baixa", status: "fechado", ativo_id: "at-2", tecnico_id: "u-master", criado_em: h(160), atualizado_em: h(150), resolvido_em: h(152) },
      { id: "ch-10", protocolo: "IP2026-00010", empresa_id: A, solicitante_id: "u-sub-a", solicitante_nome: "Lucas Lima", titulo: "E-mail não sincroniza no celular", descricao: "", categoria: "email", prioridade: "media", status: "fechado", ativo_id: null, tecnico_id: "u-master", criado_em: h(240), atualizado_em: h(230), resolvido_em: h(232) },
      { id: "ch-6", protocolo: "IP2026-00003", empresa_id: B, solicitante_id: "u-sub-b", solicitante_nome: "Ana Souza", titulo: "Configurar e-mail da empresa no celular novo", descricao: "", categoria: "email", prioridade: "baixa", status: "aberto", ativo_id: null, tecnico_id: null, criado_em: h(26), atualizado_em: h(26), resolvido_em: null },
    ],
    chamado_mensagens: [
      { id: "m-1", chamado_id: "ch-1", autor_id: "u-master", autor_nome: "Rafael", autor_equipe: true, interna: false, texto: "Bom dia, Lucas! Acessei a impressora pela rede e ela perdeu o endereço IP. Já fixei de novo. Pode tentar imprimir uma página de teste e me dizer se saiu?", criado_em: h(1.2) },
      { id: "m-2", chamado_id: "ch-1", autor_id: "u-master", autor_nome: "Rafael", autor_equipe: true, interna: true, texto: "Roteador está entregando IP por DHCP na faixa da impressora. Reservar o IP no roteador na próxima visita.", criado_em: h(1.1) },
      { id: "m-3", chamado_id: "ch-2", autor_id: "u-master", autor_nome: "Rafael", autor_equipe: true, interna: false, texto: "Fiz a medição do sinal remotamente: o consultório 2 está no limite do alcance. Vou levar um ponto de acesso para testar na quinta à tarde, combinado?", criado_em: h(6) },
      { id: "m-4", chamado_id: "ch-3", autor_id: "u-master", autor_nome: "Rafael", autor_equipe: true, interna: false, texto: "Certificado instalado e testado no site da prefeitura. Se estiver tudo certo aí, é só confirmar a solução.", criado_em: h(20) },
    ],
    // Quem já configurou o código do celular (Lucas ainda não: mostra a tela de configuração)
    mfa: { "u-master": h(900), "u-ger-a": h(800), "u-sub-a3": h(18), "u-ger-b": h(690), "u-sub-b": h(480) },
    acesso: {
      "u-master": { convite_enviado_em: null, confirmado_em: h(2000), ultimo_acesso: h(0.1) },
      "u-ger-a": { convite_enviado_em: h(900), confirmado_em: h(899), ultimo_acesso: h(5) },
      "u-sub-a": { convite_enviado_em: h(72), confirmado_em: h(70), ultimo_acesso: h(1.2) },
      "u-sub-a3": { convite_enviado_em: h(20), confirmado_em: h(19), ultimo_acesso: h(2) },
      "u-sub-b2": { convite_enviado_em: h(30), confirmado_em: null, ultimo_acesso: null },
      "u-sub-a2": { convite_enviado_em: h(600), confirmado_em: h(598), ultimo_acesso: h(260) },
      "u-ger-b": { convite_enviado_em: h(700), confirmado_em: h(699), ultimo_acesso: h(3) },
      "u-sub-b": { convite_enviado_em: h(500), confirmado_em: h(499), ultimo_acesso: h(26) },
    },
    cobranca_anexos: [
      { id: "cd-1", cobranca_id: "cb-a1", empresa_id: A, tipo: "nota_fiscal", descricao: "NF 1042", nome_arquivo: "nf-1042.pdf", caminho: "cobrancas/emp-clinica/cb-a1/nf-1042.pdf", tamanho: 61234, mime: "application/pdf", enviado_por: "u-master", enviado_por_nome: "Rafael", criado_em: h(800) },
      { id: "cd-2", cobranca_id: "cb-a2", empresa_id: A, tipo: "nota_fiscal", descricao: "NF 1067", nome_arquivo: "nf-1067.pdf", caminho: "cobrancas/emp-clinica/cb-a2/nf-1067.pdf", tamanho: 60871, mime: "application/pdf", enviado_por: "u-master", enviado_por_nome: "Rafael", criado_em: h(700) },
      { id: "cd-3", cobranca_id: "cb-a3", empresa_id: A, tipo: "boleto", descricao: "", nome_arquivo: "boleto-dezembro.pdf", caminho: "cobrancas/emp-clinica/cb-a3/boleto-dezembro.pdf", tamanho: 40211, mime: "application/pdf", enviado_por: "u-master", enviado_por_nome: "Rafael", criado_em: h(100) },
    ],
    ativo_anexos: [
      { id: "ax-1", ativo_id: "at-1", empresa_id: A, tipo: "termo_responsabilidade", descricao: "assinado por Lucas Lima", nome_arquivo: "termo-cbv-001.pdf", caminho: "ativos/emp-clinica/at-1/termo-cbv-001.pdf", tamanho: 48211, mime: "application/pdf", enviado_por: "u-master", enviado_por_nome: "Rafael", criado_em: h(200) },
      { id: "ax-2", ativo_id: "at-6", empresa_id: B, tipo: "nota_fiscal", descricao: "", nome_arquivo: "nf-servidor-t150.pdf", caminho: "ativos/emp-contab/at-6/nf-servidor-t150.pdf", tamanho: 182330, mime: "application/pdf", enviado_por: "u-master", enviado_por_nome: "Rafael", criado_em: h(600) },
    ],
    cobrancas: [
      // Clínica Bem Viver: mensalidade R$ 450, em dia
      ...[-88, -58, -28].map((n, i) => ({ id: "cb-a" + i, empresa_id: A, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(n)), valor: 450, vencimento: dia(n), pago_em: dia(n - 1), forma_pagamento: "pix", cancelada: false, observacoes: "" })),
      { id: "cb-a3", empresa_id: A, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(0)), valor: 450, vencimento: dia(0), pago_em: null, forma_pagamento: null, cancelada: false, observacoes: "" },
      { id: "cb-a4", empresa_id: A, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(30)), valor: 450, vencimento: dia(30), pago_em: null, forma_pagamento: null, cancelada: false, observacoes: "" },
      { id: "cb-a5", empresa_id: A, tipo: "avulso", descricao: "Visita técnica: Wi-Fi do consultório 2", competencia: "", valor: 180, vencimento: dia(-12), pago_em: dia(-10), forma_pagamento: "pix", cancelada: false, observacoes: "" },
      // Serra Azul: mensalidade R$ 300, costuma atrasar
      { id: "cb-b0", empresa_id: B, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(-55)), valor: 300, vencimento: dia(-55), pago_em: dia(-49), forma_pagamento: "boleto", cancelada: false, observacoes: "" },
      { id: "cb-b1", empresa_id: B, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(-25)), valor: 300, vencimento: dia(-25), pago_em: dia(-25), forma_pagamento: "boleto", cancelada: false, observacoes: "" },
      { id: "cb-b2", empresa_id: B, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(-5)), valor: 300, vencimento: dia(-5), pago_em: null, forma_pagamento: null, cancelada: false, observacoes: "Cliente pediu para pagar dia 10" },
      { id: "cb-b3", empresa_id: B, tipo: "projeto", descricao: "Troca do switch e organização do rack", competencia: "", valor: 1200, vencimento: dia(9), pago_em: null, forma_pagamento: null, cancelada: false, observacoes: "" },
      { id: "cb-b4", empresa_id: B, tipo: "avulso", descricao: "Recuperação de arquivos do servidor", competencia: "", valor: 250, vencimento: dia(-20), pago_em: dia(-14), forma_pagamento: "transferencia", cancelada: false, observacoes: "" },
      // Pão da Serra (inativa)
      { id: "cb-c0", empresa_id: C, tipo: "mensalidade", descricao: "Mensalidade de suporte", competencia: comp(dia(-40)), valor: 250, vencimento: dia(-40), pago_em: null, forma_pagamento: null, cancelada: true, observacoes: "Contrato encerrado" },
    ].map((c) => ({ criado_em: h(800), ...c })),
    solicitacoes: [
      { id: "sol-1", numero: "SOL2026-00004", empresa_id: A, solicitante_id: "u-sub-a", solicitante_nome: "Lucas Lima", tipo: "projeto", titulo: "Wi-Fi para o segundo andar", descricao: "As salas do segundo andar ficam sem sinal. São 4 consultórios e uma copa, umas 12 pessoas usando ao mesmo tempo.", prazo_desejado: dia(20), status: "orcamento_enviado", orcamento_valor: 2850, orcamento_prazo: "7 dias úteis após a aprovação", orcamento_detalhes: "2 pontos de acesso com gerenciamento central, cabeamento até o rack, configuração de rede separada para visitantes e teste de cobertura sala por sala.", orcamento_validade: dia(12), orcamento_em: h(20), decisao_por: null, decisao_por_nome: null, decisao_em: null, decisao_obs: null, cobranca_id: null, criado_em: h(70), atualizado_em: h(20) },
      { id: "sol-2", numero: "SOL2026-00002", empresa_id: A, solicitante_id: "u-ger-a", solicitante_nome: "Mariana Costa", tipo: "relatorio", titulo: "Inventário completo dos computadores", descricao: "Precisamos de uma lista de todos os computadores com configuração, idade e o que vale a pena trocar este ano.", prazo_desejado: dia(5), status: "em_execucao", orcamento_valor: 600, orcamento_prazo: "5 dias úteis", orcamento_detalhes: "Levantamento presencial e relatório em PDF com recomendações.", orcamento_validade: dia(-10), orcamento_em: h(400), decisao_por: "u-ger-a", decisao_por_nome: "Mariana Costa", decisao_em: h(380), decisao_obs: "Pode começar na segunda.", cobranca_id: null, criado_em: h(450), atualizado_em: h(30) },
      { id: "sol-3", numero: "SOL2026-00003", empresa_id: B, solicitante_id: "u-ger-b", solicitante_nome: "Carlos Mendes", tipo: "consultoria", titulo: "Escolha de um novo sistema de backup", descricao: "Queremos sair do HD externo. Precisamos entender as opções em nuvem e o custo mensal.", prazo_desejado: null, status: "enviada", orcamento_valor: null, orcamento_prazo: null, orcamento_detalhes: null, orcamento_validade: null, orcamento_em: null, decisao_por: null, decisao_por_nome: null, decisao_em: null, decisao_obs: null, cobranca_id: null, criado_em: h(6), atualizado_em: h(6) },
      { id: "sol-4", numero: "SOL2026-00001", empresa_id: A, solicitante_id: "u-ger-a", solicitante_nome: "Mariana Costa", tipo: "reparo", titulo: "Trocar a fonte do computador da sala 3", descricao: "O computador desliga sozinho.", prazo_desejado: null, status: "concluida", orcamento_valor: 320, orcamento_prazo: "2 dias úteis", orcamento_detalhes: "Fonte nova com garantia de 1 ano e mão de obra.", orcamento_validade: dia(-30), orcamento_em: h(900), decisao_por: "u-ger-a", decisao_por_nome: "Mariana Costa", decisao_em: h(890), decisao_obs: null, cobranca_id: null, criado_em: h(920), atualizado_em: h(840) },
    ],
    solicitacao_mensagens: [
      { id: "sm-1", solicitacao_id: "sol-1", autor_id: "u-master", autor_nome: "Rafael", autor_equipe: true, texto: "Lucas, a copa também precisa de cobertura ou só os consultórios?", criado_em: h(50) },
      { id: "sm-2", solicitacao_id: "sol-1", autor_id: "u-sub-a", autor_nome: "Lucas Lima", autor_equipe: false, texto: "A copa também, o pessoal usa no intervalo.", criado_em: h(48) },
    ],
    faq: FAQ_INICIAL.map((f, i) => ({ id: "faq-" + i, ...f, publicada: true, criado_em: h(500), atualizado_em: h(500) })),
    manifestacoes: [
      { id: "man-1", numero: "MAN2026-00001", tipo: "sugestao", empresa_id: A, autor_id: "u-sub-a", autor_nome: "Lucas Lima", assunto: "Aviso quando o chamado for respondido", texto: "Seria bom receber um aviso no celular quando vocês responderem o chamado.", autoriza_publicar: false, status: "respondida", resposta: "Boa ideia, Lucas! Já está na lista de melhorias do portal.", respondido_em: h(100), respondido_por_nome: "Rafael", criado_em: h(130), atualizado_em: h(100) },
      { id: "man-2", numero: "MAN2026-00002", tipo: "elogio", empresa_id: B, autor_id: "u-sub-b", autor_nome: "Ana Souza", assunto: "Atendimento rápido", texto: "(Texto fictício da demonstração.) O problema da pasta compartilhada foi resolvido no mesmo dia.", autoriza_publicar: true, status: "recebida", resposta: null, respondido_em: null, respondido_por_nome: null, criado_em: h(10), atualizado_em: h(10) },
      { id: "man-3", numero: "MAN2026-00003", tipo: "reclamacao", empresa_id: A, autor_id: "u-sub-a3", autor_nome: "Paula Nunes", assunto: "Demora no retorno", texto: "(Texto fictício da demonstração.) Esperei um dia inteiro por uma resposta sobre a impressora.", autoriza_publicar: false, status: "recebida", resposta: null, respondido_em: null, respondido_por_nome: null, criado_em: h(4), atualizado_em: h(4) },
    ],
    indicacoes: [
      { id: "ind-1", empresa_id: A, autor_id: "u-ger-a", autor_nome: "Mariana Costa", empresa_indicada: "Ótica Visão Clara (fictícia)", contato_nome: "Roberto", telefone: "(22) 99999-1234", email: "", cidade: "Nova Friburgo", observacao: "Estão com problema no computador do caixa.", consentimento: true, status: "em_contato", criado_em: h(200), atualizado_em: h(150) },
      { id: "ind-2", empresa_id: B, autor_id: "u-ger-b", autor_nome: "Carlos Mendes", empresa_indicada: "Lima Advogados (fictícia)", contato_nome: "Dra. Fernanda", telefone: "", email: "contato@limaadv.exemplo", cidade: "Teresópolis", observacao: "", consentimento: true, status: "recebida", criado_em: h(30), atualizado_em: h(30) },
    ],
    auditoria: [
      { id: 6, ator_id: "u-master", ator_email: "contato@infoprimetec.com.br", acao: "update", tabela: "chamados", registro_id: "ch-1", dados: { status: { de: "em_atendimento", para: "aguardando_cliente" } }, criado_em: h(1) },
      { id: 5, ator_id: "u-ger-a", ator_email: "mariana@bemviver.exemplo", acao: "update", tabela: "profiles", registro_id: "u-sub-a", dados: { permissoes: { de: { chamados_abrir: true }, para: { chamados_abrir: true, equipamentos_ver: true } } }, criado_em: h(48) },
      { id: 4, ator_id: "u-master", ator_email: "contato@infoprimetec.com.br", acao: "convite", tabela: "profiles", registro_id: "u-sub-a", dados: { email: "recepcao@bemviver.exemplo", nome: "Lucas Lima", papel: "subusuario" }, criado_em: h(72) },
      { id: 3, ator_id: "u-ger-b", ator_email: "carlos@serraazul.exemplo", acao: "update", tabela: "profiles", registro_id: "u-sub-b", dados: { permissoes: { de: { chamados_abrir: true }, para: { chamados_abrir: true, chamados_ver_empresa: true } } }, criado_em: h(120) },
      { id: 2, ator_id: "u-ger-a", ator_email: "mariana@bemviver.exemplo", acao: "update", tabela: "profiles", registro_id: "u-sub-a2", dados: { ativo: { de: true, para: false } }, criado_em: h(240) },
      { id: 8, ator_id: null, ator_email: null, acao: "update", tabela: "profiles", registro_id: "u-sub-b", dados: { bloqueado_login: { de: false, para: true } }, criado_em: h(3) },
      { id: 7, ator_id: "u-ger-a", ator_email: "mariana@bemviver.exemplo", acao: "convite", tabela: "profiles", registro_id: "u-sub-a3", dados: { email: "financeiro@bemviver.exemplo", nome: "Paula Nunes", papel: "subusuario" }, criado_em: h(20) },
      { id: 1, ator_id: "u-master", ator_email: "contato@infoprimetec.com.br", acao: "update", tabela: "profiles", registro_id: "u-ger-a", dados: { papel: { de: "subusuario", para: "gerente" } }, criado_em: h(900) },
    ],
  });

  let db;
  try { db = JSON.parse(sessionStorage.getItem(CHAVE)) || inicial(); } catch { db = inicial(); }
  const salvar = () => { try { sessionStorage.setItem(CHAVE, JSON.stringify(db)); } catch { /* sem armazenamento: segue em memória */ } };

  const PAPEL_USUARIO = { master: "u-master", gerente: "u-ger-a", subusuario: "u-sub-a", financeiro: "u-sub-a3" };
  let papel;
  try { papel = sessionStorage.getItem(CHAVE + "-papel"); } catch { papel = null; }
  window.demoPapelAtual = () => papel || "master";
  // "Ver como" troca de pessoa já com o código conferido (aal2); o login pela tela começa sem (aal1).
  let aal;
  try { aal = sessionStorage.getItem(CHAVE + "-aal") || "aal2"; } catch { aal = "aal2"; }
  const definirAal = (v) => { aal = v; try { sessionStorage.setItem(CHAVE + "-aal", v); } catch { /* ok */ } };
  window.demoTrocarPapel = (p) => { papel = p; definirAal("aal2"); try { sessionStorage.setItem(CHAVE + "-papel", p); } catch { /* ok */ } };

  const eu = () => db.profiles.find((p) => p.id === PAPEL_USUARIO[papel]);
  const empresaDe = (id) => db.empresas.find((e) => e.id === id) || null;
  const uid = () => Math.random().toString(36).slice(2, 10);

  // Permissão efetiva (mesma regra do banco)
  const tem = (u, k) => {
    const emp = empresaDe(u?.empresa_id);
    return !!u && !!emp && emp.ativa && u.ativo && emp.permissoes_liberadas?.[k] === true && (u.papel === "gerente" || (u.papel === "subusuario" && u.permissoes?.[k] === true));
  };
  const gere = (u) => u?.papel === "gerente" || tem(u, "usuarios_gerir");

  // Visibilidade aproximada (o banco real aplica as regras de verdade)
  const visivel = (tabela, r) => {
    const u = eu();
    if (!u) return false;
    const equipe = u.papel === "master" || u.papel === "tecnico";
    if (["manifestacoes", "indicacoes"].includes(tabela)) return u.papel === "master" || (r.autor_id === u.id && ["gerente", "subusuario"].includes(u.papel));
    if (equipe) return tabela !== "cobranca_anexos" || u.papel === "master";
    switch (tabela) {
      case "empresas": return r.id === u.empresa_id;
      case "profiles": return r.id === u.id || r.papel === "master" || r.papel === "tecnico" || (gere(u) && r.empresa_id === u.empresa_id);
      case "ativos": return r.empresa_id === u.empresa_id && tem(u, "equipamentos_ver");
      case "chamados": return r.empresa_id === u.empresa_id && (r.solicitante_id === u.id || tem(u, "chamados_ver_empresa"));
      case "cobrancas": return r.empresa_id === u.empresa_id && tem(u, "financeiro_ver");
      case "cobranca_anexos": return r.empresa_id === u.empresa_id && tem(u, "financeiro_documentos");
      case "ativo_anexos": return r.empresa_id === u.empresa_id && tem(u, "equipamentos_ver");
      case "solicitacoes": return r.empresa_id === u.empresa_id && (r.solicitante_id === u.id || u.papel === "gerente");
      case "solicitacao_mensagens": return visivel("solicitacoes", db.solicitacoes.find((x) => x.id === r.solicitacao_id) || {});
      case "faq": return r.publicada;
      case "chamado_mensagens": return !r.interna && visivel("chamados", db.chamados.find((c) => c.id === r.chamado_id) || {});
      default: return false;
    }
  };

  const enriquecer = (tabela, r) => {
    const o = { ...r };
    if (["chamados", "profiles", "ativos", "cobrancas", "solicitacoes", "manifestacoes", "indicacoes"].includes(tabela)) o.empresas = empresaDe(r.empresa_id);
    if (tabela === "chamados") {
      const a = db.ativos.find((x) => x.id === r.ativo_id);
      o.ativo = a && visivel("ativos", a) ? a : null;
      const t = db.profiles.find((x) => x.id === r.tecnico_id);
      o.tecnico = t ? { nome: t.nome, email: t.email } : null;
    }
    return o;
  };

  const auditar = (acao, tabela, id, dados) => {
    db.auditoria.unshift({ id: Date.now(), ator_id: eu()?.id, ator_email: eu()?.email, acao, tabela, registro_id: id, dados, criado_em: new Date().toISOString() });
  };

  const RLS = { data: null, error: { message: "new row violates row-level security policy" } };
  const erroMsg = (m) => ({ data: null, error: { message: m } });
  const ORC = ["orcamento_valor", "orcamento_prazo", "orcamento_detalhes", "orcamento_validade"];
  // Devolve uma mensagem de erro, ou ajusta "v" e devolve null (mesmas regras do banco).
  const regraSolicitacao = (u, r, v) => {
    const equipe = u.papel === "master" || u.papel === "tecnico";
    const muda = (k) => k in v && JSON.stringify(v[k] ?? null) !== JSON.stringify(r[k] ?? null);
    if (["aprovada", "recusada"].includes(v.status) && muda("status")) {
      if (!(u.papel === "gerente" && r.empresa_id === u.empresa_id)) return "Somente o gerente da empresa pode aprovar ou recusar o orçamento.";
      if (r.status !== "orcamento_enviado") return "Não há orçamento aguardando aprovação.";
      if (v.status === "aprovada" && r.orcamento_validade && r.orcamento_validade < new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())) return "Este orçamento venceu. Peça um orçamento atualizado.";
      if (ORC.some(muda)) return "Ao decidir, só a decisão e a observação podem ser enviadas.";
      Object.assign(v, { decisao_por: u.id, decisao_por_nome: u.nome, decisao_em: new Date().toISOString() });
      return null;
    }
    if (equipe) {
      if (ORC.some(muda)) {
        if (["aprovada", "em_execucao", "concluida"].includes(r.status)) return "O orçamento já foi aprovado. Para mudar valores, cancele e abra uma nova solicitação.";
        Object.assign(v, { status: "orcamento_enviado", orcamento_em: new Date().toISOString(), decisao_por: null, decisao_por_nome: null, decisao_em: null, decisao_obs: null });
        return null;
      }
      if (muda("status") && ["em_execucao", "concluida"].includes(v.status) && !["aprovada", "em_execucao", "concluida"].includes(r.status)) return "Só dá para executar depois que o gerente aprovar o orçamento.";
      if (muda("status") && v.status === "orcamento_enviado") Object.assign(v, { orcamento_em: new Date().toISOString(), decisao_por: null, decisao_por_nome: null, decisao_em: null, decisao_obs: null });
      return null;
    }
    if (Object.keys(v).some((k) => k !== "status" && muda(k))) return "Somente a InfoPrime pode alterar os dados da solicitação.";
    if (muda("status") && !(v.status === "cancelada" && ["enviada", "em_analise", "orcamento_enviado"].includes(r.status))) return "Mudança de situação não permitida.";
    return null;
  };

  // Login da demonstração: senha "demonstracao". Com o e-mail de um usuário da
  // demonstração (ex.: recepcao@bemviver.exemplo), as senhas erradas contam para
  // ele e, na 5ª seguida, a conta é bloqueada (igual ao servidor de verdade).
  const MSG_BLOQ = "Sua conta foi bloqueada após 5 senhas erradas seguidas. Peça ao gerente da sua empresa ou à InfoPrime para desbloquear o acesso.";
  const entrarDemo = ({ email = "", senha = "" }) => {
    const p = db.profiles.find((x) => (x.email || "").toLowerCase() === email.trim().toLowerCase());
    if (p?.bloqueado_login) return { data: { erro: MSG_BLOQ, bloqueado: true }, error: null };
    if (senha !== "demonstracao") {
      if (!p) return { data: { erro: "E-mail ou senha incorretos." }, error: null };
      p.falhas_login = (p.falhas_login || 0) + 1; p.ultima_falha_login = new Date().toISOString();
      if (p.falhas_login >= 5) {
        Object.assign(p, { bloqueado_login: true, bloqueado_login_em: new Date().toISOString() });
        db.auditoria.unshift({ id: Date.now(), ator_id: null, ator_email: null, acao: "update", tabela: "profiles", registro_id: p.id, dados: { bloqueado_login: { de: false, para: true } }, criado_em: new Date().toISOString() });
        salvar();
        return { data: { erro: MSG_BLOQ, bloqueado: true }, error: null };
      }
      salvar();
      return { data: { erro: "E-mail ou senha incorretos.", restantes: 5 - p.falhas_login }, error: null };
    }
    if (p) { p.falhas_login = 0; salvar(); }
    window.demoTrocarPapel(p && ["master", "gerente"].includes(p.papel) ? p.papel : p?.id === "u-sub-a3" ? "financeiro" : p ? "subusuario" : (papel || "master"));
    definirAal("aal1");
    return { data: { access_token: "demo", refresh_token: "demo" }, error: null };
  };

  // QR ilustrativo (não é um QR de verdade)
  const QR_DEMO = (() => {
    let r = "", x = 7;
    for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) {
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      const canto = (a, b) => a < 7 && b < 7;
      const borda = (a, b) => (a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4));
      let on = (x >> 16) % 2 === 0;
      if (canto(i, j)) on = borda(i, j); else if (canto(i, 24 - j)) on = borda(i, 24 - j); else if (canto(24 - i, j)) on = borda(24 - i, j);
      if (on) r += `<rect x="${j}" y="${i}" width="1" height="1"/>`;
    }
    return "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 25" shape-rendering="crispEdges"><g fill="#0b1220">${r}</g></svg>`);
  })();
  const mfaDemo = {
    getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: aal, nextLevel: db.mfa[eu()?.id] ? "aal2" : "aal1" }, error: null }),
    listFactors: async () => {
      const f = db.mfa[eu()?.id] ? [{ id: "fator-" + eu().id, factor_type: "totp", status: "verified" }] : [];
      return { data: { all: f, totp: f }, error: null };
    },
    enroll: async () => ({ data: { id: "novo-" + eu()?.id, type: "totp", totp: { qr_code: QR_DEMO, secret: "JBSWY3DPEHPK3PXP", uri: "" } }, error: null }),
    challengeAndVerify: async ({ code }) => {
      if (!/^\d{6}$/.test(String(code || ""))) return { data: null, error: { message: "Invalid TOTP code entered" } };
      if (!db.mfa[eu().id]) db.mfa[eu().id] = new Date().toISOString();
      definirAal("aal2"); salvar();
      return { data: {}, error: null };
    },
    unenroll: async () => { delete db.mfa[eu()?.id]; salvar(); return { data: {}, error: null }; },
  };

  class Consulta {
    constructor(tabela) { this.t = tabela; this.op = "select"; this.filtros = []; this.ordem = null; this.lim = null; this.unico = null; }
    select(_colunas, opcoes = {}) { if (opcoes.count) { this.contar = true; this.soCabecalho = !!opcoes.head; } return this; }
    insert(v) { this.op = "insert"; this.valor = v; return this; }
    update(v) { this.op = "update"; this.valor = v; return this; }
    delete() { this.op = "delete"; return this; }
    eq(c, v) { this.filtros.push((r) => r[c] === v); return this; }
    neq(c, v) { this.filtros.push((r) => r[c] !== v); return this; }
    gte(c, v) { this.filtros.push((r) => r[c] != null && String(r[c]) >= String(v)); return this; }
    lte(c, v) { this.filtros.push((r) => r[c] != null && String(r[c]) <= String(v)); return this; }
    lt(c, v) { this.filtros.push((r) => r[c] != null && String(r[c]) < String(v)); return this; }
    in(c, l) { this.filtros.push((r) => l.includes(r[c])); return this; }
    is(c, v) { this.filtros.push((r) => (r[c] ?? null) === v); return this; }
    or(expr) {
      const partes = expr.split(",").map((p) => { const [c, , ...resto] = p.split("."); return [c, resto.join(".").replace(/%/g, "").toLowerCase()]; });
      this.filtros.push((r) => partes.some(([c, t]) => String(r[c] ?? "").toLowerCase().includes(t)));
      return this;
    }
    order(c, o = {}) { this.ordem = [c, o.ascending !== false]; return this; }
    limit(n) { this.lim = n; return this; }
    single() { this.unico = "single"; return this; }
    maybeSingle() { this.unico = "maybe"; return this; }
    then(ok, falha) { return Promise.resolve().then(() => this.executar()).then(ok, falha); }

    executar() {
      const tab = db[this.t] || [];
      const u = eu();
      let linhas;
      if (this.op === "insert" && Array.isArray(this.valor)) {
        if (u.papel !== "master") return { data: null, error: { message: "new row violates row-level security policy" } };
        linhas = this.valor.map((v) => ({ id: uid(), criado_em: new Date().toISOString(), pago_em: null, forma_pagamento: null, cancelada: false, ...v }));
        linhas.forEach((n) => { tab.unshift(n); auditar("insert", this.t, n.id, { descricao: n.descricao }); });
        salvar();
      } else if (this.op === "insert") {
        const novo = { id: uid(), criado_em: new Date().toISOString(), ...this.valor };
        if (this.t === "chamados") {
          db.seq += 1;
          Object.assign(novo, { protocolo: `IP2026-${String(db.seq).padStart(5, "0")}`, atualizado_em: novo.criado_em, resolvido_em: null, tecnico_id: novo.tecnico_id || null });
          if (u.papel !== "master") Object.assign(novo, { empresa_id: u.empresa_id, solicitante_id: u.id, status: "aberto", tecnico_id: null });
          else novo.status = "aberto";
          novo.solicitante_nome = db.profiles.find((p) => p.id === (novo.solicitante_id || u.id))?.nome;
          novo.solicitante_id = novo.solicitante_id || u.id;
          auditar("insert", "chamados", novo.id, { titulo: novo.titulo });
        }
        if (this.t === "chamado_mensagens") {
          Object.assign(novo, { autor_id: u.id, autor_nome: u.nome, autor_equipe: u.papel === "master", interna: u.papel === "master" && !!novo.interna });
          const c = db.chamados.find((x) => x.id === novo.chamado_id);
          if (c) { c.atualizado_em = novo.criado_em; if (!novo.autor_equipe && c.status === "aguardando_cliente") c.status = "em_atendimento"; }
        }
        if (this.t === "solicitacoes") {
          if (!(u.papel === "master" || u.papel === "tecnico" || tem(u, "solicitacoes_abrir"))) return RLS;
          db.seqSol += 1;
          Object.assign(novo, { numero: `SOL2026-${String(db.seqSol).padStart(5, "0")}`, status: "enviada", atualizado_em: novo.criado_em,
            orcamento_valor: null, orcamento_prazo: null, orcamento_detalhes: null, orcamento_validade: null, orcamento_em: null,
            decisao_por: null, decisao_por_nome: null, decisao_em: null, decisao_obs: null, cobranca_id: null });
          if (u.papel !== "master" && u.papel !== "tecnico") Object.assign(novo, { empresa_id: u.empresa_id, solicitante_id: u.id });
          novo.solicitante_nome = db.profiles.find((p) => p.id === novo.solicitante_id)?.nome;
          auditar("insert", "solicitacoes", novo.id, { titulo: novo.titulo, tipo: novo.tipo });
        }
        if (this.t === "solicitacao_mensagens") {
          const sol = db.solicitacoes.find((x) => x.id === novo.solicitacao_id);
          if (!sol || !visivel("solicitacoes", sol) || ["concluida", "cancelada"].includes(sol.status)) return RLS;
          Object.assign(novo, { autor_id: u.id, autor_nome: u.nome, autor_equipe: u.papel === "master" || u.papel === "tecnico" });
          sol.atualizado_em = novo.criado_em;
        }
        if (this.t === "faq") {
          if (u.papel !== "master") return RLS;
          Object.assign(novo, { atualizado_em: novo.criado_em, publicada: novo.publicada !== false, ordem: novo.ordem ?? 100 });
        }
        if (this.t === "manifestacoes") {
          if (!["gerente", "subusuario"].includes(u.papel)) return RLS;
          db.seqMan += 1;
          Object.assign(novo, { numero: `MAN2026-${String(db.seqMan).padStart(5, "0")}`, autor_id: u.id, autor_nome: u.nome, empresa_id: u.empresa_id, status: "recebida",
            resposta: null, respondido_em: null, respondido_por_nome: null, autoriza_publicar: novo.tipo === "elogio" && !!novo.autoriza_publicar, atualizado_em: novo.criado_em });
        }
        if (this.t === "indicacoes") {
          if (!["gerente", "subusuario"].includes(u.papel)) return RLS;
          if (!novo.consentimento) return erroMsg("Confirme que a pessoa sabe que vamos entrar em contato.");
          if (!novo.telefone && !novo.email) return erroMsg("Informe um telefone ou e-mail.");
          Object.assign(novo, { autor_id: u.id, autor_nome: u.nome, empresa_id: u.empresa_id, status: "recebida", atualizado_em: novo.criado_em });
        }
        if (this.t === "cobranca_anexos") {
          if (u.papel !== "master") return { data: null, error: { message: "new row violates row-level security policy" } };
          const cb = db.cobrancas.find((x) => x.id === novo.cobranca_id);
          Object.assign(novo, { empresa_id: cb?.empresa_id, enviado_por: u.id, enviado_por_nome: u.nome });
        }
        if (this.t === "ativo_anexos") {
          if (u.papel !== "master") return { data: null, error: { message: "new row violates row-level security policy" } };
          const at = db.ativos.find((x) => x.id === novo.ativo_id);
          Object.assign(novo, { empresa_id: at?.empresa_id || null, enviado_por: u.id, enviado_por_nome: u.nome });
          auditar("insert", "ativo_anexos", novo.id, { nome_arquivo: novo.nome_arquivo, tipo: novo.tipo });
        }
        if (this.t === "ativos" || this.t === "empresas" || this.t === "cobrancas") {
          if (u.papel !== "master") return { data: null, error: { message: "new row violates row-level security policy" } };
          auditar("insert", this.t, novo.id, { descricao: novo.descricao, razao_social: novo.razao_social });
        }
        tab.unshift(novo);
        salvar();
        linhas = [novo];
      } else {
        linhas = tab.filter((r) => visivel(this.t, r)).filter((r) => this.filtros.every((f) => f(r)));
        if (this.op === "delete") {
          if (u.papel !== "master") return { data: null, error: { message: "new row violates row-level security policy" } };
          linhas.forEach((r) => { tab.splice(tab.indexOf(r), 1); auditar("delete", this.t, r.id, { nome_arquivo: r.nome_arquivo, descricao: r.descricao }); });
          salvar();
          return { data: null, error: null };
        }
        if (this.op === "update") {
          if (["faq", "manifestacoes", "indicacoes"].includes(this.t) && u.papel !== "master") return RLS;
          if (this.t === "solicitacoes") {
            for (const r of linhas) { const e = regraSolicitacao(u, r, this.valor); if (e) return erroMsg(e); }
          }
          if (this.t === "manifestacoes" && (this.valor.resposta || "").trim()) {
            linhas.forEach((r) => {
              if (this.valor.resposta !== r.resposta) Object.assign(this.valor, { respondido_em: new Date().toISOString(), respondido_por_nome: u.nome, ...(["recebida", "em_analise"].includes(this.valor.status || r.status) ? { status: "respondida" } : {}) });
            });
          }
          if (["solicitacoes", "manifestacoes", "indicacoes", "faq"].includes(this.t)) this.valor.atualizado_em = new Date().toISOString();
          linhas.forEach((r) => {
            const mudou = {};
            Object.entries(this.valor).forEach(([k, v]) => { if (JSON.stringify(r[k] ?? null) !== JSON.stringify(v ?? null)) mudou[k] = { de: r[k], para: v }; });
            Object.assign(r, this.valor);
            if (this.t === "chamados") {
              r.atualizado_em = new Date().toISOString();
              if (mudou.status && r.status === "resolvido") r.resolvido_em = r.atualizado_em;
            }
            if (this.t === "profiles" && mudou.papel && ["master", "tecnico"].includes(r.papel)) r.empresa_id = null;
            if (this.t === "ativos" && r.responsavel_id) r.responsavel = db.profiles.find((x) => x.id === r.responsavel_id)?.nome || r.responsavel;
            if (Object.keys(mudou).length) auditar("update", this.t, r.id, mudou);
          });
          salvar();
        }
      }
      if (this.ordem) {
        const [c, asc] = this.ordem;
        linhas = [...linhas].sort((a, b) => String(a[c] ?? "").localeCompare(String(b[c] ?? ""), "pt-BR") * (asc ? 1 : -1));
      }
      const total = linhas.length;
      if (this.contar && this.soCabecalho) return { data: null, count: total, error: null };
      if (this.lim) linhas = linhas.slice(0, this.lim);
      linhas = linhas.map((r) => enriquecer(this.t, r));
      if (this.unico) {
        if (!linhas.length) return this.unico === "maybe" ? { data: null, error: null } : { data: null, error: { message: "Registro não encontrado." } };
        return { data: linhas[0], error: null };
      }
      return { data: linhas, error: null };
    }
  }

  // Arquivos enviados na demonstração ficam só na memória desta aba
  const arquivos = new Map();
  const storage = {
    from: () => ({
      upload: async (caminho, arquivo) => {
        if (eu()?.papel !== "master") return { data: null, error: { message: "new row violates row-level security policy" } };
        arquivos.set(caminho, URL.createObjectURL(arquivo));
        return { data: { path: caminho }, error: null };
      },
      createSignedUrl: async (caminho) => {
        const tabela = caminho.startsWith("cobrancas/") ? "cobranca_anexos" : "ativo_anexos";
        const reg = db[tabela].find((x) => x.caminho === caminho);
        if (!reg || !visivel(tabela, reg)) return { data: null, error: { message: "Arquivo não encontrado." } };
        let url = arquivos.get(caminho);
        if (!url && reg.mime === "application/pdf") {
          // O navegador não abre "data:" em aba nova; converte o PDF de exemplo num endereço "blob:".
          url = URL.createObjectURL(await (await fetch(PDF_EXEMPLO)).blob());
          arquivos.set(caminho, url);
        }
        return url ? { data: { signedUrl: url }, error: null } : { data: null, error: { message: "Na demonstração, arquivos enviados só ficam disponíveis até recarregar a página." } };
      },
      remove: async (caminhos) => { caminhos.forEach((c) => arquivos.delete(c)); return { data: [], error: null }; },
    }),
  };

  window.criarClienteDemo = () => ({
    from: (t) => new Consulta(t),
    storage,
    rpc: async (fn, args = {}) => {
      const u = eu();
      if (fn === "mfa_ok") return { data: aal === "aal2", error: null };
      if (fn === "acesso_usuarios") {
        return { data: (args.ids || []).filter((id) => { const p = db.profiles.find((x) => x.id === id); return p && (u.papel === "master" || (gere(u) && p.empresa_id === u.empresa_id)); })
          .map((id) => ({ id, ...(db.acesso[id] || { convite_enviado_em: h(1), confirmado_em: null, ultimo_acesso: null }), mfa_ativo: !!db.mfa[id], mfa_desde: db.mfa[id] || null })), error: null };
      }
      if (fn === "desbloquear_usuario") {
        const p = db.profiles.find((x) => x.id === args.alvo);
        if (!p) return { data: null, error: { message: "Usuário não encontrado." } };
        if (!(u.papel === "master" || (u.papel === "gerente" && p.papel === "subusuario" && p.empresa_id === u.empresa_id))) return { data: null, error: { message: "Somente o gerente da empresa ou a InfoPrime podem desbloquear este acesso." } };
        Object.assign(p, { bloqueado_login: false, falhas_login: 0, bloqueado_login_em: null });
        auditar("update", "profiles", p.id, { bloqueado_login: { de: true, para: false } });
        salvar();
        return { data: null, error: null };
      }
      if (fn === "historico_usuario") {
        const p = db.profiles.find((x) => x.id === args.alvo);
        if (!(u.papel === "master" || (u.papel === "gerente" && p?.empresa_id === u.empresa_id))) return { data: [], error: null };
        return { data: db.auditoria.filter((a) => a.tabela === "profiles" && a.registro_id === args.alvo).sort((x, y) => y.criado_em.localeCompare(x.criado_em)), error: null };
      }
      if (fn === "relatorio_chamados") {
        const equipe = u.papel === "master" || u.papel === "tecnico";
        if (!(equipe || (args.p_empresa && args.p_empresa === u.empresa_id && tem(u, "relatorios_ver")))) return { data: null, error: { message: "Sem permissão para ver relatórios desta empresa." } };
        const cid = equipe ? (args.p_cidade || "").trim().toLowerCase() : "";
        const desde = new Date(args.p_desde + "T00:00:00-03:00").toISOString();
        const empNome = (e) => e?.nome_fantasia || e?.razao_social || "";
        const todos = db.chamados.filter((c) => {
          const e = empresaDe(c.empresa_id);
          return (!args.p_empresa || c.empresa_id === args.p_empresa) && (!cid || (e?.cidade || "").trim().toLowerCase() === cid) && c.criado_em >= desde;
        });
        const base = todos.filter((c) => !args.p_solicitante || c.solicitante_id === args.p_solicitante);
        const agrupar = (lista, f) => [...lista.reduce((m, c) => { const k = f(c); m.set(k, (m.get(k) || 0) + 1); return m; }, new Map())];
        const pessoas = (lista) => [...lista.reduce((m, c) => { if (c.solicitante_id) { const x = m.get(c.solicitante_id) || { id: c.solicitante_id, nome: c.solicitante_nome || "Sem nome", empresa: empNome(empresaDe(c.empresa_id)), total: 0 }; x.total++; m.set(c.solicitante_id, x); } return m; }, new Map()).values()];
        const res = base.filter((c) => c.resolvido_em);
        const eqs = agrupar(base.filter((c) => c.ativo_id), (c) => c.ativo_id).map(([id, n]) => { const a = db.ativos.find((y) => y.id === id); return { descricao: a?.descricao, codigo: a?.codigo_patrimonial, total: n }; });
        return { data: {
          total: base.length,
          em_andamento: base.filter((c) => ["aberto", "em_atendimento", "aguardando_cliente"].includes(c.status)).length,
          resolvidos: base.filter((c) => ["resolvido", "fechado"].includes(c.status)).length,
          cancelados: base.filter((c) => c.status === "cancelado").length,
          tempo_medio_horas: res.length ? Math.round(res.reduce((t, c) => t + (Date.parse(c.resolvido_em) - Date.parse(c.criado_em)), 0) / res.length / 36e5 * 10) / 10 : null,
          por_mes: agrupar(base, (c) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(c.criado_em)).slice(0, 7)).map(([mes, total]) => ({ mes, total })).sort((x, y) => x.mes.localeCompare(y.mes)),
          por_categoria: agrupar(base, (c) => c.categoria).map(([categoria, total]) => ({ categoria, total })).sort((x, y) => y.total - x.total),
          por_prioridade: agrupar(base, (c) => c.prioridade).map(([prioridade, total]) => ({ prioridade, total })).sort((x, y) => y.total - x.total),
          por_solicitante: pessoas(base).sort((x, y) => y.total - x.total || x.nome.localeCompare(y.nome)),
          por_cidade: equipe ? agrupar(base, (c) => (empresaDe(c.empresa_id)?.cidade || "").trim() || "Sem cidade").map(([cidade, total]) => ({ cidade, total })).sort((x, y) => y.total - x.total) : [],
          funcionarios: pessoas(todos).map(({ id, nome, empresa }) => ({ id, nome, empresa })).sort((x, y) => x.nome.localeCompare(y.nome)),
          equipamentos: eqs.sort((x, y) => y.total - x.total).slice(0, 5),
        }, error: null };
      }
      return { data: null, error: { message: "Função desconhecida na demonstração." } };
    },
    auth: {
      getSession: async () => ({ data: { session: papel ? { user: { id: eu()?.id, email: eu()?.email, user_metadata: { nome: eu()?.nome } } } : null } }),
      onAuthStateChange: (cb) => { setTimeout(() => cb(papel ? "SIGNED_IN" : "INITIAL_SESSION", papel ? { user: { id: eu()?.id, user_metadata: { nome: eu()?.nome } } } : null), 0); return { data: { subscription: { unsubscribe() {} } } }; },
      // Na demonstração, a senha é "demonstracao"; qualquer outra simula senha errada (para testar o limite de tentativas).
      signInWithPassword: async ({ password } = {}) => {
        if (password !== "demonstracao") return { data: {}, error: { message: "Invalid login credentials", status: 400 } };
        window.demoTrocarPapel(papel || "master"); return { data: {}, error: null };
      },
      signOut: async () => { papel = null; try { sessionStorage.removeItem(CHAVE + "-papel"); } catch { /* ok */ } return { error: null }; },
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
      updateUser: async () => ({ data: {}, error: null }),
      mfa: mfaDemo,
    },
    functions: {
      invoke: async (nome, { body }) => {
        if (nome === "entrar") return entrarDemo(body || {});
        if (nome === "zerar-2fa") {
          const u = eu(), alvo = db.profiles.find((x) => x.id === body?.usuario_id);
          const pode = alvo && alvo.id !== u.id && (u.papel === "master" || (u.papel === "gerente" && alvo.papel === "subusuario" && alvo.empresa_id === u.empresa_id));
          if (!pode) return { data: { erro: "Você não pode zerar a verificação em duas etapas desta pessoa." }, error: null };
          delete db.mfa[alvo.id];
          db.auditoria.unshift({ id: Date.now(), ator_id: u.id, ator_email: u.email, acao: "zerar_2fa", tabela: "profiles", registro_id: alvo.id, dados: {}, criado_em: new Date().toISOString() });
          salvar();
          return { data: { ok: true }, error: null };
        }
        const u = eu();
        if (!gere(u) && u.papel !== "master") return { data: { erro: "Você não tem permissão para convidar usuários." }, error: null };
        if (db.profiles.some((p) => p.email === body.email)) return { data: { erro: "Este e-mail já tem acesso ao portal." }, error: null };
        const papelNovo = u.papel === "master" ? body.papel || "subusuario" : "subusuario";
        const empNova = u.papel === "master" ? (["master", "tecnico"].includes(papelNovo) ? null : body.empresa_id) : u.empresa_id;
        const lib = empresaDe(empNova)?.permissoes_liberadas || {};
        const perms = {};
        if (papelNovo === "subusuario") Object.entries(body.permissoes || {}).forEach(([k, v]) => {
          if (v === true && lib[k] === true && (u.papel !== "subusuario" || (k !== "usuarios_gerir" && u.permissoes?.[k] === true))) perms[k] = true;
        });
        const novo = {
          id: uid(), nome: body.nome, email: body.email, telefone: "", cargo: body.cargo || "", setor: body.setor || "",
          papel: papelNovo, empresa_id: empNova, ativo: true, permissoes: perms,
          convidado_por: u.id, convidado_em: new Date().toISOString(), criado_em: new Date().toISOString(),
        };
        db.acesso[novo.id] = { convite_enviado_em: novo.convidado_em, confirmado_em: null, ultimo_acesso: null };
        db.profiles.push(novo);
        auditar("convite", "profiles", novo.id, { email: novo.email, nome: novo.nome, papel: novo.papel, permissoes: perms });
        salvar();
        return { data: { ok: true, id: novo.id }, error: null };
      },
    },
  });
})();
