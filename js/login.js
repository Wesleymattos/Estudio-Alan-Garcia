// ============================================================
// STUDIO ALAN GARCIA
// LOGIN + PAINEL ADMINISTRATIVO + FIREBASE
// ============================================================

import {
  FIREBASE_ENABLED
} from "./firebase-config.js";

import {
  initFirebase
} from "./firebase-app.js";


import {
  loadAgenda,
  handleAppointmentSubmit,
  clearLocalAgenda
} from "./agenda.js";


import { initStudioCalendar } from "./calendario.js";



// ============================================================
// VARIÁVEIS
// ============================================================

let db = null;
let auth = null;
let firebaseFns = null;

let unsubscribeAdminPresence = null;
let currentAdminPresenceUid = null;
let currentAdminPresenceName = null;
let adminLoginRegisteredUid = null;



// ============================================================
// PRESENÇA ONLINE / OFFLINE DO ADMINISTRADOR
// ============================================================

async function startAdminPresence(user, userData) {
  if (!user || !db || !firebaseFns) return;

  if (currentAdminPresenceUid === user.uid) return;

  currentAdminPresenceUid = user.uid;
  currentAdminPresenceName =
    userData.nome || user.displayName || "Administrador";

  const presenceRef = firebaseFns.ref(
    db,
    `presenca/${user.uid}`
  );

  const connectedRef = firebaseFns.ref(
    db,
    ".info/connected"
  );

  unsubscribeAdminPresence?.();

  unsubscribeAdminPresence = firebaseFns.onValue(
    connectedRef,
    async (snapshot) => {
      if (snapshot.val() !== true) return;

      try {
        await firebaseFns.onDisconnect(presenceRef).set({
          online: false,
          ultimaAtividade: firebaseFns.serverTimestamp()
        });

        await firebaseFns.set(presenceRef, {
          online: true,
          nome: currentAdminPresenceName,
          tipo: "admin",
          ultimaAtividade: firebaseFns.serverTimestamp()
        });

        console.log("Presença do administrador: online");

      } catch (error) {
        console.error(
          "Erro ao atualizar presença do administrador:",
          error
        );
      }
    }
  );
}




// ============================================================
// ELEMENTOS
// ============================================================

const $ = (selector) => document.querySelector(selector);

const loginView = $("#loginView");
const adminView = $("#adminView");

const loginForm = $("#loginForm");
const loginEmail = $("#loginEmail");
const loginPassword = $("#loginPassword");
const loginMessage = $("#loginMessage");

const loginFormContent = $("#loginFormContent");
const loginLoading = $("#loginLoading");

const MIN_LOGIN_LOADING_MS = 50;
let loginLoadingStartedAt = 0;

function setLoginLoading(isLoading) {
  if (loginFormContent) {
    loginFormContent.hidden = isLoading;
  }

  if (loginLoading) {
    loginLoading.hidden = !isLoading;
  }
}

async function waitForLoginLoadingMinimum() {
  if (!loginLoadingStartedAt) return;

  const elapsed = Date.now() - loginLoadingStartedAt;
  const remaining = Math.max(
    0,
    MIN_LOGIN_LOADING_MS - elapsed
  );

  if (remaining > 0) {
    await new Promise(resolve => setTimeout(resolve, remaining));
  }

  loginLoadingStartedAt = 0;
}

const logoutBtn = $("#logoutBtn");

const firebaseStatus = $("#firebaseStatus");


// ============================================================
// ESTADO DE AUTENTICAÇÃO
// ============================================================

