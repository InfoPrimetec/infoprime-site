document.addEventListener("DOMContentLoaded", () => {
    const botaoMenu = document.getElementById("botao-menu");
    const menu = document.getElementById("menu");
    const linksMenu = [...document.querySelectorAll(".menu a")];
    const dropdownsMenu = [...document.querySelectorAll("[data-menu-dropdown]")];
    const botoesDropdown = [...document.querySelectorAll("[data-menu-button]")];
    const paginaAtual = document.body.dataset.page;
    const ano = document.getElementById("ano");
    const cabecalho = document.querySelector(".cabecalho");
    
    if (ano) ano.textContent = new Date().getFullYear();
    
    // Efeito de scroll no cabeçalho
    if (cabecalho) {
        const atualizarCabecalho = () => {
            cabecalho.classList.toggle("scrolled", window.scrollY > 30);
        };
        window.addEventListener("scroll", atualizarCabecalho, { passive: true });
        atualizarCabecalho();
    }
    
    configurarTema();
    configurarFormularioDiagnostico();
    
    // Marcar links ativos
    linksMenu.forEach(link => {
        // Sem data-page no <body> (ex.: 404), nenhum link fica ativo.
        const ativo = Boolean(paginaAtual) && link.dataset.page === paginaAtual;
        link.classList.toggle("ativo", ativo);
        if (ativo) link.setAttribute("aria-current", "page");
    });
    
    botoesDropdown.forEach(botao => {
        const paginasDoGrupo = (botao.dataset.pageGroup || "").split(",");
        botao.classList.toggle("ativo", Boolean(paginaAtual) && paginasDoGrupo.includes(paginaAtual));
    });
    
    // Fechar dropdowns
    const fecharDropdowns = excecao => {
        dropdownsMenu.forEach(dropdown => {
            if (dropdown === excecao) return;
            dropdown.classList.remove("aberto");
            dropdown.querySelector("[data-menu-button]")?.setAttribute("aria-expanded", "false");
        });
    };
    
    botoesDropdown.forEach(botao => {
        botao.addEventListener("click", evento => {
            evento.stopPropagation();
            const dropdown = botao.closest("[data-menu-dropdown]");
            const deveAbrir = !dropdown?.classList.contains("aberto");
            fecharDropdowns(dropdown);
            dropdown?.classList.toggle("aberto", deveAbrir);
            botao.setAttribute("aria-expanded", String(deveAbrir));
        });
    });
    
    const fecharMenu = () => {
        fecharDropdowns();
        menu?.classList.remove("aberto");
        botaoMenu?.classList.remove("aberto");
        botaoMenu?.setAttribute("aria-expanded", "false");
        botaoMenu?.setAttribute("aria-label", "Abrir menu");
        document.body.classList.remove("menu-aberto");
    };
    
    botaoMenu?.addEventListener("click", () => {
        const aberto = menu?.classList.toggle("aberto") ?? false;
        botaoMenu.classList.toggle("aberto", aberto);
        botaoMenu.setAttribute("aria-expanded", String(aberto));
        botaoMenu.setAttribute("aria-label", aberto ? "Fechar menu" : "Abrir menu");
        document.body.classList.toggle("menu-aberto", aberto);
    });
    
    linksMenu.forEach(link => link.addEventListener("click", fecharMenu));
    
    document.addEventListener("click", evento => {
        if (!evento.target.closest("[data-menu-dropdown]")) fecharDropdowns();
    });
    
    document.addEventListener("keydown", evento => evento.key === "Escape" && fecharMenu());
    window.addEventListener("resize", () => window.innerWidth > 960 && fecharMenu());
    
    // Animações de entrada
    const itens = document.querySelectorAll(".animar-entrada");
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entradas => {
            entradas.forEach((entrada, index) => {
                if (entrada.isIntersecting) {
                    setTimeout(() => {
                        entrada.target.classList.add("visivel");
                    }, index * 80);
                    observer.unobserve(entrada.target);
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -45px 0px" });
        itens.forEach(item => observer.observe(item));
    } else {
        itens.forEach(item => item.classList.add("visivel"));
    }
    
    configurarHeroMidia();
    dividirTitulos();
    configurarRevelacoes();
    configurarEtapas();
    configurarParallax();
    configurarPreviaServicos();
    configurarLuzCursor();
    configurarCircuitos();
    configurarVarredura();
    configurarAnimaVisivel();
});

// "Entenda a solução" (páginas de solução): malha de pontos com uma luz
// que a percorre devagar, como uma varredura. Só roda com a seção na tela.
function configurarVarredura() {
    document.querySelectorAll(".solucao-conteudo-v3").forEach(secao => {
        const camada = document.createElement("div");
        camada.className = "h-varredura";
        camada.setAttribute("aria-hidden", "true");
        camada.setAttribute("data-anima", "");
        camada.innerHTML = "<span></span><span></span>";
        secao.classList.add("tem-varredura");
        secao.prepend(camada);
    });
}

// Elementos [data-anima] recebem .rodando só enquanto estão na tela:
// animações em laço (ex.: o radar dos formatos) não gastam nada fora dela.
function configurarAnimaVisivel() {
    const alvos = [...document.querySelectorAll("[data-anima]")];
    if (!alvos.length) return;
    if (!("IntersectionObserver" in window)) {
        alvos.forEach(alvo => alvo.classList.add("rodando"));
        return;
    }
    const observer = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => entrada.target.classList.toggle("rodando", entrada.isIntersecting));
    });
    alvos.forEach(alvo => observer.observe(alvo));
}

