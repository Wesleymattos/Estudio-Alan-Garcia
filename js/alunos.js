// ============================================================
// STUDIO ALAN GARCIA
// GESTÃO DE ALUNOS
// ============================================================

import {
  firebaseConfig,
  FIREBASE_ENABLED
} from "./firebase-config.js";


// ============================================================
// FIREBASE
// ============================================================

let db = null;
let auth = null;
let firebaseFns = null;

// ============================================================
// ESTADO DA EDIÇÃO
// ============================================================

let editingStudentUid = null;
let editingStudentData = null;


// ============================================================
// UTILITÁRIO
// ============================================================

const $ = (selector) =>
  document.querySelector(selector);


// ============================================================
// INICIALIZAR FIREBASE
// ============================================================

async function initFirebase() {

  if (!FIREBASE_ENABLED) {
    console.warn("Firebase não está configurado.");
    return;
  }

  try {

    const [
      firebaseApp,
      firebaseAuth,
      firebaseDatabase
    ] = await Promise.all([

      import(
        "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"
      ),

      import(
        "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"
      ),

      import(
        "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js"
      )

    ]);


    const app =
      firebaseApp.getApps().length
        ? firebaseApp.getApp()
        : firebaseApp.initializeApp(firebaseConfig);


    auth =
      firebaseAuth.getAuth(app);

    db =
      firebaseDatabase.getDatabase(app);


firebaseFns = {
  ref: firebaseDatabase.ref,
  set: firebaseDatabase.set,
  get: firebaseDatabase.get
};


    console.log(
      "Módulo de alunos conectado ao Firebase."
    );


  } catch (error) {

    console.error(
      "Erro ao inicializar Firebase no módulo de alunos:",
      error
    );

  }

}


// ============================================================
// MODAL
// ============================================================

function openStudentModal() {

  const modal =
    $("#studentModal");

  if (!modal) {
    return;
  }


  modal.hidden = false;

  document.body.style.overflow = "hidden";


// Oculta evolução do peso no cadastro de um novo aluno
const weightSection = $("#studentWeightEvolution");

if (weightSection) {
  weightSection.hidden = true;
}

  clearStudentMessage();

}



function closeStudentModal() {
  const modal = $("#studentModal");
  if (!modal) return;

  modal.hidden = true;
  document.body.style.overflow = "";

  // Limpa o estado da edição
  editingStudentUid = null;
  editingStudentData = null;

  // Restaura o formulário para novo cadastro
  $("#studentForm")?.reset();

  const emailInput = $("#studentEmail");
  if (emailInput) emailInput.readOnly = false;

  const passwordSection = $("#studentPassword")?.closest(
    ".student-form-section"
  );

  if (passwordSection) passwordSection.hidden = false;

  const password = $("#studentPassword");
  const passwordConfirm = $("#studentPasswordConfirm");

  if (password) {
    password.required = true;
    password.value = "";
  }

  if (passwordConfirm) {
    passwordConfirm.required = true;
    passwordConfirm.value = "";
  }

  const eyebrow = modal.querySelector(".student-modal-header .eyebrow");
  const title = modal.querySelector(".student-modal-header h2");
  const description = modal.querySelector(".student-modal-header p");

  if (eyebrow) eyebrow.textContent = "NOVO CADASTRO";
  if (title) title.textContent = "Cadastrar aluno";
  if (description) {
    description.textContent = "Preencha os dados do novo aluno.";
  }

  const saveButton = $("#saveStudentBtn");
  if (saveButton) {
    saveButton.innerHTML =
      '<i class="fa-solid fa-user-plus"></i> Cadastrar aluno';
    saveButton.disabled = false;
  }

  clearStudentMessage();
}




function renderStudentWeightHistory(history = {}) {
  const container = $("#studentWeightHistory");
  if (!container) return;

  container.replaceChildren();

  const entries = Object.entries(history || {})
    .map(([id, item]) => ({ id, ...item }))
    .filter(item => Number(item.peso) > 0)
    .sort((a, b) => {
      return new Date(b.data).getTime() - new Date(a.data).getTime();
    });

  if (!entries.length) {
    const message = document.createElement("p");
    message.textContent = "Nenhuma pesagem registrada.";
    container.appendChild(message);
    return;
  }

  entries.forEach(item => {
    const row = document.createElement("p");

    const date = item.data
      ? new Date(`${item.data}T00:00:00`).toLocaleDateString("pt-BR")
      : "Data não informada";

    row.textContent = `${date} — ${Number(item.peso).toFixed(1)} kg`;

    container.appendChild(row);
  });
}