async function handleAuthState(user) {

if (user && loginLoadingStartedAt) {
  await waitForLoginLoadingMinimum();
}

  // ----------------------------------------------------------
  // NÃO ESTÁ LOGADO
  // ----------------------------------------------------------

  if (!user) {
    showLogin();
    return;
  }


  try {

    // --------------------------------------------------------
    // BUSCAR USUÁRIO DO SISTEMA
    // --------------------------------------------------------

    const userRef =
      firebaseFns.ref(
        db,
        `usuarios/${user.uid}`
      );

    const snapshot =
      await firebaseFns.get(userRef);


    if (!snapshot.exists()) {

      console.warn(
        "Usuário autenticado, mas não encontrado em /usuarios."
      );

      await firebaseFns.signOut(auth);

      showLogin(
        "Usuário sem cadastro no sistema."
      );

      return;
    }


    const userData =
      snapshot.val();


    // --------------------------------------------------------
    // VERIFICAR SE ESTÁ ATIVO
    // --------------------------------------------------------

    if (userData.ativo !== true) {

      console.warn(
        "Usuário inativo."
      );

      await firebaseFns.signOut(auth);

      showLogin(
        "Este usuário está inativo."
      );

      return;
    }


    // --------------------------------------------------------
    // ADMINISTRADOR
    // --------------------------------------------------------

    if (userData.tipo === "admin") {

  // Registra entrada apenas uma vez por sessão autenticada.
  if (adminLoginRegisteredUid !== user.uid) {
    const loginRef = firebaseFns.push(
      firebaseFns.ref(db, "historico/logins")
    );

    await firebaseFns.set(loginRef, {
      uid: user.uid,
      nome: userData.nome || user.displayName || "Administrador",
      email: user.email || "",
      tipo: "admin",
      horario: firebaseFns.serverTimestamp()
    });

    adminLoginRegisteredUid = user.uid;
  }

  // Inicia presença online.
  await startAdminPresence(user, userData);

  updateAdminUser(
    userData,
    user
  );

  showAdmin();

  return;
}


    // --------------------------------------------------------
    // ALUNO
    // --------------------------------------------------------

    if (userData.tipo === "aluno") {

      console.log(
        "Usuário identificado como aluno."
      );

      window.location.href =
        "aluno.html";

      return;
    }


    // --------------------------------------------------------
    // TIPO NÃO RECONHECIDO
    // --------------------------------------------------------

    console.warn(
      "Tipo de usuário não reconhecido:",
      userData.tipo
    );

    await firebaseFns.signOut(auth);

    showLogin(
      "Este tipo de usuário não possui acesso."
    );


  } catch (error) {

    console.error(
      "Erro ao verificar usuário:",
      error
    );

    showLogin(
      "Não foi possível verificar seu acesso."
    );

  }

}
// ============================================================
// MOSTRAR LOGIN
// ============================================================

function showLogin(message = "") {

  // Encerra o listener do dashboard
  if (unsubscribeDashboardStudents) {
    unsubscribeDashboardStudents();
    unsubscribeDashboardStudents = null;
  }

  loginLoadingStartedAt = 0;
  setLoginLoading(false);

  if (loginView) {
    loginView.hidden = false;
  }

  if (adminView) {
    adminView.hidden = true;
  }

  closeMobileMenu();

  if (loginMessage) {
    loginMessage.textContent = message;
  }
}


// ============================================================
// MOSTRAR PAINEL
// ============================================================

function showAdmin() {

  if (loginView) {
    loginView.hidden = true;
  }

  if (adminView) {
    adminView.hidden = false;
  }


  showSection("dashboard");

  loadAgenda();

  updateDashboard();

}


// ============================================================
// DADOS DO ADMIN
// ============================================================

function updateAdminUser(userData, firebaseUser) {

  const nome =
    userData.nome ||
    firebaseUser.displayName ||
    "Administrador";

  // Nome na sidebar
  const nameElement = $("#adminUserName");

  if (nameElement) {
    nameElement.textContent = nome;
  }

  // Iniciais do usuário
  const avatarElement = $("#adminUserAvatar");

  if (avatarElement) {
    const iniciais = nome
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(parte => parte[0].toUpperCase())
      .join("");

    avatarElement.textContent = iniciais;
  }

  // Cargo
  const roleElement = $("#adminUserRole");

  if (roleElement) {
    const cargos = {
      admin: "Administrador",
      professor: "Professor",
      estagiario: "Estagiário",
      aluno: "Aluno"
    };

    roleElement.textContent =
      cargos[userData.tipo] || "Usuário";
  }

  // Saudação do Dashboard
  const welcomeElement = $("#adminWelcomeName");

  if (welcomeElement) {
    const primeiroNome = nome.trim().split(/\s+/)[0];

    welcomeElement.textContent =
      `Olá, ${primeiroNome}! 👋`;
  }

}


// ============================================================
// LOGIN
// ============================================================

async function handleLogin(event) {

  event.preventDefault();


  if (!firebaseFns || !auth) {

    if (loginMessage) {

      loginMessage.textContent =
        "Firebase ainda não foi inicializado.";

    }

    return;
  }


  const email =
    loginEmail?.value.trim();

  const password =
    loginPassword?.value;


  if (!email || !password) {
    return;
  }


loginLoadingStartedAt = Date.now();
setLoginLoading(true);

if (loginMessage) {
  loginMessage.textContent = "";
}

  try {

    await firebaseFns.signInWithEmailAndPassword(
      auth,
      email,
      password
    );


    if (loginMessage) {
      loginMessage.textContent = "";
    }


  } catch (error) {


    loginLoadingStartedAt = 0;
setLoginLoading(false);
    console.error(
      "Erro no login:",
      error
    );


    let message =
      "Não foi possível entrar.";


    switch (error.code) {

      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":

        message =
          "E-mail ou senha incorretos.";

        break;


      case "auth/too-many-requests":

        message =
          "Muitas tentativas. Aguarde alguns minutos.";

        break;


      case "auth/invalid-email":

        message =
          "Digite um e-mail válido.";

        break;


      default:

        message =
          "Erro ao entrar. Verifique sua conexão.";

        break;

    }


    if (loginMessage) {

      loginMessage.textContent =
        message;

    }

  }

}


