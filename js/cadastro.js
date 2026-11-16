
document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("#cadastroAlunoForm");
  if (!form) return;

  const etapas = [...document.querySelectorAll(".cadastro-etapa")];
  const abas = [...document.querySelectorAll(".cadastro-aba")];

  const btnAnterior = document.querySelector("#cadastroAnterior");
  const btnProximo = document.querySelector("#cadastroProximo");
  const btnEnviar = document.querySelector("#cadastroEnviar");
  const mensagem = document.querySelector("#cadastroMensagem");

  let etapaAtual = 0;
  let cepConsultado = "";

  const campo = (id) => document.getElementById(id);

  const numeros = (valor) => valor.replace(/\D/g, "");

  function mostrarMensagem(texto, erro = false) {
    mensagem.textContent = texto;
    mensagem.style.color = erro ? "#ff6b6b" : "#55d98a";
  }

  function mostrarEtapa(indice) {
    etapaAtual = indice;

    etapas.forEach((etapa, i) => {
      etapa.hidden = i !== indice;
      etapa.classList.toggle("ativa", i === indice);
    });

    abas.forEach((aba, i) => {
      aba.classList.toggle("ativa", i === indice);
      aba.setAttribute("aria-current", i === indice ? "step" : "false");
    });

    btnAnterior.hidden = indice === 0;
    btnProximo.hidden = indice === etapas.length - 1;
    btnEnviar.hidden = indice !== etapas.length - 1;

    mostrarMensagem("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // =====================================================
  // MÁSCARAS
  // =====================================================

  campo("cadCpf").addEventListener("input", (event) => {
    let valor = numeros(event.target.value).slice(0, 11);

    valor = valor
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

    event.target.value = valor;
  });

campo("cadWhatsapp").addEventListener("input", (event) => {
  let telefone = numeros(event.target.value);

  // Remove o código internacional +55 quando estiver presente
  if (telefone.length > 11 && telefone.startsWith("55")) {
    telefone = telefone.slice(2);
  }

  telefone = telefone.slice(0, 11);

  let formatado = "";

  if (telefone.length > 0) {
    formatado = "(" + telefone.slice(0, 2);
  }

  if (telefone.length >= 3) {
    formatado += ") " + telefone.slice(2, 7);
  }

  if (telefone.length > 7) {
    formatado += "-" + telefone.slice(7, 11);
  }

  event.target.value = formatado;
});



  campo("cadCep").addEventListener("input", (event) => {
    let valor = numeros(event.target.value).slice(0, 8);

    if (valor.length > 5) {
      valor = valor.replace(/^(\d{5})(\d{1,3})$/, "$1-$2");
    }

    event.target.value = valor;
    cepConsultado = "";
  });

  // =====================================================
  // IDADE
  // =====================================================

  campo("cadNascimento").addEventListener("change", () => {
    const nascimento = campo("cadNascimento").value;
    const idadeInput = campo("cadIdade");

    if (!nascimento) {
      idadeInput.value = "";
      return;
    }

    const data = new Date(`${nascimento}T00:00:00`);
    const hoje = new Date();

    let idade = hoje.getFullYear() - data.getFullYear();

    if (
      hoje.getMonth() < data.getMonth() ||
      (
        hoje.getMonth() === data.getMonth() &&
        hoje.getDate() < data.getDate()
      )
    ) {
      idade--;
    }

    idadeInput.value = idade >= 0 ? idade : "";
  });

  // =====================================================
  // CPF
  // =====================================================

  function validarCPF(cpf) {
    cpf = numeros(cpf);

    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
      return false;
    }

    let soma = 0;

    for (let i = 0; i < 9; i++) {
      soma += Number(cpf[i]) * (10 - i);
    }

    let digito = (soma * 10) % 11;
    if (digito === 10) digito = 0;

    if (digito !== Number(cpf[9])) return false;

    soma = 0;

    for (let i = 0; i < 10; i++) {
      soma += Number(cpf[i]) * (11 - i);
    }

    digito = (soma * 10) % 11;
    if (digito === 10) digito = 0;

    return digito === Number(cpf[10]);
  }

  // =====================================================
  // VALIDAÇÃO DOS CAMPOS
  // =====================================================

  function erroCampo(input, texto) {
    const label = input.closest("label");
    const erro = label?.querySelector(".campo-erro");

    input.classList.toggle("invalido", Boolean(texto));

    if (erro) erro.textContent = texto || "";

    return !texto;
  }

  function validarCampo(input) {
    const valor = input.value.trim();
    let erro = "";

    if (input.required && !valor) {
      erro = "Este campo é obrigatório.";
    }

    if (!erro && input.id === "cadNome") {
      if (valor.replace(/\s+/g, " ").length < 3) {
        erro = "Informe seu nome completo.";
      } else if (!/^[\p{L}\s'-]+$/u.test(valor)) {
        erro = "Digite somente letras no nome.";
      }
    }

    if (!erro && input.id === "cadCpf" && !validarCPF(valor)) {
      erro = "CPF inválido. Confira os números.";
    }

    if (!erro && input.id === "cadNascimento") {
      const data = new Date(`${valor}T00:00:00`);
      const hoje = new Date();

      if (Number.isNaN(data.getTime()) || data > hoje) {
        erro = "Informe uma data de nascimento válida.";
      }
    }

    if (!erro && input.id === "cadEmail") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) {
        erro = "Informe um e-mail válido.";
      }
    }

if (!erro && input.id === "cadWhatsapp") {
  let telefone = numeros(valor);

  if (telefone.length > 11 && telefone.startsWith("55")) {
    telefone = telefone.slice(2);
  }

  if (telefone.length !== 11 || telefone[2] !== "9") {
    erro = "Informe um celular válido com DDD e 9 dígitos.";
  }
}
    if (!erro && input.id === "cadCep") {
      if (numeros(valor).length !== 8) {
        erro = "O CEP deve ter 8 números.";
      }
    }

    if (!erro && input.id === "cadNumero") {
      if (!/^(?:\d+[a-zA-Z]?(?:[-/]\d+[a-zA-Z]?)?|s\/n)$/i.test(valor)) {
        erro = "Informe um número válido ou S/N.";
      }
    }

    if (!erro && input.id === "cadSenha") {
      if (valor.length < 8) {
        erro = "A senha deve ter pelo menos 8 caracteres.";
      }
    }

    if (!erro && input.id === "cadConfirmarSenha") {
      if (valor !== campo("cadSenha").value) {
        erro = "As senhas não coincidem.";
      }
    }

    return erroCampo(input, erro);
  }

  const camposPorEtapa = [
    ["cadNome", "cadCpf", "cadNascimento"],
    ["cadEmail", "cadWhatsapp"],
    ["cadCep", "cadRua", "cadNumero", "cadBairro", "cadCidade", "cadEstado"],
    ["cadSenha", "cadConfirmarSenha"]
  ];

  function validarEtapa(indice) {
    let valido = true;

    camposPorEtapa[indice].forEach((id) => {
      const input = campo(id);

      if (!validarCampo(input)) {
        valido = false;
      }
    });

    return valido;
  }

  // Validação ao sair do campo
  form.querySelectorAll("input, select").forEach((input) => {
    input.addEventListener("blur", () => {
      if (input.value || input.required) {
        validarCampo(input);
      }
    });
  });

  // =====================================================
  // NAVEGAÇÃO DAS ABAS
  // =====================================================

  btnProximo.addEventListener("click", () => {
    if (!validarEtapa(etapaAtual)) {
      mostrarMensagem("Confira os campos destacados antes de continuar.", true);
      return;
    }

    mostrarEtapa(etapaAtual + 1);
  });

  btnAnterior.addEventListener("click", () => {
    mostrarEtapa(etapaAtual - 1);
  });

  abas.forEach((aba, indice) => {
    aba.addEventListener("click", () => {
      if (indice <= etapaAtual) {
        mostrarEtapa(indice);
        return;
      }

      for (let i = 0; i < indice; i++) {
        if (!validarEtapa(i)) {
          mostrarMensagem("Preencha corretamente as etapas anteriores.", true);
          mostrarEtapa(i);
          return;
        }
      }

      mostrarEtapa(indice);
    });
  });

  // =====================================================
  // CONSULTA CEP - VIACEP
  // =====================================================

  campo("cadCep").addEventListener("blur", consultarCEP);

  async function consultarCEP() {
    const cep = numeros(campo("cadCep").value);
    const status = campo("cadCepMensagem");

    if (cep.length !== 8 || cep === cepConsultado) return;

    status.textContent = "Consultando CEP...";
    status.style.color = "#aaa";

    try {
      const resposta = await fetch(
        `https://viacep.com.br/ws/${cep}/json/`
      );

      if (!resposta.ok) throw new Error("Falha na consulta.");

      const dados = await resposta.json();

      if (dados.erro) {
        throw new Error("CEP não encontrado.");
      }

      campo("cadRua").value = dados.logradouro || "";
      campo("cadBairro").value = dados.bairro || "";
      campo("cadCidade").value = dados.localidade || "";
      campo("cadEstado").value = dados.uf || "";

      cepConsultado = cep;

      status.textContent = "Endereço encontrado!";
      status.style.color = "#55d98a";

    } catch (error) {
      console.error("Erro ao consultar CEP:", error);

      status.textContent =
        error.message === "CEP não encontrado."
          ? error.message
          : "Não foi possível consultar. Preencha o endereço manualmente.";

      status.style.color = "#ff6b6b";
    }
  }

  // =====================================================
  // ENVIO - TEMPORARIAMENTE SEM FIREBASE
  // =====================================================

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!validarEtapa(3)) {
      mostrarMensagem("Confira sua senha e a confirmação.", true);
      return;
    }

    mostrarMensagem(
      "Validações concluídas! A integração com Firebase será implementada na próxima etapa."
    );
  });

  mostrarEtapa(0);
});
