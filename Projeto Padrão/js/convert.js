
/* ========================================
   ELEMENTOS HTML
======================================== */

const conversor_btn = document.getElementById("converter-btn");
const resultado = document.getElementById("resultado");
const valor_total = document.getElementById("total--valor");

const adicionar = document.getElementById("add");
const quantidade = document.getElementById("quantidade");

const qtdArla = document.getElementById("arlas");
const resArla = document.getElementById("arla");

const alvo = document.getElementById("para");
const alvo1 = document.getElementById("ads");
const valor = document.getElementById("valor");


/* ========================================
   VARIÁVEIS
======================================== */

let totalAbastecidos = 0;
let totalArla = 0;
let totalProdutos = 0;
let totalGeral = 0;

let abastecimentoInformado = false;
let produtosAdicionados = [];

const PRECO_ARLA = 3.20;


/* ========================================
   FORMATAÇÃO
======================================== */

function formatarValor(numero) {
    const semArredondar = Math.trunc(numero * 100) / 100;

    return semArredondar.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatarLitros(numero) {
    const semArredondar = Math.trunc(numero * 1000) / 1000;

    return semArredondar.toLocaleString("pt-BR", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3
    });
}


/* ========================================
   CARREGAR CATÁLOGO
======================================== */

async function carregarCatalogo() {
    adicionar.disabled = true;

    try {
        const resposta = await fetch("../dados/catalogo.json", {
            cache: "no-store"
        });

        if (!resposta.ok) {
            throw new Error("Não foi possível acessar o catálogo.");
        }

        const catalogo = await resposta.json();

        // Preenche a lista de combustíveis.
        alvo.innerHTML = "";

        catalogo.combustiveis.forEach(combustivel => {
            const opcao = document.createElement("option");

            opcao.value = combustivel.id;
            opcao.textContent = combustivel.nome;
            opcao.dataset.preco = combustivel.preco;

            alvo.appendChild(opcao);
        });

        // Preenche a lista de produtos.
        alvo1.innerHTML = "";

        catalogo.produtos.forEach(produto => {
            const opcao = document.createElement("option");

            opcao.value = produto.id;
            opcao.textContent =
                `${produto.nome}: R$ ${formatarValor(produto.preco)}`;

            opcao.dataset.nome = produto.nome;
            opcao.dataset.preco = produto.preco;

            alvo1.appendChild(opcao);
        });

        adicionar.disabled = false;

        // Atualiza os cálculos depois de carregar os preços.
        if (abastecimentoInformado) {
            calcularLitragem();
        }

    } catch (erro) {
        console.error("Erro ao carregar catálogo:", erro);

        alvo.innerHTML =
            '<option value="">Erro ao carregar combustíveis</option>';

        alvo1.innerHTML =
            '<option value="">Erro ao carregar produtos</option>';

        resultado.textContent =
            "Não foi possível carregar os preços. Verifique sua conexão e atualize a página.";

        alert(
            "Não foi possível carregar o catálogo de produtos. " +
            "Verifique se está usando o Live Server e se o arquivo catalogo.json existe."
        );
    }
}


/* ========================================
   TIPO DE ARLA
======================================== */

function obterTipoArla() {
    return document.querySelector(
        'input[name="mArla"]:checked'
    )?.value || "separado";
}


/* ========================================
   CÁLCULO DA LITRAGEM
======================================== */

function calcularLitragem() {
    const itemSelecionado = alvo.selectedOptions[0];
    const preco = Number(itemSelecionado?.dataset.preco);

    if (!Number.isFinite(preco) || preco <= 0) {
        resultado.textContent = "Selecione um combustível válido.";
        return;
    }

    // Produtos influenciam na litragem.
    // Arla nunca entra nesse cálculo.
    const valorParaLitragem = totalAbastecidos + totalProdutos;

    const litros = valorParaLitragem / preco;

    resultado.textContent =
        `Você abasteceu ${formatarLitros(litros)} litros`;
}


/* ========================================
   ATUALIZAÇÃO DO ABASTECIMENTO
======================================== */

function atualizarAbastecimento() {
    const texto = valor.value.trim();

    if (texto === "") {
        totalAbastecidos = 0;
        abastecimentoInformado = false;

        resultado.textContent = "Digite o valor do abastecimento.";

        atualizarTotal();
        return;
    }

    const numero = Number(texto);

    if (!Number.isFinite(numero) || numero < 0) {
        return;
    }

    totalAbastecidos = numero;
    abastecimentoInformado = true;

    calcularLitragem();
    atualizarTotal();
}


// Atualiza enquanto digita.
valor.addEventListener("input", atualizarAbastecimento);


// Atualiza ao trocar o combustível.
alvo.addEventListener("change", () => {
    if (abastecimentoInformado) {
        calcularLitragem();
    }
});


// Mantém o botão Converter funcionando.
if (conversor_btn) {
    conversor_btn.addEventListener("click", atualizarAbastecimento);
}


/* ========================================
   ADICIONAR PRODUTOS
======================================== */

