// Cotações iniciais em reais
let USD = 5.15;
let EUR = 6.01;
let GBP = 7.02;
let B = 401390.56;

// Elementos do DOM
const form = document.querySelector("form");
const amount = document.getElementById("amount");
const currency = document.getElementById("currency");
const footer = document.querySelector("main footer");
const h1 = document.getElementById("result");
const description = document.getElementById("description");

// ========================================================
// CONFIGURAÇÃO DO GRÁFICO (CHART.JS - TIPO BARRA)
// ========================================================
const ctx = document.getElementById("realTimeChart").getContext("2d");
const realTimeChart = new Chart(ctx, {
    type: 'bar',
    data: {
        labels: ['Dólar (USD)', 'Euro (EUR)', 'Libra (GBP)', 'Bitcoin (BTC / 10k)'],
        datasets: [{
            label: 'Cotação Comercial em R$',
            data: [USD, EUR, GBP, B / 10000], // Divide por 10k para caber na escala visual do gráfico

            backgroundColor: [
                'rgba(54, 162, 235, 0.7)',  // Azul
                'rgba(30, 181, 68, 0.7)',   // Verde
                'rgba(219, 86, 213, 0.7)',  // Roxo
                'rgba(255, 70, 64, 0.7)'    // Vermelho
            ],
            borderColor: [
                'rgba(54, 162, 235, 1)',
                'rgb(8, 89, 35)',
                'rgb(177, 47, 212)',
                'rgb(116, 8, 8)'
            ],
            borderWidth: 1
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
            y: { beginAtZero: true }
        }
    }
});

// ========================================================
// CONEXÃO EM TEMPO REAL VIA WEBSOCKET (BINANCE)
// ========================================================

let cryptoSocket;

function connectBitcoinStream() {
  cryptoSocket = new WebSocket("wss://stream.binance.com:9443/ws/btcusdt@trade");

  cryptoSocket.onmessage = (event) => {
    try {
      const messageData = JSON.parse(event.data);
      const bitcoinPriceUSD = Number.parseFloat(messageData.p);

      B = bitcoinPriceUSD * USD;
      realTimeChart.data.datasets[0].data[3] = B / 10000;
      realTimeChart.update();
      updateConversion();
    } catch (error) {
      console.error("Erro ao processar dados do WebSocket:", error);
    }
  };

  cryptoSocket.onerror = (error) => {
    console.error("Erro na conexão WebSocket:", error);
  };

  cryptoSocket.onclose = () => {
    setTimeout(connectBitcoinStream, 5000);
  };
}

connectBitcoinStream();

async function updateRates() {
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = await response.json();

    if (data.result !== "success") return;

    USD = data.rates.BRL;
    EUR = USD / data.rates.EUR;
    GBP = USD / data.rates.GBP;

    realTimeChart.data.datasets[0].data = [USD, EUR, GBP, B / 10000];
    realTimeChart.update();
    updateConversion();
  } catch (error) {
    console.error("Não foi possível atualizar as cotações:", error);
  }
}

updateRates();
setInterval(updateRates, 300000);

// ========================================================
// VALIDAÇÕES E EVENTOS
// ========================================================

// Manipulando o input para receber apenas números (Sua regex corrigida para não quebrar espaços)
amount.addEventListener("input", () => {
  amount.value = amount.value.replace(/[^\d,.]/g, "");
  updateConversion();
});

currency.addEventListener("change", updateConversion);

// Manipulando o evento de envio do formulário
form.onsubmit = (event) => {
    event.preventDefault();
    updateConversion();
};

function updateConversion() {
  const value = Number.parseFloat(amount.value.replace(",", "."));

  if (!amount.value || !currency.value || Number.isNaN(value)) {
    footer.classList.remove("show-result");
    return;
  }

  const currencies = {
    USD: [USD, "US$"],
    EUR: [EUR, "€"],
    GBP: [GBP, "£"],
    B: [B, "₿"],
  };
  const [price, symbol] = currencies[currency.value];

  convertCurrency(value, price, symbol);
}

// Função para converter e exibir a moeda
function convertCurrency(amount, price, symbol) {
  try {
    // Exibe a moeda selecionada formatada no topo do footer
    description.textContent = `${symbol} 1 = ${formatCurrencyBRL(price)}`; 

    // Realiza o cálculo matemático final
    let total = amount * price;
    let totalFormatado = formatCurrencyBRL(total).replace("R$", "").trim();

    // Exibe o resultado final no h1
    h1.textContent = totalFormatado;

    // Aplica a classe CSS que exibe o footer na tela
    footer.classList.add("show-result");

  } catch (error) {
    console.log(error);
    footer.classList.remove("show-result");
    alert("Não foi possível converter. Tente novamente mais tarde.");
  }
}

// Formata valores numéricos no padrão de moeda Brasileira
function formatCurrencyBRL(value) {
    return Number(value).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
    });
}