/**
 * Abre o formulário para editar um aluno existente.
 */
function openStudentEditModal(student) {
  if (!student || !student.uid) {
    alert("Não foi possível identificar o aluno.");
    return;
  }

  editingStudentUid = student.uid;
  editingStudentData = student;

  const modal = $("#studentModal");
  if (!modal) return;

  // Atualiza o título do modal
  const eyebrow = modal.querySelector(".eyebrow");
  const title = modal.querySelector(".student-modal-header h2");
  const description = modal.querySelector(".student-modal-header p");

  if (eyebrow) eyebrow.textContent = "EDITAR CADASTRO";
  if (title) title.textContent = "Editar aluno";
  if (description) description.textContent = "Altere os dados cadastrais do aluno.";

  // Dados pessoais
  $("#studentName").value = student.nomeCompleto || "";
  $("#studentEmail").value = student.email || "";
  $("#studentWhatsapp").value = student.whatsapp || "";
  $("#studentCpf").value = student.cpf || "";
  $("#studentBirthDate").value = student.dataNascimento || "";
  $("#studentAge").value = student.idade ?? "";

  // Endereço
  $("#studentStreet").value = student.endereco?.rua || "";
  $("#studentNumber").value = student.endereco?.numero || "";
  $("#studentNeighborhood").value = student.endereco?.bairro || "";
  $("#studentCity").value = student.endereco?.cidade || "";
  $("#studentState").value = student.endereco?.estado || "";

  // Informações do aluno
  $("#studentInitialWeight").value =
    student.peso?.pesoInicial ?? "";

    // Evolução do peso
const weightSection = $("#studentWeightEvolution");

if (weightSection) {
  weightSection.hidden = false;
}

$("#studentCurrentWeight").value =
  student.peso?.pesoAtual ?? "";

$("#studentNewWeight").value = "";

$("#studentWeightDate").value =
  new Date().toLocaleDateString("en-CA");

renderStudentWeightHistory(student.peso?.historico || {});

  $("#studentGoal").value = student.objetivo || "";
  $("#studentObservation").value = student.observacao || "";

  // Não permitir alterar a conta nesta etapa
  $("#studentEmail").readOnly = true;

  const passwordSection = $("#studentPassword")?.closest(
    ".student-form-section"
  );

  if (passwordSection) {
    passwordSection.hidden = true;
  }

  $("#studentPassword").required = false;
  $("#studentPasswordConfirm").required = false;
  $("#studentPassword").value = "";
  $("#studentPasswordConfirm").value = "";

  // Modo de edição
  const saveButton = $("#saveStudentBtn");

  if (saveButton) {
    saveButton.innerHTML =
      '<i class="fa-solid fa-floppy-disk"></i> Salvar alterações';
  }

  modal.hidden = false;
  document.body.style.overflow = "hidden";

  clearStudentMessage();
}



// ============================================================
// MENSAGENS
// ============================================================

function clearStudentMessage() {

  const element =
    $("#studentFormMessage");

  if (!element) {
    return;
  }


  element.textContent = "";

  element.className =
    "form-message";

}


function setStudentMessage(
  message,
  type = ""
) {

  const element =
    $("#studentFormMessage");

  if (!element) {
    return;
  }


  element.textContent =
    message;

  element.className =
    `form-message ${type}`;

}


// ============================================================
// CALCULAR IDADE
// ============================================================

function calculateStudentAge() {

  const birthDate =
    $("#studentBirthDate")?.value;

  const ageInput =
    $("#studentAge");


  if (!birthDate || !ageInput) {
    return;
  }


  const birth =
    new Date(
      `${birthDate}T00:00:00`
    );

  const today =
    new Date();


  let age =
    today.getFullYear() -
    birth.getFullYear();


  const monthDifference =
    today.getMonth() -
    birth.getMonth();


  if (
    monthDifference < 0 ||
    (
      monthDifference === 0 &&
      today.getDate() < birth.getDate()
    )
  ) {

    age--;

  }


  ageInput.value =
    age >= 0 ? age : "";

}