adicionar.addEventListener("click", () => {
    const opcaoSelecionada = alvo1.selectedOptions[0];

    if (!opcaoSelecionada || !opcaoSelecionada.value) {
        alert("Selecione um produto.");
        return;
    }

    // Agora pegamos o nome separado do ID.
    const id = opcaoSelecionada.value;
    const nome = opcaoSelecionada.dataset.nome;
    const preco = Number(opcaoSelecionada.dataset.preco);

    let qtd = Number(quantidade.value);

    if (!Number.isFinite(qtd) || qtd <= 0) {
        qtd = 1;
    }

    if (!Number.isFinite(preco) || preco < 0) {
        alert("Preço do produto inválido.");
        return;
    }

    const subtotal = preco * qtd;

    // Verifica se o produto já existe na lista.
    const produtoExistente = produtosAdicionados.find(
        produto => produto.id === id
    );

    if (produtoExistente) {
        produtoExistente.quantidade += qtd;
        produtoExistente.subtotal += subtotal;
    } else {
        produtosAdicionados.push({
            id: id,
            nome: nome,
            preco: preco,
            quantidade: qtd,
            subtotal: subtotal
        });
    }

    recalcularTotalProdutos();
    atualizarTotal();

    if (abastecimentoInformado) {
        calcularLitragem();
    }

    quantidade.value = "";
});


/* ========================================
   REMOVER PRODUTOS
======================================== */

function removerProduto(index) {
    produtosAdicionados.splice(index, 1);

    recalcularTotalProdutos();
    atualizarTotal();

    if (abastecimentoInformado) {
        calcularLitragem();
    }
}


/* ========================================
   RECALCULAR TOTAL DOS PRODUTOS
======================================== */

function recalcularTotalProdutos() {
    totalProdutos = produtosAdicionados.reduce(
        (total, produto) => total + produto.subtotal,
        0
    );
}


/* ========================================
   ATUALIZAR TOTAIS
======================================== */

function atualizarTotal() {
    const arla = Number(qtdArla.value);

    totalArla = Number.isFinite(arla) && arla > 0
        ? arla * PRECO_ARLA
        : 0;

    const tipoSelecionado = obterTipoArla();

    totalGeral = totalAbastecidos + totalProdutos;

    // Arla só entra no total geral quando estiver como junto.
    if (tipoSelecionado === "junto") {
        totalGeral += totalArla;
    }

    valor_total.textContent =
        `R$ ${formatarValor(totalGeral)}`;

    resArla.textContent =
        `Valor do Arla: R$ ${formatarValor(totalArla)}`;

    atualizarRelatorio();
}


/* ========================================
   RELATÓRIO
======================================== */

function atualizarRelatorio() {
    const lista = document.getElementById("lista-produtos");

    const relatorioAbastecimento =
        document.getElementById("relatorio-abastecimento");

    const relatorioProdutos =
        document.getElementById("relatorio-produtos");

    const relatorioTotal =
        document.getElementById("relatorio-total");

    const relatorioArla =
        document.getElementById("relatorio-arla");

    const tipoSelecionado = obterTipoArla();

    relatorioAbastecimento.textContent =
        `Abastecimento: R$ ${formatarValor(totalAbastecidos)}`;

    relatorioProdutos.textContent =
        `Total dos produtos: R$ ${formatarValor(totalProdutos)}`;

    relatorioArla.textContent =
        `Total gasto em Arla: R$ ${formatarValor(totalArla)}`;

    let totalRelatorio = totalAbastecidos + totalProdutos;

    if (tipoSelecionado === "junto") {
        totalRelatorio += totalArla;
    }

    relatorioTotal.textContent =
        `Total geral: R$ ${formatarValor(totalRelatorio)}`;

    // Limpa a lista antes de recriar os produtos.
    lista.innerHTML = "";

    if (produtosAdicionados.length === 0) {
        lista.textContent = "Nenhum produto adicionado.";
        return;
    }

    produtosAdicionados.forEach((produto, index) => {
        const item = document.createElement("div");

        const informacoes = document.createElement("span");

        informacoes.textContent =
            `${produto.nome} | ${produto.quantidade}x | ` +
            `R$ ${formatarValor(produto.preco)} cada | ` +
            `Subtotal: R$ ${formatarValor(produto.subtotal)}`;

        const remover = document.createElement("button");

        remover.textContent = "Remover";
        remover.type = "button";
        remover.classList.add("btn-remover");

        remover.addEventListener("click", () => {
            removerProduto(index);
        });

        item.appendChild(informacoes);
        item.appendChild(remover);

        lista.appendChild(item);
    });
}


/* ========================================
   ATUALIZAÇÃO AUTOMÁTICA DO ARLA
======================================== */

qtdArla.addEventListener("input", atualizarTotal);

document.querySelectorAll('input[name="mArla"]').forEach(opcao => {
    opcao.addEventListener("change", atualizarTotal);
});


/* ========================================
   INICIALIZAÇÃO
======================================== */

atualizarTotal();
carregarCatalogo();