// Linhas de circuito ao fundo de áreas vazias: trilhas finas, estáticas,
// com alguns pulsos de luz percorrendo-as devagar (movimento constante → linear).
// O desenho é gerado com uma semente fixa: igual em toda visita, sem imagem extra.
// Os pulsos só rodam com a seção na tela; com movimento reduzido, ficam parados.
function configurarCircuitos() {
    const secoes = [...document.querySelectorAll(".h-processo, .cta-faixa, .h-final")];
    if (!secoes.length) return;

    const NS = "http://www.w3.org/2000/svg";
    const L = 1440, A = 720;

    const sorteio = semente => () => {
        semente = (semente + 0x6D2B79F5) | 0;
        let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const criarTrilha = (rand, y0) => {
        let x = -40, y = y0;
        let d = `M${x} ${y}`;
        const nos = [];
        while (x < L + 40) {
            x += 90 + Math.round(rand() * 5) * 40;
            d += ` H${x}`;
            if (rand() < 0.6) {
                // Desvio a 45°, como trilhas de placa de circuito.
                let dy = (rand() < 0.5 ? -1 : 1) * (40 + Math.round(rand() * 2) * 40);
                if (y + dy < 40 || y + dy > A - 40) dy = -dy;
                x += Math.abs(dy);
                y += dy;
                d += ` L${x} ${y}`;
                if (rand() < 0.5) nos.push([x, y]);
            }
        }
        return { d, nos };
    };

    const elemento = (tag, atributos) => {
        const el = document.createElementNS(NS, tag);
        Object.entries(atributos).forEach(([k, v]) => el.setAttribute(k, v));
        return el;
    };

    secoes.forEach((secao, indiceSecao) => {
        const rand = sorteio(20261211 + indiceSecao * 97);
        const camada = document.createElement("div");
        camada.className = "h-circuito";
        camada.setAttribute("aria-hidden", "true");

        const svg = elemento("svg", { viewBox: `0 0 ${L} ${A}`, preserveAspectRatio: "xMidYMid slice" });
        const total = 9;
        for (let i = 0; i < total; i++) {
            const y0 = Math.round(60 + (i / (total - 1)) * (A - 120) + (rand() - 0.5) * 30);
            const { d, nos } = criarTrilha(rand, y0);
            svg.append(elemento("path", { d, class: "h-circuito__trilha" }));
            nos.forEach(([x, y]) => svg.append(elemento("circle", { cx: x, cy: y, r: 3, class: "h-circuito__no" })));

            // Pulso em cerca de metade das trilhas, com ritmo e início diferentes.
            if (i % 2 === 0 || rand() < 0.25) {
                const pulso = elemento("path", { d, class: "h-circuito__pulso", pathLength: 1000 });
                pulso.style.animationDuration = `${(9 + rand() * 7).toFixed(1)}s`;
                pulso.style.animationDelay = `${(-rand() * 12).toFixed(1)}s`;
                svg.append(pulso);
            }
        }

        camada.append(svg);
        secao.classList.add("tem-circuito");
        secao.prepend(camada);
    });

    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => entrada.target.classList.toggle("rodando", entrada.isIntersecting));
    });
    document.querySelectorAll(".h-circuito").forEach(camada => observer.observe(camada));
}