async function updateStudent(event) {
  if (event) event.preventDefault();

  if (!firebaseFns || !db || !auth?.currentUser) {
    setStudentMessage(
      "Sua sessão expirou ou o Firebase não está disponível.",
      "error"
    );
    return;
  }

  if (!editingStudentUid || !editingStudentData) {
    setStudentMessage("Nenhum aluno selecionado para edição.", "error");
    return;
  }

  const name = $("#studentName").value.trim();
  const whatsapp = $("#studentWhatsapp").value.trim();
  const cpf = $("#studentCpf").value.trim();
  const birthDate = $("#studentBirthDate").value;
  const age = Number($("#studentAge").value || 0);

  const street = $("#studentStreet").value.trim();
  const number = $("#studentNumber").value.trim();
  const neighborhood = $("#studentNeighborhood").value.trim();
  const city = $("#studentCity").value.trim();
  const state = $("#studentState").value.trim().toUpperCase();

  const goal = $("#studentGoal").value;
  const observation = $("#studentObservation").value.trim();

  const initialWeight = Number($("#studentInitialWeight").value || 0);

  const newWeightValue = $("#studentNewWeight").value;
const newWeightDate = $("#studentWeightDate").value;

const newWeight = newWeightValue === ""
  ? null
  : Number(newWeightValue);

// Valida se os dois campos foram preenchidos juntos
if (
  (newWeightValue !== "" && !newWeightDate) ||
  (newWeightValue === "" && newWeightDate)
) {
  setStudentMessage(
    "Informe o peso e a data da nova pesagem.",
    "error"
  );
  return;
}

if (newWeight !== null && (!Number.isFinite(newWeight) || newWeight <= 0)) {
  setStudentMessage("Informe um peso válido.", "error");
  return;
}

  if (!name || !birthDate) {
    setStudentMessage("Preencha o nome e a data de nascimento.", "error");
    return;
  }

  const saveButton = $("#saveStudentBtn");
  if (saveButton) {
    saveButton.disabled = true;
    saveButton.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';
  }

  try {
    const previous = editingStudentData;
    const now = new Date().toISOString();

    const previousWeight = previous.peso || {};

    const studentData = {
      ...previous,
      nomeCompleto: name,
      email: previous.email,
      whatsapp,
      cpf,
      dataNascimento: birthDate,
      idade: age,
      endereco: {
        rua: street,
        numero: number,
        bairro: neighborhood,
        cidade: city,
        estado: state
      },
      objetivo: goal,
      observacao: observation,
      
peso: {
  ...previousWeight,

  pesoInicial: initialWeight,

  dataPesoInicial:
    initialWeight > 0
      ? (previousWeight.dataPesoInicial || now)
      : previousWeight.dataPesoInicial || "",

  pesoAtual:
    newWeight !== null
      ? newWeight
      : (previousWeight.pesoAtual ?? initialWeight),

  dataPesoAtual:
    newWeight !== null
      ? newWeightDate
      : (
          previousWeight.dataPesoAtual ||
          previousWeight.dataPesoInicial ||
          (initialWeight > 0 ? now : "")
        ),

  historico: {
    ...(previousWeight.historico || {}),
    ...(newWeight !== null
      ? {
          [Date.now()]: {
            peso: newWeight,
            data: newWeightDate,
            registradoEm: now
          }
        }
      : {})
  }
}

    };

    // Salva os dados atualizados do aluno, incluindo o histórico de peso
await firebaseFns.set(
  firebaseFns.ref(db, `alunos/${editingStudentUid}`),
  studentData
);

// Busca os dados atuais da conta do aluno
const userSnapshot = await firebaseFns.get(
  firebaseFns.ref(db, `usuarios/${editingStudentUid}`)
);

const userData = userSnapshot.exists()
  ? userSnapshot.val()
  : {};

// Atualiza os dados preservando os campos existentes
await firebaseFns.set(
  firebaseFns.ref(db, `usuarios/${editingStudentUid}`),
  {
    ...userData,
    nome: name,
    email: previous.email,
    tipo: "aluno",
    ativo: previous.status !== "inativo",
    dataCadastro: userData.dataCadastro || previous.dataCadastro || now,
    boasVindasVistas: userData.boasVindasVistas ?? false
  }
);

    setStudentMessage("Cadastro atualizado com sucesso!", "success");

    window.dispatchEvent(new CustomEvent("studentCreated"));

    await new Promise(resolve => setTimeout(resolve, 700));

    $("#studentForm")?.reset();
    closeStudentModal();

    editingStudentUid = null;
    editingStudentData = null;

    $("#studentEmail").readOnly = false;

    const passwordSection = $("#studentPassword")?.closest(
      ".student-form-section"
    );
    if (passwordSection) passwordSection.hidden = false;

    const eyebrow = $("#studentModal .student-modal-header .eyebrow");
    const title = $("#studentModal .student-modal-header h2");
    const description = $("#studentModal .student-modal-header p");

    if (eyebrow) eyebrow.textContent = "NOVO CADASTRO";
    if (title) title.textContent = "Cadastrar aluno";
    if (description) description.textContent = "Preencha os dados do novo aluno.";

    alert("Cadastro do aluno atualizado com sucesso!");

  } catch (error) {
    console.error("Erro ao atualizar aluno:", error);
    setStudentMessage(
      "Não foi possível salvar as alterações. Verifique o console.",
      "error"
    );
  } finally {
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Salvar alterações';
    }
  }
}