// ============================================================
// LOGOUT
// ============================================================
// ============================================================
// LOGOUT
// ============================================================

async function logout() {
  if (!auth || !firebaseFns) {
    return;
  }

  try {
    if (currentAdminPresenceUid) {
      const uid = currentAdminPresenceUid;
      const nome = currentAdminPresenceName || "Administrador";

      // Registra a saída no histórico.
      const logoutRef = firebaseFns.push(
        firebaseFns.ref(db, "historico/logouts")
      );

      await firebaseFns.set(logoutRef, {
        uid,
        nome,
        tipo: "admin",
        horario: firebaseFns.serverTimestamp()
      });

      // Encerra o monitoramento da conexão.
      if (unsubscribeAdminPresence) {
        unsubscribeAdminPresence();
        unsubscribeAdminPresence = null;
      }

      // Marca o administrador como offline.
      const presenceRef = firebaseFns.ref(
        db,
        `presenca/${uid}`
      );

      await firebaseFns.set(presenceRef, {
        online: false,
        ultimaAtividade: firebaseFns.serverTimestamp()
      });

      currentAdminPresenceUid = null;
      currentAdminPresenceName = null;
      adminLoginRegisteredUid = null;
    }

    await firebaseFns.signOut(auth);

    showLogin();

    if (loginForm) {
      loginForm.reset();
    }

  } catch (error) {
    console.error("Erro ao sair:", error);
  }
}


// ============================================================
// NAVEGAÇÃO DO PAINEL
// ============================================================

function showSection(sectionName) {

  const sections =
    document.querySelectorAll(
      ".admin-section"
    );


  const navItems =
    document.querySelectorAll(
      ".admin-nav-item"
    );


  sections.forEach(section => {

    const isActive =
      section.id ===
      `section-${sectionName}`;


    section.classList.toggle(
      "active",
      isActive
    );

    section.hidden =
      !isActive;

  });


  navItems.forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.section === sectionName
    );

  });


  updateSectionHeader(
    sectionName
  );


  closeMobileMenu();


  
if (sectionName === "agenda") {
  loadAgenda();
}

if (sectionName === "calendario") {
  initStudioCalendar();
}



  if (sectionName === "dashboard") {

    updateDashboard();

  }

}


// ============================================================
// HEADER DA SEÇÃO
// ============================================================

function updateSectionHeader(sectionName) {

  const eyebrow =
    $("#adminSectionEyebrow");

  const title =
    $("#adminSectionTitle");


  const sections = {

    dashboard: {
      eyebrow: "PAINEL",
      title: "Dashboard"
    },

    alunos: {
      eyebrow: "GESTÃO",
      title: "Alunos"
    },

    agenda: {
      eyebrow: "ORGANIZAÇÃO",
      title: "Agenda"
    },

    treinos: {
      eyebrow: "TREINAMENTO",
      title: "Treinos"
    },

    financeiro: {
      eyebrow: "CONTROLE",
      title: "Financeiro"
    },

    configuracoes: {
      eyebrow: "SISTEMA",
      title: "Configurações"
    }

  };


  const data =
    sections[sectionName] ||
    sections.dashboard;


  if (eyebrow) {
    eyebrow.textContent =
      data.eyebrow;
  }


  if (title) {
    title.textContent =
      data.title;
  }

}

// ============================================================
// DASHBOARD
// ============================================================

let unsubscribeDashboardStudents = null;

function updateDashboard() {

  // Evita criar listeners duplicados
  if (unsubscribeDashboardStudents) {
    return;
  }

  if (
    !FIREBASE_ENABLED ||
    !db ||
    !firebaseFns ||
    !auth?.currentUser
  ) {
    return;
  }

  const studentsRef = firebaseFns.ref(db, "alunos");

  unsubscribeDashboardStudents = firebaseFns.onValue(
    studentsRef,

    (snapshot) => {

      let activeCount = 0;
      let inactiveCount = 0;

      if (snapshot.exists()) {

        const students = Object.values(snapshot.val());

        students.forEach(student => {

          if (!student) return;

          if (student.status === "inativo") {
            inactiveCount++;
          } else {
            activeCount++;
          }

        });

      }

      // Atualiza alunos ativos
      const studentsElement = $("#dashboardStudents");

      if (studentsElement) {
        studentsElement.textContent = activeCount;
      }

      // Atualiza alunos inativos
      const inactiveStudentsElement = $("#dashboardInactiveStudents");

      if (inactiveStudentsElement) {
        inactiveStudentsElement.textContent = inactiveCount;
      }

    },

    (error) => {
      console.error(
        "Erro ao acompanhar alunos em tempo real:",
        error
      );
    }
  );

}