const movimentoReduzido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ponteiroFino = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// Títulos h2 com [data-reveal] entram palavra por palavra. Cada palavra
// sobe de dentro da própria linha (overflow: clip), com 28ms entre elas.
// Só reorganiza o texto em <span>; a leitura por leitor de tela é a mesma.
function dividirTitulos() {
    document.querySelectorAll("h2[data-reveal]").forEach(titulo => {
        let indice = 0;
        const embrulhar = no => {
            [...no.childNodes].forEach(filho => {
                if (filho.nodeType === Node.ELEMENT_NODE) return embrulhar(filho);
                if (filho.nodeType !== Node.TEXT_NODE || !filho.textContent.trim()) return;
                const fragmento = document.createDocumentFragment();
                filho.textContent.split(/(\s+)/).forEach(parte => {
                    if (!parte) return;
                    if (/^\s+$/.test(parte)) return fragmento.append(parte);
                    const caixa = document.createElement("span");
                    const palavra = document.createElement("span");
                    caixa.className = "pw";
                    palavra.style.setProperty("--i", Math.min(indice++, 14));
                    palavra.textContent = parte;
                    caixa.append(palavra);
                    fragmento.append(caixa);
                });
                filho.replaceWith(fragmento);
            });
        };
        embrulhar(titulo);
        titulo.dataset.reveal = "palavras";
    });
}

// Parallax: camadas com [data-parallax="fator"] andam mais devagar que a
// rolagem. Só transform, só enquanto visíveis, um cálculo por quadro.
// A posição é medida no elemento pai (que não se move), sem realimentação.
function configurarParallax() {
    const camadas = [...document.querySelectorAll("[data-parallax]")];
    if (!camadas.length || !("IntersectionObserver" in window)) return;

    const visiveis = new Set();
    let agendado = false;

    const calcular = () => {
        agendado = false;
        if (movimentoReduzido()) {
            camadas.forEach(camada => { camada.style.transform = ""; });
            return;
        }
        const meio = window.innerHeight / 2;
        visiveis.forEach(camada => {
            const fator = parseFloat(camada.dataset.parallax) || 0.1;
            const caixa = camada.parentElement.getBoundingClientRect();
            const distancia = caixa.top + caixa.height / 2 - meio;
            camada.style.transform = `translate3d(0, ${(-distancia * fator).toFixed(1)}px, 0)`;
        });
    };
    const agendar = () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(calcular);
    };

    const observer = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => {
            if (entrada.isIntersecting) visiveis.add(entrada.target);
            else visiveis.delete(entrada.target);
        });
        agendar();
    }, { rootMargin: "25% 0px" });

    camadas.forEach(camada => observer.observe(camada));
    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar, { passive: true });
}