// ============================================================
// CADASTRAR ALUNO
// ============================================================

async function createStudent(event) {

  event.preventDefault();

  
  // Se estiver editando, utiliza a rotina de edição.
  if (editingStudentUid) {
    await updateStudent(event);
    return;
  }



  if (!firebaseFns || !db || !auth) {

    setStudentMessage(
      "Firebase ainda não está disponível.",
      "error"
    );

    return;
  }


  /*
   * O usuário atual precisa ser o administrador.
   */

  if (!auth.currentUser) {

    setStudentMessage(
      "Sua sessão expirou. Faça login novamente.",
      "error"
    );

    return;
  }


  const name =
    $("#studentName")?.value.trim();

  const email =
    $("#studentEmail")?.value.trim();

  const whatsapp =
    $("#studentWhatsapp")?.value.trim();

  const cpf =
    $("#studentCpf")?.value.trim();

  const birthDate =
    $("#studentBirthDate")?.value;

  const age =
    Number(
      $("#studentAge")?.value || 0
    );

  const street =
    $("#studentStreet")?.value.trim();

  const number =
    $("#studentNumber")?.value.trim();

  const neighborhood =
    $("#studentNeighborhood")?.value.trim();

  const city =
    $("#studentCity")?.value.trim();

  const state =
    $("#studentState")?.value.trim().toUpperCase();

  const initialWeight =
    Number(
      $("#studentInitialWeight")?.value || 0
    );

  const goal =
    $("#studentGoal")?.value;

  const observation =
    $("#studentObservation")?.value.trim();

  const password =
    $("#studentPassword")?.value;

  const passwordConfirm =
    $("#studentPasswordConfirm")?.value;


  // -----------------------------------------
  // VALIDAÇÕES
  // -----------------------------------------

  if (
    !name ||
    !email ||
    !birthDate
  ) {

    setStudentMessage(
      "Preencha os campos obrigatórios.",
      "error"
    );

    return;
  }


  if (password.length < 6) {

    setStudentMessage(
      "A senha precisa ter pelo menos 6 caracteres.",
      "error"
    );

    return;
  }


  if (password !== passwordConfirm) {

    setStudentMessage(
      "As senhas não são iguais.",
      "error"
    );

    return;
  }


  const saveButton =
    $("#saveStudentBtn");


  if (saveButton) {

    saveButton.disabled = true;

    saveButton.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Cadastrando...
    `;

  }


  let secondaryApp = null;
  let secondaryAuth = null;
  let createdUser = null;


  try {

    /*
     * --------------------------------------------------------
     * IMPORTANTE
     *
     * Usamos uma segunda instância do Firebase.
     *
     * Assim criamos o aluno sem deslogar o administrador.
     * --------------------------------------------------------
     */

    const firebaseApp =
      await import(
        "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"
      );

    const firebaseAuth =
      await import(
        "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"
      );


    secondaryApp =
      firebaseApp.initializeApp(
        firebaseConfig,
        `student-${Date.now()}`
      );


    secondaryAuth =
      firebaseAuth.getAuth(
        secondaryApp
      );


    setStudentMessage(
      "Criando acesso do aluno..."
    );


    const credential =
      await firebaseAuth.createUserWithEmailAndPassword(
        secondaryAuth,
        email,
        password
      );


    createdUser =
      credential.user;


    const uid =
      createdUser.uid;


    const now =
      new Date().toISOString();


    // -----------------------------------------
    // DADOS DO ALUNO
    // -----------------------------------------

    const studentData = {

      nomeCompleto: name,

      email,

      whatsapp,

      cpf,

      endereco: {

        rua: street,

        numero: number,

        bairro: neighborhood,

        cidade: city,

        estado: state

      },

      idade: age,

      dataNascimento: birthDate,

      objetivo: goal,

      peso: {

        pesoInicial: initialWeight,

        dataPesoInicial:
          initialWeight > 0
            ? now
            : "",

        pesoAtual: initialWeight,

        dataPesoAtual:
          initialWeight > 0
            ? now
            : ""

      },

      observacao: observation,

      status: "ativo",

      dataCadastro: now

    };


    // -----------------------------------------
    // USUÁRIO DO SISTEMA
    // -----------------------------------------


const userData = {

  nome: name,

  email,

  tipo: "aluno",

  ativo: true,

  dataCadastro: now,

  boasVindasVistas: false

};



    setStudentMessage(
      "Salvando dados do aluno..."
    );


    /*
     * --------------------------------------------------------
     * IMPORTANTE
     *
     * Aqui usamos o AUTH PRINCIPAL.
     *
     * Portanto o administrador continua logado.
     * --------------------------------------------------------
     */

    await firebaseFns.set(
      firebaseFns.ref(
        db,
        `alunos/${uid}`
      ),
      studentData
    );


    await firebaseFns.set(
      firebaseFns.ref(
        db,
        `usuarios/${uid}`
      ),
      userData
    );


    setStudentMessage(
      "Aluno cadastrado com sucesso!",
      "success"
    );

    window.dispatchEvent(
  new CustomEvent("studentCreated")
);


    await new Promise(
      resolve =>
        setTimeout(
          resolve,
          1000
        )
    );


    $("#studentForm")?.reset();

    closeStudentModal();


    alert(
      `Aluno ${name} cadastrado com sucesso!`
    );


  } catch (error) {

    console.error(
      "Erro ao cadastrar aluno:",
      error
    );


    /*
     * Se criou o usuário no Authentication,
     * mas falhou no banco, tentamos desfazer.
     */

    if (createdUser) {

      try {

        await firebaseAuth.deleteUser(
          createdUser
        );

      } catch (rollbackError) {

        console.error(
          "Erro ao desfazer usuário:",
          rollbackError
        );

      }

    }


    let message =
      "Não foi possível cadastrar o aluno.";


    switch (error.code) {

      case "auth/email-already-in-use":

        message =
          "Este e-mail já está cadastrado.";

        break;


      case "auth/invalid-email":

        message =
          "O e-mail informado é inválido.";

        break;


      case "auth/weak-password":

        message =
          "A senha informada é muito fraca.";

        break;


      case "PERMISSION_DENIED":

        message =
          "O Firebase recusou a gravação.";

        break;

    }


    setStudentMessage(
      message,
      "error"
    );


  } finally {

    if (secondaryAuth) {

      try {

        await firebaseAuth.signOut(
          secondaryAuth
        );

      } catch {}

    }


    if (secondaryApp) {

      try {

        await firebaseApp.deleteApp(
          secondaryApp
        );

      } catch {}

    }


    if (saveButton) {

      saveButton.disabled = false;

      saveButton.innerHTML = `
        <i class="fa-solid fa-user-plus"></i>
        Cadastrar aluno
      `;

    }

  }

}


// ============================================================
// EVENTOS
// ============================================================

function initStudentEvents() {

  const newStudentBtn =
    $("#newStudentBtn");

  const studentForm =
    $("#studentForm");

  const closeButton =
    $("#closeStudentModal");

  const cancelButton =
    $("#cancelStudentBtn");

  const overlay =
    $(".student-modal-overlay");

  const birthDate =
    $("#studentBirthDate");


  // -----------------------------------------
  // NOVO ALUNO
  // -----------------------------------------

  if (newStudentBtn) {

    newStudentBtn.addEventListener(
      "click",
      openStudentModal
    );

  }


  // -----------------------------------------
  // FORMULÁRIO
  // -----------------------------------------

  if (studentForm) {

    studentForm.addEventListener(
      "submit",
      createStudent
    );

  }


  // -----------------------------------------
  // FECHAR
  // -----------------------------------------

  if (closeButton) {

    closeButton.addEventListener(
      "click",
      closeStudentModal
    );

  }


  if (cancelButton) {

    cancelButton.addEventListener(
      "click",
      closeStudentModal
    );

  }


  if (overlay) {

    overlay.addEventListener(
      "click",
      closeStudentModal
    );

  }


  // -----------------------------------------
  // IDADE
  // -----------------------------------------

  if (birthDate) {

    birthDate.addEventListener(
      "change",
      calculateStudentAge
    );

  }

}


// ============================================================
// INICIALIZAÇÃO
// ============================================================


document.addEventListener("DOMContentLoaded", () => {
  initStudentEvents();
  initFirebase();

  window.addEventListener("editStudentRequested", (event) => {
    openStudentEditModal(event.detail);
  });
});
