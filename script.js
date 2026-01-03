

/* ===============================
   CARREGAR DADOS
================================ */
let compras = JSON.parse(localStorage.getItem("compras")) || [];
let fornecedores = JSON.parse(localStorage.getItem("fornecedores")) || [];
let clientes = JSON.parse(localStorage.getItem("clientes")) || [];
let descricoesPecas = JSON.parse(localStorage.getItem("descricoesPecas")) || [];
let indiceEdicao = null;

window.onload = function () {
    atualizarTabela();
    atualizarListaDescricoes();
    atualizarListaFornecedores();
    atualizarListaClientes();
};

/* ===============================
  FUNÇÃO EXPORTAR CSV E IMPORTAR CSV
================================ */

function exportarCSV() {
    if (!compras.length) {
        alert("Não há registros para exportar.");
        return;
    }

    const cabecalho = [
        "Data Compra",
        "Data Serviço",
        "Descrição",
        "Peças",
        "Fornecedor",
        "Mão de Obra",
        "Total",
        "Cliente",
        "Entrada",
        "Restante",
        "Saldo"
    ];

    const linhas = compras.map(c => [
        c.data || "",
        c.dataServico || "",
        c.descricao || "",
        c.pecas || 0,
        c.fornecedor || "",
        c.maoObra || 0,
        c.total || 0,
        c.cliente || "",
        c.entrada || 0,
        c.restante || 0,
        c.saldo || 0
    ]);

    let csv = cabecalho.join(";") + "\n";
    linhas.forEach(l => {
        csv += l.join(";") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "compras.csv";
    document.body.appendChild(a);
    a.click();

    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importarCSV(event) {
    const arquivo = event.target.files[0];
    if (!arquivo) return;

    const leitor = new FileReader();

    leitor.onload = function (e) {
        const linhas = e.target.result.split("\n");
        linhas.shift(); // remove cabeçalho

        linhas.forEach(linha => {
            if (!linha.trim()) return;

            const dados = linha.split(";");

            const registro = {
                data: dados[0] || "",
                dataServico: dados[1] || "",
                descricao: dados[2] || "",
                pecas: Number(dados[3]) || 0,
                fornecedor: dados[4] || "",
                maoObra: Number(dados[5]) || 0,
                total: Number(dados[6]) || 0,
                cliente: dados[7] || "",
                entrada: Number(dados[8]) || 0,
                restante: Number(dados[9]) || 0,
                saldo: Number(dados[10]) || 0
            };

            compras.push(registro);
        });

        localStorage.setItem("compras", JSON.stringify(compras));
        atualizarTabela();
        alert("Importação concluída com sucesso!");
        event.target.value = "";
    };

    leitor.readAsText(arquivo, "UTF-8");
}


/* ===============================
    LISTA FORNECEDORES E CLIENTES
================================ */
function atualizarListaFornecedores() {
    const datalist = document.getElementById("listaFornecedores");
    if (!datalist) {
        console.error("Datalist listaFornecedores não encontrado");
        return;
    }

    datalist.innerHTML = "";

    fornecedores.forEach(f => {
        if (f) {
            const option = document.createElement("option");
            option.value = f;
            datalist.appendChild(option);
        }
    });
}


function atualizarListaClientes() {
    const datalist = document.getElementById("listaClientes");
    datalist.innerHTML = "";

    clientes.forEach(c => {
        const option = document.createElement("option");
        option.value = c;
        datalist.appendChild(option);
    });
}



/* ===============================
   PESQUISAR
================================ */

function pesquisar() {
    const termo = document.getElementById("pesquisa").value.toLowerCase().trim();
    const tbody = document.getElementById("tabelaCompras");
    tbody.innerHTML = "";

    if (!termo) {
        atualizarTabela();
        return;
    }

    compras
        .map((c, i) => ({ ...c, i }))
        .filter(c =>
            (c.descricao && c.descricao.toLowerCase().includes(termo)) ||
            (c.cliente && c.cliente.toLowerCase().includes(termo)) ||
            (c.fornecedor && c.fornecedor.toLowerCase().includes(termo))
        )
        .sort((a, b) => new Date(b.data) - new Date(a.data))
        .forEach(c => {

            const status = !c.cliente
                ? "EM ESTOQUE"
                : c.restante > 0 ? "EM DÉBITO" : "QUITADO";

            tbody.innerHTML += `
            <tr>
                <td>${formatarData(c.data)}</td>
                <td>${c.descricao}</td>
                <td>${formatarData(c.dataServico)}</td>
                <td>${c.cliente || "-"}</td>
                <td>R$ ${c.total.toFixed(2)}</td>
                <td>R$ ${c.entrada.toFixed(2)}</td>
                <td>R$ ${c.restante.toFixed(2)}</td>
                <td>R$ ${c.saldo.toFixed(2)}</td>
                <td>${status}</td>
                <td>
                    <button onclick="editarRegistro(${c.i})">Editar</button>
                    <button onclick="excluirRegistro(${c.i})">Excluir</button>
                </td>
            </tr>`;
        });
}

/* ===============================
   SALVAR DADOS
================================ */
function salvarDados() {
    localStorage.setItem("compras", JSON.stringify(compras));
    localStorage.setItem("descricoesPecas", JSON.stringify(descricoesPecas));
}

/* ===============================
   FORMATAR DATA
================================ */
function formatarData(data) {
    if (!data) return "-";
    const [ano, mes, dia] = data.split("-");
    return `${dia}/${mes}/${ano}`;
}

/* ===============================
   FORMULÁRIO
================================ */
document.getElementById("formCompra").addEventListener("submit", function (e) {
    e.preventDefault();


    const dataISO = document.getElementById("data").value;
    const dataServicoISO = document.getElementById("dataServico").value;
    const descricao = document.getElementById("descricao").value.trim();
    const pecas = Number(document.getElementById("pecas").value) || 0;
    const fornecedor = document.getElementById("fornecedor").value.trim();
    const maoObra = Number(document.getElementById("maoObra").value) || 0;
    const cliente = document.getElementById("cliente").value.trim(); // vazio = estoque
    const entrada = Number(document.getElementById("entrada").value) || 0;

    const total = pecas + maoObra;
    const restante = cliente ? total - entrada : 0;
    const saldo = cliente ? entrada - pecas : 0;

    /* ===============================
       SALVAR DESCRIÇÃO
    ================================ */
    if (descricao && !descricoesPecas.includes(descricao)) {
        descricoesPecas.push(descricao);
        localStorage.setItem("descricoesPecas", JSON.stringify(descricoesPecas));
        atualizarListaDescricoes();
    }

    /* ===============================
       SALVAR FORNECEDOR
    ================================ */
    if (fornecedor && !fornecedores.includes(fornecedor)) {
        fornecedores.push(fornecedor);
        localStorage.setItem("fornecedores", JSON.stringify(fornecedores));
        atualizarListaFornecedores();
    }

    /* ===============================
       SALVAR CLIENTE
    ================================ */
    if (cliente && !clientes.includes(cliente)) {
        clientes.push(cliente);
        localStorage.setItem("clientes", JSON.stringify(clientes));
        atualizarListaClientes();
    }

    /* ===============================
       OBJETO DO REGISTRO
    ================================ */
    const registro = {
        data: dataISO,
        dataServico: dataServicoISO,
        descricao,
        pecas,
        fornecedor,
        maoObra,
        total,
        cliente,
        entrada,
        restante,
        saldo
    };

    /* ===============================
       INSERIR / EDITAR
    ================================ */
    if (indiceEdicao === null) {
        compras.push(registro);
    } else {
        compras[indiceEdicao] = registro;
        indiceEdicao = null;
    }

    /* ===============================
       SALVAR + ATUALIZAR
    ================================ */
    localStorage.setItem("compras", JSON.stringify(compras));
    atualizarTabela();
    this.reset();
});


/* ===============================
   LISTA DESCRIÇÕES
================================ */
function atualizarListaDescricoes() {
    const lista = document.getElementById("listaDescricoes");
    lista.innerHTML = "";
    descricoesPecas.forEach(d => {
        const op = document.createElement("option");
        op.value = d;
        lista.appendChild(op);
    });
}

/* ===============================
   TABELA
================================ */


function atualizarTabela() {
    const tbody = document.getElementById("tabelaCompras");
    tbody.innerHTML = "";

    compras
        .map((c, i) => ({ ...c, i }))
        .sort((a, b) => new Date(b.data) - new Date(a.data))
        .forEach(c => {

            let status = "";
            let classe = "";

            if (!c.cliente) {
                status = "EM ESTOQUE";
                classe = "estoque";
            } else if (c.restante > 0) {
                status = "EM DÉBITO";
                classe = "debito";
            } else {
                status = "QUITADO";
                classe = "quitado";
            }

            tbody.innerHTML += `
            <tr>
                <td>${formatarData(c.data)}</td>
                <td>${c.descricao}</td>
                <td>${c.dataServico ? formatarData(c.dataServico) : "-"}</td>
                <td>${c.cliente || "-"}</td>
                <td>R$ ${c.total.toFixed(2)}</td>
                <td>R$ ${c.entrada.toFixed(2)}</td>
                <td>R$ ${c.restante.toFixed(2)}</td>
                <td>R$ ${c.saldo.toFixed(2)}</td>
                <td>
                    <span class="${classe}">${status}</span>
                </td>
                <td>
                    <button onclick="editarRegistro(${c.i})">Editar</button>
                    <button onclick="excluirRegistro(${c.i})">Excluir</button>
                </td>
            </tr>`;
        });
}


/* ===============================
   EDITAR / EXCLUIR
================================ */
function editarRegistro(i) {
    const c = compras[i];
    indiceEdicao = i;

    ["data","descricao","dataServico","pecas","fornecedor","maoObra","cliente","entrada"]
        .forEach(id => document.getElementById(id).value = c[id] || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function excluirRegistro(i) {
    if (confirm("Excluir registro?")) {
        compras.splice(i, 1);
        salvarDados();
        atualizarTabela();
    }
}

/* ===============================
   RELATÓRIOS
================================ */

function relatorioAnualPecas() {
    const ano = document.getElementById("anoRelatorio").value;
    if (!ano) {
        alert("Selecione o ano");
        return;
    }

    let soma = 0;
    let texto = `RELATÓRIO ANUAL DE PEÇAS COMPRADAS - ${ano}\n\n`;

    compras
        .filter(c => new Date(c.data).getFullYear() == ano)
        .sort((a, b) => new Date(a.data) - new Date(b.data)) // crescente
        .forEach(c => {
            const valor = Number(c.pecas || 0);

            texto +=
`Data: ${formatarData(c.data)}
Peça: ${c.descricao}
Fornecedor: ${c.fornecedor || "-"}
Valor da Peça: R$ ${valor.toFixed(2)}
--------------------------------
`;
            soma += valor;
        });

    texto += `\nTOTAL ANUAL DE PEÇAS: R$ ${soma.toFixed(2)}`;
    document.getElementById("relatorio").textContent = texto;
}

function relatorioAnualServicos() {
    const ano = Number(document.getElementById("anoRelatorio").value);
    const relatorio = document.getElementById("relatorio");

    if (!ano) {
        relatorio.textContent = "Informe um ano válido.";
        return;
    }

    let totalPecas = 0;
    let totalMaoObra = 0;
    let totalGeral = 0;

    const registros = compras.filter(c => {
        const data = new Date(c.data);
        return (
            c.cliente && 
            data.getFullYear() === ano
        );
    }).sort((a, b) => new Date(a.data) - new Date(b.data)); // ordem crescente

    if (registros.length === 0) {
        relatorio.textContent = `Nenhum serviço encontrado em ${ano}.`;
        return;
    }

    let texto = `RELATÓRIO ANUAL — SERVIÇOS (${ano})\n`;
    texto += "---------------------------------------\n";

    registros.forEach(c => {
        totalPecas += c.pecas;
        totalMaoObra += c.maoObra;
        totalGeral += (c.pecas + c.maoObra);

        texto += `
Data: ${formatarData(c.data)}
Cliente: ${c.cliente}
Descrição: ${c.descricao}
Peças: R$ ${c.pecas.toFixed(2)}
Mão de Obra: R$ ${c.maoObra.toFixed(2)}
Total Serviço: R$ ${(c.pecas + c.maoObra).toFixed(2)}
---------------------------------------
`;
    });

    texto += `
RESUMO ANUAL
Total Peças: R$ ${totalPecas.toFixed(2)}
Total Mão de Obra: R$ ${totalMaoObra.toFixed(2)}
TOTAL GERAL: R$ ${totalGeral.toFixed(2)}
`;

    relatorio.textContent = texto;
}

function dataDentroDoPeriodo(data, ano, mes, semana) {
    const dia = data.getDate();
    const ultimoDiaMes = new Date(ano, mes, 0).getDate();

    if (!semana) return true;

    if (semana == 1) return dia >= 1 && dia <= 7;
    if (semana == 2) return dia >= 8 && dia <= 14;
    if (semana == 3) return dia >= 15 && dia <= 21;
    if (semana == 4) return dia >= 22 && dia <= ultimoDiaMes;

    return false;
}

function relatorioMensal() {
    const mesInput = document.getElementById("mesRelatorio").value;
    if (!mesInput) {
        alert("Selecione o mês do relatório.");
        return;
    }

    const [ano, mes] = mesInput.split("-");
    let soma = 0;

    let texto = `RELATÓRIO MENSAL (${mes}/${ano})\n\n`;

    compras
        .filter(c => {
            const data = new Date(c.data);
            return data.getMonth() + 1 == mes && data.getFullYear() == ano;
        })
        .sort((a, b) => new Date(a.data) - new Date(b.data)) // ✅ CRESCENTE
        .forEach(c => {
            const valor = Number(c.pecas || 0);

            texto +=
`Data: ${formatarData(c.data)}
Peça: ${c.descricao}
Fornecedor: ${c.fornecedor || "-"}
Valor da Peça: R$ ${valor.toFixed(2)}
--------------------------------
`;
            soma += valor;
        });

    texto += `\nTOTAL DAS PEÇAS: R$ ${soma.toFixed(2)}`;
    document.getElementById("relatorio").textContent = texto;
}

function relatorioSemanal() {
    const mesInput = document.getElementById("mesRelatorio").value;
    const semana = Number(document.getElementById("semanaRelatorio").value);

    if (!mesInput || !semana) {
        alert("Selecione o mês e a semana.");
        return;
    }

    const [ano, mes] = mesInput.split("-");
    const ultimoDiaMes = new Date(ano, mes, 0).getDate();

    // Define intervalo correto da semana
    let inicio = 1;
    let fim = 7;

    if (semana === 1) {
        inicio = 1;
        fim = 7;
    } else if (semana === 2) {
        inicio = 8;
        fim = 14;
    } else if (semana === 3) {
        inicio = 15;
        fim = 21;
    } else if (semana === 4) {
        inicio = 22;
        fim = ultimoDiaMes;
    }

    let soma = 0;
    let texto = `RELATÓRIO SEMANAL (${inicio} a ${fim}/${mes}/${ano})\n\n`;

    compras.forEach(c => {
        const data = new Date(c.data);
        const dia = data.getDate();

        if (
            data.getFullYear() == ano &&
            (data.getMonth() + 1) == mes &&
            dia >= inicio &&
            dia <= fim
        ) {
            soma += c.pecas;

            texto +=
`Data: ${formatarData(c.data)}
Peça: ${c.descricao}
Fornecedor: ${c.fornecedor}
Valor da Peça: R$ ${c.pecas.toFixed(2)}
--------------------------------\n`;
        }
    });

    texto += `\nTOTAL DAS PEÇAS: R$ ${soma.toFixed(2)}`;
    document.getElementById("relatorio").textContent = texto;
}

function relatorioFornecedor() {
    const mesInput = document.getElementById("mesRelatorio").value;
    if (!mesInput) {
        alert("Selecione o mês.");
        return;
    }

    const [ano, mes] = mesInput.split("-");
    let fornecedores = {};

    // Agrupa por fornecedor dentro do mês
    compras.forEach(c => {
        const data = new Date(c.data);

        if (
            data.getFullYear() == ano &&
            (data.getMonth() + 1) == mes
        ) {
            const fornecedor = c.fornecedor || "Não informado";

            if (!fornecedores[fornecedor]) {
                fornecedores[fornecedor] = {
                    total: 0,
                    itens: []
                };
            }

            fornecedores[fornecedor].total += c.pecas;
            fornecedores[fornecedor].itens.push(c);
        }
    });

    let texto = `RELATÓRIO POR FORNECEDOR (${mes}/${ano})\n\n`;

    // Monta o relatório
    Object.keys(fornecedores).forEach(f => {
        texto += `FORNECEDOR: ${f}\n`;

        fornecedores[f].itens.forEach(c => {
            texto +=
`  Data: ${formatarData(c.data)}
  Peça: ${c.descricao}
  Valor da Peça: R$ ${c.pecas.toFixed(2)}
`;
        });

        texto += `  TOTAL DO FORNECEDOR: R$ ${fornecedores[f].total.toFixed(2)}\n`;
        texto += "--------------------------------------\n";
    });

    if (Object.keys(fornecedores).length === 0) {
        texto += "Nenhum registro encontrado para este mês.";
    }

    document.getElementById("relatorio").textContent = texto;
}

function relatorioEstoque() {
    let soma = 0;
    let texto = "RELATÓRIO DE PEÇAS EM ESTOQUE\n\n";

    compras
        .filter(c => !c.cliente) // apenas estoque
        .sort((a, b) => new Date(a.data) - new Date(b.data)) // ✅ CRESCENTE
        .forEach(c => {
            const valor = Number(c.pecas || 0);

            texto +=
`Data: ${formatarData(c.data)}
Peça: ${c.descricao}
Fornecedor: ${c.fornecedor || "-"}
Valor da Peça: R$ ${valor.toFixed(2)}
--------------------------------
`;
            soma += valor;
        });

    texto += `\nTOTAL EM ESTOQUE: R$ ${soma.toFixed(2)}`;
    document.getElementById("relatorio").textContent = texto;
}

function relatorioDebitos() {
    let soma = 0;
    let texto = "CLIENTES EM DÉBITO\n\n";

    compras.forEach(c => {
        if (c.restante > 0) {
            soma += c.restante;
            texto +=
`Cliente: ${c.cliente}
Peça: ${c.descricao}
Débito: R$ ${c.restante.toFixed(2)}
----------------------------\n`;
        }
    });

    texto += `\nTOTAL EM DÉBITO: R$ ${soma.toFixed(2)}`;
    document.getElementById("relatorio").textContent = texto;
}

function relatorioFinanceiroMensal() {
    const mesInput = document.getElementById("mesRelatorio").value;
    if (!mesInput) {
        alert("Selecione o mês.");
        return;
    }

    const [ano, mes] = mesInput.split("-");
    let entradas = 0;
    let saidas = 0;

    let texto = `RELATÓRIO FINANCEIRO (${mes}/${ano})\n\n`;

    compras
        .filter(c => {
            const data = new Date(c.data);
            return data.getMonth() + 1 == mes && data.getFullYear() == ano;
        })
        .sort((a, b) => new Date(a.data) - new Date(b.data)) // ✅ CRESCENTE
        .forEach(c => {
            entradas += Number(c.entrada || 0);
            saidas += Number(c.pecas || 0);

            texto +=
`Data: ${formatarData(c.data)}
Peça: ${c.descricao}
Entrada: R$ ${(c.entrada || 0).toFixed(2)}
Saída (Peça): R$ ${(c.pecas || 0).toFixed(2)}
--------------------------------
`;
        });

    texto += `
TOTAL DE ENTRADAS: R$ ${entradas.toFixed(2)}
TOTAL DE SAÍDAS: R$ ${saidas.toFixed(2)}
SALDO: R$ ${(entradas - saidas).toFixed(2)}
`;

    document.getElementById("relatorio").textContent = texto;
}