// Lista de soluções da home: uma prévia da foto acompanha o cursor.
// Segue com atraso suave (interpolação por quadro, como uma mola leve)
// e inclina um pouco conforme a velocidade. Só com mouse.
function configurarPreviaServicos() {
    const lista = document.querySelector(".h-servicos");
    if (!lista || !ponteiroFino() || movimentoReduzido()) return;

    const linhas = [...lista.querySelectorAll(".h-servico[data-img]")];
    if (!linhas.length) return;

    const previa = document.createElement("div");
    previa.className = "h-previa";
    previa.setAttribute("aria-hidden", "true");
    const fotos = linhas.map(linha => {
        const img = document.createElement("img");
        img.src = linha.dataset.img;
        img.alt = "";
        img.decoding = "async";
        img.loading = "lazy";
        previa.append(img);
        return img;
    });
    lista.append(previa);

    let alvoX = 0, alvoY = 0, x = 0, y = 0, giro = 0, rodando = false, dentro = false;

    const quadro = () => {
        const dx = alvoX - x;
        x += dx * 0.16;
        y += (alvoY - y) * 0.16;
        giro += (Math.max(-6, Math.min(6, dx * 0.05)) - giro) * 0.12;
        previa.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${giro.toFixed(2)}deg)`;
        const parado = Math.abs(alvoX - x) < 0.3 && Math.abs(alvoY - y) < 0.3 && Math.abs(giro) < 0.05;
        if (dentro || !parado) requestAnimationFrame(quadro);
        else rodando = false;
    };

    const mover = evento => {
        const caixa = lista.getBoundingClientRect();
        alvoX = evento.clientX - caixa.left + 28;
        alvoY = evento.clientY - caixa.top - previa.offsetHeight * 0.6;
        if (!rodando) {
            rodando = true;
            requestAnimationFrame(quadro);
        }
    };

    linhas.forEach((linha, indice) => {
        linha.addEventListener("pointerenter", evento => {
            if (evento.pointerType !== "mouse") return;
            if (!dentro) {
                // Primeira entrada: nasce já no cursor, sem "voar" de longe.
                mover(evento);
                x = alvoX;
                y = alvoY;
            }
            dentro = true;
            fotos.forEach((foto, i) => foto.classList.toggle("ativo", i === indice));
            previa.classList.add("visivel");
        });
    });

    lista.addEventListener("pointermove", mover);
    lista.addEventListener("pointerleave", () => {
        dentro = false;
        previa.classList.remove("visivel");
    });
}

// Cartões: uma luz suave segue o cursor por dentro do cartão.
// A posição é escrita no próprio cartão (não num pai), só com mouse.
function configurarLuzCursor() {
    if (!ponteiroFino() || movimentoReduzido()) return;
    const seletores = ".h-formatos__grade article, .h-relatorio, .solucao-card-v3, .modelos-grid-v3 article, .valores-v3 article, .contato-opcoes-v3 > *, .painel-entrega-v3";
    document.querySelectorAll(seletores).forEach(cartao => {
        cartao.classList.add("tem-luz");
        const luz = document.createElement("span");
        luz.className = "luz-cursor";
        luz.setAttribute("aria-hidden", "true");
        cartao.prepend(luz);
        cartao.addEventListener("pointermove", evento => {
            const caixa = cartao.getBoundingClientRect();
            luz.style.transform = `translate3d(${evento.clientX - caixa.left}px, ${evento.clientY - caixa.top}px, 0)`;
        });
    });
}

// Revelação ao rolar: [data-reveal] recebe .revelado uma única vez.
// O CSS só esconde os elementos quando <html> tem a classe .js
// (adicionada no <head>), e um fallback lá remove .js se este
// script não rodar — o conteúdo nunca fica invisível.
function configurarRevelacoes() {
    window.__infoprimeReveal = true;
    const itens = [...document.querySelectorAll("[data-reveal]")];
    if (!itens.length) return;

    if (!("IntersectionObserver" in window)) {
        itens.forEach(item => item.classList.add("revelado"));
        return;
    }

    const observer = new IntersectionObserver(entradas => {
        entradas.forEach(entrada => {
            if (!entrada.isIntersecting) return;
            entrada.target.classList.add("revelado");
            observer.unobserve(entrada.target);
        });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0 });

    itens.forEach(item => observer.observe(item));
}

// Hero: troca de imagens com barra de progresso.
// A barra ativa é uma animação CSS linear; quando ela termina,
// avançamos. Pausar = animation-play-state, sem setInterval.
function configurarHeroMidia() {
    const raiz = document.getElementById("hero-midia");
    if (!raiz) return;

    const imagens = [...raiz.querySelectorAll(".h-hero__quadro img")];
    const botoes = [...raiz.querySelectorAll(".h-hero__progresso button")];
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (imagens.length < 2 || imagens.length !== botoes.length) return;

    let atual = 0;
    const mostrar = proximo => {
        const novo = (proximo + imagens.length) % imagens.length;
        const mesmo = novo === atual;
        atual = novo;

        imagens.forEach((img, i) => img.classList.toggle("ativo", i === atual));
        botoes.forEach((botao, i) => {
            const ativo = i === atual;
            // Reiniciar a barra quando o mesmo índice é escolhido de novo.
            if (ativo && mesmo) {
                botao.classList.remove("ativo");
                void botao.offsetWidth;
            }
            botao.classList.toggle("ativo", ativo);
            botao.setAttribute("aria-current", String(ativo));
        });
    };

    // Pausa com mouse por cima ou foco de teclado dentro; retoma ao sair.
    const pausar = () => raiz.classList.add("pausado");
    const retomar = () => {
        const focoTeclado = raiz.querySelector(":focus-visible");
        if (raiz.matches(":hover") || focoTeclado) return;
        raiz.classList.remove("pausado");
    };

    raiz.addEventListener("animationend", evento => {
        if (evento.animationName !== "h-progresso" || reduzir.matches) return;
        if (!evento.target.closest("button")?.classList.contains("ativo")) return;
        mostrar(atual + 1);
    });

    botoes.forEach((botao, i) => botao.addEventListener("click", () => mostrar(i)));

    raiz.addEventListener("pointerenter", evento => evento.pointerType === "mouse" && pausar());
    raiz.addEventListener("pointerleave", () => setTimeout(retomar, 0));
    raiz.addEventListener("focusin", evento => evento.target.matches(":focus-visible") && pausar());
    raiz.addEventListener("focusout", () => setTimeout(retomar, 0));

    let toqueInicial = null;
    raiz.addEventListener("touchstart", evento => {
        toqueInicial = evento.changedTouches[0].clientX;
    }, { passive: true });
    raiz.addEventListener("touchend", evento => {
        if (toqueInicial === null) return;
        const diferenca = toqueInicial - evento.changedTouches[0].clientX;
        if (Math.abs(diferenca) > 45) mostrar(atual + (diferenca > 0 ? 1 : -1));
        toqueInicial = null;
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
        raiz.classList.toggle("pausado", document.hidden);
    });
}

// Como trabalhamos: cada passo "acende" ao cruzar o meio da tela
// e o trilho vertical acompanha. Indica progresso de leitura.
function configurarEtapas() {
    const etapas = [...document.querySelectorAll("[data-etapa]")];
    const preenchimento = document.querySelector(".h-etapas__preenchimento");
    if (!etapas.length) return;

    const atualizarTrilho = () => {
        if (!preenchimento) return;
        const ativas = etapas.filter(etapa => etapa.classList.contains("ativa")).length;
        const proporcao = ativas <= 1 ? 0 : (ativas - 1) / (etapas.length - 1);
        preenchimento.style.transform = `scaleY(${proporcao})`;
    };

    // Leitura por frame (rAF) em vez de IntersectionObserver: saltos
    // longos (links de âncora) nunca deixam um passo "apagado" para trás.
    let agendado = false;
    const calcular = () => {
        agendado = false;
        const limite = window.innerHeight * 0.55;
        etapas.forEach(etapa => {
            etapa.classList.toggle("ativa", etapa.getBoundingClientRect().top < limite);
        });
        atualizarTrilho();
    };
    const agendar = () => {
        if (agendado) return;
        agendado = true;
        requestAnimationFrame(calcular);
    };

    window.addEventListener("scroll", agendar, { passive: true });
    window.addEventListener("resize", agendar, { passive: true });
    calcular();
}

function configurarTema() {
    const botoes = [...document.querySelectorAll("[data-theme-toggle]")];
    if (!botoes.length) return;
    
    const aplicarEstado = tema => {
        const claro = tema === "light";
        botoes.forEach(botao => {
            botao.setAttribute("aria-label", claro ? "Ativar tema escuro" : "Ativar tema claro");
            botao.setAttribute("title", claro ? "Ativar tema escuro" : "Ativar tema claro");
            const icone = botao.querySelector(".tema-icone");
            if (icone) icone.textContent = claro ? "☾" : "☀";
        });
        const corTema = document.querySelector('meta[name="theme-color"]');
        if (corTema) corTema.setAttribute("content", claro ? "#f5f6f8" : "#05080f");
    };
    
    aplicarEstado(document.documentElement.dataset.theme || "dark");
    
    botoes.forEach(botao => botao.addEventListener("click", () => {
        const atual = document.documentElement.dataset.theme || "dark";
        const proximo = atual === "light" ? "dark" : "light";
        document.documentElement.dataset.theme = proximo;
        try { localStorage.setItem("infoprime-theme", proximo); } catch (_) {}
        aplicarEstado(proximo);
    }));
}

function configurarFormularioDiagnostico() {
    const formulario = document.getElementById("form-diagnostico");
    if (!formulario) return;
    
    formulario.addEventListener("submit", evento => {
        evento.preventDefault();
        if (!formulario.reportValidity()) return;
        
        const dados = new FormData(formulario);
        const texto = [
            "Olá! Vim pelo site da InfoPrime e gostaria de solicitar uma avaliação inicial.",
            "",
            `Nome: ${dados.get("nome")}`,
            `Empresa: ${dados.get("empresa")}`,
            `Telefone: ${dados.get("telefone") || "Não informado"}`,
            `Usuários: ${dados.get("usuarios")}`,
            `Computadores: ${dados.get("computadores")}`,
            `Necessidade: ${dados.get("necessidade")}`,
            `Cenário: ${dados.get("descricao")}`
        ].join("\n");
        
        const status = document.getElementById("form-status");
        if (status) status.textContent = "Abrindo o WhatsApp com sua avaliação...";
        
        window.open(`https://wa.me/5522988083414?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
    });
}

