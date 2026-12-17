// ============================================================
// STUDIO ALAN GARCIA
// ÁREA DO ALUNO
// ============================================================

import { FIREBASE_ENABLED } from "./firebase-config.js";
import { initFirebase } from "./firebase-app.js";


// ============================================================
// FIREBASE
// ============================================================

let db = null;
let auth = null;
let firebaseFns = null;
let unsubscribeStudentStatus = null;
let studentAccessBlocked = false;

let unsubscribeStudentPresence = null;
let currentPresenceUid = null;
let currentPresenceName = null;
let loginRegisteredUid = null;




// Listeners da agenda em tempo real
let unsubscribeStudentAgenda = null;
let unsubscribeStudentFixedAgenda = null;

// Dados recebidos do Firebase
let studentAgendaData = {};
let studentFixedAgendaData = {};


// ============================================================
// UTILITÁRIO
// ============================================================

const $ = (selector) =>
  document.querySelector(selector);


// ============================================================
// CONTROLE DO CARREGAMENTO INICIAL
// ============================================================

const studentLoading = $("#studentLoading");
const MIN_LOADING_TIME = 900;

let loadingStartedAt = Date.now();

function hideStudentLoading() {
  const elapsed = Date.now() - loadingStartedAt;
  const remaining = Math.max(0, MIN_LOADING_TIME - elapsed);

  setTimeout(() => {
    if (studentLoading) {
      studentLoading.classList.add("hidden");
    }
  }, remaining);
}


// ============================================================
// MENSAGEM DE ACESSO
// ============================================================

function showAccessMessage(message) {

  document.body.innerHTML = `
    <div style="
      min-height:100vh;
      display:flex;
      align-items:center;
      justify-content:center;
      background:#090a0c;
      color:#fff;
      font-family:Arial,sans-serif;
      padding:20px;
      box-sizing:border-box;
      text-align:center;
    ">

      <div>

        <div style="
          font-size:42px;
          color:#ff6a00;
          margin-bottom:20px;
        ">
          <i class="fa-solid fa-lock"></i>
        </div>

        <h2 style="margin-bottom:10px;">
          Acesso não autorizado
        </h2>

        <p style="
          color:rgba(255,255,255,.6);
          margin-bottom:25px;
        ">
          ${message}
        </p>

        <a
          href="login.html"
          style="
            display:inline-block;
            padding:12px 20px;
            background:#ff6a00;
            color:#fff;
            text-decoration:none;
            border-radius:8px;
            font-weight:600;
          "
        >
          Voltar para o login
        </a>

      </div>

    </div>
  `;

}


// ============================================================
// FORMATAR DATA
// ============================================================

function formatBirthDate(dateString) {

  if (!dateString) {
    return "—";
  }

  const parts =
    String(dateString).split("-");

  if (parts.length !== 3) {
    return dateString;
  }

  return `${parts[2]}/${parts[1]}/${parts[0]}`;

}


// ============================================================
// FORMATAR PESO
// ============================================================

function formatWeight(weight) {

  if (
    weight === null ||
    weight === undefined ||
    weight === "" ||
    Number(weight) <= 0
  ) {
    return "—";
  }

  return `${Number(weight).toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }
  )} kg`;

}


// ============================================================
// PREENCHER DADOS DO ALUNO
// ============================================================

function renderStudent(studentData) {

  const name =
    studentData.nomeCompleto || "Aluno";

  const email =
    studentData.email || "—";

  const whatsapp =
    studentData.whatsapp || "—";

  const birthDate =
    formatBirthDate(
      studentData.dataNascimento
    );

  const goal =
    studentData.objetivo || "—";

  const initialWeight =
    formatWeight(
      studentData.peso?.pesoInicial
    );

  const currentWeight =
    formatWeight(
      studentData.peso?.pesoAtual
    );

  const status =
    studentData.status === "ativo"
      ? "Ativo"
      : studentData.status || "—";


  // ----------------------------------------------------------
  // HEADER
  // ----------------------------------------------------------

  const headerName =
    $("#studentHeaderName");

  if (headerName) {
    headerName.textContent = name;
  }


  // ----------------------------------------------------------
  // BOAS-VINDAS
  // ----------------------------------------------------------

  const studentName =
    $("#studentName");

  if (studentName) {
    studentName.textContent = name;
  }


  // ----------------------------------------------------------
  // RESUMO
  // ----------------------------------------------------------





  const summaryWeight =
    $("#summaryCurrentWeight");

  if (summaryWeight) {
    summaryWeight.textContent =
      currentWeight;
  }


  const summaryGoal =
    $("#summaryGoal");

  if (summaryGoal) {
    summaryGoal.textContent =
      goal;
  }


  // ----------------------------------------------------------
  // DADOS PESSOAIS
  // ----------------------------------------------------------

  const dataName =
    $("#dataStudentName");

  if (dataName) {
    dataName.textContent =
      name;
  }


  const dataEmail =
    $("#dataStudentEmail");

  if (dataEmail) {
    dataEmail.textContent =
      email;
  }


  const dataWhatsapp =
    $("#dataStudentWhatsapp");

  if (dataWhatsapp) {
    dataWhatsapp.textContent =
      whatsapp;
  }


  const dataBirthDate =
    $("#dataStudentBirthDate");

  if (dataBirthDate) {
    dataBirthDate.textContent =
      birthDate;
  }


  // ----------------------------------------------------------
  // OBJETIVO / EVOLUÇÃO
  // ----------------------------------------------------------

  const dataGoal =
    $("#dataStudentGoal");

  if (dataGoal) {
    dataGoal.textContent =
      goal;
  }


  const dataInitialWeight =
    $("#dataStudentInitialWeight");

  if (dataInitialWeight) {
    dataInitialWeight.textContent =
      initialWeight;
  }


  const dataCurrentWeight =
    $("#dataStudentCurrentWeight");

  if (dataCurrentWeight) {
    dataCurrentWeight.textContent =
      currentWeight;
  }


  const dataStatus =
    $("#dataStudentStatus");

  if (dataStatus) {
    dataStatus.textContent =
      status;
  }

}



