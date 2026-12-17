
import { FIREBASE_ENABLED } from "./firebase-config.js";
import { initFirebase } from "./firebase-app.js";

document.addEventListener("DOMContentLoaded", iniciar);

const $ = (seletor) => document.querySelector(seletor);

let db = null;
let auth = null;
let firebaseFns = null;

let cancelarLogins = null;
let cancelarLogouts = null;
let cancelarPresenca = null;

async function iniciar() {
  const lista = $("#historicoLista");
  const status = $("#historicoStatus");
  const atualizar = $("#historicoAtualizar");

  try {
    if (!FIREBASE_ENABLED) {
      throw new Error("Firebase não está configurado.");
    }

    status.textContent = "Verificando acesso...";

    const firebase = await initFirebase();

    if (!firebase) {
      throw new Error("Não foi possível conectar ao Firebase.");
    }

    db = firebase.db;
    auth = firebase.auth;
    firebaseFns = firebase.firebaseFns;

    const usuario = await aguardarAutenticacao();

    if (!usuario) {
      window.location.replace("login.html");
      return;
    }

    const usuarioRef = firebaseFns.ref(
      db,
      `usuarios/${usuario.uid}`
    );

    const snapshot = await firebaseFns.get(usuarioRef);

    if (!snapshot.exists()) {
      await firebaseFns.signOut(auth);
      window.location.replace("login.html");
      return;
    }

    const dados = snapshot.val();

    if (dados.tipo !== "admin" || dados.ativo !== true) {
      await firebaseFns.signOut(auth);
      window.location.replace("login.html");
      return;
    }

    status.textContent = "Histórico atualizado em tempo real.";

    iniciarMonitoramento();

    atualizar.addEventListener("click", () => {
      status.textContent = "Atualizando histórico...";
      carregarHistoricoUmaVez();
    });

  } catch (erro) {
    console.error("Erro ao inicializar histórico:", erro);

    status.textContent = "Não foi possível verificar seu acesso.";

    lista.innerHTML = `
      <div class="admin-empty-state">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <h3>Erro ao carregar histórico</h3>
        <p>Verifique sua conexão e tente novamente.</p>
      </div>
    `;
  }
}

function iniciarMonitoramento() {
  const loginsRef = firebaseFns.ref(db, "historico/logins");
  const logoutsRef = firebaseFns.ref(db, "historico/logouts");
  const presencaRef = firebaseFns.ref(db, "presenca");

  cancelarLogins = firebaseFns.onValue(
    loginsRef,
    () => carregarHistoricoUmaVez(),
    tratarErro
  );

  cancelarLogouts = firebaseFns.onValue(
    logoutsRef,
    () => carregarHistoricoUmaVez(),
    tratarErro
  );

  cancelarPresenca = firebaseFns.onValue(
    presencaRef,
    () => carregarHistoricoUmaVez(),
    tratarErro
  );
}

async function carregarHistoricoUmaVez() {
  const lista = $("#historicoLista");
  const status = $("#historicoStatus");

  try {
    const [loginsSnapshot, logoutsSnapshot, presencaSnapshot] =
      await Promise.all([
        firebaseFns.get(firebaseFns.ref(db, "historico/logins")),
        firebaseFns.get(firebaseFns.ref(db, "historico/logouts")),
        firebaseFns.get(firebaseFns.ref(db, "presenca"))
      ]);

    const logins = converterRegistros(loginsSnapshot.val(), "login");
    const logouts = converterRegistros(logoutsSnapshot.val(), "logout");

    const eventos = [...logins, ...logouts].sort(
      (a, b) => (b.horario || 0) - (a.horario || 0)
    );

    const presencas = presencaSnapshot.exists()
      ? Object.entries(presencaSnapshot.val())
          .map(([uid, dados]) => ({ uid, ...dados }))
          .filter(usuario => usuario.online === true)
      : [];

    renderizarPresenca(presencas);
    renderizarEventos(eventos);

    status.textContent =
      `${eventos.length} eventos encontrados. Atualização em tempo real ativa.`;

  } catch (erro) {
    console.error("Erro ao carregar registros:", erro);
    status.textContent = "Erro ao carregar os registros.";
  }
}

function converterRegistros(dados, tipoEvento) {
  if (!dados) return [];

  return Object.entries(dados).map(([id, registro]) => ({
    id,
    uid: registro.uid || "",
    nome: registro.nome || "Usuário",
    email: registro.email || "",
    tipo: registro.tipo || "não informado",
    horario: registro.horario || 0,
    evento: tipoEvento
  }));
}

function renderizarPresenca(presencas) {
  const lista = $("#historicoLista");

  const html = `
    <section class="historico-presenca">
      <h3>
        <i class="fa-solid fa-circle"></i>
        Usuários online (${presencas.length})
      </h3>

      ${
        presencas.length
          ? presencas.map(usuario => `
              <div class="historico-item">
                <div>
                  <strong>${escapeHtml(usuario.nome || "Usuário")}</strong>
                  <small>${escapeHtml(usuario.tipo || "Usuário")}</small>
                </div>
                <span class="historico-online">Online</span>
              </div>
            `).join("")
          : `<p>Nenhum usuário online no momento.</p>`
      }
    </section>
    <section class="historico-eventos">
      <h3>
        <i class="fa-solid fa-clock-rotate-left"></i>
        Registro de acessos e saídas
      </h3>
      <div id="historicoEventos"></div>
    </section>
  `;

  lista.innerHTML = html;
}

function renderizarEventos(eventos) {
  const container = $("#historicoEventos");
  if (!container) return;

  if (!eventos.length) {
    container.innerHTML = `
      <div class="admin-empty-state">
        <i class="fa-solid fa-clock-rotate-left"></i>
        <h3>Nenhuma atividade registrada</h3>
        <p>Os próximos acessos e saídas aparecerão aqui.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = eventos.map(evento => {
    const entrada = evento.evento === "login";

    return `
      <div class="historico-item">
        <div class="historico-evento-icone ${entrada ? "entrada" : "saida"}">
          <i class="fa-solid ${entrada ? "fa-right-to-bracket" : "fa-right-from-bracket"}"></i>
        </div>

        <div class="historico-evento-info">
          <strong>${escapeHtml(evento.nome)}</strong>
          <small>
            ${entrada ? "Entrou no sistema" : "Saiu do sistema"}
            · ${escapeHtml(evento.tipo)}
          </small>
          ${evento.email ? `<small>${escapeHtml(evento.email)}</small>` : ""}
        </div>

        <time>${formatarHorario(evento.horario)}</time>
      </div>
    `;
  }).join("");
}

function formatarHorario(timestamp) {
  if (!timestamp) return "Horário indisponível";

  return new Date(timestamp).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function escapeHtml(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function tratarErro(erro) {
  console.error("Erro no monitoramento do histórico:", erro);
  $("#historicoStatus").textContent =
    "Erro ao acompanhar os dados em tempo real. Verifique as permissões.";
}

function aguardarAutenticacao() {
  return new Promise((resolve, reject) => {
    let cancelar = null;

    cancelar = firebaseFns.onAuthStateChanged(
      auth,
      (usuario) => {
        if (cancelar) cancelar();
        resolve(usuario);
      },
      (erro) => {
        if (cancelar) cancelar();
        reject(erro);
      }
    );
  });
}