// ============================================================
// MENU MOBILE
// ============================================================

function openMobileMenu() {

  const sidebar =
    $(".admin-sidebar");

  const overlay =
    $("#adminOverlay");


  if (sidebar) {

    sidebar.classList.add(
      "mobile-open"
    );

  }


  if (overlay) {

    overlay.classList.add(
      "active"
    );

  }

}


function closeMobileMenu() {

  const sidebar =
    $(".admin-sidebar");

  const overlay =
    $("#adminOverlay");


  if (sidebar) {

    sidebar.classList.remove(
      "mobile-open"
    );

  }


  if (overlay) {

    overlay.classList.remove(
      "active"
    );

  }

}


function toggleMobileMenu() {

  const sidebar =
    $(".admin-sidebar");


  if (
    sidebar &&
    sidebar.classList.contains(
      "mobile-open"
    )
  ) {

    closeMobileMenu();

  } else {

    openMobileMenu();

  }

}


// ============================================================
// UTILITÁRIOS
// ============================================================

function formatDate(dateString) {

  if (!dateString) {
    return "";
  }


  const parts =
    dateString.split("-");


  if (parts.length !== 3) {
    return dateString;
  }


  return `${parts[2]}/${parts[1]}/${parts[0]}`;

}


function escapeHtml(value) {

  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

}


// ============================================================
// EVENTOS
// ============================================================

function initEvents() {


  // -----------------------------------------
  // LOGIN
  // -----------------------------------------

  if (loginForm) {

    loginForm.addEventListener(
      "submit",
      handleLogin
    );

  }


  // -----------------------------------------
  // LOGOUT
  // -----------------------------------------

  if (logoutBtn) {

    logoutBtn.addEventListener(
      "click",
      logout
    );

  }


  // -----------------------------------------
  // MENU LATERAL
  // -----------------------------------------

document
  .querySelectorAll(
    ".admin-nav-item"
  )
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        // Ignora links que abrem outras páginas.
        if (!button.dataset.section) {
          return;
        }

        showSection(
          button.dataset.section
        );

      }
    );

  });


  // -----------------------------------------
  // ACESSO RÁPIDO
  // -----------------------------------------

  document
    .querySelectorAll(
      ".admin-quick-action"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        () => {

          const section =
            button.dataset.section;


          showSection(section);

        }
      );

    });





  // -----------------------------------------
  // AGENDA
  // -----------------------------------------

  const appointmentForm =
    $("#appointmentForm");


  if (appointmentForm) {

    appointmentForm.addEventListener(
      "submit",
      handleAppointmentSubmit
    );

  }


  // -----------------------------------------
  // LIMPAR AGENDA
  // -----------------------------------------

  const clearDemoBtn =
    $("#clearDemoBtn");


  if (clearDemoBtn) {

    clearDemoBtn.addEventListener(
      "click",
      clearLocalAgenda
    );

  }


  // -----------------------------------------
  // MENU MOBILE
  // -----------------------------------------

  const menuToggle =
    $("#adminMenuToggle");


  const overlay =
    $("#adminOverlay");


  if (menuToggle) {

    menuToggle.addEventListener(
      "click",
      toggleMobileMenu
    );

  }


  if (overlay) {

    overlay.addEventListener(
      "click",
      closeMobileMenu
    );

  }


  // Fecha o menu quando clicar em
  // qualquer item da sidebar

  document
    .querySelectorAll(
      ".admin-nav-item"
    )
    .forEach(button => {

      button.addEventListener(
        "click",
        closeMobileMenu
      );

    });

}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

initEvents();

initFirebase()
  .then(firebase => {

    if (!firebase) {
      return;
    }

    auth = firebase.auth;
    db = firebase.db;
    firebaseFns = firebase.firebaseFns;

    if (firebaseStatus) {
      firebaseStatus.textContent =
        "Firebase conectado.";
    }

    firebaseFns.onAuthStateChanged(
      auth,
      handleAuthState
    );

  })
  .catch(error => {

    console.error(
      "Firebase não pôde ser inicializado:",
      error
    );

    if (firebaseStatus) {
      firebaseStatus.textContent =
        "Erro ao conectar ao Firebase.";
    }

  });