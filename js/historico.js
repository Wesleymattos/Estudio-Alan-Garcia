
import { FIREBASE_ENABLED } from "./firebase-config.js";
import { initFirebase } from "./firebase-app.js";

document.addEventListener("DOMContentLoaded", iniciar);

const $ = (seletor) => document.querySelector(seletor);

let db = null;
let auth = null;
let firebaseFns = null;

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

    status.textContent = "Acesso autorizado. Histórico preparado.";

    lista.innerHTML = `
      <div class="admin-empty-state">
        <i class="fa-solid fa-clock-rotate-left"></i>
        <h3>Nenhuma atividade registrada</h3>
        <p>
          A conexão e a autorização foram verificadas.
          Os registros serão implementados na próxima etapa.
        </p>
      </div>
    `;

    atualizar.addEventListener("click", () => {
      status.textContent = "Histórico preparado para receber registros.";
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
