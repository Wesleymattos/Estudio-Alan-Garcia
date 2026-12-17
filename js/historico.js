
document.addEventListener("DOMContentLoaded", () => {

  const lista = document.getElementById("historicoLista");
  const status = document.getElementById("historicoStatus");
  const atualizar = document.getElementById("historicoAtualizar");

  function carregarHistorico() {
    status.textContent = "Histórico preparado para receber registros.";

    lista.innerHTML = `
      <div class="admin-empty-state">
        <i class="fa-solid fa-clock-rotate-left"></i>
        <h3>Nenhuma atividade registrada</h3>
        <p>
          Quando houver novos cadastros e acessos,
          eles aparecerão aqui.
        </p>
      </div>
    `;
  }

  atualizar.addEventListener("click", carregarHistorico);

  carregarHistorico();

});