async function showFirstAccessWelcome(uid, userData, studentData) {

  // Se já viu as boas-vindas, não exibe novamente.
  if (userData.boasVindasVistas === true) return;

  const firstName = (
    studentData.nomeCompleto ||
    userData.nome ||
    "Aluno"
  ).trim().split(/\s+/)[0];

  // Evita duplicar o cartão.
  if (document.querySelector("#studentWelcomeOverlay")) return;

  // Estilos da animação.
  if (!document.querySelector("#studentWelcomeStyles")) {

    const style = document.createElement("style");
    style.id = "studentWelcomeStyles";

    style.textContent = `
      .student-welcome-overlay {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(5, 6, 8, .88);
        backdrop-filter: blur(8px);
        animation: welcomeFade .5s ease;
      }

      .student-welcome-card {
        position: relative;
        width: min(100%, 480px);
        padding: 42px 30px;
        text-align: center;
        color: white;
        background: #191c22;
        border: 1px solid rgba(255, 122, 24, .5);
        border-radius: 22px;
        box-shadow: 0 20px 80px rgba(0,0,0,.5);
        animation: welcomeCard .7s cubic-bezier(.2,.8,.2,1);
      }

      .student-welcome-icon {
        font-size: 48px;
        margin-bottom: 18px;
      }

      .student-welcome-card h2 {
        font-size: 29px;
        margin: 0 0 10px;
        color: white;
      }

      .student-welcome-name {
        color: #ff8125;
        font-size: 27px;
        font-weight: 800;
        margin: 12px 0 20px;
      }

      .student-welcome-message {
        color: #d1d5db;
        line-height: 1.7;
        margin-bottom: 25px;
      }

      .student-welcome-quote {
        color: white;
        font-weight: 700;
        font-size: 18px;
        margin-bottom: 25px;
      }

      .student-welcome-button {
        width: 100%;
        border: 0;
        border-radius: 10px;
        padding: 15px;
        background: #ff8125;
        color: #17191e;
        font-weight: 800;
        font-size: 15px;
        cursor: pointer;
      }

      .student-welcome-button:disabled {
        opacity: .6;
        cursor: wait;
      }

      .student-welcome-confetti {
        position: absolute;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
      }

      .student-welcome-confetti span {
        position: absolute;
        top: -20px;
        left: var(--left);
        width: 9px;
        height: 15px;
        border-radius: 2px;
        background: var(--color);
        animation: welcomeConfetti var(--duration) linear var(--delay) infinite;
      }

      @keyframes welcomeFade {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes welcomeCard {
        from {
          opacity: 0;
          transform: translateY(35px) scale(.92);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      @keyframes welcomeConfetti {
        to {
          transform: translate3d(var(--drift), 110vh, 0) rotate(720deg);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .student-welcome-overlay,
        .student-welcome-card,
        .student-welcome-confetti span {
          animation: none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // Cria o cartão.
  const overlay = document.createElement("div");

  overlay.id = "studentWelcomeOverlay";
  overlay.className = "student-welcome-overlay";

  overlay.innerHTML = `
    <div class="student-welcome-confetti"></div>

    <div class="student-welcome-card">

      <div class="student-welcome-icon">🎉</div>

      <h2>Seja bem-vindo!</h2>

      <div class="student-welcome-name">
        ${escapeHtml(firstName)}!
      </div>

      <p class="student-welcome-message">
        Hoje começa uma nova etapa da sua jornada.
        Estamos aqui para acompanhar cada conquista sua.
      </p>

      <div class="student-welcome-quote">
        "Grandes resultados começam com pequenas decisões."
      </div>

      <button
        type="button"
        class="student-welcome-button"
        id="studentWelcomeButton"
      >
        VAMOS COMEÇAR!
      </button>

    </div>
  `;

  document.body.appendChild(overlay);

  // Gera os confetes.
  const confettiContainer = overlay.querySelector(
    ".student-welcome-confetti"
  );

  const colors = [
    "#ff8125",
    "#ffffff",
    "#ffc107",
    "#ff5722",
    "#f5a623"
  ];

  for (let i = 0; i < 65; i++) {

    const piece = document.createElement("span");

    piece.style.setProperty(
      "--left",
      `${Math.random() * 100}%`
    );

    piece.style.setProperty(
      "--color",
      colors[i % colors.length]
    );

    piece.style.setProperty(
      "--duration",
      `${3 + Math.random() * 4}s`
    );

    piece.style.setProperty(
      "--delay",
      `${Math.random() * 4}s`
    );

    piece.style.setProperty(
      "--drift",
      `${Math.random() * 180 - 90}px`
    );

    confettiContainer.appendChild(piece);
  }

  // Salva no Firebase somente quando o aluno clicar.
  const button = overlay.querySelector("#studentWelcomeButton");

  button.addEventListener("click", async () => {

    button.disabled = true;
    button.textContent = "SALVANDO...";

    try {

      await firebaseFns.set(
        firebaseFns.ref(
          db,
          `usuarios/${uid}/boasVindasVistas`
        ),
        true
      );

      overlay.remove();

    } catch (error) {

      console.error(
        "Erro ao registrar boas-vindas:",
        error
      );

      button.disabled = false;
      button.textContent = "TENTAR NOVAMENTE";

      alert(
        "Não foi possível registrar sua confirmação. Tente novamente."
      );

    }

  });

}


// ============================================================
// CARREGAR AGENDA DO ALUNO
// ============================================================


function stopStudentAgendaListeners() {
  if (unsubscribeStudentAgenda) {
    unsubscribeStudentAgenda();
    unsubscribeStudentAgenda = null;
  }

  if (unsubscribeStudentFixedAgenda) {
    unsubscribeStudentFixedAgenda();
    unsubscribeStudentFixedAgenda = null;
  }

  studentAgendaData = {};
  studentFixedAgendaData = {};
}


// ============================================================
// RECONSTRUIR A AGENDA DO ALUNO
// ============================================================

function rebuildStudentAgenda(uid) {
  const list = $("#studentAgendaList");
  if (!list) return;

  const now = new Date();
  const appointments = [];

  // ----------------------------------------------------------
  // COMPROMISSOS AVULSOS
  // ----------------------------------------------------------

  if (studentAgendaData) {
    Object.entries(studentAgendaData).forEach(([id, item]) => {
      if (!item.date || !item.time) return;

      const dateTime = new Date(
        `${item.date}T${item.time}:00`
      );

      if (dateTime < now) return;

      appointments.push({
        id,
        ...item,
        tipo: "avulso"
      });
    });
  }

  // ----------------------------------------------------------
  // TREINOS FIXOS / RECORRENTES
  // ----------------------------------------------------------

  if (studentFixedAgendaData) {
    const dayNames = [
      "domingo",
      "segunda",
      "terca",
      "quarta",
      "quinta",
      "sexta",
      "sabado"
    ];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const horizon = new Date(today);
    horizon.setDate(horizon.getDate() + 56);

    for (
      const [scheduleId, schedule]
      of Object.entries(studentFixedAgendaData)
    ) {
      if (
        schedule.ativo !== true ||
        schedule.clientId !== uid ||
        !schedule.dataInicio
      ) {
        continue;
      }

      const startDate = new Date(
        `${schedule.dataInicio}T00:00:00`
      );

      const endDate = schedule.dataFim
        ? new Date(`${schedule.dataFim}T23:59:59`)
        : null;

      for (
        let date = new Date(today);
        date <= horizon;
        date.setDate(date.getDate() + 1)
      ) {
        if (date < startDate) continue;
        if (endDate && date > endDate) continue;

        const dayName = dayNames[date.getDay()];
        const days = schedule.dias || {};

        const time = Array.isArray(days)
          ? (days.includes(dayName) ? schedule.time : null)
          : days[dayName];

        if (!time) continue;

        const dateString = [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, "0"),
          String(date.getDate()).padStart(2, "0")
        ].join("-");

        const dateTime = new Date(
          `${dateString}T${time}:00`
        );

        if (dateTime < now) continue;

        appointments.push({
          id: `fixo_${scheduleId}_${dateString}`,
          date: dateString,
          time,
          service: schedule.service || "Treino fixo",
          notes: "Treino recorrente",
          tipo: "fixo"
        });
      }
    }
  }

  // ----------------------------------------------------------
  // ORDENAÇÃO
  // ----------------------------------------------------------

  appointments.sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(
      `${b.date} ${b.time}`
    )
  );

  // ----------------------------------------------------------
  // ATUALIZAR INTERFACE
  // ----------------------------------------------------------

  renderStudentAgenda(appointments);
  updateAgendaSummary(appointments);

  if (appointments.length === 0) {
    list.innerHTML = `
      <div class="student-empty-state">
        <i class="fa-solid fa-calendar-xmark"></i>
        <h3>Nenhum treino agendado</h3>
        <p>Seus próximos horários aparecerão aqui.</p>
      </div>
    `;
  }
}


// ============================================================
// CARREGAR AGENDA EM TEMPO REAL
// ============================================================

async function loadStudentAgenda(uid) {
  const list = $("#studentAgendaList");
  if (!list) return;

  // Evita listeners duplicados
  stopStudentAgendaListeners();

  return new Promise((resolve) => {
    let agendaLoaded = false;
    let fixedAgendaLoaded = false;
    let initialResolved = false;

    function handleError(error, source) {
      console.error(
        `Erro ao monitorar ${source}:`,
        error
      );

      if (initialResolved) return;

      initialResolved = true;

      stopStudentAgendaListeners();

      list.innerHTML = `
        <div class="student-empty-state">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <h3>Não foi possível carregar a agenda</h3>
          <p>Tente atualizar a página.</p>
        </div>
      `;

      // Mantém o restante da área do aluno funcionando
      resolve();
    }

    function updateAgenda() {
      if (!agendaLoaded || !fixedAgendaLoaded) return;

      rebuildStudentAgenda(uid);

      if (!initialResolved) {
        initialResolved = true;
        resolve();
      }
    }

    // --------------------------------------------------------
    // OBSERVAR COMPROMISSOS AVULSOS
    // --------------------------------------------------------

    const agendaRef = firebaseFns.ref(
      db,
      `agendaAluno/${uid}`
    );

    unsubscribeStudentAgenda = firebaseFns.onValue(
      agendaRef,

      (snapshot) => {
        studentAgendaData = snapshot.exists()
          ? snapshot.val()
          : {};

        agendaLoaded = true;
        updateAgenda();
      },

      (error) => {
        handleError(error, "agenda do aluno");
      }
    );

    // --------------------------------------------------------
    // OBSERVAR AGENDAS FIXAS
    // --------------------------------------------------------

    const fixedAgendaRef = firebaseFns.ref(
      db,
      "agendaFixa"
    );

    unsubscribeStudentFixedAgenda = firebaseFns.onValue(
      fixedAgendaRef,

      (snapshot) => {
        studentFixedAgendaData = snapshot.exists()
          ? snapshot.val()
          : {};

        fixedAgendaLoaded = true;
        updateAgenda();
      },

      (error) => {
        handleError(error, "agendas fixas");
      }
    );
  });
}


// ============================================================
// RENDERIZAR AGENDA DO ALUNO
// ============================================================


let studentCalendarMonth = new Date().getMonth();
let studentCalendarYear = new Date().getFullYear();
let studentCalendarSelectedDate = new Date().toISOString().slice(0, 10);
let studentCalendarAppointments = [];

function renderStudentAgenda(appointments) {
  const list = $("#studentAgendaList");
  if (!list) return;

  studentCalendarAppointments = appointments || [];

  const monthDate = new Date(
    studentCalendarYear,
    studentCalendarMonth,
    1
  );

  const monthName = monthDate.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric"
  });

  const firstDay = new Date(
    studentCalendarYear,
    studentCalendarMonth,
    1
  );

  // Segunda-feira como primeiro dia da semana
  const startOffset = (firstDay.getDay() + 6) % 7;

  const daysInMonth = new Date(
    studentCalendarYear,
    studentCalendarMonth + 1,
    0
  ).getDate();

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  let calendarDays = "";

  for (let i = 0; i < 42; i++) {
    const dayNumber = i - startOffset + 1;

    const date = new Date(
      studentCalendarYear,
      studentCalendarMonth,
      dayNumber
    );

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    const dateString = `${year}-${month}-${day}`;

    const isCurrentMonth =
      date.getMonth() === studentCalendarMonth;

    const hasTraining =
      studentCalendarAppointments.some(
        item => item.date === dateString
      );

    const classes = [
      "student-calendar-day",
      dateString === todayString ? "today" : "",
      dateString === studentCalendarSelectedDate ? "selected" : "",
      !isCurrentMonth ? "other-month" : "",
      hasTraining ? "has-training" : ""
    ].filter(Boolean).join(" ");

    calendarDays += `
      <button
        type="button"
        class="${classes}"
        data-calendar-date="${dateString}"
        ${!isCurrentMonth ? "disabled" : ""}
        aria-label="${day}/${month}/${year}"
      >
<span class="student-calendar-day-number">
  ${date.getDate()}
</span>

${
  studentCalendarAppointments
    .filter(item => item.date === dateString)
.map(item => `
  <span class="student-calendar-day-event">
    <strong>${escapeHtml(item.service || "Treino")}</strong>
    <small>${escapeHtml(item.time || "")}</small>
  </span>
`)
    .join("")
}
      </button>
    `;
  }

  list.innerHTML = `
    <div class="student-calendar">

      <div class="student-calendar-header">

        <div class="student-calendar-month">
          ${monthName}
        </div>

        <div class="student-calendar-navigation">

          <button
            type="button"
            data-calendar-nav="-1"
            aria-label="Mês anterior"
          >
            <i class="fa-solid fa-chevron-left"></i>
          </button>

          <button
            type="button"
            data-calendar-nav="1"
            aria-label="Próximo mês"
          >
            <i class="fa-solid fa-chevron-right"></i>
          </button>

        </div>

      </div>

      <div class="student-calendar-grid">

        ${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
          .map(day => `
            <div class="student-calendar-weekday">${day}</div>
          `).join("")}

        ${calendarDays}

      </div>

      <div id="studentCalendarEvents" class="student-calendar-events">
      </div>

    </div>
  `;

renderStudentCalendarEvents();
setupStudentCalendarPopover();
}


function renderStudentCalendarEvents() {
  const container = $("#studentCalendarEvents");
  if (!container) return;

  const selectedDate = studentCalendarSelectedDate;

  const events = studentCalendarAppointments.filter(
    item => item.date === selectedDate
  );

  const dateLabel = formatStudentDate(selectedDate);

  container.innerHTML = `
    <h3>${dateLabel}</h3>

    ${
      events.length
        ? events.map(item => {
            const appointment =
              `${item.service || "Treino"} - ${formatStudentDate(item.date)} às ${item.time || "horário não informado"}`;

const studentName =
  $("#studentName")?.textContent.trim() || "Aluno";

const cancelMessage =
  `${studentName} (mensagem automática): Olá Alan, preciso cancelar o compromisso ${appointment}.`;

const rescheduleMessage =
  `${studentName} (mensagem automática): Olá Alan, podemos remarcar o horário ${appointment}?`;

            const whatsapp = "https://wa.me/5551980135744";

            return `
              <article class="student-calendar-event">

                <div class="student-calendar-event-info">
                  <strong>
                    ${escapeHtml(item.service || "Treino")}
                  </strong>

                  <span>
                    ${escapeHtml(item.time || "")}
                  </span>
                </div>

                <div class="student-calendar-event-actions">

                  <a
                    href="${whatsapp}?text=${encodeURIComponent(cancelMessage)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="student-calendar-cancel"
                  >
                    Solicitar Cancelamento
                  </a>

                  <a
                    href="${whatsapp}?text=${encodeURIComponent(rescheduleMessage)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="student-calendar-reschedule"
                  >
                    Pedir para Remarcar
                  </a>

                </div>

              </article>
            `;
          }).join("")
        : `
          <div class="student-calendar-empty">
            Nenhum treino agendado para este dia.
          </div>
        `
    }
  `;
}



document.addEventListener("click", (event) => {
  const navButton = event.target.closest("[data-calendar-nav]");

  if (navButton) {
    const direction = Number(
      navButton.dataset.calendarNav
    );

    studentCalendarMonth += direction;

    if (studentCalendarMonth > 11) {
      studentCalendarMonth = 0;
      studentCalendarYear++;
    } else if (studentCalendarMonth < 0) {
      studentCalendarMonth = 11;
      studentCalendarYear--;
    }

    renderStudentAgenda(studentCalendarAppointments);
    return;
  }

  const dayButton = event.target.closest("[data-calendar-date]");

  if (dayButton) {
    studentCalendarSelectedDate =
      dayButton.dataset.calendarDate;

    renderStudentAgenda(studentCalendarAppointments);
  }
});

// ============================================================
// RESUMO DA AGENDA
// ============================================================



function setupStudentCalendarPopover() {
  const calendar = $("#studentAgendaList");
  if (!calendar) return;

  // Evita registrar os mesmos eventos várias vezes
  if (calendar.dataset.popoverReady === "true") return;
  calendar.dataset.popoverReady = "true";

  document.addEventListener("click", (event) => {
    const dayButton = event.target.closest("[data-calendar-date]");
    const existingPopover = document.querySelector(
      ".student-calendar-popover"
    );

    if (dayButton) {
      const date = dayButton.dataset.calendarDate;

      const events = studentCalendarAppointments.filter(
        item => item.date === date
      );

      if (!events.length) {
        existingPopover?.remove();
        return;
      }

      existingPopover?.remove();

      const popover = document.createElement("div");
      popover.className = "student-calendar-popover";

      const studentName =
        $("#studentName")?.textContent.trim() || "Aluno";

      popover.innerHTML = `
        <button
          type="button"
          class="student-calendar-popover-close"
          aria-label="Fechar"
        >
          &times;
        </button>

        <h3>${formatStudentDate(date)}</h3>

        ${events.map(item => {
          const appointment =
            `${item.service || "Treino"} - ${formatStudentDate(item.date)} às ${item.time || "horário não informado"}`;

          const cancelMessage =
            `${studentName} (mensagem automática): Olá Alan, preciso cancelar o compromisso ${appointment}.`;

          const rescheduleMessage =
            `${studentName} (mensagem automática): Olá Alan, podemos remarcar o horário ${appointment}?`;

          const whatsapp = "https://wa.me/5551980135744";

          return `
            <div class="student-calendar-popover-event">
              <strong>${escapeHtml(item.service || "Treino")}</strong>
              <span>${escapeHtml(item.time || "")}</span>

              <div class="student-calendar-event-actions">
                <a
                  class="student-calendar-cancel"
                  target="_blank"
                  rel="noopener noreferrer"
                  href="${whatsapp}?text=${encodeURIComponent(cancelMessage)}"
                >
                  Cancelar
                </a>

                <a
                  class="student-calendar-reschedule"
                  target="_blank"
                  rel="noopener noreferrer"
                  href="${whatsapp}?text=${encodeURIComponent(rescheduleMessage)}"
                >
                  Remarcar
                </a>
              </div>
            </div>
          `;
        }).join("")}
      `;

      const calendarElement = calendar.querySelector(".student-calendar");

if (calendarElement) {
  calendarElement.appendChild(popover);
}

      const closeButton = popover.querySelector(
        ".student-calendar-popover-close"
      );

      closeButton.addEventListener("click", () => {
        popover.remove();
      });

      return;
    }

    if (
      existingPopover &&
      !event.target.closest(".student-calendar-popover")
    ) {
      existingPopover.remove();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      document.querySelector(
        ".student-calendar-popover"
      )?.remove();
    }
  });
}


function updateAgendaSummary(appointments) {

  const count =
    $("#summaryTrainingCount");

  if (count) {

    count.textContent =
      appointments.length;

  }


  const next =
    appointments[0];

  const title =
    $("#nextTrainingTitle");

  const description =
    $("#nextTrainingDescription");

  const date =
    $("#nextTrainingDate");

  const time =
    $("#nextTrainingTime");

  const summaryNext =
    $("#summaryNextTraining");


  if (!next) {

    if (title)
      title.textContent =
        "Nenhum treino agendado";

    if (description)
      description.textContent =
        "Quando um novo horário for marcado, ele aparecerá aqui.";

    if (date)
      date.textContent = "—";

    if (time)
      time.textContent = "—";

    if (summaryNext)
      summaryNext.textContent = "—";

    return;

  }


  if (title)
    title.textContent =
      next.service || "Treino personalizado";


  if (description)
    description.textContent =
      next.notes ||
      "Seu próximo horário está confirmado.";


  if (date)
    date.textContent =
      formatStudentDate(next.date);


  if (time)
    time.textContent =
      next.time || "—";


  if (summaryNext)
    summaryNext.textContent =
      formatStudentDate(next.date);

}



// ============================================================
// PRESENÇA ONLINE / OFFLINE
// ============================================================

async function startStudentPresence(user, userData) {
  if (!user || !db || !firebaseFns) return;

  // Evita iniciar duas vezes para o mesmo usuário.
  if (currentPresenceUid === user.uid) return;

  currentPresenceUid = user.uid;

  const presenceRef = firebaseFns.ref(
    db,
    `presenca/${user.uid}`
  );

  const connectedRef = firebaseFns.ref(
    db,
    ".info/connected"
  );

  unsubscribeStudentPresence?.();

  unsubscribeStudentPresence = firebaseFns.onValue(
    connectedRef,
    async (snapshot) => {
      if (snapshot.val() !== true) return;

      try {
        const offlineData = {
          online: false,
          ultimaAtividade: firebaseFns.serverTimestamp()
        };

        // Agenda a marcação de offline caso a conexão caia.
        await firebaseFns.onDisconnect(presenceRef).set(
          offlineData
        );

        // Marca o aluno como online.
        await firebaseFns.set(presenceRef, {
          online: true,
          nome: userData.nome || user.displayName || "Aluno",
          tipo: "aluno",
          ultimaAtividade: firebaseFns.serverTimestamp()
        });

        console.log("Presença do aluno atualizada: online");

      } catch (error) {
        console.error(
          "Erro ao atualizar presença do aluno:",
          error
        );
      }
    }
  );
}


// ============================================================
// LOGOUT
// ============================================================

async function logoutStudent() {
  if (!auth || !firebaseFns) return;

  try {
    if (currentPresenceUid) {
      // Guarda os dados antes de limpar as variáveis.
      const uid = currentPresenceUid;
      const nome = currentPresenceName || "Aluno";

      // 1. Registra a saída no histórico.
      const logoutRef = firebaseFns.push(
        firebaseFns.ref(db, "historico/logouts")
      );

      await firebaseFns.set(logoutRef, {
        uid: uid,
        nome: nome,
        tipo: "aluno",
        horario: firebaseFns.serverTimestamp()
      });

      // 2. Encerra o monitoramento da conexão.
      if (unsubscribeStudentPresence) {
        unsubscribeStudentPresence();
        unsubscribeStudentPresence = null;
      }

      // 3. Marca o aluno como offline.
      const presenceRef = firebaseFns.ref(
        db,
        `presenca/${uid}`
      );

      await firebaseFns.set(presenceRef, {
        online: false,
        ultimaAtividade: firebaseFns.serverTimestamp()
      });

      // 4. Limpa os dados da sessão.
      currentPresenceUid = null;
      currentPresenceName = null;
      loginRegisteredUid = null;
    }

    // 5. Encerra a autenticação.
    await firebaseFns.signOut(auth);

    window.location.href = "login.html";

  } catch (error) {
    console.error("Erro ao sair:", error);

    alert("Não foi possível sair. Tente novamente.");
  }
}


 // ============================================================
 // ALTERAR SENHA DO ALUNO
 // ============================================================

function setupPasswordChange() {
  const toggleButton = $("#togglePasswordForm");
  const form = $("#changePasswordForm");
  const message = $("#passwordChangeMessage");
  const submitButton = $("#submitPasswordChange");

  if (!toggleButton || !form) return;

  toggleButton.addEventListener("click", () => {
    form.hidden = !form.hidden;
    toggleButton.setAttribute(
      "aria-expanded",
      String(!form.hidden)
    );
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const currentPassword = $("#currentPassword").value;
    const newPassword = $("#newPassword").value;
    const confirmNewPassword = $("#confirmNewPassword").value;

    message.textContent = "";
    message.style.color = "";

    if (newPassword.length < 6) {
      message.textContent = "A nova senha precisa ter pelo menos 6 caracteres.";
      return;
    }

    if (newPassword !== confirmNewPassword) {
      message.textContent = "A confirmação da nova senha não corresponde.";
      return;
    }

    const user = firebaseFns.getAuth
      ? firebaseFns.getAuth()
      : auth.currentUser;

    if (!user || !user.email) {
      message.textContent = "Não foi possível identificar sua conta. Entre novamente.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Salvando...";

    try {
      const credential = await firebaseFns.EmailAuthProvider.credential(
        user.email,
        currentPassword
      );

      await firebaseFns.reauthenticateWithCredential(user, credential);
      await firebaseFns.updatePassword(user, newPassword);

      message.style.color = "#22c55e";
      message.textContent = "Senha alterada com sucesso!";
      form.reset();
    } catch (error) {
      console.error("Erro ao alterar senha:", error);

      message.style.color = "#ef4444";

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/invalid-login-credentials"
      ) {
        message.textContent = "A senha atual está incorreta.";
      } else if (error.code === "auth/weak-password") {
        message.textContent = "Escolha uma senha mais forte.";
      } else if (error.code === "auth/requires-recent-login") {
        message.textContent = "Sua sessão expirou. Entre novamente e tente outra vez.";
      } else {
        message.textContent = "Não foi possível alterar a senha. Tente novamente.";
      }
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Salvar nova senha";
    }
  });
}


// ============================================================
// MONITORAR STATUS DO ALUNO EM TEMPO REAL
// ============================================================

function monitorStudentStatus(uid) {

  // Evita listeners duplicados
  if (unsubscribeStudentStatus) {
    unsubscribeStudentStatus();
    unsubscribeStudentStatus = null;
  }

  const userRef = firebaseFns.ref(
    db,
    `usuarios/${uid}/ativo`
  );

  unsubscribeStudentStatus = firebaseFns.onValue(
    userRef,

    async (snapshot) => {

      if (snapshot.val() !== true) {

        if (studentAccessBlocked) return;

        studentAccessBlocked = true;

        console.warn("Acesso do aluno desativado.");

        if (unsubscribeStudentStatus) {
          unsubscribeStudentStatus();
          unsubscribeStudentStatus = null;
        }

try {
  if (unsubscribeStudentPresence) {
    unsubscribeStudentPresence();
    unsubscribeStudentPresence = null;
  }

  const presenceRef = firebaseFns.ref(
    db,
    `presenca/${uid}`
  );

  await firebaseFns.set(presenceRef, {
    online: false,
    ultimaAtividade: firebaseFns.serverTimestamp()
  });

  currentPresenceUid = null;

  await firebaseFns.signOut(auth);

} catch (error) {
  console.error("Erro ao encerrar sessão:", error);
}

        showAccessMessage(
          "Seu acesso foi desativado pelo administrador."
        );
      }

    },

    async (error) => {

      console.error(
        "Erro ao monitorar status do aluno:",
        error
      );

      if (studentAccessBlocked) return;

      studentAccessBlocked = true;

      try {
        await firebaseFns.signOut(auth);
      } catch (signOutError) {
        console.error("Erro ao encerrar sessão:", signOutError);
      }

      showAccessMessage(
        "Não foi possível verificar seu acesso. Entre novamente."
      );

    }
  );

}

// ============================================================
// VERIFICAR USUÁRIO
// ============================================================

async function handleStudentAuth(user) {

  // ----------------------------------------------------------
  // NÃO ESTÁ LOGADO
  // ----------------------------------------------------------

if (!user) {

  if (unsubscribeStudentStatus) {
    unsubscribeStudentStatus();
    unsubscribeStudentStatus = null;
  }

  if (studentLoading) {
    studentLoading.classList.add("hidden");
  }

  window.location.href = "login.html";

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

    const userSnapshot =
      await firebaseFns.get(
        userRef
      );


    if (!userSnapshot.exists()) {

      await firebaseFns.signOut(
        auth
      );

      showAccessMessage(
        "Seu usuário não está cadastrado no sistema."
      );

      return;

    }


    const userData =
      userSnapshot.val();


    // --------------------------------------------------------
    // VERIFICAR ATIVO
    // --------------------------------------------------------

    if (userData.ativo !== true) {

      await firebaseFns.signOut(
        auth
      );

      showAccessMessage(
        "Seu acesso está desativado."
      );

      return;

    }


    // --------------------------------------------------------
    // VERIFICAR TIPO
    // --------------------------------------------------------

    if (userData.tipo !== "aluno") {

      console.warn(
        "Usuário tentou acessar a área do aluno:",
        userData.tipo
      );

      await firebaseFns.signOut(
        auth
      );

      showAccessMessage(
        "Esta área é exclusiva para alunos."
      );

      return;

    }


    // --------------------------------------------------------
    // BUSCAR DADOS DO ALUNO
    // --------------------------------------------------------

    const studentRef =
      firebaseFns.ref(
        db,
        `alunos/${user.uid}`
      );

    const studentSnapshot =
      await firebaseFns.get(
        studentRef
      );


    if (!studentSnapshot.exists()) {

      showAccessMessage(
        "Os dados do seu cadastro ainda não foram encontrados."
      );

      return;

    }


const studentData =
  studentSnapshot.val();

  currentPresenceName =
  studentData.nomeCompleto || userData.nome || "Aluno";

// Registra entrada apenas uma vez por sessão autenticada.
if (loginRegisteredUid !== user.uid) {
  const loginRef = firebaseFns.push(
    firebaseFns.ref(db, "historico/logins")
  );

  await firebaseFns.set(loginRef, {
    uid: user.uid,
    nome: currentPresenceName,
    email: user.email || "",
    tipo: "aluno",
    horario: firebaseFns.serverTimestamp()
  });

  loginRegisteredUid = user.uid;
}

// Inicia presença online
await startStudentPresence(user, userData);

monitorStudentStatus(user.uid);


// --------------------------------------------------------
// RENDERIZAR
// --------------------------------------------------------

renderStudent(
  studentData
);



await showFirstAccessWelcome(
  user.uid,
  userData,
  studentData
);



// --------------------------------------------------------
// CARREGAR AGENDA
// --------------------------------------------------------

await loadStudentAgenda(
  user.uid
);


console.log(
  "Área do aluno carregada:",
  studentData.nomeCompleto
);

hideStudentLoading();

} catch (error) {

  console.error(
    "Erro ao inicializar área do aluno:",
    error
  );

  if (studentLoading) {
    studentLoading.classList.add("hidden");
  }

  showAccessMessage(
    "Erro ao inicializar o sistema."
  );

}

}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

async function initStudentArea() {

  if (!FIREBASE_ENABLED) {

    showAccessMessage(
      "O Firebase não está configurado."
    );

    return;

  }


  try {

    const firebase =
      await initFirebase();


    if (!firebase) {

      showAccessMessage(
        "Não foi possível conectar ao Firebase."
      );

      return;

    }


    auth =
      firebase.auth;

    db =
      firebase.db;

    firebaseFns =
      firebase.firebaseFns;

      setupPasswordChange();


    // --------------------------------------------------------
    // BOTÃO SAIR
    // --------------------------------------------------------

    const logoutButton =
      $("#studentLogoutBtn");

    if (logoutButton) {

      logoutButton.addEventListener(
        "click",
        logoutStudent
      );

    }


    // --------------------------------------------------------
    // OBSERVAR LOGIN
    // --------------------------------------------------------

    firebaseFns.onAuthStateChanged(
      auth,
      handleStudentAuth
    );


  } catch (error) {

    console.error(
      "Erro ao inicializar área do aluno:",
      error
    );

    showAccessMessage(
      "Erro ao inicializar o sistema."
    );

  }

}


// ============================================================
// UTILITÁRIOS DA AGENDA
// ============================================================

function formatStudentDate(dateString) {

  if (!dateString) return "—";

  const parts =
    String(dateString).split("-");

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
// START
// ============================================================

initStudentArea();