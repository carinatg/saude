/* =========================================================
   saúde — lógica do app
   Tudo roda no navegador, sem servidor:
   - textos e números ficam no localStorage
   - arquivos (PDFs e fotos) ficam no IndexedDB

   Organização deste arquivo:
    1. Constantes (listas fixas usadas no app)
    2. Dados: carregar, salvar e estrutura inicial
    3. Arquivos anexados (IndexedDB)
    4. Ajudantes de data, número e texto
    5. Navegação e desenho da tela
    6. Tela: Visão geral
    7. Tela: Consultas
    8. Tela: Exames
    9. Tela: Corpo
   10. Tela: Hábitos
   11. Tela: Plano alimentar
   11A–11H. Telas: Perguntas, Sono e humor, Ciclo, Medicamentos,
            Vacinas, Ficha de emergência, cartões extras e menu "Mais"
   12. Gráficos (SVG feitos à mão)
   13. Janela modal, avisos e menu de dados
   14. Dados de exemplo
   15. Ações dos botões e início do app
   ========================================================= */

'use strict';

/* ---------- 1. Constantes ---------- */

const STORAGE_KEY = 'saude-app-dados';
const DEFAULT_PLAN_YEAR = 2027;

const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const WEEKDAY_NAMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const APPOINTMENT_STATUS = { quero: 'Quero ir', agendada: 'Agendada', feita: 'Feita' };
const EXAM_EVALUATIONS = { normal: 'Normal', atencao: 'Atenção', alterado: 'Alterado' };
const MEAL_ADHERENCE = { sim: 'Segui o plano', parcial: 'Em parte', nao: 'Fora do plano' };

// Especialidades oferecidas no botão "Adicionar check-up completo".
// As marcadas com suggested: true já vêm selecionadas.
const CHECKUP_SPECIALTIES = [
  { name: 'Clínico geral', suggested: true },
  { name: 'Dentista', suggested: true },
  { name: 'Oftalmologista', suggested: true },
  { name: 'Dermatologista', suggested: true },
  { name: 'Cardiologista', suggested: true },
  { name: 'Ginecologista', suggested: false },
  { name: 'Urologista', suggested: false },
  { name: 'Nutricionista', suggested: false },
  { name: 'Endocrinologista', suggested: false },
  { name: 'Psicólogo(a)', suggested: false },
];

const SPECIALTY_SUGGESTIONS = [
  'Clínico geral', 'Dentista', 'Oftalmologista', 'Dermatologista', 'Cardiologista',
  'Ginecologista', 'Urologista', 'Nutricionista', 'Endocrinologista', 'Psicólogo(a)',
  'Psiquiatra', 'Ortopedista', 'Otorrinolaringologista', 'Gastroenterologista',
  'Fisioterapeuta', 'Mastologista', 'Neurologista', 'Reumatologista', 'Pneumologista',
];

// Exames comuns: aparecem como sugestão ao digitar o nome (com a unidade usual)
const COMMON_EXAMS = [
  { name: 'Hemograma completo', unit: '' },
  { name: 'Glicemia em jejum', unit: 'mg/dL' },
  { name: 'Hemoglobina glicada (HbA1c)', unit: '%' },
  { name: 'Colesterol total', unit: 'mg/dL' },
  { name: 'Colesterol LDL', unit: 'mg/dL' },
  { name: 'Colesterol HDL', unit: 'mg/dL' },
  { name: 'Triglicerídeos', unit: 'mg/dL' },
  { name: 'TSH', unit: 'mUI/L' },
  { name: 'T4 livre', unit: 'ng/dL' },
  { name: 'Vitamina D (25-OH)', unit: 'ng/mL' },
  { name: 'Vitamina B12', unit: 'pg/mL' },
  { name: 'Ferritina', unit: 'ng/mL' },
  { name: 'Creatinina', unit: 'mg/dL' },
  { name: 'Ureia', unit: 'mg/dL' },
  { name: 'TGO (AST)', unit: 'U/L' },
  { name: 'TGP (ALT)', unit: 'U/L' },
  { name: 'Ácido úrico', unit: 'mg/dL' },
  { name: 'PCR (proteína C reativa)', unit: 'mg/L' },
  { name: 'Urina tipo 1 (EAS)', unit: '' },
  { name: 'Papanicolau', unit: '' },
  { name: 'Mamografia', unit: '' },
  { name: 'PSA', unit: 'ng/mL' },
  { name: 'Eletrocardiograma', unit: '' },
  { name: 'Ultrassom de abdome', unit: '' },
  { name: 'Densitometria óssea', unit: '' },
  { name: 'Teste ergométrico', unit: '' },
  { name: 'Insulina', unit: '' },
  { name: 'Glicose', unit: 'mg/dL' },
  { name: 'Gama GT', unit: 'U/L' },
  { name: 'Apolipoproteína A1 (APO-A1)', unit: '' },
  { name: 'Apolipoproteína B (APO-B)', unit: '' },
  { name: 'Lipoproteína (a)', unit: '' },
  { name: 'Homocisteína', unit: '' },
  { name: 'PCR ultrassensível', unit: 'mg/L' },
  { name: 'T3 livre', unit: '' },
  { name: 'PTH (paratormônio)', unit: '' },
  { name: 'Tireoglobulina', unit: '' },
  { name: 'Ácido fólico', unit: '' },
  { name: 'Selênio', unit: '' },
  { name: 'Zinco', unit: '' },
  { name: 'Magnésio', unit: '' },
  { name: 'Cálcio iônico', unit: '' },
  { name: 'Retinol (vitamina A)', unit: '' },
];

// Nomes que aparecem de jeitos diferentes nos pedidos médicos → nome padrão do app
// (assim os resultados do mesmo exame ficam agrupados no histórico)
const EXAM_ALIASES = {
  'ldl': 'Colesterol LDL',
  'hdl': 'Colesterol HDL',
  'colesterol ldl': 'Colesterol LDL',
  'colesterol hdl': 'Colesterol HDL',
  'triglicerides': 'Triglicerídeos',
  'hemoglobina glicada': 'Hemoglobina glicada (HbA1c)',
  'hba1c': 'Hemoglobina glicada (HbA1c)',
  'tgp/alt': 'TGP (ALT)',
  'tgp': 'TGP (ALT)',
  'alt': 'TGP (ALT)',
  'tgo/ast': 'TGO (AST)',
  'tgo': 'TGO (AST)',
  'ast': 'TGO (AST)',
  '25-oh vitamina d': 'Vitamina D (25-OH)',
  'vitamina d': 'Vitamina D (25-OH)',
  'vitamina d 25-oh': 'Vitamina D (25-OH)',
  't4 l': 'T4 livre',
  't4l': 'T4 livre',
  't3 l': 'T3 livre',
  't3l': 'T3 livre',
  'apo-a1': 'Apolipoproteína A1 (APO-A1)',
  'apo a1': 'Apolipoproteína A1 (APO-A1)',
  'apo-b': 'Apolipoproteína B (APO-B)',
  'apo b': 'Apolipoproteína B (APO-B)',
  'lipoproteina a': 'Lipoproteína (a)',
  'lipoproteina (a)': 'Lipoproteína (a)',
  'proteina c reativa ultra sensivel': 'PCR ultrassensível',
  'proteina c reativa ultrassensivel': 'PCR ultrassensível',
  'pcr ultrassensivel': 'PCR ultrassensível',
  'pcr-us': 'PCR ultrassensível',
  'gama gt': 'Gama GT',
  'ggt': 'Gama GT',
  'pth': 'PTH (paratormônio)',
  'retinol': 'Retinol (vitamina A)',
  'b12': 'Vitamina B12',
};

const HABIT_EMOJIS = ['💪', '💧', '😴', '🥗', '🧘', '🚶', '🍎', '📖', '☀️', '🦷', '💊', '🧴'];

const MOOD_OPTIONS = [
  { value: 1, emoji: '😣', label: 'Muito mal' },
  { value: 2, emoji: '😕', label: 'Mal' },
  { value: 3, emoji: '😐', label: 'Neutro' },
  { value: 4, emoji: '🙂', label: 'Bem' },
  { value: 5, emoji: '😄', label: 'Ótimo' },
];
const SLEEP_QUALITY = { 1: 'Péssimo', 2: 'Ruim', 3: 'Regular', 4: 'Bom', 5: 'Ótimo' };

const FLOW_LABELS = { escape: 'Escape', leve: 'Leve', moderado: 'Moderado', intenso: 'Intenso' };
const CYCLE_SYMPTOMS = ['Cólica', 'Dor de cabeça', 'Inchaço', 'Sensibilidade nos seios', 'Acne', 'Cansaço',
  'Irritabilidade', 'Tristeza', 'Ansiedade', 'Desejo por doces', 'Dor lombar', 'Náusea'];

// Vacinas comuns. boosterMonths = intervalo usual até a próxima dose (null = depende do esquema)
const VACCINE_SUGGESTIONS = [
  { name: 'Gripe (influenza)', boosterMonths: 12, note: 'Costuma ser anual — a data sugerida é daqui a 12 meses.' },
  { name: 'COVID-19', boosterMonths: 12, note: 'Os reforços seguem o calendário vigente — confirme na unidade de saúde.' },
  { name: 'dT (difteria e tétano)', boosterMonths: 120, note: 'O reforço costuma ser a cada 10 anos — data sugerida automaticamente.' },
  { name: 'Hepatite B', boosterMonths: null, note: 'Esquema em doses — informe a data da próxima, se houver.' },
  { name: 'Febre amarela', boosterMonths: null, note: 'Confirme com o profissional de saúde se há nova dose indicada.' },
  { name: 'Tríplice viral (sarampo, caxumba e rubéola)', boosterMonths: null, note: 'Esquema conforme a idade — confirme na unidade de saúde.' },
  { name: 'HPV', boosterMonths: null, note: 'Esquema conforme a idade — informe a próxima dose, se houver.' },
  { name: 'Hepatite A', boosterMonths: null, note: '' },
  { name: 'Pneumocócica', boosterMonths: null, note: '' },
  { name: 'Herpes-zóster', boosterMonths: null, note: '' },
  { name: 'Dengue', boosterMonths: null, note: 'Esquema em doses — informe a data da próxima.' },
  { name: 'Meningocócica', boosterMonths: null, note: '' },
];
const VACCINE_DOSES = ['Dose única', '1ª dose', '2ª dose', '3ª dose', 'Reforço', 'Dose anual'];
const BLOOD_TYPES = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'];

// Ícones de traço fino usados dentro das telas
const ICONS = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.4 8.4a1.7 1.7 0 0 1-2.4-2.4L15 7"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  spread: '<svg viewBox="0 0 24 24"><path d="M4 12h16M4 12l3-3M4 12l3 3M20 12l-3-3M20 12l-3 3"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M5 20h14"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

/* ---------- 2. Dados ---------- */

// Estrutura vazia: é assim que os dados começam
function createEmptyData() {
  return {
    settings: {
      planYear: DEFAULT_PLAN_YEAR,
      heightCm: null,
      goalWeight: null,
      goalBodyFat: null,
      defaultReturnMonths: 12,
      sleepGoalHours: 7,
      hiddenViews: [],  // seções escondidas do menu
    },
    appointments: [], // consultas
    exams: [],        // exames (a fazer e realizados)
    bodyRecords: [],  // registros de peso, gordura e cintura
    habits: [],       // hábitos
    habitChecks: {},  // dias marcados: { "idDoHabito|2027-01-04": true }
    mealPlan: { attachments: [], notes: '', meals: [] }, // plano da nutricionista
    mealLogs: [],     // registros das refeições
    questions: [],    // perguntas para levar às consultas
    dailyLogs: {},    // sono e humor: { "2027-01-04": { sleepHours, sleepQuality, mood, note } }
    periods: [],      // menstruações: { startDate, endDate }
    cycleDays: {},    // sintomas por dia: { "2027-01-04": { flow, symptoms, note } }
    medications: [],  // medicamentos e suplementos
    medicationChecks: {}, // doses tomadas: { "idDoRemedio|2027-01-04|08:00": true }
    vaccines: [],     // doses de vacinas aplicadas
    vaccineCardAttachments: [], // foto/PDF da carteira de vacinação
    emergencyCard: {  // ficha de emergência
      fullName: '', birthDate: '', bloodType: '', organDonor: '', allergies: '', conditions: '',
      healthPlan: '', healthPlanNumber: '', susCard: '', doctorName: '', doctorPhone: '', notes: '', contacts: [],
    },
  };
}

function loadData() {
  try {
    const savedText = localStorage.getItem(STORAGE_KEY);
    if (!savedText) return createEmptyData();
    const saved = JSON.parse(savedText);
    const empty = createEmptyData();
    // Mistura com a estrutura vazia para não quebrar se faltar algum campo
    return {
      ...empty,
      ...saved,
      settings: { ...empty.settings, ...saved.settings },
      mealPlan: { ...empty.mealPlan, ...saved.mealPlan },
      emergencyCard: { ...empty.emergencyCard, ...saved.emergencyCard },
    };
  } catch (error) {
    console.error('Não foi possível ler os dados salvos', error);
    return createEmptyData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

function isDataEmpty() {
  return appData.appointments.length === 0 && appData.exams.length === 0 &&
    appData.bodyRecords.length === 0 && appData.habits.length === 0 &&
    appData.mealPlan.meals.length === 0 && appData.questions.length === 0 &&
    Object.keys(appData.dailyLogs).length === 0 && appData.periods.length === 0 &&
    appData.medications.length === 0 && appData.vaccines.length === 0 && isEmergencyCardEmpty();
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- 3. Arquivos anexados (IndexedDB) ---------- */

// O IndexedDB guarda arquivos grandes. Cada arquivo vira um registro
// { id, name, type, size, blob }. Nos dados de texto guardamos só { id, name, type }.
const fileStorage = {
  database: null,

  open() {
    if (this.database) return Promise.resolve(this.database);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('saude-arquivos', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('arquivos', { keyPath: 'id' });
      request.onsuccess = () => { this.database = request.result; resolve(this.database); };
      request.onerror = () => reject(request.error);
    });
  },

  async run(mode, work) {
    const database = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('arquivos', mode);
      const request = work(transaction.objectStore('arquivos'));
      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error);
    });
  },

  async save(file) {
    const record = { id: createId(), name: file.name, type: file.type, size: file.size, blob: file, savedAt: new Date().toISOString() };
    await this.run('readwrite', (store) => store.put(record));
    return { id: record.id, name: record.name, type: record.type };
  },

  get(id) { return this.run('readonly', (store) => store.get(id)); },
  remove(id) { return this.run('readwrite', (store) => store.delete(id)); },
  clear() { return this.run('readwrite', (store) => store.clear()); },
};

// Salva vários arquivos de um <input type="file"> e devolve a lista de anexos
async function saveFiles(fileList) {
  const attachments = [];
  for (const file of Array.from(fileList || [])) {
    attachments.push(await fileStorage.save(file));
  }
  return attachments;
}

function attachmentChipsHtml(attachments) {
  if (!attachments || attachments.length === 0) return '';
  return `<div class="file-list">${attachments.map((file) => `
    <button type="button" class="file-chip" data-action="preview-file" data-id="${file.id}" title="${escapeHtml(file.name)}">
      ${ICONS.clip}<span>${escapeHtml(file.name)}</span>
    </button>`).join('')}</div>`;
}

/* ---------- 4. Ajudantes de data, número e texto ---------- */

// Datas são guardadas como texto "AAAA-MM-DD" para evitar problemas de fuso horário
function toIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
function todayIso() { return toIsoDate(new Date()); }
function parseIsoDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
function addMonthsIso(isoDate, months) {
  const date = parseIsoDate(isoDate);
  const result = new Date(date.getFullYear(), date.getMonth() + Number(months), 1);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), lastDay));
  return toIsoDate(result);
}
function getMonday(date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const weekday = (result.getDay() + 6) % 7; // segunda = 0
  return addDays(result, -weekday);
}
function formatDate(isoDate) {
  if (!isoDate) return '';
  return parseIsoDate(isoDate).toLocaleDateString('pt-BR');
}
function formatShortDate(isoDate) {
  return parseIsoDate(isoDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
function formatLongDate(isoDate) {
  return parseIsoDate(isoDate).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
}
function monthYearLabel(isoDate) {
  const date = parseIsoDate(isoDate);
  return `${MONTH_NAMES[date.getMonth()].toLowerCase()} de ${date.getFullYear()}`;
}

// Mês "em foco" de um ano: o mês atual, ou janeiro se o ano ainda não começou
function getFocusMonth(year) {
  const now = new Date();
  if (now.getFullYear() === year) return now.getMonth();
  return now.getFullYear() < year ? 0 : 11;
}

function formatNumber(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: decimals });
}
function parseNumber(text) {
  if (text === null || text === undefined || String(text).trim() === '') return null;
  const value = parseFloat(String(text).replace(',', '.'));
  return Number.isNaN(value) ? null : value;
}

// Evita que textos digitados quebrem o HTML
function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]));
}
function normalizeName(text) {
  return String(text || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function emptyStateHtml(emoji, title, text, compact = false) {
  return `<div class="empty-state ${compact ? 'compact' : ''}">
    <span class="empty-emoji">${emoji}</span>
    <strong>${title}</strong>
    ${text ? `<span>${text}</span>` : ''}
  </div>`;
}

function progressBarHtml(percent, extraClass = '') {
  const safePercent = Math.max(0, Math.min(100, percent));
  return `<div class="progress ${extraClass}"><div class="progress-fill" style="width:${safePercent}%"></div></div>`;
}

/* ---------- 5. Navegação e desenho da tela ---------- */

let appData = loadData();
let currentView = 'overview';
let viewYear = appData.settings.planYear;          // ano mostrado em Visão geral e Consultas
let habitWeekStart = getMonday(new Date());        // semana mostrada em Hábitos
let mealLogDate = todayIso();                      // dia mostrado no registro de refeições
let dailyLogDate = todayIso();                     // dia mostrado em Sono e humor
let medicationDate = todayIso();                   // dia mostrado em Medicamentos
let cycleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); // mês do calendário do ciclo

function yearPhrase(year) {
  const currentYear = new Date().getFullYear();
  if (year > currentYear) return `${year} vai ser o meu ano de cuidar da minha saúde.`;
  if (year === currentYear) return `${year} é o meu ano de cuidar da minha saúde.`;
  return `${year}: o que eu fiz pela minha saúde.`;
}

const VIEWS = {
  overview: { title: 'Visão geral', subtitle: () => yearPhrase(viewYear), render: renderOverview, usesYear: true },
  appointments: { title: 'Consultas', subtitle: () => `Os médicos que quero consultar em ${viewYear}.`, render: renderAppointments, usesYear: true },
  exams: { title: 'Exames', subtitle: () => 'O que falta fazer e a evolução dos meus resultados.', render: renderExams },
  body: { title: 'Corpo', subtitle: () => 'Peso, medidas e metas — com calma e constância.', render: renderBody },
  habits: { title: 'Hábitos', subtitle: () => 'Pequenas ações repetidas fazem a diferença.', render: renderHabits },
  meals: { title: 'Plano alimentar', subtitle: () => 'O plano da nutricionista e o registro das minhas refeições.', render: renderMeals },
  questions: { title: 'Perguntas', subtitle: () => 'Dúvidas para levar à próxima consulta.', render: renderQuestions },
  sleep: { title: 'Sono e humor', subtitle: () => 'Um registro rápido por dia para perceber padrões.', render: renderSleep },
  cycle: { title: 'Ciclo', subtitle: () => 'Menstruação, sintomas e previsões.', render: renderCycle },
  medications: { title: 'Medicamentos', subtitle: () => 'Remédios e suplementos, doses do dia e receitas.', render: renderMedications },
  vaccines: { title: 'Vacinas', subtitle: () => 'Doses aplicadas e próximos reforços.', render: renderVaccines },
  emergency: { title: 'Ficha de emergência', subtitle: () => 'O essencial sobre a minha saúde, pronto para mostrar.', render: renderEmergency },
};

function isViewVisible(viewName) {
  return viewName === 'overview' || !(appData.settings.hiddenViews || []).includes(viewName);
}

function showView(viewName) {
  currentView = viewName;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function render() {
  if (!isViewVisible(currentView)) currentView = 'overview';
  const view = VIEWS[currentView];
  document.getElementById('page-title').textContent = view.title;
  document.getElementById('page-subtitle').textContent = view.subtitle();
  document.getElementById('year-switch').hidden = !view.usesYear;
  document.getElementById('year-label').textContent = viewYear;
  document.querySelectorAll('.nav-item[data-view]').forEach((button) => {
    button.hidden = !isViewVisible(button.dataset.view);
    button.classList.toggle('active', button.dataset.view === currentView);
  });
  // Esconde o título do grupo quando todas as seções dele estão escondidas
  document.querySelectorAll('.nav-group-label').forEach((label) => {
    let element = label.nextElementSibling;
    let hasVisibleItem = false;
    while (element && !element.classList.contains('nav-group-label')) {
      if (element.dataset.view && !element.hidden) hasVisibleItem = true;
      element = element.nextElementSibling;
    }
    label.hidden = !hasVisibleItem;
  });
  // No celular, o botão "Mais" fica ativo quando a seção aberta não está na barra
  document.querySelector('.nav-more').classList.toggle('active',
    !document.querySelector(`.nav-item.nav-primary[data-view="${currentView}"]`));
  document.querySelector('.sidebar-quote').textContent = `“${yearPhrase(appData.settings.planYear)}”`;
  document.getElementById('view').innerHTML = view.render();
}

/* ---------- 6. Tela: Visão geral ---------- */

function renderOverview() {
  if (isDataEmpty()) return renderWelcome();

  const yearAppointments = getAppointmentsOfYear(viewYear);
  const doneCount = yearAppointments.filter((appointment) => appointment.status === 'feita').length;
  const percentDone = yearAppointments.length ? Math.round((doneCount / yearAppointments.length) * 100) : 0;

  return `
    <div class="stats-grid">
      <article class="card stat-card">
        <span class="card-label">Consultas de ${viewYear}</span>
        <div class="stat-row">
          ${progressRingHtml(percentDone)}
          <div>
            <p><strong>${doneCount} de ${yearAppointments.length}</strong> feitas</p>
            <button class="link-btn" data-view="appointments">Ver consultas</button>
          </div>
        </div>
      </article>
      ${nextAppointmentCardHtml()}
      ${weightCardHtml()}
      ${pendingExamsCardHtml()}
    </div>

    <div class="overview-grid">
      ${monthPlanCardHtml()}
      ${isViewVisible('habits') ? habitsSummaryCardHtml() : ''}
      ${isViewVisible('exams') ? attentionExamsCardHtml() : ''}
      ${isViewVisible('body') ? `<article class="card span-2">
        <div class="card-header">
          <h3>Meu peso</h3>
          <button class="link-btn" data-view="body">Registrar peso</button>
        </div>
        ${buildLineChart({
          points: getSortedBodyRecords().map((record) => ({ date: record.date, value: record.weight })),
          goalValue: appData.settings.goalWeight, unit: 'kg', color: '#2f5d4a',
          emptyText: 'Registre seu peso na aba Corpo para ver o gráfico.',
        })}
      </article>` : ''}
      ${extraOverviewCardsHtml()}
    </div>`;
}

function renderWelcome() {
  return `
    <article class="card welcome no-hover">
      <div>
        <h2>${escapeHtml(yearPhrase(appData.settings.planYear))}</h2>
        <p>Aqui você planeja as consultas do ano, acompanha exames, peso, hábitos e o plano alimentar.
           Tudo fica guardado só neste navegador — sem login e sem servidor.</p>
        <div class="actions-row">
          <button class="btn" data-action="load-sample">${ICONS.sparkle} Carregar dados de exemplo</button>
          <button class="btn btn-ghost" data-view="appointments">Começar do zero</button>
        </div>
      </div>
      <div class="welcome-steps">
        <div class="welcome-step"><b>1</b> Liste os médicos que quer consultar no ano</div>
        <div class="welcome-step"><b>2</b> Anote os exames a fazer e guarde os resultados</div>
        <div class="welcome-step"><b>3</b> Registre seu peso e defina metas graduais</div>
        <div class="welcome-step"><b>4</b> Crie hábitos e marque os dias da semana</div>
      </div>
    </article>`;
}

function progressRingHtml(percent) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);
  return `<div class="ring" role="img" aria-label="${percent}% das consultas feitas">
    <svg viewBox="0 0 76 76">
      <circle class="ring-track" cx="38" cy="38" r="${radius}"/>
      <circle class="ring-fill" cx="38" cy="38" r="${radius}" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"/>
    </svg>
    <span class="ring-text">${percent}%</span>
  </div>`;
}

function getNextAppointment() {
  const today = todayIso();
  return appData.appointments
    .filter((appointment) => appointment.status === 'agendada' && appointment.date && appointment.date >= today)
    .sort((first, second) => (first.date + (first.time || '')).localeCompare(second.date + (second.time || '')))[0];
}

function nextAppointmentCardHtml() {
  const next = getNextAppointment();
  if (!next) {
    return `<article class="card stat-card">
      <span class="card-label">Próxima consulta</span>
      <p class="muted">Nenhuma consulta agendada ainda.</p>
      <button class="link-btn" data-view="appointments">Agendar uma consulta</button>
    </article>`;
  }
  return `<article class="card stat-card">
    <span class="card-label">Próxima consulta</span>
    <h3>${escapeHtml(next.specialty)}</h3>
    <span class="item-meta">${ICONS.calendar} ${formatLongDate(next.date)}${next.time ? ` · ${next.time}` : ''}</span>
    ${next.doctorName ? `<span class="item-meta">${ICONS.user} ${escapeHtml(next.doctorName)}</span>` : ''}
    ${next.location ? `<span class="item-meta">${ICONS.pin} ${escapeHtml(next.location)}</span>` : ''}
    <div>${questionsPillHtml(next.specialty)}</div>
  </article>`;
}

function weightCardHtml() {
  const records = getSortedBodyRecords();
  const latest = records[records.length - 1];
  const goal = appData.settings.goalWeight;
  if (!latest) {
    return `<article class="card stat-card">
      <span class="card-label">Peso atual</span>
      <p class="muted">Nenhum peso registrado.</p>
      <button class="link-btn" data-view="body">Registrar peso</button>
    </article>`;
  }
  let goalText = '<button class="link-btn" data-action="edit-goals">Definir meta</button>';
  if (goal) {
    const difference = latest.weight - goal;
    goalText = Math.abs(difference) < 0.05
      ? `<span class="pill pill-feita">Meta de ${formatNumber(goal)} kg alcançada</span>`
      : `<span class="small muted">Meta: ${formatNumber(goal)} kg · ${difference > 0 ? 'faltam' : 'acima da meta em'} ${formatNumber(Math.abs(difference))} kg</span>`;
  }
  return `<article class="card stat-card">
    <span class="card-label">Peso atual</span>
    <div class="big-number">${formatNumber(latest.weight)}<span class="unit">kg</span></div>
    ${goalText}
    ${goal ? progressBarHtml(getWeightGoalProgress(), 'small') : ''}
  </article>`;
}

function pendingExamsCardHtml() {
  const pendingExams = getPendingExams();
  const overdue = pendingExams.filter((exam) => exam.plannedDate && exam.plannedDate < todayIso());
  const nextExam = pendingExams[0];
  return `<article class="card stat-card">
    <span class="card-label">Exames a fazer</span>
    <div class="big-number">${pendingExams.length}<span class="unit">${pendingExams.length === 1 ? 'exame' : 'exames'}</span></div>
    ${overdue.length ? `<span class="small overdue">${overdue.length} com data prevista já passada</span>` : ''}
    ${nextExam && nextExam.plannedDate ? `<span class="small muted">Próximo: ${escapeHtml(nextExam.name)} em ${formatShortDate(nextExam.plannedDate)}</span>` : ''}
    ${pendingExams.length === 0 ? '<span class="small muted">Tudo em dia por aqui.</span>' : ''}
  </article>`;
}

function monthPlanCardHtml() {
  const focusMonth = getFocusMonth(viewYear);
  const appointments = getAppointmentsOfYear(viewYear).filter((appointment) => appointment.plannedMonth === focusMonth);
  const exams = getPendingExams().filter((exam) => {
    if (!exam.plannedDate) return false;
    const date = parseIsoDate(exam.plannedDate);
    return date.getFullYear() === viewYear && date.getMonth() === focusMonth;
  });

  const items = [
    ...appointments.map((appointment) => `<div class="item">
      <div class="item-main"><span class="item-title">${escapeHtml(appointment.specialty)}</span>
      <span class="item-meta">${appointment.date ? `${ICONS.calendar} ${formatShortDate(appointment.date)}${appointment.time ? ` · ${appointment.time}` : ''}` : 'Consulta'}</span></div>
      <span class="pill pill-${appointment.status}">${APPOINTMENT_STATUS[appointment.status]}</span></div>`),
    ...exams.map((exam) => `<div class="item">
      <div class="item-main"><span class="item-title">${escapeHtml(exam.name)}</span>
      <span class="item-meta">Exame · ${formatShortDate(exam.plannedDate)}</span></div>
      <span class="pill pill-neutral">A fazer</span></div>`),
  ];

  return `<article class="card">
    <div class="card-header">
      <h3>Planejado para ${MONTH_NAMES[focusMonth].toLowerCase()}</h3>
      <button class="link-btn" data-view="appointments">Ver o ano</button>
    </div>
    ${items.length ? `<div class="list">${items.join('')}</div>`
      : emptyStateHtml('🌿', 'Nada planejado para este mês', 'Que tal distribuir suas consultas ao longo do ano?', true)}
  </article>`;
}

function habitsSummaryCardHtml() {
  const weekStart = getMonday(new Date());
  const weekEnd = addDays(weekStart, 6);
  let header = `<div class="card-header"><h3>Hábitos da semana</h3>
    <span class="card-hint">${formatShortDate(toIsoDate(weekStart))} a ${formatShortDate(toIsoDate(weekEnd))}</span></div>`;

  if (appData.habits.length === 0) {
    return `<article class="card">${header}${emptyStateHtml('🌱', 'Nenhum hábito criado', 'Crie hábitos na aba Hábitos.', true)}</article>`;
  }

  let totalDone = 0;
  let totalTarget = 0;
  const lines = appData.habits.map((habit) => {
    const done = countHabitChecksInWeek(habit.id, weekStart);
    totalDone += Math.min(done, habit.timesPerWeek);
    totalTarget += habit.timesPerWeek;
    return `<div class="habit-summary-line">
      <span class="name">${habit.emoji} ${escapeHtml(habit.name)}</span>
      <span class="count">${done}/${habit.timesPerWeek}</span>
      ${progressBarHtml((done / habit.timesPerWeek) * 100, 'small')}
    </div>`;
  });
  const overallPercent = totalTarget ? Math.round((totalDone / totalTarget) * 100) : 0;

  return `<article class="card">
    ${header}
    <p class="small muted" style="margin-bottom:12px">${overallPercent}% das metas da semana cumpridas</p>
    <div class="list">${lines.join('')}</div>
    <button class="link-btn" data-view="habits" style="margin-top:12px">Marcar hábitos de hoje</button>
  </article>`;
}

function attentionExamsCardHtml() {
  const attentionGroups = getExamGroups()
    .filter((group) => group.results[0] && group.results[0].evaluation !== 'normal');

  return `<article class="card">
    <div class="card-header"><h3>Exames que pedem atenção</h3></div>
    ${attentionGroups.length === 0
      ? emptyStateHtml('💚', 'Nenhum resultado pedindo atenção', 'Os resultados mais recentes estão marcados como normais.', true)
      : `<div class="list">${attentionGroups.map((group) => {
          const latest = group.results[0];
          return `<div class="item">
            <button class="item-main" data-view="exams">
              <span class="item-title">${escapeHtml(latest.name)}</span>
              <span class="item-meta">${examValueText(latest)} · ${formatDate(latest.date)}</span>
            </button>
            <span class="pill pill-${latest.evaluation}">${EXAM_EVALUATIONS[latest.evaluation]}</span>
          </div>`;
        }).join('')}</div>
        <p class="small muted" style="margin-top:10px">Converse com seu médico sobre esses resultados.</p>`}
  </article>`;
}

/* ---------- 7. Tela: Consultas ---------- */

function getAppointmentsOfYear(year) {
  return appData.appointments.filter((appointment) => appointment.year === year);
}

function renderAppointments() {
  const yearAppointments = getAppointmentsOfYear(viewYear);
  const doneCount = yearAppointments.filter((appointment) => appointment.status === 'feita').length;
  const scheduledCount = yearAppointments.filter((appointment) => appointment.status === 'agendada').length;
  const percentDone = yearAppointments.length ? Math.round((doneCount / yearAppointments.length) * 100) : 0;
  const withoutMonth = yearAppointments.filter((appointment) => appointment.plannedMonth === null || appointment.plannedMonth === undefined);
  const now = new Date();

  const monthCards = MONTH_NAMES.map((monthName, monthIndex) => {
    const monthAppointments = yearAppointments
      .filter((appointment) => appointment.plannedMonth === monthIndex)
      .sort((first, second) => (first.date || '9').localeCompare(second.date || '9'));
    const isCurrent = now.getFullYear() === viewYear && now.getMonth() === monthIndex;
    const isPast = viewYear < now.getFullYear() || (viewYear === now.getFullYear() && monthIndex < now.getMonth());
    return `<article class="card month-card ${isCurrent ? 'current' : ''} ${isPast ? 'past' : ''}">
      <div class="month-name">
        <h3>${monthName}</h3>
        ${isCurrent ? '<span class="month-badge">Mês atual</span>' : `<span class="card-hint">${monthAppointments.length || ''}</span>`}
      </div>
      ${monthAppointments.length
        ? `<div class="list">${monthAppointments.map(appointmentItemHtml).join('')}</div>`
        : '<p class="small muted">Nenhuma consulta prevista.</p>'}
      <button class="link-btn" data-action="new-appointment" data-month="${monthIndex}">+ Adicionar neste mês</button>
    </article>`;
  }).join('');

  return `
    <article class="card no-hover">
      <div class="year-progress">
        <div>
          <p style="margin-bottom:10px"><strong>${doneCount} de ${yearAppointments.length} consultas feitas em ${viewYear}</strong>
            <span class="muted small"> · ${scheduledCount} agendada${scheduledCount === 1 ? '' : 's'} · ${percentDone}%</span></p>
          ${progressBarHtml(percentDone)}
        </div>
        <div class="actions-row">
          <button class="btn" data-action="new-appointment">${ICONS.plus} Nova consulta</button>
          <button class="btn btn-soft" data-action="add-checkup">${ICONS.sparkle} Adicionar check-up completo</button>
          <button class="btn btn-peach" data-action="distribute-appointments">${ICONS.spread} Distribuir ao longo do ano</button>
        </div>
      </div>
    </article>

    ${yearAppointments.length === 0 ? `<article class="card no-hover">${emptyStateHtml('🩺', `Nenhuma consulta planejada para ${viewYear}`,
      'Comece com “Adicionar check-up completo” ou cadastre os médicos que quer consultar.')}</article>` : ''}

    ${withoutMonth.length ? `
      <article class="card no-hover">
        <div class="card-header">
          <h3>Sem mês definido <small class="muted small">(${withoutMonth.length})</small></h3>
          <span class="card-hint">Use “Distribuir ao longo do ano” para espalhar essas consultas.</span>
        </div>
        <div class="list">${withoutMonth.map(appointmentItemHtml).join('')}</div>
      </article>` : ''}

    <div class="months-grid">${monthCards}</div>`;
}

function appointmentItemHtml(appointment) {
  const details = [
    appointment.doctorName ? `<span class="item-meta">${ICONS.user} ${escapeHtml(appointment.doctorName)}</span>` : '',
    appointment.location ? `<span class="item-meta">${ICONS.pin} ${escapeHtml(appointment.location)}</span>` : '',
    appointment.date ? `<span class="item-meta">${ICONS.calendar} ${formatDate(appointment.date)}${appointment.time ? ` às ${appointment.time}` : ''}</span>` : '',
  ].join('');

  let returnBox = '';
  if (appointment.status === 'feita' && appointment.doneDate) {
    const returnMonths = appointment.returnMonths ?? appData.settings.defaultReturnMonths;
    const returnDate = addMonthsIso(appointment.doneDate, returnMonths);
    const returnAlreadyPlanned = appointment.returnAppointmentId &&
      appData.appointments.some((other) => other.id === appointment.returnAppointmentId);
    returnBox = `<div class="return-box">
      <span>Feita em ${formatDate(appointment.doneDate)} · retorno sugerido: <strong>${monthYearLabel(returnDate)}</strong></span>
      ${returnAlreadyPlanned
        ? '<span class="pill pill-feita">Retorno planejado</span>'
        : `<button class="btn btn-small" data-action="plan-return" data-id="${appointment.id}">Planejar</button>`}
    </div>`;
  }

  return `<div class="item appointment-item status-${appointment.status}">
    <button class="item-main" data-action="edit-appointment" data-id="${appointment.id}" title="Editar consulta">
      <span class="item-title">${escapeHtml(appointment.specialty)}</span>
      ${details}
    </button>
    <div class="item-side">
      ${appointment.status === 'agendada' ? questionsPillHtml(appointment.specialty) : ''}
      <span class="pill pill-${appointment.status}">${APPOINTMENT_STATUS[appointment.status]}</span>
      ${appointment.status !== 'feita'
        ? `<button class="btn btn-small btn-soft" data-action="mark-appointment-done" data-id="${appointment.id}" title="Marcar como feita">${ICONS.check} Feita</button>`
        : ''}
    </div>
    ${returnBox}
  </div>`;
}

function openAppointmentForm(appointmentId, presetMonth) {
  const existing = appData.appointments.find((appointment) => appointment.id === appointmentId);
  const appointment = existing || {
    specialty: '', doctorName: '', location: '', plannedMonth: presetMonth ?? null,
    date: '', time: '', status: 'quero', notes: '', year: viewYear,
  };

  const monthOptions = ['<option value="">Sem mês definido</option>', ...MONTH_NAMES.map((name, index) =>
    `<option value="${index}" ${appointment.plannedMonth === index ? 'selected' : ''}>${name}</option>`)].join('');
  const statusOptions = Object.entries(APPOINTMENT_STATUS).map(([value, label]) =>
    `<option value="${value}" ${appointment.status === value ? 'selected' : ''}>${label}</option>`).join('');

  openModal({
    title: existing ? 'Editar consulta' : 'Nova consulta',
    bodyHtml: `
      <label class="field"><span>Especialidade *</span>
        <input name="specialty" required list="specialty-list" value="${escapeHtml(appointment.specialty)}" placeholder="Ex.: Dermatologista">
        <datalist id="specialty-list">${SPECIALTY_SUGGESTIONS.map((name) => `<option value="${name}">`).join('')}</datalist>
      </label>
      <div class="form-row">
        <label class="field"><span>Nome do médico</span><input name="doctorName" value="${escapeHtml(appointment.doctorName)}" placeholder="Ex.: Dra. Ana"></label>
        <label class="field"><span>Local</span><input name="location" value="${escapeHtml(appointment.location)}" placeholder="Clínica, hospital…"></label>
      </div>
      <div class="form-row">
        <label class="field"><span>Mês previsto (${appointment.year})</span><select name="plannedMonth">${monthOptions}</select></label>
        <label class="field"><span>Status</span><select name="status">${statusOptions}</select></label>
      </div>
      <div class="form-row">
        <label class="field"><span>Data</span><input type="date" name="date" value="${appointment.date || ''}"></label>
        <label class="field"><span>Horário</span><input type="time" name="time" value="${appointment.time || ''}"></label>
      </div>
      <p class="field-help">Ao preencher a data, o mês previsto é ajustado automaticamente.</p>
      <label class="field"><span>Anotações</span><textarea name="notes" placeholder="Dúvidas para levar, pedidos de exame, convênio…">${escapeHtml(appointment.notes)}</textarea></label>`,
    submitLabel: existing ? 'Salvar alterações' : 'Adicionar consulta',
    onDelete: existing ? () => {
      if (!confirm('Excluir esta consulta?')) return false;
      appData.appointments = appData.appointments.filter((item) => item.id !== existing.id);
      saveData(); render(); showToast('Consulta excluída.');
    } : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const updated = {
        ...appointment,
        id: appointment.id || createId(),
        specialty: values.specialty.trim(),
        doctorName: values.doctorName.trim(),
        location: values.location.trim(),
        plannedMonth: values.plannedMonth === '' ? null : Number(values.plannedMonth),
        status: values.status,
        date: values.date,
        time: values.time,
        notes: values.notes.trim(),
      };
      // A data, quando existe, define o mês e o ano da consulta
      if (updated.date) {
        const date = parseIsoDate(updated.date);
        updated.plannedMonth = date.getMonth();
        updated.year = date.getFullYear();
        if (updated.status === 'quero') updated.status = 'agendada';
      }
      if (updated.status === 'feita' && !updated.doneDate) updated.doneDate = updated.date || todayIso();
      if (updated.status !== 'feita') updated.doneDate = null;

      if (existing) Object.assign(existing, updated);
      else appData.appointments.push(updated);
      saveData(); render();
      showToast(existing ? 'Consulta atualizada.' : 'Consulta adicionada.');
    },
  });
}

function openMarkDoneForm(appointmentId) {
  const appointment = appData.appointments.find((item) => item.id === appointmentId);
  if (!appointment) return;
  const suggestedDate = appointment.date && appointment.date <= todayIso() ? appointment.date : todayIso();

  openModal({
    title: `${appointment.specialty}: consulta feita`,
    bodyHtml: `
      <label class="field"><span>Data da consulta</span><input type="date" name="doneDate" required value="${suggestedDate}"></label>
      <label class="field"><span>Retorno em quantos meses?</span>
        <input type="number" name="returnMonths" min="1" max="60" required value="${appointment.returnMonths ?? appData.settings.defaultReturnMonths}">
        <span class="field-help">Use o intervalo que o médico recomendou. O padrão é ${appData.settings.defaultReturnMonths} meses.</span>
      </label>
      <label class="checkbox-line"><input type="checkbox" name="saveAsDefault"> Usar este intervalo como padrão para as próximas consultas</label>`,
    submitLabel: 'Marcar como feita',
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      appointment.status = 'feita';
      appointment.doneDate = values.doneDate;
      appointment.returnMonths = Number(values.returnMonths);
      if (values.saveAsDefault) appData.settings.defaultReturnMonths = Number(values.returnMonths);
      saveData(); render();
      showToast(`Consulta feita! Retorno sugerido para ${monthYearLabel(addMonthsIso(values.doneDate, values.returnMonths))}.`);
    },
  });
}

function planReturnAppointment(appointmentId) {
  const original = appData.appointments.find((item) => item.id === appointmentId);
  if (!original || !original.doneDate) return;
  const returnDate = parseIsoDate(addMonthsIso(original.doneDate, original.returnMonths ?? appData.settings.defaultReturnMonths));
  const returnAppointment = {
    id: createId(),
    specialty: original.specialty,
    doctorName: original.doctorName,
    location: original.location,
    year: returnDate.getFullYear(),
    plannedMonth: returnDate.getMonth(),
    date: '', time: '',
    status: 'quero',
    notes: `Retorno da consulta de ${formatDate(original.doneDate)}.`,
  };
  appData.appointments.push(returnAppointment);
  original.returnAppointmentId = returnAppointment.id;
  saveData(); render();
  const yearNote = returnAppointment.year !== viewYear ? ` (veja em ${returnAppointment.year})` : '';
  showToast(`Retorno planejado para ${MONTH_NAMES[returnAppointment.plannedMonth].toLowerCase()} de ${returnAppointment.year}${yearNote}.`);
}

function openCheckupForm() {
  const existingSpecialties = getAppointmentsOfYear(viewYear).map((appointment) => normalizeName(appointment.specialty));
  const choices = CHECKUP_SPECIALTIES.map((specialty) => {
    const alreadyPlanned = existingSpecialties.includes(normalizeName(specialty.name));
    return `<label class="choice ${alreadyPlanned ? 'disabled' : ''}">
      <input type="checkbox" name="specialty" value="${specialty.name}" ${alreadyPlanned ? 'disabled' : (specialty.suggested ? 'checked' : '')}>
      <span>${specialty.name}${alreadyPlanned ? ' <small class="muted">(já no plano)</small>' : ''}</span>
    </label>`;
  }).join('');

  openModal({
    title: `Check-up completo de ${viewYear}`,
    bodyHtml: `
      <p class="muted">Escolha as consultas básicas que ainda não estão no seu plano do ano. Elas entram como “Quero ir”, sem mês definido.</p>
      <div class="choice-grid">${choices}</div>
      <div class="notice sky">Seu médico de confiança pode indicar quais especialidades fazem sentido para a sua idade e histórico.</div>`,
    submitLabel: 'Adicionar ao plano',
    onSubmit: (form) => {
      const selected = new FormData(form).getAll('specialty');
      if (selected.length === 0) { showToast('Nenhuma especialidade selecionada.'); return false; }
      selected.forEach((specialtyName) => appData.appointments.push({
        id: createId(), specialty: specialtyName, doctorName: '', location: '', year: viewYear,
        plannedMonth: null, date: '', time: '', status: 'quero', notes: '',
      }));
      saveData(); render();
      showToast(selected.length > 1
        ? `${selected.length} consultas adicionadas. Agora você pode distribuí-las ao longo do ano.`
        : '1 consulta adicionada. Agora você pode distribuí-la ao longo do ano.');
    },
  });
}

// Espalha as consultas sem mês de forma uniforme pelos meses que ainda faltam
function distributeAppointments() {
  const now = new Date();
  if (viewYear < now.getFullYear()) { showToast(`${viewYear} já terminou — não há meses restantes.`); return; }
  const firstMonth = viewYear === now.getFullYear() ? now.getMonth() : 0;
  const remainingMonths = 12 - firstMonth;
  const withoutMonth = getAppointmentsOfYear(viewYear)
    .filter((appointment) => appointment.plannedMonth === null || appointment.plannedMonth === undefined);

  if (withoutMonth.length === 0) { showToast('Todas as consultas já têm um mês definido.'); return; }

  withoutMonth.forEach((appointment, index) => {
    appointment.plannedMonth = firstMonth + Math.floor((index * remainingMonths) / withoutMonth.length);
  });
  saveData(); render();
  showToast(`${withoutMonth.length} consulta${withoutMonth.length > 1 ? 's distribuídas' : ' distribuída'} entre ${MONTH_NAMES[firstMonth].toLowerCase()} e dezembro.`);
}

/* ---------- 8. Tela: Exames ---------- */

function getPendingExams() {
  return appData.exams
    .filter((exam) => exam.status === 'pendente')
    .sort((first, second) => (first.plannedDate || '9999').localeCompare(second.plannedDate || '9999'));
}

// Agrupa os exames realizados pelo nome (ignorando maiúsculas e acentos)
function getExamGroups() {
  const groups = new Map();
  appData.exams.filter((exam) => exam.status === 'feito').forEach((exam) => {
    const key = normalizeName(exam.name);
    if (!groups.has(key)) groups.set(key, { name: exam.name, results: [] });
    groups.get(key).results.push(exam);
  });
  const groupList = Array.from(groups.values());
  groupList.forEach((group) => group.results.sort((first, second) => second.date.localeCompare(first.date)));
  return groupList.sort((first, second) => second.results[0].date.localeCompare(first.results[0].date));
}

function examValueText(exam) {
  if (exam.value !== null && exam.value !== undefined) return `${formatNumber(exam.value, 2)} ${escapeHtml(exam.unit || '')}`.trim();
  return escapeHtml(exam.resultText || 'Resultado registrado');
}

function renderExams() {
  const pendingExams = getPendingExams();
  const groups = getExamGroups();
  const today = todayIso();

  const pendingHtml = pendingExams.length === 0
    ? emptyStateHtml('🧪', 'Nenhum exame a fazer', 'Quando o médico pedir exames, cadastre-os aqui para não esquecer.', true)
    : `<div class="list">${pendingExams.map((exam) => `
        <div class="item">
          <button class="item-main" data-action="edit-pending-exam" data-id="${exam.id}">
            <span class="item-title">${escapeHtml(exam.name)}</span>
            <span class="item-meta ${exam.plannedDate && exam.plannedDate < today ? 'overdue' : ''}">${ICONS.calendar}
              ${exam.plannedDate ? `Previsto para ${formatDate(exam.plannedDate)}${exam.plannedDate < today ? ' · atrasado' : ''}` : 'Sem data prevista'}</span>
            ${exam.doctor ? `<span class="item-meta">${ICONS.user} Pedido por ${escapeHtml(exam.doctor)}</span>` : ''}
          </button>
          <button class="btn btn-small" data-action="register-exam-result" data-id="${exam.id}">Registrar resultado</button>
        </div>`).join('')}</div>`;

  const historyHtml = groups.length === 0
    ? `<article class="card no-hover">${emptyStateHtml('📋', 'Nenhum resultado registrado ainda',
        'Registre resultados para acompanhar a evolução de cada exame ao longo dos anos.')}</article>`
    : `<div class="exam-groups">${groups.map(examGroupCardHtml).join('')}</div>`;

  return `
    <div class="section-title">
      <h2>A fazer <small>${pendingExams.length}</small></h2>
      <div class="actions-row">
        <button class="btn" data-action="new-pending-exam">${ICONS.plus} Exame a fazer</button>
        <button class="btn btn-soft" data-action="new-exam-result">${ICONS.plus} Registrar resultado</button>
        <button class="btn btn-ghost" data-action="import-exam-list">${ICONS.upload} Importar lista</button>
      </div>
    </div>
    <article class="card no-hover">${pendingHtml}</article>

    <div class="section-title"><h2>Histórico de realizados <small>${groups.length} tipo${groups.length === 1 ? '' : 's'} de exame</small></h2></div>
    ${historyHtml}`;
}

function examGroupCardHtml(group) {
  const latest = group.results[0];
  const numericPoints = group.results
    .filter((exam) => exam.value !== null && exam.value !== undefined)
    .map((exam) => ({ date: exam.date, value: exam.value }))
    .reverse();

  return `<article class="card">
    <div class="exam-group-head">
      <div>
        <h3>${escapeHtml(latest.name)}</h3>
        <div class="exam-latest">
          <span class="exam-result-value">${examValueText(latest)}</span>
          <span class="pill pill-${latest.evaluation}">${EXAM_EVALUATIONS[latest.evaluation]}</span>
        </div>
        <span class="small muted">${group.results.length} resultado${group.results.length > 1 ? 's' : ''} · último em ${formatDate(latest.date)}</span>
      </div>
      ${numericPoints.length >= 2 ? buildSparkline(numericPoints, latest.unit) : ''}
    </div>
    ${group.results.map((exam) => `
      <div class="result-row">
        <div class="result-row-top">
          <button class="item-main" data-action="edit-exam-result" data-id="${exam.id}">
            <span class="item-title">${formatDate(exam.date)} · ${examValueText(exam)}</span>
          </button>
          <span class="pill pill-${exam.evaluation}">${EXAM_EVALUATIONS[exam.evaluation]}</span>
        </div>
        ${exam.resultText && exam.value !== null && exam.value !== undefined ? `<span class="result-text">${escapeHtml(exam.resultText)}</span>` : ''}
        ${exam.doctor ? `<span class="item-meta">${ICONS.user} ${escapeHtml(exam.doctor)}</span>` : ''}
        ${attachmentChipsHtml(exam.attachments)}
      </div>`).join('')}
  </article>`;
}

function examNameFieldHtml(value) {
  return `<label class="field"><span>Nome do exame *</span>
    <input name="name" required list="exam-name-list" value="${escapeHtml(value)}" placeholder="Comece a digitar: hemograma, glicemia…" autocomplete="off">
    <datalist id="exam-name-list">${getExamNameSuggestions().map((name) => `<option value="${escapeHtml(name)}">`).join('')}</datalist>
  </label>`;
}

// Junta os exames comuns com os nomes que você já usou
function getExamNameSuggestions() {
  const names = new Map();
  COMMON_EXAMS.forEach((exam) => names.set(normalizeName(exam.name), exam.name));
  appData.exams.forEach((exam) => names.set(normalizeName(exam.name), exam.name));
  return Array.from(names.values()).sort((first, second) => first.localeCompare(second, 'pt-BR'));
}

// Transforma um texto (um exame por linha) em nomes padronizados, sem repetições
function parseExamList(text) {
  const names = [];
  String(text || '').split(/\r?\n/).forEach((line) => {
    const cleaned = line.replace(/^\s*(?:[•·\-–—*]+|\d+[.)])\s*/, '').trim(); // tira marcadores como • - 1. 2)
    if (!cleaned) return;
    const standardName = EXAM_ALIASES[normalizeName(cleaned)] ||
      (COMMON_EXAMS.find((exam) => normalizeName(exam.name) === normalizeName(cleaned)) || {}).name || cleaned;
    if (!names.some((name) => normalizeName(name) === normalizeName(standardName))) names.push(standardName);
  });
  return names;
}

// Janela para adicionar vários exames "a fazer" de uma vez (colando a lista ou carregando um arquivo)
function openExamListImport() {
  openModal({
    title: 'Importar lista de exames',
    bodyHtml: `
      <p class="muted">Cole a lista do pedido, um exame por linha, ou carregue um arquivo (.txt ou .json). Os nomes são padronizados para agrupar com resultados anteriores.</p>
      <label class="field"><span>Exames (um por linha)</span>
        <textarea name="list" rows="9" placeholder="Hemograma completo&#10;Ferritina&#10;Colesterol total&#10;…"></textarea></label>
      <label class="field"><span>Ou carregue um arquivo</span><input type="file" name="listFile" accept=".txt,.json,text/plain,application/json"></label>
      <div class="form-row">
        <label class="field"><span>Pedido por</span><input name="doctor" placeholder="Ex.: Dra. Ana (nutricionista)"></label>
        <label class="field"><span>Data prevista (opcional)</span><input type="date" name="plannedDate"></label>
      </div>
      <div class="notice sky" data-import-preview>Nenhum exame na lista ainda.</div>`,
    submitLabel: 'Adicionar exames',
    onOpen: (form) => {
      const preview = form.querySelector('[data-import-preview]');
      const updatePreview = () => {
        const names = parseExamList(form.elements.list.value);
        const pendingNames = getPendingExams().map((exam) => normalizeName(exam.name));
        const repeated = names.filter((name) => pendingNames.includes(normalizeName(name)));
        preview.innerHTML = names.length === 0 ? 'Nenhum exame na lista ainda.'
          : `<strong>${names.length - repeated.length} exame${names.length - repeated.length === 1 ? '' : 's'} para adicionar</strong>` +
            (repeated.length ? ` · ${repeated.length} já estão em “A fazer” e serão ignorados` : '') +
            `<br><span class="small">${names.map(escapeHtml).join(' · ')}</span>`;
      };
      form.elements.list.addEventListener('input', updatePreview);
      form.elements.listFile.addEventListener('change', () => {
        const file = form.elements.listFile.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            if (file.name.toLowerCase().endsWith('.json')) {
              const imported = JSON.parse(reader.result);
              if (imported.tipo !== 'saude-exames' || !Array.isArray(imported.exams)) throw new Error('formato');
              form.elements.list.value = imported.exams.join('\n');
              if (imported.doctor) form.elements.doctor.value = imported.doctor;
              if (imported.plannedDate) form.elements.plannedDate.value = imported.plannedDate;
            } else {
              form.elements.list.value = reader.result;
            }
            updatePreview();
          } catch (error) {
            showToast('Não consegui ler esse arquivo de exames.');
          }
        };
        reader.readAsText(file);
      });
    },
    onSubmit: (form) => {
      const names = parseExamList(form.elements.list.value);
      const pendingNames = getPendingExams().map((exam) => normalizeName(exam.name));
      const newNames = names.filter((name) => !pendingNames.includes(normalizeName(name)));
      if (newNames.length === 0) { showToast(names.length ? 'Todos esses exames já estão em “A fazer”.' : 'A lista está vazia.'); return false; }
      const doctor = form.elements.doctor.value.trim();
      const plannedDate = form.elements.plannedDate.value;
      newNames.forEach((name) => appData.exams.push({ id: createId(), name, plannedDate, doctor, attachments: [], status: 'pendente' }));
      saveData(); render();
      showToast(`${newNames.length} exame${newNames.length > 1 ? 's adicionados' : ' adicionado'} em “A fazer”.`);
    },
  });
}

function openPendingExamForm(examId) {
  const existing = appData.exams.find((exam) => exam.id === examId);
  const exam = existing || { name: '', plannedDate: '', doctor: '' };

  openModal({
    title: existing ? 'Editar exame a fazer' : 'Novo exame a fazer',
    bodyHtml: `
      ${examNameFieldHtml(exam.name)}
      <div class="form-row">
        <label class="field"><span>Data prevista</span><input type="date" name="plannedDate" value="${exam.plannedDate || ''}"></label>
        <label class="field"><span>Médico que pediu</span><input name="doctor" value="${escapeHtml(exam.doctor)}"></label>
      </div>`,
    submitLabel: existing ? 'Salvar' : 'Adicionar',
    onDelete: existing ? () => deleteExam(existing) : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const data = { name: values.name.trim(), plannedDate: values.plannedDate, doctor: values.doctor.trim() };
      if (existing) Object.assign(existing, data);
      else appData.exams.push({ id: createId(), status: 'pendente', attachments: [], ...data });
      saveData(); render();
      showToast(existing ? 'Exame atualizado.' : 'Exame adicionado à lista “A fazer”.');
    },
  });
}

// Usado para registrar um resultado novo, a partir de um exame "a fazer" ou para editar um resultado
function openExamResultForm(examId) {
  const existing = appData.exams.find((exam) => exam.id === examId);
  const isEditingResult = existing && existing.status === 'feito';
  const exam = existing || { name: '', doctor: '', attachments: [] };
  const knownUnit = (COMMON_EXAMS.find((common) => normalizeName(common.name) === normalizeName(exam.name)) || {}).unit;

  const evaluationOptions = Object.entries(EXAM_EVALUATIONS).map(([value, label]) => `
    <label><input type="radio" name="evaluation" value="${value}" ${(exam.evaluation || 'normal') === value ? 'checked' : ''}>
      <span class="pill pill-${value}" style="padding:0;background:none">${label}</span></label>`).join('');

  const existingFiles = (exam.attachments || []).map((file) => `
    <label class="checkbox-line"><input type="checkbox" name="removeAttachment" value="${file.id}">
      Remover “${escapeHtml(file.name)}”</label>`).join('');

  openModal({
    title: isEditingResult ? 'Editar resultado' : 'Registrar resultado',
    bodyHtml: `
      ${examNameFieldHtml(exam.name)}
      <div class="form-row">
        <label class="field"><span>Data do exame *</span><input type="date" name="date" required value="${exam.date || todayIso()}"></label>
        <label class="field"><span>Médico</span><input name="doctor" value="${escapeHtml(exam.doctor)}"></label>
      </div>
      <div class="form-row">
        <label class="field"><span>Valor (opcional)</span><input type="number" step="any" name="value" inputmode="decimal" value="${exam.value ?? ''}" placeholder="Ex.: 92"></label>
        <label class="field"><span>Unidade</span><input name="unit" value="${escapeHtml(exam.unit ?? knownUnit ?? '')}" placeholder="Ex.: mg/dL"></label>
      </div>
      <label class="field"><span>Resultado em texto</span><textarea name="resultText" placeholder="Ex.: dentro da normalidade; o que o médico comentou…">${escapeHtml(exam.resultText)}</textarea></label>
      <div class="field"><span>Avaliação</span><div class="segmented">${evaluationOptions}</div></div>
      <label class="field"><span>Anexar arquivos (PDF ou foto)</span><input type="file" name="files" multiple accept="application/pdf,image/*"></label>
      ${existingFiles ? `<div class="field"><span>Arquivos já anexados</span>${attachmentChipsHtml(exam.attachments)}${existingFiles}</div>` : ''}
      <p class="field-help">Os arquivos ficam guardados apenas neste navegador.</p>`,
    submitLabel: 'Salvar resultado',
    onDelete: isEditingResult ? () => deleteExam(existing) : null,
    onOpen: (form) => {
      // Preenche a unidade automaticamente quando o nome é um exame conhecido
      form.elements.name.addEventListener('change', () => {
        const match = COMMON_EXAMS.find((common) => normalizeName(common.name) === normalizeName(form.elements.name.value));
        if (match && !form.elements.unit.value) form.elements.unit.value = match.unit;
      });
    },
    onSubmit: async (form) => {
      const formData = new FormData(form);
      const removeIds = formData.getAll('removeAttachment');
      for (const fileId of removeIds) await fileStorage.remove(fileId);
      const keptAttachments = (exam.attachments || []).filter((file) => !removeIds.includes(file.id));
      const newAttachments = await saveFiles(form.elements.files.files);

      const data = {
        name: formData.get('name').trim(),
        date: formData.get('date'),
        doctor: formData.get('doctor').trim(),
        value: parseNumber(formData.get('value')),
        unit: formData.get('unit').trim(),
        resultText: formData.get('resultText').trim(),
        evaluation: formData.get('evaluation') || 'normal',
        attachments: [...keptAttachments, ...newAttachments],
        status: 'feito',
      };
      if (existing) Object.assign(existing, data);
      else appData.exams.push({ id: createId(), ...data });
      saveData(); render();
      showToast('Resultado salvo no histórico.');
    },
  });
}

async function deleteExam(exam) {
  if (!confirm(`Excluir “${exam.name}”${exam.attachments && exam.attachments.length ? ' e os arquivos anexados' : ''}?`)) return false;
  for (const file of exam.attachments || []) await fileStorage.remove(file.id);
  appData.exams = appData.exams.filter((item) => item.id !== exam.id);
  saveData(); render();
  showToast('Exame excluído.');
}

/* ---------- 9. Tela: Corpo ---------- */

function getSortedBodyRecords() {
  return [...appData.bodyRecords].sort((first, second) => first.date.localeCompare(second.date));
}

function getLatestWithValue(records, field) {
  for (let index = records.length - 1; index >= 0; index--) {
    if (records[index][field] !== null && records[index][field] !== undefined) return records[index];
  }
  return null;
}

// Progresso até a meta: do primeiro peso registrado até a meta
function getWeightGoalProgress() {
  const records = getSortedBodyRecords();
  const goal = appData.settings.goalWeight;
  if (!goal || records.length === 0) return 0;
  const startWeight = records[0].weight;
  const currentWeight = records[records.length - 1].weight;
  if (startWeight === goal) return currentWeight === goal ? 100 : 0;
  return Math.max(0, Math.min(100, ((startWeight - currentWeight) / (startWeight - goal)) * 100));
}

function getBmiCategory(bmi) {
  if (bmi < 18.5) return { label: 'Abaixo do peso', pill: 'atencao' };
  if (bmi < 25) return { label: 'Peso adequado', pill: 'normal' };
  if (bmi < 30) return { label: 'Sobrepeso', pill: 'atencao' };
  if (bmi < 35) return { label: 'Obesidade grau I', pill: 'alterado' };
  if (bmi < 40) return { label: 'Obesidade grau II', pill: 'alterado' };
  return { label: 'Obesidade grau III', pill: 'alterado' };
}

function renderBody() {
  const records = getSortedBodyRecords();
  const settings = appData.settings;
  const latest = records[records.length - 1];
  const first = records[0];
  const latestFat = getLatestWithValue(records, 'bodyFat');

  const header = `<div class="section-title">
      <h2>Minhas medidas</h2>
      <div class="actions-row">
        <button class="btn" data-action="new-body-record">${ICONS.plus} Novo registro</button>
        <button class="btn btn-ghost" data-action="edit-goals">${ICONS.target} Altura e metas</button>
      </div>
    </div>`;

  if (!latest) {
    return `${header}<article class="card no-hover">${emptyStateHtml('⚖️', 'Nenhum registro ainda',
      'Registre seu peso (e, se quiser, % de gordura e cintura) para acompanhar sua evolução.')}</article>`;
  }

  // IMC = peso / (altura em metros)²
  let bmiHtml = '<p class="muted small">Informe sua altura para calcular o IMC.</p><button class="link-btn" data-action="edit-goals">Informar altura</button>';
  if (settings.heightCm) {
    const heightMeters = settings.heightCm / 100;
    const bmi = latest.weight / (heightMeters * heightMeters);
    const category = getBmiCategory(bmi);
    bmiHtml = `<div class="big-number">${formatNumber(bmi)}</div>
      <span class="pill pill-${category.pill}">${category.label}</span>`;
  }

  // Massa magra estimada = peso × (1 − %gordura)
  const leanMass = latestFat ? latestFat.weight * (1 - latestFat.bodyFat / 100) : null;
  const weightChange = latest.weight - first.weight;

  const goalCard = settings.goalWeight
    ? `<article class="card span-3">
        <div class="card-header"><h3>Caminho até a meta de peso</h3>
          <span class="card-hint">${formatNumber(getWeightGoalProgress(), 0)}% do caminho</span></div>
        ${progressBarHtml(getWeightGoalProgress())}
        <div class="goal-progress-labels">
          <span>Início: ${formatNumber(first.weight)} kg (${formatDate(first.date)})</span>
          <span>Agora: ${formatNumber(latest.weight)} kg</span>
          <span>Meta: ${formatNumber(settings.goalWeight)} kg</span>
        </div>
      </article>`
    : `<article class="card span-3 no-hover"><div class="notice sky">Defina uma meta de peso em “Altura e metas” para ver seu progresso.</div></article>`;

  const chartPoints = (field) => records
    .filter((record) => record[field] !== null && record[field] !== undefined)
    .map((record) => ({ date: record.date, value: record[field] }));

  return `${header}
    <div class="stats-grid">
      <article class="card stat-card">
        <span class="card-label">Peso atual</span>
        <div class="big-number">${formatNumber(latest.weight)}<span class="unit">kg</span></div>
        <span class="small muted">${records.length > 1 ? `${weightChange <= 0 ? '' : '+'}${formatNumber(weightChange)} kg desde ${formatDate(first.date)}` : `em ${formatDate(latest.date)}`}</span>
      </article>
      <article class="card stat-card">
        <span class="card-label">% de gordura</span>
        ${latestFat ? `<div class="big-number">${formatNumber(latestFat.bodyFat)}<span class="unit">%</span></div>
          <span class="small muted">${settings.goalBodyFat ? `Meta: ${formatNumber(settings.goalBodyFat)}%` : `em ${formatDate(latestFat.date)}`}</span>`
          : '<p class="muted small">Ainda sem registro de gordura.</p>'}
      </article>
      <article class="card stat-card">
        <span class="card-label">IMC</span>
        ${bmiHtml}
      </article>
      <article class="card stat-card">
        <span class="card-label">Massa magra estimada</span>
        ${leanMass ? `<div class="big-number">${formatNumber(leanMass)}<span class="unit">kg</span></div>
          <span class="small muted">peso × (1 − % de gordura)</span>`
          : '<p class="muted small">Registre a % de gordura para estimar.</p>'}
      </article>
    </div>

    <div class="overview-grid">${goalCard}</div>

    <div class="body-charts">
      <article class="card span-3" style="grid-column:1/-1">
        <div class="card-header"><h3>Peso</h3></div>
        ${buildLineChart({ points: chartPoints('weight'), goalValue: settings.goalWeight, unit: 'kg', color: '#2f5d4a', emptyText: 'Sem registros de peso.', width: 1000, height: 260 })}
      </article>
      <article class="card">
        <div class="card-header"><h3>% de gordura</h3></div>
        ${buildLineChart({ points: chartPoints('bodyFat'), goalValue: settings.goalBodyFat, unit: '%', color: '#3a86ad', emptyText: 'Sem registros de % de gordura.', width: 520, height: 230 })}
      </article>
      <article class="card">
        <div class="card-header"><h3>Cintura</h3></div>
        ${buildLineChart({ points: chartPoints('waist'), unit: 'cm', color: '#c9714f', emptyText: 'Sem registros de cintura.', width: 520, height: 230 })}
      </article>
    </div>

    <article class="card no-hover">
      <div class="card-header"><h3>Todos os registros</h3></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Data</th><th>Peso</th><th>% gordura</th><th>Cintura</th><th></th></tr></thead>
        <tbody>${[...records].reverse().map((record) => `<tr>
          <td>${formatDate(record.date)}</td>
          <td>${formatNumber(record.weight)} kg</td>
          <td>${record.bodyFat != null ? formatNumber(record.bodyFat) + '%' : '—'}</td>
          <td>${record.waist != null ? formatNumber(record.waist) + ' cm' : '—'}</td>
          <td><button class="icon-btn" data-action="edit-body-record" data-id="${record.id}" aria-label="Editar registro">${ICONS.edit}</button></td>
        </tr>`).join('')}</tbody>
      </table></div>
    </article>`;
}

function openBodyRecordForm(recordId) {
  const existing = appData.bodyRecords.find((record) => record.id === recordId);
  const record = existing || { date: todayIso(), weight: '', bodyFat: '', waist: '' };

  openModal({
    title: existing ? 'Editar registro' : 'Novo registro',
    bodyHtml: `
      <div class="form-row">
        <label class="field"><span>Data *</span><input type="date" name="date" required value="${record.date}"></label>
        <label class="field"><span>Peso (kg) *</span><input type="number" name="weight" step="0.1" min="20" max="400" required inputmode="decimal" value="${record.weight ?? ''}"></label>
      </div>
      <div class="form-row">
        <label class="field"><span>% de gordura (opcional)</span><input type="number" name="bodyFat" step="0.1" min="2" max="70" inputmode="decimal" value="${record.bodyFat ?? ''}"></label>
        <label class="field"><span>Cintura em cm (opcional)</span><input type="number" name="waist" step="0.5" min="30" max="250" inputmode="decimal" value="${record.waist ?? ''}"></label>
      </div>
      <p class="field-help">Dica: pese-se sempre no mesmo horário, de preferência pela manhã, para comparar melhor.</p>`,
    submitLabel: 'Salvar registro',
    onDelete: existing ? () => {
      if (!confirm('Excluir este registro?')) return false;
      appData.bodyRecords = appData.bodyRecords.filter((item) => item.id !== existing.id);
      saveData(); render(); showToast('Registro excluído.');
    } : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const data = {
        date: values.date,
        weight: parseNumber(values.weight),
        bodyFat: parseNumber(values.bodyFat),
        waist: parseNumber(values.waist),
      };
      if (existing) Object.assign(existing, data);
      else appData.bodyRecords.push({ id: createId(), ...data });
      saveData(); render();
      showToast('Registro salvo.');
    },
  });
}

function openGoalsForm() {
  const settings = appData.settings;
  openModal({
    title: 'Altura e metas',
    bodyHtml: `
      <label class="field"><span>Altura (cm)</span><input type="number" name="heightCm" min="100" max="230" step="1" value="${settings.heightCm ?? ''}" placeholder="Ex.: 165"></label>
      <div class="form-row">
        <label class="field"><span>Meta de peso (kg)</span><input type="number" name="goalWeight" step="0.1" inputmode="decimal" value="${settings.goalWeight ?? ''}"></label>
        <label class="field"><span>Meta de % de gordura</span><input type="number" name="goalBodyFat" step="0.1" inputmode="decimal" value="${settings.goalBodyFat ?? ''}"></label>
      </div>
      <div class="notice">🌿 <strong>Metas graduais costumam funcionar melhor</strong> do que mudanças bruscas.
        Antes de definir metas de peso e de gordura, converse com seu médico ou nutricionista — eles podem indicar o que é saudável e realista para você.</div>`,
    submitLabel: 'Salvar metas',
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      settings.heightCm = parseNumber(values.heightCm);
      settings.goalWeight = parseNumber(values.goalWeight);
      settings.goalBodyFat = parseNumber(values.goalBodyFat);
      saveData(); render();
      showToast('Metas atualizadas.');
    },
  });
}

/* ---------- 10. Tela: Hábitos ---------- */

function habitCheckKey(habitId, isoDate) { return `${habitId}|${isoDate}`; }

function countHabitChecksInWeek(habitId, weekStart) {
  let count = 0;
  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    if (appData.habitChecks[habitCheckKey(habitId, toIsoDate(addDays(weekStart, dayIndex)))]) count++;
  }
  return count;
}

function renderHabits() {
  const today = todayIso();
  const weekDates = Array.from({ length: 7 }, (_, index) => toIsoDate(addDays(habitWeekStart, index)));
  const isThisWeek = toIsoDate(habitWeekStart) === toIsoDate(getMonday(new Date()));

  const header = `<div class="section-title">
    <div class="week-nav">
      <button class="icon-btn" data-action="previous-week" aria-label="Semana anterior">${ICONS.left}</button>
      <span class="week-label">${formatShortDate(weekDates[0])} a ${formatShortDate(weekDates[6])}</span>
      <button class="icon-btn" data-action="next-week" aria-label="Próxima semana">${ICONS.right}</button>
      ${isThisWeek ? '' : '<button class="btn btn-small btn-ghost" data-action="this-week">Esta semana</button>'}
    </div>
    <button class="btn" data-action="new-habit">${ICONS.plus} Novo hábito</button>
  </div>`;

  if (appData.habits.length === 0) {
    return `${header}<article class="card no-hover">${emptyStateHtml('🌱', 'Nenhum hábito ainda',
      'Crie hábitos simples, como treinar 4x por semana ou beber água todos os dias.')}</article>`;
  }

  const headCells = weekDates.map((isoDate, index) =>
    `<div class="head ${isoDate === today ? 'today' : ''}">${WEEKDAY_NAMES[index]}<small>${formatShortDate(isoDate)}</small></div>`).join('');

  const rows = appData.habits.map((habit) => {
    const done = countHabitChecksInWeek(habit.id, habitWeekStart);
    const dayCells = weekDates.map((isoDate) => {
      const checked = Boolean(appData.habitChecks[habitCheckKey(habit.id, isoDate)]);
      const isFuture = isoDate > today;
      return `<div class="day-cell"><button class="day-toggle ${checked ? 'checked' : ''} ${isoDate === today ? 'today' : ''}"
        data-action="toggle-habit" data-id="${habit.id}" data-date="${isoDate}" ${isFuture ? 'disabled' : ''}
        aria-pressed="${checked}" aria-label="${escapeHtml(habit.name)} em ${formatDate(isoDate)}">${ICONS.check}</button></div>`;
    }).join('');
    const reached = done >= habit.timesPerWeek;
    return `
      <button class="habit-name" data-action="edit-habit" data-id="${habit.id}" title="Editar hábito">
        <span class="emoji">${habit.emoji}</span>
        <span><strong>${escapeHtml(habit.name)}</strong><small>Meta: ${habit.timesPerWeek === 7 ? 'todos os dias' : `${habit.timesPerWeek}x por semana`}</small></span>
      </button>
      ${dayCells}
      <div class="habit-progress">
        <span class="${reached ? 'done' : ''}">${done}/${habit.timesPerWeek}${reached ? ' · meta cumprida!' : ''}</span>
        ${progressBarHtml((done / habit.timesPerWeek) * 100, 'small')}
      </div>
      <div class="habit-divider"></div>`;
  }).join('');

  return `${header}
    <article class="card no-hover">
      <div class="habit-table-wrap">
        <div class="habit-grid">
          <div class="head" style="text-align:left">Hábito</div>${headCells}<div class="head">Progresso</div>
          ${rows}
        </div>
      </div>
      <p class="small muted" style="margin-top:12px">Toque em um dia para marcar ou desmarcar. Dias futuros ficam bloqueados.</p>
    </article>`;
}

function openHabitForm(habitId) {
  const existing = appData.habits.find((habit) => habit.id === habitId);
  const habit = existing || { emoji: HABIT_EMOJIS[0], name: '', timesPerWeek: 3 };
  const timeOptions = [1, 2, 3, 4, 5, 6, 7].map((times) =>
    `<option value="${times}" ${habit.timesPerWeek === times ? 'selected' : ''}>${times === 7 ? 'Todos os dias' : `${times}x por semana`}</option>`).join('');

  openModal({
    title: existing ? 'Editar hábito' : 'Novo hábito',
    bodyHtml: `
      <div class="field"><span>Emoji</span>
        <div class="emoji-picker">${HABIT_EMOJIS.map((emoji) =>
          `<button type="button" class="emoji-option ${emoji === habit.emoji ? 'selected' : ''}" data-action="pick-emoji" data-emoji="${emoji}">${emoji}</button>`).join('')}</div>
        <input type="hidden" name="emoji" value="${habit.emoji}">
      </div>
      <label class="field"><span>Nome do hábito *</span><input name="name" required value="${escapeHtml(habit.name)}" placeholder="Ex.: Treinar, beber 2 L de água, dormir 7 h"></label>
      <label class="field"><span>Meta</span><select name="timesPerWeek">${timeOptions}</select></label>`,
    submitLabel: existing ? 'Salvar' : 'Criar hábito',
    onDelete: existing ? () => {
      if (!confirm(`Excluir o hábito “${existing.name}” e todas as marcações?`)) return false;
      appData.habits = appData.habits.filter((item) => item.id !== existing.id);
      Object.keys(appData.habitChecks).forEach((key) => { if (key.startsWith(existing.id + '|')) delete appData.habitChecks[key]; });
      saveData(); render(); showToast('Hábito excluído.');
    } : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const data = { emoji: values.emoji, name: values.name.trim(), timesPerWeek: Number(values.timesPerWeek) };
      if (existing) Object.assign(existing, data);
      else appData.habits.push({ id: createId(), ...data });
      saveData(); render();
      showToast(existing ? 'Hábito atualizado.' : 'Hábito criado. Bora começar!');
    },
  });
}

function toggleHabit(habitId, isoDate) {
  const key = habitCheckKey(habitId, isoDate);
  if (appData.habitChecks[key]) delete appData.habitChecks[key];
  else appData.habitChecks[key] = true;
  saveData(); render();
}

/* ---------- 11. Tela: Plano alimentar ---------- */

function getMealLogsOfDay(isoDate) {
  return appData.mealLogs.filter((log) => log.date === isoDate);
}

// Pontuação de um dia: "segui" = 1, "em parte" = 0,5, "fora" = 0
function getDayAdherence(isoDate) {
  const logs = getMealLogsOfDay(isoDate);
  if (logs.length === 0) return null;
  const points = { sim: 1, parcial: 0.5, nao: 0 };
  return logs.reduce((sum, log) => sum + points[log.adherence], 0) / logs.length;
}

function renderMeals() {
  const plan = appData.mealPlan;
  const meals = [...plan.meals].sort((first, second) => (first.time || '').localeCompare(second.time || ''));
  const dayLogs = getMealLogsOfDay(mealLogDate);
  const isToday = mealLogDate === todayIso();

  // Coluna da esquerda: o plano da nutricionista
  const planCard = `<article class="card no-hover">
    <div class="card-header"><h3>Plano da nutricionista</h3></div>
    <div class="field" style="margin-bottom:14px"><span class="card-label">Arquivo do plano</span>
      ${plan.attachments.length ? attachmentChipsHtml(plan.attachments) : '<p class="small muted">Nenhum arquivo enviado ainda.</p>'}
      <div class="actions-row" style="margin-top:6px">
        <label class="btn btn-small btn-soft">${ICONS.upload} Enviar PDF ou foto
          <input type="file" hidden multiple accept="application/pdf,image/*" data-change="upload-meal-plan"></label>
        ${plan.attachments.length ? '<button class="btn btn-small btn-danger" data-action="remove-meal-plan-files">Remover arquivos</button>' : ''}
      </div>
    </div>

    <label class="field" style="margin-bottom:14px"><span class="card-label">Orientações gerais</span>
      <textarea data-change="meal-plan-notes" rows="3" placeholder="Ex.: beber 2 L de água, evitar ultraprocessados…">${escapeHtml(plan.notes)}</textarea>
    </label>

    <div class="card-header" style="margin-bottom:8px">
      <span class="card-label">Refeições do plano</span>
      <div class="actions-row">
        <label class="btn btn-small btn-ghost" title="Carrega as refeições de um arquivo .json">${ICONS.upload} Importar refeições
          <input type="file" hidden accept="application/json,.json" data-change="import-meal-plan"></label>
        <button class="btn btn-small" data-action="new-plan-meal">${ICONS.plus} Refeição</button>
      </div>
    </div>
    ${meals.length === 0
      ? emptyStateHtml('🥗', 'Nenhuma refeição cadastrada', 'Transcreva as refeições do plano (ex.: café da manhã, almoço) para registrar o que comeu em cada uma.', true)
      : `<div class="list">${meals.map((meal) => `
          <div class="meal-slot">
            <div class="meal-slot-head">
              <button class="item-main" data-action="edit-plan-meal" data-id="${meal.id}">
                <span class="item-title">${escapeHtml(meal.name)}</span>
                ${meal.time ? `<span class="item-meta">${meal.time}</span>` : ''}
              </button>
            </div>
            ${meal.description ? `<span class="meal-plan-text">${escapeHtml(meal.description)}</span>` : ''}
          </div>`).join('')}</div>`}
    <p class="field-help" style="margin-top:10px">O app não lê o conteúdo do PDF automaticamente: o arquivo fica guardado para consulta, e as refeições você transcreve uma vez (à mão ou com “Importar refeições”, a partir de um arquivo .json).</p>
  </article>`;

  // Coluna da direita: registro do dia + resumo da semana
  const loggedMealIds = new Set(dayLogs.map((log) => log.mealId));
  const slotsHtml = meals.map((meal) => {
    const log = dayLogs.find((item) => item.mealId === meal.id);
    return `<div class="meal-slot">
      <div class="meal-slot-head">
        <span class="item-title">${escapeHtml(meal.name)} ${meal.time ? `<small class="muted">${meal.time}</small>` : ''}</span>
        ${log ? `<span class="pill pill-${log.adherence}">${MEAL_ADHERENCE[log.adherence]}</span>`
          : `<button class="btn btn-small btn-soft" data-action="new-meal-log" data-meal="${meal.id}">Registrar</button>`}
      </div>
      ${log ? `<button class="item-main" data-action="edit-meal-log" data-id="${log.id}"><span class="meal-eaten">${escapeHtml(log.description || 'Sem descrição')}</span></button>` : ''}
    </div>`;
  }).join('');
  const extraLogs = dayLogs.filter((log) => !log.mealId || !meals.some((meal) => meal.id === log.mealId));
  const extrasHtml = extraLogs.map((log) => `<div class="meal-slot">
      <div class="meal-slot-head">
        <span class="item-title">${escapeHtml(log.mealName || 'Outra refeição')}</span>
        <span class="pill pill-${log.adherence}">${MEAL_ADHERENCE[log.adherence]}</span>
      </div>
      <button class="item-main" data-action="edit-meal-log" data-id="${log.id}"><span class="meal-eaten">${escapeHtml(log.description || 'Sem descrição')}</span></button>
    </div>`).join('');

  // Últimos 7 dias até o dia escolhido
  const weekBars = Array.from({ length: 7 }, (_, index) => {
    const isoDate = toIsoDate(addDays(parseIsoDate(mealLogDate), index - 6));
    const adherence = getDayAdherence(isoDate);
    const weekdayIndex = (parseIsoDate(isoDate).getDay() + 6) % 7;
    return `<div class="adherence-day" title="${formatDate(isoDate)}: ${adherence === null ? 'sem registro' : Math.round(adherence * 100) + '% dentro do plano'}">
      <div class="adherence-bar"><span style="height:${adherence === null ? 0 : Math.max(6, adherence * 100)}%"></span></div>
      ${WEEKDAY_NAMES[weekdayIndex]}
    </div>`;
  }).join('');
  const weekValues = Array.from({ length: 7 }, (_, index) => getDayAdherence(toIsoDate(addDays(parseIsoDate(mealLogDate), index - 6))))
    .filter((value) => value !== null);
  const weekAverage = weekValues.length ? Math.round((weekValues.reduce((sum, value) => sum + value, 0) / weekValues.length) * 100) : null;

  const logCard = `<div style="display:flex;flex-direction:column;gap:16px">
    <article class="card no-hover">
      <div class="card-header">
        <h3>Registro de refeições</h3>
        <div class="day-nav">
          <button class="icon-btn" data-action="previous-meal-day" aria-label="Dia anterior">${ICONS.left}</button>
          <strong>${isToday ? 'Hoje' : formatLongDate(mealLogDate)}</strong>
          <button class="icon-btn" data-action="next-meal-day" aria-label="Próximo dia" ${isToday ? 'disabled' : ''}>${ICONS.right}</button>
        </div>
      </div>
      ${meals.length === 0 && extraLogs.length === 0
        ? emptyStateHtml('🍽️', 'Nada registrado neste dia', 'Cadastre as refeições do plano ou registre uma refeição avulsa.', true)
        : `<div class="list">${slotsHtml}${extrasHtml}</div>`}
      <button class="link-btn" data-action="new-meal-log" style="margin-top:12px">+ Registrar outra refeição</button>
    </article>
    <article class="card">
      <div class="card-header"><h3>Últimos 7 dias</h3>
        <span class="card-hint">${weekAverage === null ? 'sem registros' : `${weekAverage}% dentro do plano`}</span></div>
      <div class="adherence-week">${weekBars}</div>
      <p class="small muted" style="margin-top:10px">“Segui o plano” conta 100%, “em parte” 50% e “fora do plano” 0%. Constância importa mais que perfeição.</p>
    </article>
  </div>`;

  return `<div class="meals-grid">${planCard}${logCard}</div>`;
}

// Carrega as refeições do plano a partir de um arquivo .json (tipo "saude-plano-alimentar")
function importMealPlan(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let imported;
    try { imported = JSON.parse(reader.result); } catch (error) { showToast('Não consegui ler esse arquivo.'); return; }
    if (!imported || imported.tipo !== 'saude-plano-alimentar' || !Array.isArray(imported.meals)) {
      showToast('Este arquivo não é um plano alimentar do app.');
      return;
    }
    const plan = appData.mealPlan;
    if (plan.meals.length && !confirm(`O plano atual tem ${plan.meals.length} refeição(ões). Substituir pelas ${imported.meals.length} do arquivo? Os registros de refeições já feitos continuam guardados.`)) return;

    // Registros ligados às refeições antigas guardam o nome da refeição
    plan.meals.forEach((meal) => appData.mealLogs.forEach((log) => {
      if (log.mealId === meal.id) { log.mealName = meal.name; log.mealId = null; }
    }));
    plan.meals = imported.meals.map((meal) => ({
      id: createId(),
      name: String(meal.name || 'Refeição').trim(),
      time: /^\d{2}:\d{2}$/.test(meal.time || '') ? meal.time : '',
      description: String(meal.description || '').trim(),
    }));
    if (imported.notes) plan.notes = String(imported.notes).trim();
    saveData(); render();
    showToast(`${plan.meals.length} refeições importadas para o plano.`);
  };
  reader.readAsText(file);
}

function openPlanMealForm(mealId) {
  const existing = appData.mealPlan.meals.find((meal) => meal.id === mealId);
  const meal = existing || { name: '', time: '', description: '' };
  openModal({
    title: existing ? 'Editar refeição do plano' : 'Nova refeição do plano',
    bodyHtml: `
      <div class="form-row">
        <label class="field"><span>Refeição *</span><input name="name" required list="meal-names" value="${escapeHtml(meal.name)}" placeholder="Ex.: Café da manhã">
          <datalist id="meal-names"><option value="Café da manhã"><option value="Lanche da manhã"><option value="Almoço"><option value="Lanche da tarde"><option value="Jantar"><option value="Ceia"></datalist></label>
        <label class="field"><span>Horário</span><input type="time" name="time" value="${meal.time || ''}"></label>
      </div>
      <label class="field"><span>O que o plano indica</span><textarea name="description" rows="5" placeholder="Copie aqui as opções da nutricionista">${escapeHtml(meal.description)}</textarea></label>`,
    submitLabel: 'Salvar',
    onDelete: existing ? () => {
      if (!confirm('Excluir esta refeição do plano? Os registros feitos continuam salvos.')) return false;
      appData.mealPlan.meals = appData.mealPlan.meals.filter((item) => item.id !== existing.id);
      appData.mealLogs.forEach((log) => { if (log.mealId === existing.id) { log.mealName = existing.name; log.mealId = null; } });
      saveData(); render(); showToast('Refeição removida do plano.');
    } : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const data = { name: values.name.trim(), time: values.time, description: values.description.trim() };
      if (existing) Object.assign(existing, data);
      else appData.mealPlan.meals.push({ id: createId(), ...data });
      saveData(); render();
      showToast('Plano atualizado.');
    },
  });
}

function openMealLogForm(logId, presetMealId) {
  const existing = appData.mealLogs.find((log) => log.id === logId);
  const log = existing || { date: mealLogDate, mealId: presetMealId || '', mealName: '', description: '', adherence: 'sim', notes: '' };
  const planMeal = appData.mealPlan.meals.find((meal) => meal.id === log.mealId);

  const mealOptions = appData.mealPlan.meals.map((meal) =>
    `<option value="${meal.id}" ${meal.id === log.mealId ? 'selected' : ''}>${escapeHtml(meal.name)}</option>`).join('');
  const adherenceOptions = Object.entries(MEAL_ADHERENCE).map(([value, label]) =>
    `<label><input type="radio" name="adherence" value="${value}" ${log.adherence === value ? 'checked' : ''}>${label}</label>`).join('');

  openModal({
    title: existing ? 'Editar refeição' : 'Registrar refeição',
    bodyHtml: `
      <div class="form-row">
        <label class="field"><span>Data</span><input type="date" name="date" required value="${log.date}" max="${todayIso()}"></label>
        <label class="field"><span>Refeição</span>
          <select name="mealId">${mealOptions}<option value="" ${!log.mealId ? 'selected' : ''}>Outra refeição</option></select></label>
      </div>
      <label class="field"><span>Nome (se for “outra refeição”)</span><input name="mealName" value="${escapeHtml(log.mealName)}" placeholder="Ex.: Lanche no trabalho"></label>
      ${planMeal && planMeal.description ? `<div class="notice sky"><strong>No plano:</strong> ${escapeHtml(planMeal.description)}</div>` : ''}
      <label class="field"><span>O que eu comi</span><textarea name="description" placeholder="Ex.: 2 ovos, 1 fatia de pão integral e mamão">${escapeHtml(log.description)}</textarea></label>
      <div class="field"><span>Em relação ao plano</span><div class="segmented">${adherenceOptions}</div></div>
      <label class="field"><span>Observações</span><input name="notes" value="${escapeHtml(log.notes)}" placeholder="Fome, saciedade, como me senti…"></label>`,
    submitLabel: 'Salvar',
    onDelete: existing ? () => {
      if (!confirm('Excluir este registro?')) return false;
      appData.mealLogs = appData.mealLogs.filter((item) => item.id !== existing.id);
      saveData(); render(); showToast('Registro excluído.');
    } : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const data = {
        date: values.date, mealId: values.mealId || null, mealName: values.mealName.trim(),
        description: values.description.trim(), adherence: values.adherence || 'sim', notes: values.notes.trim(),
      };
      if (existing) Object.assign(existing, data);
      else appData.mealLogs.push({ id: createId(), ...data });
      saveData(); render();
      showToast('Refeição registrada.');
    },
  });
}

/* ---------- 11A. Tela: Perguntas para a próxima consulta ---------- */

// Perguntas sem especialidade valem para "qualquer consulta"
function questionMatchesSpecialty(question, specialty) {
  return !question.specialty || normalizeName(question.specialty) === normalizeName(specialty);
}

function getPendingQuestionsFor(specialty) {
  return appData.questions.filter((question) => !question.answered && questionMatchesSpecialty(question, specialty));
}

function questionsPillHtml(specialty) {
  if (!isViewVisible('questions')) return '';
  const count = getPendingQuestionsFor(specialty).length;
  if (count === 0) return '';
  return `<button class="pill pill-info pill-button" data-view="questions">${count} pergunta${count > 1 ? 's' : ''} para levar</button>`;
}

function getKnownSpecialties() {
  const names = new Map();
  appData.appointments.forEach((appointment) => names.set(normalizeName(appointment.specialty), appointment.specialty));
  SPECIALTY_SUGGESTIONS.forEach((name) => { if (!names.has(normalizeName(name))) names.set(normalizeName(name), name); });
  return Array.from(names.values());
}

function renderQuestions() {
  const pending = appData.questions.filter((question) => !question.answered);
  const answered = appData.questions.filter((question) => question.answered)
    .sort((first, second) => (second.answeredDate || '').localeCompare(first.answeredDate || ''));

  // Agrupa as perguntas pendentes por especialidade
  const groups = new Map();
  pending.forEach((question) => {
    const key = normalizeName(question.specialty);
    if (!groups.has(key)) groups.set(key, { specialty: question.specialty, questions: [] });
    groups.get(key).questions.push(question);
  });
  const groupList = Array.from(groups.values()).sort((first, second) => {
    if (!first.specialty) return 1;
    if (!second.specialty) return -1;
    return first.specialty.localeCompare(second.specialty, 'pt-BR');
  });

  const formCard = `<article class="card no-hover">
    <form class="inline-form" data-submit="add-question">
      <label class="field"><span>Nova pergunta</span>
        <input name="text" required placeholder="Ex.: Preciso repetir o exame de vitamina D?"></label>
      <label class="field" style="flex:0 1 260px"><span>Para qual consulta?</span>
        <input name="specialty" list="question-specialties" placeholder="Qualquer consulta">
        <datalist id="question-specialties">${getKnownSpecialties().map((name) => `<option value="${escapeHtml(name)}">`).join('')}</datalist></label>
      <button type="submit" class="btn">${ICONS.plus} Adicionar</button>
    </form>
    <p class="field-help" style="margin-top:8px">Anote as dúvidas assim que surgirem. No dia da consulta, é só abrir esta lista (ou copiá-la).</p>
  </article>`;

  const groupsHtml = groupList.length === 0
    ? `<article class="card no-hover">${emptyStateHtml('💬', 'Nenhuma pergunta pendente', 'As dúvidas que você anotar aparecem aqui, separadas por consulta.')}</article>`
    : `<div class="exam-groups">${groupList.map((group) => {
        const nextAppointment = group.specialty ? appData.appointments
          .filter((appointment) => appointment.status === 'agendada' && appointment.date >= todayIso() && normalizeName(appointment.specialty) === normalizeName(group.specialty))
          .sort((first, second) => first.date.localeCompare(second.date))[0] : null;
        return `<article class="card">
          <div class="card-header">
            <div><h3>${group.specialty ? escapeHtml(group.specialty) : 'Qualquer consulta'}</h3>
              ${nextAppointment ? `<span class="small muted">Consulta em ${formatDate(nextAppointment.date)}</span>` : ''}</div>
            <button class="btn btn-small btn-ghost" data-action="copy-questions" data-specialty="${escapeHtml(group.specialty || '')}">Copiar lista</button>
          </div>
          <div class="list">${group.questions.map((question) => `
            <div class="item question-item">
              <div class="item-main">
                <span class="question-text">${escapeHtml(question.text)}</span>
                <span class="item-meta">Anotada em ${formatDate(question.createdDate)}</span>
              </div>
              <div class="item-side">
                <button class="btn btn-small btn-soft" data-action="answer-question" data-id="${question.id}">${ICONS.check} Respondida</button>
                <button class="icon-btn" data-action="delete-question" data-id="${question.id}" aria-label="Excluir pergunta">${ICONS.trash}</button>
              </div>
            </div>`).join('')}</div>
        </article>`;
      }).join('')}</div>`;

  const answeredHtml = answered.length === 0 ? '' : `
    <details class="card no-hover">
      <summary>Respondidas (${answered.length})</summary>
      <div class="list">${answered.map((question) => `
        <div class="item question-item">
          <div class="item-main">
            <span class="question-text"><strong>${escapeHtml(question.text)}</strong></span>
            ${question.answer ? `<span class="answer-text">${escapeHtml(question.answer)}</span>` : ''}
            <span class="item-meta">${question.specialty ? escapeHtml(question.specialty) + ' · ' : ''}respondida em ${formatDate(question.answeredDate)}</span>
          </div>
          <div class="item-side">
            <button class="btn btn-small btn-ghost" data-action="reopen-question" data-id="${question.id}">Reabrir</button>
            <button class="icon-btn" data-action="delete-question" data-id="${question.id}" aria-label="Excluir pergunta">${ICONS.trash}</button>
          </div>
        </div>`).join('')}</div>
    </details>`;

  return `${formCard}
    <div class="section-title"><h2>Para levar <small>${pending.length} pendente${pending.length === 1 ? '' : 's'}</small></h2></div>
    ${groupsHtml}
    ${answeredHtml}`;
}

function addQuestion(form) {
  const text = form.elements.text.value.trim();
  if (!text) { form.elements.text.focus(); return; }
  appData.questions.push({
    id: createId(), text, specialty: form.elements.specialty.value.trim(),
    createdDate: todayIso(), answered: false, answer: '', answeredDate: null,
  });
  saveData(); render();
  showToast('Pergunta anotada.');
  const newInput = document.querySelector('[data-submit="add-question"] input[name="text"]');
  if (newInput) newInput.focus();
}

function openAnswerQuestionForm(questionId) {
  const question = appData.questions.find((item) => item.id === questionId);
  if (!question) return;
  openModal({
    title: 'Pergunta respondida',
    bodyHtml: `
      <p><strong>${escapeHtml(question.text)}</strong></p>
      <label class="field"><span>O que o médico respondeu (opcional)</span><textarea name="answer" placeholder="Anote a resposta para lembrar depois">${escapeHtml(question.answer)}</textarea></label>
      <label class="field"><span>Data</span><input type="date" name="answeredDate" value="${todayIso()}"></label>`,
    submitLabel: 'Salvar',
    onSubmit: (form) => {
      question.answered = true;
      question.answer = form.elements.answer.value.trim();
      question.answeredDate = form.elements.answeredDate.value || todayIso();
      saveData(); render();
      showToast('Pergunta marcada como respondida.');
    },
  });
}

async function copyQuestions(specialty) {
  const questions = appData.questions.filter((question) => !question.answered && normalizeName(question.specialty) === normalizeName(specialty));
  const title = specialty ? `Perguntas para ${specialty}` : 'Perguntas para a consulta';
  const text = `${title}:\n${questions.map((question) => `• ${question.text}`).join('\n')}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Lista copiada. É só colar onde quiser.');
  } catch (error) {
    // Se o navegador não deixar copiar, mostramos o texto para copiar à mão
    openModal({ title: 'Copie a lista', bodyHtml: `<label class="field"><textarea rows="8" readonly>${escapeHtml(text)}</textarea></label>` });
  }
}

/* ---------- 11B. Tela: Sono e humor ---------- */

function averageOf(numbers) {
  return numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : null;
}

// Registros diários dos últimos N dias (terminando hoje)
function getRecentDailyLogs(days) {
  return Array.from({ length: days }, (_, index) => {
    const isoDate = toIsoDate(addDays(new Date(), index - days + 1));
    return { date: isoDate, log: appData.dailyLogs[isoDate] || null };
  });
}

function moodOption(value) {
  return MOOD_OPTIONS.find((option) => option.value === Math.round(value));
}

function renderSleep() {
  const log = appData.dailyLogs[dailyLogDate] || {};
  const isToday = dailyLogDate === todayIso();
  const lastWeek = getRecentDailyLogs(7).map((day) => day.log).filter(Boolean);
  const averageSleep = averageOf(lastWeek.map((item) => item.sleepHours).filter((value) => value !== null && value !== undefined));
  const averageMood = averageOf(lastWeek.map((item) => item.mood).filter(Boolean));
  const loggedLast30 = getRecentDailyLogs(30).filter((day) => day.log).length;
  const sleepGoal = appData.settings.sleepGoalHours;

  const qualityOptions = Object.entries(SLEEP_QUALITY).map(([value, label]) =>
    `<label><input type="radio" name="sleepQuality" value="${value}" ${Number(log.sleepQuality) === Number(value) ? 'checked' : ''}>${label}</label>`).join('');
  const moodOptions = MOOD_OPTIONS.map((option) =>
    `<label><input type="radio" name="mood" value="${option.value}" ${Number(log.mood) === option.value ? 'checked' : ''}>${option.emoji}<small>${option.label}</small></label>`).join('');

  const formCard = `<article class="card no-hover">
    <div class="card-header">
      <h3>Como foi ${isToday ? 'hoje' : 'o dia'}?</h3>
      <div class="day-nav">
        <button class="icon-btn" data-action="previous-daily-day" aria-label="Dia anterior">${ICONS.left}</button>
        <strong>${isToday ? 'Hoje' : formatLongDate(dailyLogDate)}</strong>
        <button class="icon-btn" data-action="next-daily-day" aria-label="Próximo dia" ${isToday ? 'disabled' : ''}>${ICONS.right}</button>
      </div>
    </div>
    <form class="form" data-submit="save-daily-log">
      <label class="field"><span>Horas de sono (noite anterior)</span>
        <input type="number" name="sleepHours" step="0.5" min="0" max="16" inputmode="decimal" value="${log.sleepHours ?? ''}" placeholder="Ex.: 7,5"></label>
      <div class="field"><span>Qualidade do sono</span><div class="segmented compact">${qualityOptions}</div></div>
      <div class="field"><span>Humor</span><div class="segmented mood-picker">${moodOptions}</div></div>
      <label class="field"><span>Anotação do dia</span>
        <textarea name="note" rows="3" placeholder="O que influenciou seu sono ou seu humor? Café, estresse, treino…">${escapeHtml(log.note)}</textarea></label>
      <div class="actions-row">
        <button type="submit" class="btn">${ICONS.check} Salvar</button>
        ${appData.dailyLogs[dailyLogDate] ? '<button type="button" class="btn btn-danger btn-small" data-action="delete-daily-log">Apagar registro do dia</button>' : ''}
      </div>
    </form>
  </article>`;

  const moodStrip = getRecentDailyLogs(14).map((day) => {
    const option = day.log && day.log.mood ? moodOption(day.log.mood) : null;
    return `<div class="mood-day" title="${formatDate(day.date)}${option ? ': ' + option.label : ''}">
      <span class="face ${option ? '' : 'empty'}">${option ? option.emoji : '·'}</span>${formatShortDate(day.date).slice(0, 2)}
    </div>`;
  }).join('');

  const sleepPoints = getRecentDailyLogs(30)
    .filter((day) => day.log && day.log.sleepHours !== null && day.log.sleepHours !== undefined)
    .map((day) => ({ date: day.date, value: day.log.sleepHours }));

  const summaryCard = `<article class="card">
      <div class="card-header"><h3>Últimos 7 dias</h3><span class="card-hint">${loggedLast30} dia${loggedLast30 === 1 ? '' : 's'} registrados no último mês</span></div>
      <div class="stats-grid" style="grid-template-columns:1fr 1fr;gap:12px">
        <div><span class="card-label">Sono médio</span>
          <div class="big-number">${averageSleep === null ? '—' : formatNumber(averageSleep)}<span class="unit">h</span></div>
          ${averageSleep !== null && sleepGoal ? `<span class="small muted">Meta: ${formatNumber(sleepGoal)} h</span>` : ''}</div>
        <div><span class="card-label">Humor médio</span>
          <div class="big-number">${averageMood === null ? '—' : moodOption(averageMood).emoji}</div>
          ${averageMood !== null ? `<span class="small muted">${moodOption(averageMood).label}</span>` : ''}</div>
      </div>
    </article>`;

  return `<div class="two-columns">
    ${formCard}
    <div class="stack">
      ${summaryCard}
      <article class="card">
        <div class="card-header"><h3>Humor nas últimas 2 semanas</h3></div>
        <div class="mood-strip">${moodStrip}</div>
      </article>
    </div>
  </div>
  <article class="card">
    <div class="card-header">
      <h3>Horas de sono — últimos 30 dias</h3>
      <label class="inline-form small muted" style="align-items:center;gap:6px">Meta de sono
        <input type="number" min="4" max="12" step="0.5" value="${sleepGoal ?? ''}" data-change="sleep-goal"
          style="width:74px;padding:6px 10px;border-radius:10px;border:1px solid rgba(47,93,74,.16);background:rgba(255,255,255,.75)"> h</label>
    </div>
    ${buildLineChart({ points: sleepPoints, goalValue: sleepGoal, unit: 'h', color: '#3a86ad', emptyText: 'Registre suas horas de sono para ver o gráfico.', width: 1000, height: 240 })}
  </article>`;
}

function saveDailyLog(form) {
  const values = Object.fromEntries(new FormData(form));
  const log = {
    sleepHours: parseNumber(values.sleepHours),
    sleepQuality: values.sleepQuality ? Number(values.sleepQuality) : null,
    mood: values.mood ? Number(values.mood) : null,
    note: (values.note || '').trim(),
  };
  if (log.sleepHours === null && !log.sleepQuality && !log.mood && !log.note) { showToast('Preencha pelo menos um campo.'); return; }
  appData.dailyLogs[dailyLogDate] = log;
  saveData(); render();
  showToast('Registro do dia salvo.');
}

/* ---------- 11C. Tela: Ciclo menstrual ---------- */

function daysBetween(firstIso, secondIso) {
  return Math.round((parseIsoDate(secondIso) - parseIsoDate(firstIso)) / 86400000);
}

function getSortedPeriods() {
  return [...appData.periods].sort((first, second) => first.startDate.localeCompare(second.startDate));
}

// Calcula médias e a próxima menstruação prevista a partir dos registros
function getCycleStats() {
  const periods = getSortedPeriods();
  const cycleLengths = [];
  for (let index = 1; index < periods.length; index++) {
    const length = daysBetween(periods[index - 1].startDate, periods[index].startDate);
    if (length >= 15 && length <= 60) cycleLengths.push(length);
  }
  const periodLengths = periods.filter((period) => period.endDate)
    .map((period) => daysBetween(period.startDate, period.endDate) + 1)
    .filter((length) => length >= 1 && length <= 15);

  const averageCycle = cycleLengths.length ? Math.round(averageOf(cycleLengths.slice(-6))) : 28;
  const averagePeriod = periodLengths.length ? Math.round(averageOf(periodLengths.slice(-6))) : 5;
  const lastPeriod = periods[periods.length - 1] || null;
  const nextStart = lastPeriod ? toIsoDate(addDays(parseIsoDate(lastPeriod.startDate), averageCycle)) : null;

  return {
    periods, averageCycle, averagePeriod, lastPeriod, nextStart,
    usingDefaultCycle: cycleLengths.length === 0,
    currentCycleDay: lastPeriod ? daysBetween(lastPeriod.startDate, todayIso()) + 1 : null,
    daysUntilNext: nextStart ? daysBetween(todayIso(), nextStart) : null,
  };
}

// Conjunto de dias com menstruação registrada e dias previstos
function getCycleDaySets(stats) {
  const periodDays = new Set();
  stats.periods.forEach((period, index) => {
    let endDate = period.endDate;
    if (!endDate) {
      const isOngoing = index === stats.periods.length - 1 && daysBetween(period.startDate, todayIso()) < 10;
      endDate = isOngoing ? todayIso() : toIsoDate(addDays(parseIsoDate(period.startDate), stats.averagePeriod - 1));
    }
    for (let day = parseIsoDate(period.startDate); toIsoDate(day) <= endDate; day = addDays(day, 1)) periodDays.add(toIsoDate(day));
  });
  const predictedDays = new Set();
  if (stats.nextStart) {
    for (let cycle = 0; cycle < 3; cycle++) {
      const start = addDays(parseIsoDate(stats.nextStart), cycle * stats.averageCycle);
      for (let day = 0; day < stats.averagePeriod; day++) {
        const isoDate = toIsoDate(addDays(start, day));
        if (isoDate >= todayIso() && !periodDays.has(isoDate)) predictedDays.add(isoDate);
      }
    }
  }
  return { periodDays, predictedDays };
}

function renderCycle() {
  const stats = getCycleStats();
  const { periodDays, predictedDays } = getCycleDaySets(stats);
  const today = todayIso();

  // Calendário do mês
  const firstOfMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth(), 1);
  const daysInMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() + 1, 0).getDate();
  const gridStart = getMonday(firstOfMonth);
  const leadingDays = daysBetween(toIsoDate(gridStart), toIsoDate(firstOfMonth));
  const totalCells = Math.ceil((leadingDays + daysInMonth) / 7) * 7;
  const dayCells = Array.from({ length: totalCells }, (_, index) => {
    const date = addDays(gridStart, index);
    const isoDate = toIsoDate(date);
    const classes = ['calendar-day'];
    if (date.getMonth() !== cycleMonth.getMonth()) classes.push('outside');
    if (periodDays.has(isoDate)) classes.push('period');
    else if (predictedDays.has(isoDate)) classes.push('predicted');
    if (isoDate === today) classes.push('today');
    const dayLog = appData.cycleDays[isoDate];
    const hasNotes = dayLog && ((dayLog.symptoms && dayLog.symptoms.length) || dayLog.note || dayLog.flow);
    return `<button class="${classes.join(' ')}" data-action="open-cycle-day" data-date="${isoDate}" aria-label="${formatDate(isoDate)}">
      ${date.getDate()}${hasNotes ? '<span class="dot"></span>' : ''}</button>`;
  }).join('');

  const calendarCard = `<article class="card no-hover">
    <div class="card-header">
      <h3>${MONTH_NAMES[cycleMonth.getMonth()]} de ${cycleMonth.getFullYear()}</h3>
      <div class="day-nav">
        <button class="icon-btn" data-action="previous-cycle-month" aria-label="Mês anterior">${ICONS.left}</button>
        <button class="btn btn-small btn-ghost" data-action="this-cycle-month">Hoje</button>
        <button class="icon-btn" data-action="next-cycle-month" aria-label="Próximo mês">${ICONS.right}</button>
      </div>
    </div>
    <div class="calendar">${WEEKDAY_NAMES.map((name) => `<span class="weekday">${name}</span>`).join('')}${dayCells}</div>
    <div class="calendar-legend">
      <span><i class="legend-period"></i>Menstruação</span>
      <span><i class="legend-predicted"></i>Prevista</span>
      <span><i class="legend-symptom"></i>Sintomas ou anotações</span>
    </div>
    <p class="small muted" style="margin-top:10px">Toque em um dia para registrar sintomas, fluxo ou o início e o fim da menstruação.</p>
  </article>`;

  let nextText = 'Registre sua menstruação para ver a previsão.';
  if (stats.nextStart) {
    if (stats.daysUntilNext > 0) nextText = `por volta de ${formatDate(stats.nextStart)} (em ${stats.daysUntilNext} dia${stats.daysUntilNext > 1 ? 's' : ''})`;
    else if (stats.daysUntilNext === 0) nextText = 'prevista para hoje';
    else nextText = `era prevista para ${formatDate(stats.nextStart)} <span class="pill pill-late">${Math.abs(stats.daysUntilNext)} dia${Math.abs(stats.daysUntilNext) > 1 ? 's' : ''} de atraso</span>`;
  }

  // Sintomas mais frequentes nos últimos 90 dias
  const symptomCounts = {};
  Object.entries(appData.cycleDays).forEach(([isoDate, dayLog]) => {
    if (daysBetween(isoDate, today) > 90 || isoDate > today) return;
    (dayLog.symptoms || []).forEach((symptom) => { symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1; });
  });
  const topSymptoms = Object.entries(symptomCounts).sort((first, second) => second[1] - first[1]).slice(0, 5);

  const statsCard = `<article class="card">
    <div class="card-header"><h3>Resumo do ciclo</h3>
      <button class="btn btn-small" data-action="new-period">${ICONS.plus} Registrar menstruação</button></div>
    ${stats.lastPeriod ? `
      <div class="stats-grid" style="grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px">
        <div><span class="card-label">Dia do ciclo</span><div class="big-number">${stats.currentCycleDay}</div></div>
        <div><span class="card-label">Ciclo médio</span><div class="big-number">${stats.averageCycle}<span class="unit">dias</span></div>
          ${stats.usingDefaultCycle ? '<span class="small muted">padrão de 28 dias até haver 2 registros</span>' : ''}</div>
      </div>
      <p><strong>Próxima menstruação:</strong> ${nextText}</p>
      <p class="small muted" style="margin-top:4px">Duração média da menstruação: ${stats.averagePeriod} dias</p>`
      : emptyStateHtml('🌸', 'Nenhuma menstruação registrada', 'Registre as datas de início (e, se quiser, de fim) para ver médias e previsões.', true)}
  </article>`;

  const symptomsCard = `<article class="card">
    <div class="card-header"><h3>Sintomas mais frequentes</h3><span class="card-hint">últimos 90 dias</span></div>
    ${topSymptoms.length
      ? `<div class="list">${topSymptoms.map(([symptom, count]) => `<div class="habit-summary-line">
          <span class="name">${escapeHtml(symptom)}</span><span class="count">${count} dia${count > 1 ? 's' : ''}</span>
          ${progressBarHtml((count / topSymptoms[0][1]) * 100, 'small peach')}</div>`).join('')}</div>`
      : '<p class="small muted">Nenhum sintoma registrado nos últimos 90 dias.</p>'}
  </article>`;

  const historyCard = `<article class="card no-hover">
    <div class="card-header"><h3>Histórico</h3></div>
    ${stats.periods.length === 0 ? '<p class="small muted">Sem registros ainda.</p>'
      : `<div class="list">${[...stats.periods].reverse().slice(0, 12).map((period, index, list) => {
          const previous = list[index + 1];
          const cycleLength = previous ? daysBetween(previous.startDate, period.startDate) : null;
          return `<div class="item">
            <button class="item-main" data-action="edit-period" data-id="${period.id}">
              <span class="item-title">${formatDate(period.startDate)}${period.endDate ? ` a ${formatDate(period.endDate)}` : ''}</span>
              <span class="item-meta">${period.endDate ? `${daysBetween(period.startDate, period.endDate) + 1} dias de menstruação` : 'Sem data de fim'}${cycleLength ? ` · ciclo de ${cycleLength} dias` : ''}</span>
            </button>
          </div>`;
        }).join('')}</div>`}
  </article>`;

  return `<div class="two-columns">
      ${calendarCard}
      <div class="stack">${statsCard}${symptomsCard}</div>
    </div>
    ${historyCard}
    <div class="notice">As previsões são estimativas feitas a partir dos seus registros e <strong>não servem como método contraceptivo</strong>.
      Ciclos muito irregulares, atrasos frequentes ou dor intensa merecem uma conversa com seu ginecologista.</div>`;
}

function openPeriodForm(periodId, presetStart) {
  const existing = appData.periods.find((period) => period.id === periodId);
  const period = existing || { startDate: presetStart || todayIso(), endDate: '' };
  openModal({
    title: existing ? 'Editar menstruação' : 'Registrar menstruação',
    bodyHtml: `
      <div class="form-row">
        <label class="field"><span>Início *</span><input type="date" name="startDate" required value="${period.startDate}" max="${todayIso()}"></label>
        <label class="field"><span>Fim (opcional)</span><input type="date" name="endDate" value="${period.endDate || ''}" max="${todayIso()}"></label>
      </div>
      <p class="field-help">Se ainda está menstruada, deixe o fim em branco e preencha depois.</p>`,
    submitLabel: 'Salvar',
    onDelete: existing ? () => {
      if (!confirm('Excluir este registro de menstruação?')) return false;
      appData.periods = appData.periods.filter((item) => item.id !== existing.id);
      saveData(); render(); showToast('Registro excluído.');
    } : null,
    onSubmit: (form) => {
      const startDate = form.elements.startDate.value;
      const endDate = form.elements.endDate.value;
      if (endDate && endDate < startDate) { showToast('O fim não pode ser antes do início.'); return false; }
      if (existing) Object.assign(existing, { startDate, endDate });
      else appData.periods.push({ id: createId(), startDate, endDate });
      cycleMonth = new Date(parseIsoDate(startDate).getFullYear(), parseIsoDate(startDate).getMonth(), 1);
      saveData(); render();
      showToast('Menstruação registrada.');
    },
  });
}

function openCycleDayForm(isoDate) {
  const dayLog = appData.cycleDays[isoDate] || { flow: '', symptoms: [], note: '' };
  const openPeriod = getSortedPeriods().reverse().find((period) => !period.endDate && period.startDate <= isoDate);
  const startsHere = appData.periods.some((period) => period.startDate === isoDate);
  const isFuture = isoDate > todayIso();

  const flowOptions = [['', 'Nenhum'], ...Object.entries(FLOW_LABELS)].map(([value, label]) =>
    `<label><input type="radio" name="flow" value="${value}" ${(dayLog.flow || '') === value ? 'checked' : ''}>${label}</label>`).join('');
  const symptomOptions = CYCLE_SYMPTOMS.map((symptom) =>
    `<label><input type="checkbox" name="symptoms" value="${symptom}" ${(dayLog.symptoms || []).includes(symptom) ? 'checked' : ''}>${symptom}</label>`).join('');

  openModal({
    title: formatLongDate(isoDate),
    bodyHtml: `
      ${isFuture ? '<div class="notice sky">Este dia ainda não chegou. Você pode deixar uma anotação, se quiser.</div>' : ''}
      ${!isFuture && !startsHere ? `<label class="checkbox-line"><input type="checkbox" name="markStart"> A menstruação começou neste dia</label>` : ''}
      ${!isFuture && openPeriod && openPeriod.startDate <= isoDate ? `<label class="checkbox-line"><input type="checkbox" name="markEnd"> A menstruação terminou neste dia (começou em ${formatShortDate(openPeriod.startDate)})</label>` : ''}
      <div class="field"><span>Fluxo</span><div class="segmented">${flowOptions}</div></div>
      <div class="field"><span>Sintomas</span><div class="chip-options">${symptomOptions}</div></div>
      <label class="field"><span>Anotação</span><textarea name="note" rows="2" placeholder="Como você se sentiu?">${escapeHtml(dayLog.note)}</textarea></label>`,
    submitLabel: 'Salvar dia',
    onSubmit: (form) => {
      const formData = new FormData(form);
      const newLog = { flow: formData.get('flow') || '', symptoms: formData.getAll('symptoms'), note: (formData.get('note') || '').trim() };
      if (!newLog.flow && newLog.symptoms.length === 0 && !newLog.note) delete appData.cycleDays[isoDate];
      else appData.cycleDays[isoDate] = newLog;
      if (formData.get('markStart')) appData.periods.push({ id: createId(), startDate: isoDate, endDate: '' });
      if (formData.get('markEnd') && openPeriod) openPeriod.endDate = isoDate;
      saveData(); render();
      showToast('Dia registrado.');
    },
  });
}

/* ---------- 11D. Tela: Medicamentos ---------- */

// Converte "8h, 20:00" em ["08:00", "20:00"]
function parseTimes(text) {
  return String(text || '').split(/[,;/\s]+e?\s*/).map((part) => {
    const match = part.trim().match(/^(\d{1,2})(?:[:h](\d{2})?)?h?$/i);
    if (!match || Number(match[1]) > 23) return null;
    return `${match[1].padStart(2, '0')}:${match[2] || '00'}`;
  }).filter(Boolean).filter((time, index, list) => list.indexOf(time) === index).sort();
}

function isMedicationActiveOn(medication, isoDate) {
  return medication.active !== false &&
    (!medication.startDate || medication.startDate <= isoDate) &&
    (!medication.endDate || medication.endDate >= isoDate);
}

function medicationCheckKey(medicationId, isoDate, time) { return `${medicationId}|${isoDate}|${time || 'dia'}`; }

function getDosesOfDay(isoDate) {
  const doses = [];
  appData.medications.filter((medication) => isMedicationActiveOn(medication, isoDate)).forEach((medication) => {
    const times = medication.times && medication.times.length ? medication.times : [''];
    times.forEach((time) => doses.push({
      medication, time, taken: Boolean(appData.medicationChecks[medicationCheckKey(medication.id, isoDate, time)]),
    }));
  });
  return doses;
}

function getMedicationAlerts() {
  const today = todayIso();
  const alerts = [];
  appData.medications.filter((medication) => isMedicationActiveOn(medication, today)).forEach((medication) => {
    if (medication.prescriptionExpires) {
      const daysLeft = daysBetween(today, medication.prescriptionExpires);
      if (daysLeft < 0) alerts.push({ medication, level: 'danger', text: `Receita venceu em ${formatDate(medication.prescriptionExpires)}` });
      else if (daysLeft <= 30) alerts.push({ medication, level: 'warning', text: `Receita vence em ${daysLeft} dia${daysLeft === 1 ? '' : 's'} (${formatDate(medication.prescriptionExpires)})` });
    }
    if (medication.endDate) {
      const daysLeft = daysBetween(today, medication.endDate);
      if (daysLeft >= 0 && daysLeft <= 7) alerts.push({ medication, level: 'warning', text: `Tratamento termina em ${formatDate(medication.endDate)}` });
    }
  });
  return alerts;
}

function renderMedications() {
  const isToday = medicationDate === todayIso();
  const doses = getDosesOfDay(medicationDate);
  const takenCount = doses.filter((dose) => dose.taken).length;
  const alerts = getMedicationAlerts();

  // Agrupa as doses do dia por medicamento
  const dosesByMedication = new Map();
  doses.forEach((dose) => {
    if (!dosesByMedication.has(dose.medication.id)) dosesByMedication.set(dose.medication.id, []);
    dosesByMedication.get(dose.medication.id).push(dose);
  });

  const todayCard = `<article class="card no-hover">
    <div class="card-header">
      <h3>Doses ${isToday ? 'de hoje' : `de ${formatLongDate(medicationDate)}`}</h3>
      <div class="day-nav">
        <button class="icon-btn" data-action="previous-medication-day" aria-label="Dia anterior">${ICONS.left}</button>
        <strong>${isToday ? 'Hoje' : formatShortDate(medicationDate)}</strong>
        <button class="icon-btn" data-action="next-medication-day" aria-label="Próximo dia" ${isToday ? 'disabled' : ''}>${ICONS.right}</button>
      </div>
    </div>
    ${doses.length === 0
      ? emptyStateHtml('💊', 'Nenhum medicamento para este dia', 'Cadastre seus medicamentos e suplementos com os horários.', true)
      : `<p class="small muted" style="margin-bottom:10px">${takenCount} de ${doses.length} ${doses.length > 1 ? 'doses tomadas' : 'dose tomada'}</p>
         ${progressBarHtml((takenCount / doses.length) * 100, 'small')}
         <div class="list" style="margin-top:14px">${Array.from(dosesByMedication.values()).map((medicationDoses) => {
            const medication = medicationDoses[0].medication;
            return `<div class="item">
              <div class="item-main"><span class="item-title">${escapeHtml(medication.name)}</span>
                ${medication.dose ? `<span class="item-meta">${escapeHtml(medication.dose)}</span>` : ''}</div>
              <div class="dose-list">${medicationDoses.map((dose) => `
                <button class="dose-toggle ${dose.taken ? 'checked' : ''}" data-action="toggle-dose" data-id="${medication.id}" data-time="${dose.time}"
                  aria-pressed="${dose.taken}">${ICONS.check}${dose.time || 'Tomei'}</button>`).join('')}</div>
            </div>`;
          }).join('')}</div>`}
  </article>`;

  const alertsCard = `<article class="card no-hover">
    <div class="card-header"><h3>Avisos</h3></div>
    ${alerts.length === 0
      ? '<p class="small muted">Nenhuma receita vencendo nos próximos 30 dias.</p>'
      : `<div class="list">${alerts.map((alert) => `<div class="item alert-item ${alert.level === 'danger' ? 'danger' : ''}">
          <button class="item-main" data-action="edit-medication" data-id="${alert.medication.id}">
            <span class="item-title">${escapeHtml(alert.medication.name)}</span><span class="item-meta">${alert.text}</span></button>
        </div>`).join('')}</div>`}
    <p class="small muted" style="margin-top:12px">Os lembretes aparecem aqui sempre que você abre o app.</p>
  </article>`;

  const sortedMedications = [...appData.medications].sort((first, second) =>
    Number(isMedicationActiveOn(second, todayIso())) - Number(isMedicationActiveOn(first, todayIso())) || first.name.localeCompare(second.name, 'pt-BR'));

  const listHtml = sortedMedications.length === 0 ? '' : `
    <div class="section-title"><h2>Meus medicamentos e suplementos <small>${sortedMedications.length}</small></h2></div>
    <div class="meds-grid">${sortedMedications.map((medication) => {
      const active = isMedicationActiveOn(medication, todayIso());
      return `<article class="card med-card ${active ? '' : 'inactive'}">
        <div class="card-header" style="margin-bottom:0">
          <h3>${escapeHtml(medication.name)}</h3>
          <span class="pill ${active ? 'pill-feita' : 'pill-neutral'}">${active ? 'Em uso' : 'Não estou usando'}</span>
        </div>
        ${medication.dose ? `<span>${escapeHtml(medication.dose)}</span>` : ''}
        <span class="item-meta">${medication.times && medication.times.length ? `Horários: ${medication.times.join(', ')}` : 'Sem horário fixo'}</span>
        ${medication.prescribedBy ? `<span class="item-meta">${ICONS.user} ${escapeHtml(medication.prescribedBy)}</span>` : ''}
        ${medication.prescriptionExpires ? `<span class="item-meta">${ICONS.calendar} Receita válida até ${formatDate(medication.prescriptionExpires)}</span>` : ''}
        ${medication.endDate ? `<span class="item-meta">Até ${formatDate(medication.endDate)}</span>` : (medication.startDate ? '<span class="item-meta">Uso contínuo</span>' : '')}
        ${medication.notes ? `<span class="small muted">${escapeHtml(medication.notes)}</span>` : ''}
        <button class="link-btn" data-action="edit-medication" data-id="${medication.id}" style="align-self:flex-start">Editar</button>
      </article>`;
    }).join('')}</div>`;

  return `<div class="section-title">
      <h2>Rotina de medicamentos</h2>
      <button class="btn" data-action="new-medication">${ICONS.plus} Novo medicamento</button>
    </div>
    <div class="two-columns">${todayCard}${alertsCard}</div>
    ${listHtml}
    <div class="notice">Nunca comece, altere ou interrompa um medicamento sem orientação do seu médico. Este registro serve para ajudar a lembrar e para mostrar ao médico na consulta.</div>`;
}

function openMedicationForm(medicationId) {
  const existing = appData.medications.find((medication) => medication.id === medicationId);
  const medication = existing || { name: '', dose: '', times: [], startDate: todayIso(), endDate: '', prescriptionExpires: '', prescribedBy: '', notes: '', active: true };
  openModal({
    title: existing ? 'Editar medicamento' : 'Novo medicamento ou suplemento',
    bodyHtml: `
      <label class="field"><span>Nome *</span><input name="name" required value="${escapeHtml(medication.name)}" placeholder="Ex.: Vitamina D3 2.000 UI"></label>
      <div class="form-row">
        <label class="field"><span>Dose</span><input name="dose" value="${escapeHtml(medication.dose)}" placeholder="Ex.: 1 cápsula"></label>
        <label class="field"><span>Horários</span><input name="times" value="${escapeHtml((medication.times || []).join(', '))}" placeholder="Ex.: 8h, 20h"></label>
      </div>
      <p class="field-help">Separe os horários por vírgula. Sem horário, aparece um único botão “Tomei” por dia.</p>
      <div class="form-row">
        <label class="field"><span>Começou em</span><input type="date" name="startDate" value="${medication.startDate || ''}"></label>
        <label class="field"><span>Termina em (vazio = uso contínuo)</span><input type="date" name="endDate" value="${medication.endDate || ''}"></label>
      </div>
      <div class="form-row">
        <label class="field"><span>Receita válida até</span><input type="date" name="prescriptionExpires" value="${medication.prescriptionExpires || ''}"></label>
        <label class="field"><span>Quem receitou</span><input name="prescribedBy" value="${escapeHtml(medication.prescribedBy)}"></label>
      </div>
      <label class="field"><span>Observações</span><input name="notes" value="${escapeHtml(medication.notes)}" placeholder="Ex.: tomar após a refeição"></label>
      <label class="checkbox-line"><input type="checkbox" name="active" ${medication.active !== false ? 'checked' : ''}> Estou usando este medicamento</label>`,
    submitLabel: 'Salvar',
    onDelete: existing ? () => {
      if (!confirm(`Excluir “${existing.name}” e o histórico de doses?`)) return false;
      appData.medications = appData.medications.filter((item) => item.id !== existing.id);
      Object.keys(appData.medicationChecks).forEach((key) => { if (key.startsWith(existing.id + '|')) delete appData.medicationChecks[key]; });
      saveData(); render(); showToast('Medicamento excluído.');
    } : null,
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      const data = {
        name: values.name.trim(), dose: values.dose.trim(), times: parseTimes(values.times),
        startDate: values.startDate, endDate: values.endDate, prescriptionExpires: values.prescriptionExpires,
        prescribedBy: values.prescribedBy.trim(), notes: values.notes.trim(), active: Boolean(values.active),
      };
      if (values.times.trim() && data.times.length === 0) { showToast('Não entendi os horários. Use, por exemplo: 8h, 20:00'); return false; }
      if (existing) Object.assign(existing, data);
      else appData.medications.push({ id: createId(), ...data });
      saveData(); render();
      showToast('Medicamento salvo.');
    },
  });
}

function toggleDose(medicationId, time) {
  const key = medicationCheckKey(medicationId, medicationDate, time);
  if (appData.medicationChecks[key]) delete appData.medicationChecks[key];
  else appData.medicationChecks[key] = true;
  saveData(); render();
}

/* ---------- 11E. Tela: Vacinas ---------- */

function getVaccineGroups() {
  const groups = new Map();
  appData.vaccines.forEach((vaccine) => {
    const key = normalizeName(vaccine.name);
    if (!groups.has(key)) groups.set(key, { name: vaccine.name, doses: [] });
    groups.get(key).doses.push(vaccine);
  });
  const groupList = Array.from(groups.values());
  groupList.forEach((group) => group.doses.sort((first, second) => second.date.localeCompare(first.date)));
  return groupList.sort((first, second) => first.name.localeCompare(second.name, 'pt-BR'));
}

// Próxima dose de cada vacina, olhando a dose mais recente
function getUpcomingVaccines() {
  const today = todayIso();
  return getVaccineGroups()
    .map((group) => group.doses[0])
    .filter((latest) => latest.nextDueDate)
    .map((latest) => {
      const daysLeft = daysBetween(today, latest.nextDueDate);
      return { vaccine: latest, daysLeft, status: daysLeft < 0 ? 'late' : daysLeft <= 60 ? 'soon' : 'ok' };
    })
    .sort((first, second) => first.vaccine.nextDueDate.localeCompare(second.vaccine.nextDueDate));
}

function vaccineStatusPill(item) {
  if (item.status === 'late') return '<span class="pill pill-late">Atrasada</span>';
  if (item.status === 'soon') return `<span class="pill pill-soon">Em ${item.daysLeft} dia${item.daysLeft === 1 ? '' : 's'}</span>`;
  return '<span class="pill pill-neutral">Programada</span>';
}

function renderVaccines() {
  const upcoming = getUpcomingVaccines();
  const groups = getVaccineGroups();

  const upcomingCard = `<article class="card no-hover">
    <div class="card-header"><h3>Próximas doses e reforços</h3></div>
    ${upcoming.length === 0
      ? emptyStateHtml('💉', 'Nenhuma dose programada', 'Ao registrar uma vacina, informe a data da próxima dose ou reforço.', true)
      : `<div class="list">${upcoming.map((item) => `<div class="item">
          <div class="item-main"><span class="item-title">${escapeHtml(item.vaccine.name)}</span>
            <span class="item-meta">${ICONS.calendar} ${formatDate(item.vaccine.nextDueDate)}</span></div>
          <div class="item-side">${vaccineStatusPill(item)}
            <button class="btn btn-small btn-soft" data-action="new-vaccine" data-name="${escapeHtml(item.vaccine.name)}">Registrar dose</button></div>
        </div>`).join('')}</div>`}
  </article>`;

  const cardFileCard = `<article class="card no-hover">
    <div class="card-header"><h3>Carteira de vacinação</h3></div>
    ${appData.vaccineCardAttachments.length ? attachmentChipsHtml(appData.vaccineCardAttachments) : '<p class="small muted">Guarde aqui uma foto ou PDF da sua carteira de vacinação.</p>'}
    <div class="actions-row" style="margin-top:10px">
      <label class="btn btn-small btn-soft">${ICONS.upload} Enviar PDF ou foto
        <input type="file" hidden multiple accept="application/pdf,image/*" data-change="upload-vaccine-card"></label>
      ${appData.vaccineCardAttachments.length ? '<button class="btn btn-small btn-danger" data-action="remove-vaccine-card-files">Remover arquivos</button>' : ''}
    </div>
  </article>`;

  const historyHtml = groups.length === 0
    ? `<article class="card no-hover">${emptyStateHtml('🛡️', 'Nenhuma vacina registrada', 'Comece pelas vacinas que estão na sua carteira de vacinação.')}</article>`
    : `<div class="exam-groups">${groups.map((group) => `<article class="card">
        <div class="card-header" style="margin-bottom:6px">
          <h3>${escapeHtml(group.name)}</h3>
          <span class="card-hint">${group.doses.length} dose${group.doses.length > 1 ? 's' : ''}</span>
        </div>
        ${group.doses.map((dose) => `<div class="vaccine-dose">
          <button class="item-main" data-action="edit-vaccine" data-id="${dose.id}">
            <span class="item-title">${formatDate(dose.date)} · ${escapeHtml(dose.doseLabel || 'Dose')}</span>
            ${dose.place || dose.batch ? `<span class="item-meta">${[dose.place, dose.batch ? `lote ${dose.batch}` : ''].filter(Boolean).map(escapeHtml).join(' · ')}</span>` : ''}
          </button>
          ${attachmentChipsHtml(dose.attachments)}
        </div>`).join('')}
      </article>`).join('')}</div>`;

  return `<div class="section-title">
      <h2>Vacinas</h2>
      <button class="btn" data-action="new-vaccine">${ICONS.plus} Registrar vacina</button>
    </div>
    <div class="two-columns">${upcomingCard}${cardFileCard}</div>
    <div class="section-title"><h2>Histórico <small>${groups.length} vacina${groups.length === 1 ? '' : 's'}</small></h2></div>
    ${historyHtml}
    <div class="notice sky">Os intervalos sugeridos pelo app são referências gerais. Confirme o calendário de vacinação adequado para você com seu médico ou na unidade de saúde.</div>`;
}

function getVaccineSuggestion(name) {
  return VACCINE_SUGGESTIONS.find((suggestion) => normalizeName(suggestion.name) === normalizeName(name));
}

function openVaccineForm(vaccineId, presetName) {
  const existing = appData.vaccines.find((vaccine) => vaccine.id === vaccineId);
  const presetSuggestion = presetName ? getVaccineSuggestion(presetName) : null;
  const vaccine = existing || {
    name: presetName || '', date: todayIso(), doseLabel: presetName ? (presetSuggestion && presetSuggestion.boosterMonths === 12 ? 'Dose anual' : 'Reforço') : '1ª dose',
    place: '', batch: '', nextDueDate: '', notes: '', attachments: [],
  };
  const names = new Map();
  VACCINE_SUGGESTIONS.forEach((suggestion) => names.set(normalizeName(suggestion.name), suggestion.name));
  appData.vaccines.forEach((item) => names.set(normalizeName(item.name), item.name));

  const existingFiles = (vaccine.attachments || []).map((file) => `
    <label class="checkbox-line"><input type="checkbox" name="removeAttachment" value="${file.id}"> Remover “${escapeHtml(file.name)}”</label>`).join('');

  openModal({
    title: existing ? 'Editar vacina' : 'Registrar vacina',
    bodyHtml: `
      <label class="field"><span>Vacina *</span><input name="name" required list="vaccine-names" value="${escapeHtml(vaccine.name)}" placeholder="Ex.: Gripe (influenza)" autocomplete="off">
        <datalist id="vaccine-names">${Array.from(names.values()).map((name) => `<option value="${escapeHtml(name)}">`).join('')}</datalist></label>
      <div class="form-row">
        <label class="field"><span>Data da aplicação *</span><input type="date" name="date" required value="${vaccine.date}" max="${todayIso()}"></label>
        <label class="field"><span>Dose</span><select name="doseLabel">${VACCINE_DOSES.map((label) => `<option ${vaccine.doseLabel === label ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>Próxima dose ou reforço</span><input type="date" name="nextDueDate" value="${vaccine.nextDueDate || ''}">
        <span class="field-help" data-vaccine-hint></span></label>
      <div class="form-row">
        <label class="field"><span>Local</span><input name="place" value="${escapeHtml(vaccine.place)}" placeholder="Ex.: UBS do bairro"></label>
        <label class="field"><span>Lote</span><input name="batch" value="${escapeHtml(vaccine.batch)}"></label>
      </div>
      <label class="field"><span>Observações</span><input name="notes" value="${escapeHtml(vaccine.notes)}"></label>
      <label class="field"><span>Anexar comprovante (PDF ou foto)</span><input type="file" name="files" multiple accept="application/pdf,image/*"></label>
      ${existingFiles ? `<div class="field"><span>Arquivos já anexados</span>${attachmentChipsHtml(vaccine.attachments)}${existingFiles}</div>` : ''}`,
    submitLabel: 'Salvar',
    onDelete: existing ? async () => {
      if (!confirm('Excluir este registro de vacina?')) return false;
      for (const file of existing.attachments || []) await fileStorage.remove(file.id);
      appData.vaccines = appData.vaccines.filter((item) => item.id !== existing.id);
      saveData(); render(); showToast('Registro excluído.');
    } : null,
    onOpen: (form) => {
      // Sugere a data da próxima dose a partir do intervalo usual (enquanto você não editar à mão)
      let editedByHand = Boolean(vaccine.nextDueDate);
      const hint = form.querySelector('[data-vaccine-hint]');
      const updateSuggestion = () => {
        const suggestion = getVaccineSuggestion(form.elements.name.value);
        hint.textContent = suggestion ? suggestion.note : '';
        if (!editedByHand && suggestion && suggestion.boosterMonths && form.elements.date.value) {
          form.elements.nextDueDate.value = addMonthsIso(form.elements.date.value, suggestion.boosterMonths);
        }
      };
      form.elements.nextDueDate.addEventListener('input', () => { editedByHand = true; });
      form.elements.name.addEventListener('change', updateSuggestion);
      form.elements.date.addEventListener('change', updateSuggestion);
      updateSuggestion();
    },
    onSubmit: async (form) => {
      const formData = new FormData(form);
      const removeIds = formData.getAll('removeAttachment');
      for (const fileId of removeIds) await fileStorage.remove(fileId);
      const keptAttachments = (vaccine.attachments || []).filter((file) => !removeIds.includes(file.id));
      const newAttachments = await saveFiles(form.elements.files.files);
      const data = {
        name: formData.get('name').trim(), date: formData.get('date'), doseLabel: formData.get('doseLabel'),
        nextDueDate: formData.get('nextDueDate'), place: formData.get('place').trim(), batch: formData.get('batch').trim(),
        notes: formData.get('notes').trim(), attachments: [...keptAttachments, ...newAttachments],
      };
      if (existing) Object.assign(existing, data);
      else appData.vaccines.push({ id: createId(), ...data });
      saveData(); render();
      showToast('Vacina registrada.');
    },
  });
}

/* ---------- 11F. Tela: Ficha de emergência ---------- */

function getAge(birthDate) {
  if (!birthDate) return null;
  const birth = parseIsoDate(birthDate);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--;
  return age;
}

function isEmergencyCardEmpty() {
  const card = appData.emergencyCard;
  return !card.fullName && !card.bloodType && !card.allergies && !card.conditions && !(card.contacts || []).some((contact) => contact.name || contact.phone);
}

function phoneLink(phone) {
  return `<a href="tel:${escapeHtml(String(phone).replace(/[^\d+]/g, ''))}">${escapeHtml(phone)}</a>`;
}

function emergencyCardHtml(isFullscreen) {
  const card = appData.emergencyCard;
  const age = getAge(card.birthDate);
  const activeMedications = appData.medications.filter((medication) => isMedicationActiveOn(medication, todayIso()));
  const contacts = (card.contacts || []).filter((contact) => contact.name || contact.phone);
  const field = (label, value) => value ? `<div class="emergency-field"><span>${label}</span><strong>${escapeHtml(value)}</strong></div>` : '';

  return `<article class="card no-hover emergency-card ${isFullscreen ? 'fullscreen-card' : ''}">
    <div class="card-header">
      <div>
        <span class="card-label">Ficha de emergência</span>
        <h2>${escapeHtml(card.fullName || 'Nome não informado')}</h2>
        ${age !== null ? `<span class="muted">${age} anos · nascimento em ${formatDate(card.birthDate)}</span>` : ''}
      </div>
      ${card.bloodType ? `<div style="text-align:right"><span class="card-label">Tipo sanguíneo</span><div class="blood-type">${escapeHtml(card.bloodType)}</div></div>` : ''}
    </div>
    <div class="emergency-highlight" style="margin-bottom:16px">
      <div class="emergency-field"><span>Alergias</span><strong>${escapeHtml(card.allergies || 'Nenhuma alergia informada')}</strong></div>
    </div>
    <div class="emergency-grid">
      ${field('Condições de saúde', card.conditions)}
      ${activeMedications.length ? `<div class="emergency-field"><span>Medicamentos em uso</span><strong>${activeMedications.map((medication) =>
        escapeHtml(medication.name + (medication.dose ? ` — ${medication.dose}` : ''))).join('\n')}</strong></div>` : ''}
      ${field('Plano de saúde', [card.healthPlan, card.healthPlanNumber ? `nº ${card.healthPlanNumber}` : ''].filter(Boolean).join(' · '))}
      ${field('Cartão SUS (CNS)', card.susCard)}
      ${card.doctorName || card.doctorPhone ? `<div class="emergency-field"><span>Médico de referência</span><strong>${escapeHtml(card.doctorName || '')}</strong>
        ${card.doctorPhone ? `<div>${phoneLink(card.doctorPhone)}</div>` : ''}</div>` : ''}
      ${field('Doador de órgãos', card.organDonor)}
      ${field('Outras informações', card.notes)}
    </div>
    ${contacts.length ? `<div style="margin-top:18px"><span class="card-label">Contatos de emergência</span>
      ${contacts.map((contact) => `<div class="contact-line">
        <span><strong>${escapeHtml(contact.name)}</strong>${contact.relation ? ` <span class="muted">· ${escapeHtml(contact.relation)}</span>` : ''}</span>
        ${contact.phone ? phoneLink(contact.phone) : ''}
      </div>`).join('')}</div>` : ''}
    ${isFullscreen ? '' : `<p class="small muted" style="margin-top:14px">Atualizado automaticamente com os medicamentos marcados como “em uso”.</p>`}
  </article>`;
}

function renderEmergency() {
  const header = `<div class="section-title">
    <h2>Informações para uma emergência</h2>
    <div class="actions-row">
      ${isEmergencyCardEmpty() ? '' : `<button class="btn btn-ghost" data-action="show-emergency-fullscreen">Mostrar em tela cheia</button>`}
      <button class="btn" data-action="edit-emergency">${ICONS.edit} ${isEmergencyCardEmpty() ? 'Preencher ficha' : 'Editar ficha'}</button>
    </div>
  </div>`;

  const tip = `<div class="notice sky">Dica: como a ficha fica só neste navegador, ela não aparece com o celular bloqueado.
    Vale também preencher a ficha médica de emergência do próprio celular (nas configurações de saúde ou de emergência do aparelho), que pode ser vista na tela de bloqueio.</div>`;

  if (isEmergencyCardEmpty()) {
    return `${header}<article class="card no-hover">${emptyStateHtml('🆘', 'Ficha ainda não preenchida',
      'Tipo sanguíneo, alergias, condições de saúde e contatos de emergência, prontos para mostrar quando precisar.')}</article>${tip}`;
  }
  return `${header}${emergencyCardHtml(false)}${tip}`;
}

function openEmergencyForm() {
  const card = appData.emergencyCard;
  const contacts = [0, 1, 2].map((index) => (card.contacts || [])[index] || { name: '', relation: '', phone: '' });
  openModal({
    title: 'Ficha de emergência',
    bodyHtml: `
      <p class="field-help">Preencha só o que achar útil. Tudo fica guardado apenas neste navegador.</p>
      <div class="form-row">
        <label class="field"><span>Nome</span><input name="fullName" value="${escapeHtml(card.fullName)}"></label>
        <label class="field"><span>Data de nascimento</span><input type="date" name="birthDate" value="${card.birthDate || ''}"></label>
      </div>
      <div class="form-row">
        <label class="field"><span>Tipo sanguíneo</span><select name="bloodType"><option value="">Não sei / não informar</option>
          ${BLOOD_TYPES.map((type) => `<option ${card.bloodType === type ? 'selected' : ''}>${type}</option>`).join('')}</select></label>
        <label class="field"><span>Doador de órgãos</span><select name="organDonor"><option value="">Não informar</option>
          ${['Sim', 'Não'].map((option) => `<option ${card.organDonor === option ? 'selected' : ''}>${option}</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>Alergias (medicamentos, alimentos, outras)</span><textarea name="allergies" rows="2" placeholder="Ex.: dipirona — urticária">${escapeHtml(card.allergies)}</textarea></label>
      <label class="field"><span>Condições de saúde</span><textarea name="conditions" rows="2" placeholder="Ex.: asma, hipertensão, uso de marca-passo…">${escapeHtml(card.conditions)}</textarea></label>
      <div class="form-row">
        <label class="field"><span>Plano de saúde</span><input name="healthPlan" value="${escapeHtml(card.healthPlan)}"></label>
        <label class="field"><span>Número da carteirinha</span><input name="healthPlanNumber" value="${escapeHtml(card.healthPlanNumber)}"></label>
      </div>
      <label class="field"><span>Cartão SUS (CNS)</span><input name="susCard" value="${escapeHtml(card.susCard)}"></label>
      <div class="form-row">
        <label class="field"><span>Médico de referência</span><input name="doctorName" value="${escapeHtml(card.doctorName)}"></label>
        <label class="field"><span>Telefone do médico</span><input type="tel" name="doctorPhone" value="${escapeHtml(card.doctorPhone)}"></label>
      </div>
      <div class="field"><span>Contatos de emergência</span>
        ${contacts.map((contact, index) => `<div class="form-row" style="grid-template-columns:1.2fr 1fr 1.2fr">
          <input name="contactName${index}" value="${escapeHtml(contact.name)}" placeholder="Nome">
          <input name="contactRelation${index}" value="${escapeHtml(contact.relation)}" placeholder="Relação">
          <input type="tel" name="contactPhone${index}" value="${escapeHtml(contact.phone)}" placeholder="Telefone">
        </div>`).join('')}
      </div>
      <label class="field"><span>Outras informações</span><textarea name="notes" rows="2" placeholder="Ex.: uso lentes de contato; tenho diabetes tipo 1">${escapeHtml(card.notes)}</textarea></label>`,
    submitLabel: 'Salvar ficha',
    onSubmit: (form) => {
      const values = Object.fromEntries(new FormData(form));
      appData.emergencyCard = {
        fullName: values.fullName.trim(), birthDate: values.birthDate, bloodType: values.bloodType, organDonor: values.organDonor,
        allergies: values.allergies.trim(), conditions: values.conditions.trim(), healthPlan: values.healthPlan.trim(),
        healthPlanNumber: values.healthPlanNumber.trim(), susCard: values.susCard.trim(), doctorName: values.doctorName.trim(),
        doctorPhone: values.doctorPhone.trim(), notes: values.notes.trim(),
        contacts: [0, 1, 2].map((index) => ({
          name: values[`contactName${index}`].trim(), relation: values[`contactRelation${index}`].trim(), phone: values[`contactPhone${index}`].trim(),
        })),
      };
      saveData(); render();
      showToast('Ficha de emergência salva.');
    },
  });
}

/* ---------- 11G. Cartões extras da Visão geral ---------- */

function extraOverviewCardsHtml() {
  const cards = [];

  if (isViewVisible('medications') && appData.medications.length) {
    const doses = getDosesOfDay(todayIso());
    const taken = doses.filter((dose) => dose.taken).length;
    const pendingDoses = doses.filter((dose) => !dose.taken).slice(0, 4);
    const alerts = getMedicationAlerts();
    cards.push(`<article class="card">
      <div class="card-header"><h3>Medicamentos de hoje</h3><button class="link-btn" data-view="medications">Abrir</button></div>
      ${doses.length ? `<p class="small muted" style="margin-bottom:8px">${taken} de ${doses.length} doses tomadas</p>${progressBarHtml((taken / doses.length) * 100, 'small')}` : '<p class="small muted">Nenhuma dose prevista para hoje.</p>'}
      ${pendingDoses.length ? `<div class="list" style="margin-top:12px">${pendingDoses.map((dose) => `<div class="item">
        <div class="item-main"><span class="item-title">${escapeHtml(dose.medication.name)}</span></div>
        <button class="dose-toggle" data-action="toggle-dose-today" data-id="${dose.medication.id}" data-time="${dose.time}">${ICONS.check}${dose.time || 'Tomei'}</button>
      </div>`).join('')}</div>` : (doses.length ? '<p class="small" style="margin-top:10px;color:var(--good)">Todas as doses de hoje foram tomadas. 💚</p>' : '')}
      ${alerts.length ? `<p class="small overdue" style="margin-top:10px">${alerts.length} aviso${alerts.length > 1 ? 's' : ''} de receita ou tratamento</p>` : ''}
    </article>`);
  }

  if (isViewVisible('vaccines') && appData.vaccines.length) {
    const upcoming = getUpcomingVaccines().slice(0, 3);
    cards.push(`<article class="card">
      <div class="card-header"><h3>Próximas vacinas</h3><button class="link-btn" data-view="vaccines">Abrir</button></div>
      ${upcoming.length ? `<div class="list">${upcoming.map((item) => `<div class="item">
        <div class="item-main"><span class="item-title">${escapeHtml(item.vaccine.name)}</span><span class="item-meta">${formatDate(item.vaccine.nextDueDate)}</span></div>
        ${vaccineStatusPill(item)}</div>`).join('')}</div>` : '<p class="small muted">Nenhuma dose programada.</p>'}
    </article>`);
  }

  if (isViewVisible('sleep') && Object.keys(appData.dailyLogs).length) {
    const lastWeek = getRecentDailyLogs(7).map((day) => day.log).filter(Boolean);
    const averageSleep = averageOf(lastWeek.map((item) => item.sleepHours).filter((value) => value !== null && value !== undefined));
    const averageMood = averageOf(lastWeek.map((item) => item.mood).filter(Boolean));
    const loggedToday = Boolean(appData.dailyLogs[todayIso()]);
    cards.push(`<article class="card">
      <div class="card-header"><h3>Sono e humor</h3><span class="card-hint">últimos 7 dias</span></div>
      <div class="stat-row" style="gap:28px">
        <div><span class="card-label">Sono médio</span><div class="big-number">${averageSleep === null ? '—' : formatNumber(averageSleep)}<span class="unit">h</span></div></div>
        <div><span class="card-label">Humor</span><div class="big-number">${averageMood === null ? '—' : moodOption(averageMood).emoji}</div></div>
      </div>
      <button class="link-btn" data-view="sleep" style="margin-top:12px">${loggedToday ? 'Ver registros' : 'Registrar o dia de hoje'}</button>
    </article>`);
  }

  if (isViewVisible('cycle') && appData.periods.length) {
    const stats = getCycleStats();
    let nextText = '';
    if (stats.daysUntilNext > 0) nextText = `Próxima prevista em ${stats.daysUntilNext} dia${stats.daysUntilNext > 1 ? 's' : ''} (${formatShortDate(stats.nextStart)})`;
    else if (stats.daysUntilNext === 0) nextText = 'Próxima menstruação prevista para hoje';
    else nextText = `${Math.abs(stats.daysUntilNext)} dia${Math.abs(stats.daysUntilNext) > 1 ? 's' : ''} após a data prevista`;
    cards.push(`<article class="card">
      <div class="card-header"><h3>Ciclo</h3><button class="link-btn" data-view="cycle">Abrir</button></div>
      <span class="card-label">Dia do ciclo</span>
      <div class="big-number">${stats.currentCycleDay}</div>
      <p class="small muted" style="margin-top:6px">${nextText}</p>
    </article>`);
  }

  return cards.join('');
}

/* ---------- 11H. Menu "Mais" e personalização do menu ---------- */

function openMoreMenu() {
  const buttons = Object.entries(VIEWS).filter(([viewName]) => isViewVisible(viewName)).map(([viewName, view]) => {
    const icon = document.querySelector(`.nav-item[data-view="${viewName}"] svg`);
    return `<button type="button" data-view="${viewName}" class="${viewName === currentView ? 'active' : ''}">${icon ? icon.outerHTML : ''}${view.title}</button>`;
  }).join('');
  openModal({ title: 'Todas as seções', bodyHtml: `<div class="more-menu">${buttons}</div>` });
}

function openCustomizeMenu() {
  const hidden = appData.settings.hiddenViews || [];
  const options = Object.entries(VIEWS).filter(([viewName]) => viewName !== 'overview').map(([viewName, view]) => `
    <label class="choice"><input type="checkbox" name="visible" value="${viewName}" ${hidden.includes(viewName) ? '' : 'checked'}><span>${view.title}</span></label>`).join('');
  openModal({
    title: 'Personalizar o menu',
    bodyHtml: `<p class="muted">Escolha quais seções aparecem no menu. Os dados das seções escondidas continuam guardados.</p>
      <div class="choice-grid">${options}</div>`,
    submitLabel: 'Salvar',
    onSubmit: (form) => {
      const visible = new FormData(form).getAll('visible');
      appData.settings.hiddenViews = Object.keys(VIEWS).filter((viewName) => viewName !== 'overview' && !visible.includes(viewName));
      saveData(); render();
      showToast('Menu atualizado.');
    },
  });
}

/* ---------- 12. Gráficos (SVG) ---------- */

let chartCounter = 0;

// Gráfico de linha com eixo de datas, grade suave e linha tracejada da meta
function buildLineChart({ points, goalValue = null, unit = '', color = '#2f5d4a', emptyText = 'Sem dados.', width = 640, height = 230 }) {
  if (!points || points.length === 0) return emptyStateHtml('📈', emptyText, '', true);

  chartCounter += 1;
  const chartId = `chart-${chartCounter}`;
  const padding = { top: 18, right: 18, bottom: 30, left: 42 };
  const sortedPoints = [...points].sort((first, second) => first.date.localeCompare(second.date));

  const times = sortedPoints.map((point) => parseIsoDate(point.date).getTime());
  let minTime = Math.min(...times);
  let maxTime = Math.max(...times);
  if (minTime === maxTime) { minTime -= 15 * 86400000; maxTime += 15 * 86400000; }

  const allValues = sortedPoints.map((point) => point.value);
  if (goalValue !== null && goalValue !== undefined) allValues.push(goalValue);
  let minValue = Math.min(...allValues);
  let maxValue = Math.max(...allValues);
  const valueSpan = (maxValue - minValue) || Math.abs(maxValue) * 0.1 || 1;
  minValue -= valueSpan * 0.15;
  maxValue += valueSpan * 0.15;

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const xPosition = (time) => padding.left + ((time - minTime) / (maxTime - minTime)) * plotWidth;
  const yPosition = (value) => padding.top + (1 - (value - minValue) / (maxValue - minValue)) * plotHeight;

  // Linhas de grade com os valores do eixo Y
  const gridLines = Array.from({ length: 4 }, (_, index) => {
    const value = minValue + ((maxValue - minValue) * index) / 3;
    const y = yPosition(value);
    return `<line class="grid-line" x1="${padding.left}" x2="${width - padding.right}" y1="${y}" y2="${y}"/>
      <text x="${padding.left - 8}" y="${y + 4}" text-anchor="end">${formatNumber(value, 1)}</text>`;
  }).join('');

  // Datas no eixo X: primeira, do meio e última
  const labelIndexes = [...new Set([0, Math.floor((sortedPoints.length - 1) / 2), sortedPoints.length - 1])];
  const xLabels = labelIndexes.map((index, position) => {
    const anchor = position === 0 ? 'start' : (index === sortedPoints.length - 1 ? 'end' : 'middle');
    const date = parseIsoDate(sortedPoints[index].date);
    const label = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: '2-digit' });
    return `<text x="${xPosition(times[index])}" y="${height - 8}" text-anchor="${sortedPoints.length === 1 ? 'middle' : anchor}">${label}</text>`;
  }).join('');

  const coordinates = sortedPoints.map((point, index) => [xPosition(times[index]), yPosition(point.value)]);
  const linePath = coordinates.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coordinates[coordinates.length - 1][0].toFixed(1)},${height - padding.bottom} L${coordinates[0][0].toFixed(1)},${height - padding.bottom} Z`;

  let goalHtml = '';
  if (goalValue !== null && goalValue !== undefined) {
    const goalY = yPosition(goalValue);
    goalHtml = `<line class="goal-line" x1="${padding.left}" x2="${width - padding.right}" y1="${goalY}" y2="${goalY}"/>
      <text class="goal-label" x="${width - padding.right}" y="${goalY - 6}" text-anchor="end">Meta ${formatNumber(goalValue)} ${unit}</text>`;
  }

  // Só desenha bolinhas em todos os pontos quando há poucos; com muitos, só no último
  const showAllDots = sortedPoints.length <= 14;
  const dots = coordinates.map(([x, y], index) => (showAllDots || index === coordinates.length - 1)
    ? `<circle class="data-point" cx="${x}" cy="${y}" r="${index === coordinates.length - 1 ? 5.5 : 4}" fill="${color}"/>` : '').join('');

  // Áreas invisíveis maiores que os pontos para facilitar o "passar o mouse"
  const hitAreas = coordinates.map(([x, y], index) =>
    `<circle class="hit-area" cx="${x}" cy="${y}" r="14" data-tooltip-value="${formatNumber(sortedPoints[index].value)} ${unit}" data-tooltip-date="${formatDate(sortedPoints[index].date)}" data-crosshair-x="${x}"/>`).join('');

  const legend = goalHtml
    ? `<div class="chart-legend"><span class="legend-key"><i style="border-color:${color}"></i>Registros</span>
       <span class="legend-key"><i class="dashed" style="border-color:#c9714f"></i>Meta</span></div>` : '';

  return `<svg class="chart" id="${chartId}" viewBox="0 0 ${width} ${height}" role="img"
      aria-label="Gráfico de ${sortedPoints.length} registros, último valor ${formatNumber(sortedPoints[sortedPoints.length - 1].value)} ${unit}">
    <defs><linearGradient id="${chartId}-fill" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.22"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    ${gridLines}
    ${sortedPoints.length > 1 ? `<path d="${areaPath}" fill="url(#${chartId}-fill)"/>` : ''}
    ${goalHtml}
    <line class="crosshair" x1="0" x2="0" y1="${padding.top}" y2="${height - padding.bottom}" visibility="hidden"/>
    <path class="data-line" d="${linePath}" stroke="${color}"/>
    ${dots}
    ${xLabels}
    ${hitAreas}
  </svg>${legend}`;
}

// Mini-gráfico para a evolução dos exames
function buildSparkline(points, unit) {
  const width = 130;
  const height = 44;
  const padding = 6;
  const values = points.map((point) => point.value);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const span = (maxValue - minValue) || 1;
  const coordinates = points.map((point, index) => [
    padding + (index / (points.length - 1)) * (width - padding * 2),
    padding + (1 - (point.value - minValue) / span) * (height - padding * 2),
  ]);
  const path = coordinates.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const [lastX, lastY] = coordinates[coordinates.length - 1];
  const hitAreas = coordinates.map(([x, y], index) =>
    `<circle class="hit-area" cx="${x}" cy="${y}" r="9" data-tooltip-value="${formatNumber(points[index].value, 2)} ${escapeHtml(unit || '')}" data-tooltip-date="${formatDate(points[index].date)}"/>`).join('');
  return `<svg class="sparkline" viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolução de ${points.length} resultados">
    <path d="${path}" fill="none" stroke="#3a86ad" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${coordinates.slice(0, -1).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#3a86ad"/>`).join('')}
    <circle cx="${lastX}" cy="${lastY}" r="4" fill="#3a86ad" stroke="#fff" stroke-width="1.5"/>
    ${hitAreas}
  </svg>`;
}

// Mostra a caixinha com valor e data ao passar o mouse sobre um ponto
function setupChartTooltips() {
  const tooltip = document.getElementById('chart-tooltip');
  document.addEventListener('pointerover', (event) => {
    const target = event.target.closest('.hit-area');
    if (!target) return;
    tooltip.innerHTML = `<strong>${target.dataset.tooltipValue}</strong><span>${target.dataset.tooltipDate}</span>`;
    const box = target.getBoundingClientRect();
    tooltip.style.left = `${box.left + box.width / 2}px`;
    tooltip.style.top = `${box.top + box.height / 2 - 4}px`;
    tooltip.hidden = false;
    const crosshair = target.closest('svg').querySelector('.crosshair');
    if (crosshair && target.dataset.crosshairX) {
      crosshair.setAttribute('x1', target.dataset.crosshairX);
      crosshair.setAttribute('x2', target.dataset.crosshairX);
      crosshair.setAttribute('visibility', 'visible');
    }
  });
  document.addEventListener('pointerout', (event) => {
    const target = event.target.closest('.hit-area');
    if (!target) return;
    tooltip.hidden = true;
    const crosshair = target.closest('svg').querySelector('.crosshair');
    if (crosshair) crosshair.setAttribute('visibility', 'hidden');
  });
}

/* ---------- 13. Janela modal, avisos e menu de dados ---------- */

let currentModal = null;
let openObjectUrls = []; // endereços temporários de arquivos abertos (liberados ao fechar)

function openModal({ title, bodyHtml, submitLabel = 'Salvar', onSubmit, onDelete, onOpen, wide = false }) {
  closeModal();
  const modalRoot = document.getElementById('modal-root');
  const hasForm = Boolean(onSubmit);
  modalRoot.innerHTML = `
    <div class="modal-overlay" data-modal-overlay>
      <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-header">
          <h2 id="modal-title">${escapeHtml(title)}</h2>
          <button type="button" class="icon-btn" data-action="close-modal" aria-label="Fechar">${ICONS.close}</button>
        </div>
        <form class="form" novalidate>
          ${bodyHtml}
          ${hasForm || onDelete ? `<div class="modal-footer">
            ${onDelete ? `<button type="button" class="btn btn-danger" data-modal-delete>${ICONS.trash} Excluir</button>` : ''}
            <div class="right">
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancelar</button>
              ${hasForm ? `<button type="submit" class="btn">${escapeHtml(submitLabel)}</button>` : ''}
            </div>
          </div>` : ''}
        </form>
      </div>
    </div>`;

  const form = modalRoot.querySelector('form');
  currentModal = { form };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const submitButton = form.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    try {
      const result = await onSubmit(form);
      if (result !== false) closeModal();
    } catch (error) {
      console.error(error);
      showToast('Algo deu errado ao salvar. Tente novamente.');
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });

  if (onDelete) {
    form.querySelector('[data-modal-delete]').addEventListener('click', async () => {
      const result = await onDelete();
      if (result !== false) closeModal();
    });
  }

  if (onOpen) onOpen(form);
  const firstField = form.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea');
  if (firstField && window.matchMedia('(min-width: 900px)').matches) firstField.focus();
}

function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
  currentModal = null;
  openObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  openObjectUrls = [];
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
}

async function previewFile(fileId) {
  let record;
  try { record = await fileStorage.get(fileId); } catch (error) { console.error(error); }
  if (!record) { showToast('Arquivo não encontrado neste navegador.'); return; }

  const url = URL.createObjectURL(record.blob);
  const isImage = (record.type || '').startsWith('image/');
  const isPdf = record.type === 'application/pdf';
  const preview = isImage ? `<img src="${url}" alt="${escapeHtml(record.name)}">`
    : isPdf ? `<iframe src="${url}" title="${escapeHtml(record.name)}"></iframe>`
    : '<p class="muted">Pré-visualização indisponível para este tipo de arquivo.</p>';

  openModal({
    title: record.name,
    wide: true,
    bodyHtml: `<div class="file-preview">${preview}</div>
      <div class="actions-row">
        <a class="btn btn-soft" href="${url}" target="_blank" rel="noopener">Abrir em nova aba</a>
        <a class="btn btn-ghost" href="${url}" download="${escapeHtml(record.name)}">${ICONS.download} Baixar</a>
      </div>`,
  });
  openObjectUrls.push(url);
}

function openDataMenu() {
  openModal({
    title: 'Seus dados',
    bodyHtml: `
      <div class="data-menu">
        <button type="button" class="data-menu-option" data-action="load-sample">${ICONS.sparkle}
          <span><strong>Carregar dados de exemplo</strong><small>Para ver o app funcionando. Substitui os dados atuais.</small></span></button>
        <button type="button" class="data-menu-option" data-action="customize-menu"><svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>
          <span><strong>Personalizar o menu</strong><small>Escolha quais seções aparecem (por exemplo, esconder Ciclo).</small></span></button>
        <button type="button" class="data-menu-option" data-action="export-data">${ICONS.download}
          <span><strong>Exportar cópia de segurança</strong><small>Baixa um arquivo .json com textos e números (sem os anexos).</small></span></button>
        <label class="data-menu-option" style="cursor:pointer">${ICONS.upload}
          <span><strong>Importar cópia de segurança</strong><small>Restaura um arquivo .json exportado antes.</small></span>
          <input type="file" hidden accept="application/json,.json" data-change="import-data"></label>
        <button type="button" class="data-menu-option danger" data-action="clear-data">${ICONS.trash}
          <span><strong>Apagar todos os dados</strong><small>Remove tudo deste navegador, inclusive os arquivos.</small></span></button>
      </div>
      <p class="notice sky" style="margin-top:14px">Seus dados ficam somente neste navegador e neste computador. Se limpar os dados do navegador, eles serão perdidos — exporte uma cópia de vez em quando.</p>`,
  });
}

function exportData() {
  const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `saude-copia-${todayIso()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Cópia de segurança baixada.');
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!imported.settings || !Array.isArray(imported.appointments)) throw new Error('Formato inválido');
      if (!confirm('Importar este arquivo vai substituir os dados atuais. Continuar?')) return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(imported));
      appData = loadData();
      viewYear = appData.settings.planYear;
      closeModal(); render();
      showToast('Dados importados com sucesso.');
    } catch (error) {
      showToast('Não consegui ler esse arquivo. Ele foi exportado pelo app?');
    }
  };
  reader.readAsText(file);
}

async function clearAllData() {
  if (!confirm('Apagar TODOS os dados e arquivos deste app? Isso não pode ser desfeito.')) return;
  localStorage.removeItem(STORAGE_KEY);
  try { await fileStorage.clear(); } catch (error) { console.error(error); }
  appData = createEmptyData();
  viewYear = appData.settings.planYear;
  closeModal(); showView('overview');
  showToast('Todos os dados foram apagados.');
}

/* ---------- 14. Dados de exemplo ---------- */

function loadSampleData() {
  if (!isDataEmpty() && !confirm('Carregar os dados de exemplo vai substituir seus dados atuais. Continuar?')) return;

  const data = createEmptyData();
  const planYear = data.settings.planYear;
  const today = new Date();
  const todayText = todayIso();
  data.settings = { ...data.settings, heightCm: 165, goalWeight: 66, goalBodyFat: 27 };

  // Consultas do ano do plano (ficam "feitas" se a data já passou)
  const sampleAppointments = [
    { specialty: 'Clínico geral', doctorName: 'Dra. Ana Lima', location: 'Clínica Bem Viver', month: 0, date: `${planYear}-01-14`, time: '09:30', notes: 'Pedir exames de rotina.' },
    { specialty: 'Nutricionista', doctorName: 'Dra. Paula Reis', location: 'Consultório Raiz', month: 0, date: `${planYear}-01-22`, time: '18:00', notes: 'Levar registro das refeições.' },
    { specialty: 'Dentista', doctorName: 'Dr. Marcos Dias', location: 'Sorriso Centro', month: 2, date: `${planYear}-03-10`, time: '14:00', notes: 'Limpeza semestral.' },
    { specialty: 'Oftalmologista', doctorName: '', location: '', month: 4, date: '', time: '', notes: 'Renovar receita dos óculos.' },
    { specialty: 'Dermatologista', doctorName: 'Dra. Júlia Prado', location: 'Clínica Pele', month: 6, date: '', time: '', notes: 'Mapeamento de pintas.' },
    { specialty: 'Cardiologista', doctorName: '', location: '', month: 8, date: '', time: '', notes: '' },
    { specialty: 'Dentista', doctorName: 'Dr. Marcos Dias', location: 'Sorriso Centro', month: 8, date: '', time: '', notes: 'Retorno da limpeza.' },
    { specialty: 'Endocrinologista', doctorName: '', location: '', month: null, date: '', time: '', notes: 'Ver vitamina D.' },
    { specialty: 'Psicólogo(a)', doctorName: '', location: '', month: null, date: '', time: '', notes: '' },
  ];
  sampleAppointments.forEach((sample) => {
    const appointment = {
      id: createId(), specialty: sample.specialty, doctorName: sample.doctorName, location: sample.location,
      year: planYear, plannedMonth: sample.month, date: sample.date, time: sample.time, notes: sample.notes,
      status: sample.date ? 'agendada' : 'quero', doneDate: null,
    };
    const monthAlreadyPassed = sample.month !== null && (planYear < today.getFullYear() ||
      (planYear === today.getFullYear() && sample.month < today.getMonth()));
    if ((sample.date && sample.date < todayText) || monthAlreadyPassed) {
      appointment.status = 'feita';
      appointment.doneDate = sample.date || toIsoDate(new Date(planYear, sample.month, 15));
    }
    data.appointments.push(appointment);
  });
  // Uma consulta feita no ano anterior, para mostrar a sugestão de retorno
  data.appointments.push({
    id: createId(), specialty: 'Dermatologista', doctorName: 'Dra. Júlia Prado', location: 'Clínica Pele',
    year: planYear - 1, plannedMonth: 6, date: `${planYear - 1}-07-08`, time: '10:00', status: 'feita',
    doneDate: `${planYear - 1}-07-08`, returnMonths: 12, notes: '',
  });

  // Exames realizados (histórico)
  const sampleResults = [
    ['Glicemia em jejum', '2025-05-12', 104, 'mg/dL', 'atencao', 'Levemente acima da referência.'],
    ['Glicemia em jejum', '2025-11-20', 99, 'mg/dL', 'normal', ''],
    ['Glicemia em jejum', '2026-06-03', 94, 'mg/dL', 'normal', ''],
    ['Colesterol LDL', '2025-05-12', 148, 'mg/dL', 'alterado', ''],
    ['Colesterol LDL', '2025-11-20', 132, 'mg/dL', 'atencao', ''],
    ['Colesterol LDL', '2026-06-03', 121, 'mg/dL', 'atencao', 'Médica pediu para repetir em 6 meses.'],
    ['Vitamina D (25-OH)', '2025-11-20', 18, 'ng/mL', 'alterado', 'Iniciou suplementação.'],
    ['Vitamina D (25-OH)', '2026-06-03', 27, 'ng/mL', 'atencao', ''],
    ['TSH', '2025-11-20', 2.4, 'mUI/L', 'normal', ''],
    ['TSH', '2026-06-03', 2.1, 'mUI/L', 'normal', ''],
    ['Hemograma completo', '2025-11-20', null, '', 'normal', 'Sem alterações.'],
    ['Hemograma completo', '2026-06-03', null, '', 'normal', 'Sem alterações.'],
  ];
  sampleResults.forEach(([name, date, value, unit, evaluation, resultText]) => data.exams.push({
    id: createId(), name, date, value, unit, evaluation, resultText, doctor: 'Dra. Ana Lima', attachments: [], status: 'feito',
  }));
  // Exames a fazer
  [
    ['Hemograma completo', `${planYear}-01-08`], ['Glicemia em jejum', `${planYear}-01-08`],
    ['Colesterol LDL', `${planYear}-01-08`], ['Vitamina D (25-OH)', `${planYear}-01-08`],
    ['Ultrassom de abdome', `${planYear}-03-20`], ['Eletrocardiograma', `${planYear}-08-25`],
  ].forEach(([name, plannedDate]) => data.exams.push({
    id: createId(), name, plannedDate, doctor: 'Dra. Ana Lima', attachments: [], status: 'pendente',
  }));

  // Registros do corpo: a cada ~2 semanas nos últimos 5 meses
  const bodySamples = [
    [74.8, 33.4, 89], [74.3, 33.1, 88.5], [74.5, 33.0, 88.5], [73.6, 32.6, 87.5], [73.1, 32.2, 87],
    [73.3, 32.1, 86.5], [72.4, 31.6, 86], [72.0, 31.2, 85.5], [71.6, 30.9, 85], [71.2, 30.5, 84],
  ];
  bodySamples.forEach(([weight, bodyFat, waist], index) => data.bodyRecords.push({
    id: createId(), date: toIsoDate(addDays(today, -(bodySamples.length - 1 - index) * 15)), weight, bodyFat, waist,
  }));

  // Hábitos e marcações das últimas 3 semanas
  const sampleHabits = [
    { emoji: '💪', name: 'Treinar', timesPerWeek: 4, chance: 0.6 },
    { emoji: '💧', name: 'Beber 2 L de água', timesPerWeek: 7, chance: 0.8 },
    { emoji: '😴', name: 'Dormir 7 horas ou mais', timesPerWeek: 5, chance: 0.65 },
    { emoji: '🥗', name: 'Comer verduras', timesPerWeek: 6, chance: 0.75 },
    { emoji: '🧘', name: 'Meditar 10 minutos', timesPerWeek: 3, chance: 0.4 },
  ];
  let seed = 7;
  const pseudoRandom = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  sampleHabits.forEach((sample) => {
    const habit = { id: createId(), emoji: sample.emoji, name: sample.name, timesPerWeek: sample.timesPerWeek };
    data.habits.push(habit);
    for (let daysAgo = 0; daysAgo < 21; daysAgo++) {
      if (pseudoRandom() < sample.chance) data.habitChecks[habitCheckKey(habit.id, toIsoDate(addDays(today, -daysAgo)))] = true;
    }
  });

  // Plano alimentar e registros dos últimos dias
  data.mealPlan.notes = 'Beber 2 L de água por dia. Evitar ultraprocessados e refrigerante. Mastigar devagar.';
  const planMeals = [
    ['Café da manhã', '07:30', '1 fatia de pão integral + 2 ovos mexidos + 1 fruta\nou: iogurte natural com aveia e frutas'],
    ['Lanche da manhã', '10:00', '1 fruta + 10 castanhas'],
    ['Almoço', '12:30', 'Salada à vontade + 4 col. de arroz integral + 1 concha de feijão + 120 g de proteína magra'],
    ['Lanche da tarde', '16:00', '1 iogurte natural + 1 col. de chia'],
    ['Jantar', '19:30', 'Omelete com legumes ou sopa de legumes com frango'],
  ].map(([name, time, description]) => ({ id: createId(), name, time, description }));
  data.mealPlan.meals = planMeals;
  const sampleEaten = {
    sim: ['Conforme o plano.', 'Segui as quantidades certinho.'],
    parcial: ['Troquei o arroz integral por branco.', 'Comi um pouco a mais que o indicado.'],
    nao: ['Comi um lanche na rua.', 'Pulei a refeição.'],
  };
  for (let daysAgo = 0; daysAgo < 7; daysAgo++) {
    const isoDate = toIsoDate(addDays(today, -daysAgo));
    planMeals.forEach((meal, mealIndex) => {
      if (daysAgo === 0 && mealIndex > 2) return; // hoje: só até o almoço
      const roll = pseudoRandom();
      const adherence = roll < 0.65 ? 'sim' : roll < 0.88 ? 'parcial' : 'nao';
      data.mealLogs.push({
        id: createId(), date: isoDate, mealId: meal.id, mealName: '', adherence, notes: '',
        description: sampleEaten[adherence][Math.floor(pseudoRandom() * 2)],
      });
    });
  }

  // Perguntas para as consultas
  [
    ['Preciso continuar a vitamina D? Em qual dose?', 'Endocrinologista', 20],
    ['O LDL de 121 já está bom ou preciso mudar algo na alimentação?', 'Clínico geral', 12],
    ['Quais exames de rotina devo fazer este ano?', '', 5],
    ['Posso usar protetor solar com cor todos os dias?', 'Dermatologista', 2],
  ].forEach(([text, specialty, daysAgo]) => data.questions.push({
    id: createId(), text, specialty, createdDate: toIsoDate(addDays(today, -daysAgo)), answered: false, answer: '', answeredDate: null,
  }));
  data.questions.push({
    id: createId(), text: 'Posso treinar em jejum?', specialty: 'Nutricionista', createdDate: toIsoDate(addDays(today, -40)),
    answered: true, answer: 'Melhor comer algo leve antes, como uma banana.', answeredDate: toIsoDate(addDays(today, -30)),
  });

  // Sono e humor dos últimos 20 dias
  for (let daysAgo = 19; daysAgo >= 0; daysAgo--) {
    if (pseudoRandom() < 0.15) continue; // alguns dias sem registro
    const sleepHours = Math.round((5.5 + pseudoRandom() * 2.8) * 2) / 2;
    data.dailyLogs[toIsoDate(addDays(today, -daysAgo))] = {
      sleepHours,
      sleepQuality: sleepHours >= 7.5 ? 4 + Math.round(pseudoRandom()) : sleepHours >= 6.5 ? 3 : 2,
      mood: Math.max(1, Math.min(5, Math.round(sleepHours - 3 + pseudoRandom()))),
      note: daysAgo === 3 ? 'Dia corrido no trabalho, café à tarde.' : '',
    };
  }

  // Ciclo: 5 menstruações anteriores (a última há 12 dias)
  const cycleLengths = [29, 27, 30, 28];
  let periodStart = addDays(today, -12);
  const periodStarts = [periodStart];
  cycleLengths.forEach((length) => { periodStart = addDays(periodStart, -length); periodStarts.unshift(periodStart); });
  periodStarts.forEach((start, index) => {
    const duration = index % 2 === 0 ? 5 : 4;
    data.periods.push({ id: createId(), startDate: toIsoDate(start), endDate: toIsoDate(addDays(start, duration - 1)) });
    data.cycleDays[toIsoDate(start)] = { flow: 'moderado', symptoms: ['Cólica', 'Cansaço'], note: '' };
    data.cycleDays[toIsoDate(addDays(start, 1))] = { flow: 'intenso', symptoms: index % 2 ? ['Cólica'] : ['Cólica', 'Dor lombar'], note: '' };
    data.cycleDays[toIsoDate(addDays(start, -2))] = { flow: '', symptoms: ['Inchaço', 'Irritabilidade'], note: '' };
  });

  // Medicamentos e suplementos
  const vitaminD = { id: createId(), name: 'Vitamina D3 2.000 UI', dose: '1 cápsula', times: ['12:30'], startDate: '2025-11-25', endDate: '',
    prescriptionExpires: toIsoDate(addDays(today, 18)), prescribedBy: 'Dra. Ana Lima', notes: 'Tomar junto com o almoço.', active: true };
  const omega = { id: createId(), name: 'Ômega 3', dose: '1 cápsula', times: ['08:00', '20:00'], startDate: '2026-06-10', endDate: '',
    prescriptionExpires: '', prescribedBy: 'Dra. Paula Reis', notes: '', active: true };
  const antibiotic = { id: createId(), name: 'Amoxicilina 500 mg', dose: '1 comprimido', times: ['07:00', '15:00', '23:00'],
    startDate: toIsoDate(addDays(today, -60)), endDate: toIsoDate(addDays(today, -53)), prescriptionExpires: '', prescribedBy: 'Dr. Marcos Dias',
    notes: 'Após extração dentária.', active: true };
  data.medications.push(vitaminD, omega, antibiotic);
  for (let daysAgo = 1; daysAgo <= 10; daysAgo++) {
    const isoDate = toIsoDate(addDays(today, -daysAgo));
    [vitaminD, omega].forEach((medication) => medication.times.forEach((time) => {
      if (pseudoRandom() < 0.85) data.medicationChecks[medicationCheckKey(medication.id, isoDate, time)] = true;
    }));
  }
  data.medicationChecks[medicationCheckKey(omega.id, todayText, '08:00')] = true;

  // Vacinas
  const covidDate = addMonthsIso(todayText, -11);
  [
    ['Gripe (influenza)', '2025-04-22', 'Dose anual', '2026-04-22'],
    ['Gripe (influenza)', '2026-04-15', 'Dose anual', `${planYear}-04-15`],
    ['COVID-19', covidDate, 'Reforço', addMonthsIso(covidDate, 12)],
    ['dT (difteria e tétano)', '2018-03-10', 'Reforço', '2028-03-10'],
    ['Hepatite B', '2015-02-02', '1ª dose', ''],
    ['Hepatite B', '2015-03-02', '2ª dose', ''],
    ['Hepatite B', '2015-08-03', '3ª dose', ''],
    ['Febre amarela', '2018-01-29', 'Dose única', ''],
  ].forEach(([name, date, doseLabel, nextDueDate]) => data.vaccines.push({
    id: createId(), name, date, doseLabel, nextDueDate, place: 'UBS Centro', batch: '', notes: '', attachments: [],
  }));

  // Ficha de emergência (dados fictícios, só para demonstração)
  data.emergencyCard = {
    fullName: 'Nome de exemplo', birthDate: '1990-05-14', bloodType: 'O+', organDonor: 'Sim',
    allergies: 'Dipirona (urticária)', conditions: 'Nenhuma condição crônica conhecida',
    healthPlan: 'Plano de exemplo', healthPlanNumber: '0000 0000 0000', susCard: '',
    doctorName: 'Dra. Ana Lima', doctorPhone: '(11) 90000-0000', notes: 'Uso lentes de contato.',
    contacts: [{ name: 'Contato de exemplo', relation: 'Irmã', phone: '(11) 90000-0001' }],
  };

  appData = data;
  viewYear = planYear;
  saveData();
  closeModal();
  showView('overview');
  showToast('Dados de exemplo carregados. Explore as abas!');
}

/* ---------- 15. Ações dos botões e início do app ---------- */

// Cada botão com data-action="nome" chama a função correspondente aqui
const ACTIONS = {
  'close-modal': () => closeModal(),
  'open-data-menu': () => openDataMenu(),
  'load-sample': () => loadSampleData(),
  'export-data': () => exportData(),
  'clear-data': () => clearAllData(),
  'preview-file': (button) => previewFile(button.dataset.id),

  'previous-year': () => { viewYear -= 1; render(); },
  'next-year': () => { viewYear += 1; render(); },

  'new-appointment': (button) => openAppointmentForm(null, button.dataset.month !== undefined ? Number(button.dataset.month) : null),
  'edit-appointment': (button) => openAppointmentForm(button.dataset.id),
  'mark-appointment-done': (button) => openMarkDoneForm(button.dataset.id),
  'plan-return': (button) => planReturnAppointment(button.dataset.id),
  'add-checkup': () => openCheckupForm(),
  'distribute-appointments': () => distributeAppointments(),

  'new-pending-exam': () => openPendingExamForm(null),
  'import-exam-list': () => openExamListImport(),
  'edit-pending-exam': (button) => openPendingExamForm(button.dataset.id),
  'register-exam-result': (button) => openExamResultForm(button.dataset.id),
  'new-exam-result': () => openExamResultForm(null),
  'edit-exam-result': (button) => openExamResultForm(button.dataset.id),

  'new-body-record': () => openBodyRecordForm(null),
  'edit-body-record': (button) => openBodyRecordForm(button.dataset.id),
  'edit-goals': () => openGoalsForm(),

  'new-habit': () => openHabitForm(null),
  'edit-habit': (button) => openHabitForm(button.dataset.id),
  'toggle-habit': (button) => toggleHabit(button.dataset.id, button.dataset.date),
  'previous-week': () => { habitWeekStart = addDays(habitWeekStart, -7); render(); },
  'next-week': () => { habitWeekStart = addDays(habitWeekStart, 7); render(); },
  'this-week': () => { habitWeekStart = getMonday(new Date()); render(); },
  'pick-emoji': (button) => {
    button.closest('.emoji-picker').querySelectorAll('.emoji-option').forEach((option) => option.classList.remove('selected'));
    button.classList.add('selected');
    button.closest('form').elements.emoji.value = button.dataset.emoji;
  },

  'new-plan-meal': () => openPlanMealForm(null),
  'edit-plan-meal': (button) => openPlanMealForm(button.dataset.id),
  'new-meal-log': (button) => openMealLogForm(null, button.dataset.meal),
  'edit-meal-log': (button) => openMealLogForm(button.dataset.id),
  'previous-meal-day': () => { mealLogDate = toIsoDate(addDays(parseIsoDate(mealLogDate), -1)); render(); },
  'next-meal-day': () => {
    const nextDay = toIsoDate(addDays(parseIsoDate(mealLogDate), 1));
    if (nextDay <= todayIso()) { mealLogDate = nextDay; render(); }
  },
  'open-more-menu': () => openMoreMenu(),
  'customize-menu': () => openCustomizeMenu(),

  'add-question': (form) => addQuestion(form),
  'answer-question': (button) => openAnswerQuestionForm(button.dataset.id),
  'reopen-question': (button) => {
    const question = appData.questions.find((item) => item.id === button.dataset.id);
    if (question) { question.answered = false; saveData(); render(); showToast('Pergunta voltou para a lista.'); }
  },
  'delete-question': (button) => {
    if (!confirm('Excluir esta pergunta?')) return;
    appData.questions = appData.questions.filter((item) => item.id !== button.dataset.id);
    saveData(); render();
  },
  'copy-questions': (button) => copyQuestions(button.dataset.specialty),

  'save-daily-log': (form) => saveDailyLog(form),
  'delete-daily-log': () => {
    if (!confirm('Apagar o registro deste dia?')) return;
    delete appData.dailyLogs[dailyLogDate];
    saveData(); render();
  },
  'previous-daily-day': () => { dailyLogDate = toIsoDate(addDays(parseIsoDate(dailyLogDate), -1)); render(); },
  'next-daily-day': () => {
    const nextDay = toIsoDate(addDays(parseIsoDate(dailyLogDate), 1));
    if (nextDay <= todayIso()) { dailyLogDate = nextDay; render(); }
  },

  'new-period': () => openPeriodForm(null),
  'edit-period': (button) => openPeriodForm(button.dataset.id),
  'open-cycle-day': (button) => openCycleDayForm(button.dataset.date),
  'previous-cycle-month': () => { cycleMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() - 1, 1); render(); },
  'next-cycle-month': () => { cycleMonth = new Date(cycleMonth.getFullYear(), cycleMonth.getMonth() + 1, 1); render(); },
  'this-cycle-month': () => { cycleMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); render(); },

  'new-medication': () => openMedicationForm(null),
  'edit-medication': (button) => openMedicationForm(button.dataset.id),
  'toggle-dose': (button) => toggleDose(button.dataset.id, button.dataset.time),
  'toggle-dose-today': (button) => { medicationDate = todayIso(); toggleDose(button.dataset.id, button.dataset.time); showToast('Dose marcada como tomada.'); },
  'previous-medication-day': () => { medicationDate = toIsoDate(addDays(parseIsoDate(medicationDate), -1)); render(); },
  'next-medication-day': () => {
    const nextDay = toIsoDate(addDays(parseIsoDate(medicationDate), 1));
    if (nextDay <= todayIso()) { medicationDate = nextDay; render(); }
  },

  'new-vaccine': (button) => openVaccineForm(null, button.dataset.name),
  'edit-vaccine': (button) => openVaccineForm(button.dataset.id),
  'remove-vaccine-card-files': async () => {
    if (!confirm('Remover os arquivos da carteira de vacinação?')) return;
    for (const file of appData.vaccineCardAttachments) await fileStorage.remove(file.id);
    appData.vaccineCardAttachments = [];
    saveData(); render(); showToast('Arquivos removidos.');
  },

  'edit-emergency': () => openEmergencyForm(),
  'show-emergency-fullscreen': () => openModal({ title: 'Ficha de emergência', wide: true, bodyHtml: emergencyCardHtml(true) }),

  'remove-meal-plan-files': async () => {
    if (!confirm('Remover os arquivos do plano alimentar?')) return;
    for (const file of appData.mealPlan.attachments) await fileStorage.remove(file.id);
    appData.mealPlan.attachments = [];
    saveData(); render(); showToast('Arquivos removidos.');
  },
};

// Campos que reagem a mudanças (envio de arquivos e textos salvos automaticamente)
const CHANGE_HANDLERS = {
  'upload-meal-plan': async (input) => {
    const newFiles = await saveFiles(input.files);
    appData.mealPlan.attachments.push(...newFiles);
    saveData(); render();
    showToast(`${newFiles.length} arquivo${newFiles.length > 1 ? 's enviados' : ' enviado'}.`);
  },
  'meal-plan-notes': (textarea) => {
    appData.mealPlan.notes = textarea.value.trim();
    saveData();
    showToast('Orientações salvas.');
  },
  'import-data': (input) => { if (input.files[0]) importData(input.files[0]); },
  'upload-vaccine-card': async (input) => {
    const newFiles = await saveFiles(input.files);
    appData.vaccineCardAttachments.push(...newFiles);
    saveData(); render();
    showToast(`${newFiles.length} arquivo${newFiles.length > 1 ? 's enviados' : ' enviado'}.`);
  },
  'import-meal-plan': (input) => { if (input.files[0]) importMealPlan(input.files[0]); },
  'sleep-goal': (input) => {
    appData.settings.sleepGoalHours = parseNumber(input.value);
    saveData(); render();
    showToast('Meta de sono atualizada.');
  },
};

function setupEvents() {
  document.addEventListener('click', (event) => {
    // Clique fora da janela fecha o modal
    if (event.target.matches('[data-modal-overlay]')) { closeModal(); return; }

    const viewButton = event.target.closest('[data-view]');
    if (viewButton) {
      if (currentModal) closeModal();
      showView(viewButton.dataset.view);
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (actionButton && ACTIONS[actionButton.dataset.action]) {
      event.preventDefault();
      ACTIONS[actionButton.dataset.action](actionButton, event);
    }
  });

  document.addEventListener('change', (event) => {
    const field = event.target.closest('[data-change]');
    if (field && CHANGE_HANDLERS[field.dataset.change]) {
      Promise.resolve(CHANGE_HANDLERS[field.dataset.change](field)).catch((error) => {
        console.error(error);
        showToast('Não foi possível salvar o arquivo.');
      });
    }
  });

  // Formulários dentro das telas (fora da janela modal) usam data-submit="nomeDaAcao"
  document.addEventListener('submit', (event) => {
    const form = event.target.closest('[data-submit]');
    if (!form) return;
    event.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    ACTIONS[form.dataset.submit](form);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && currentModal) closeModal();
  });

  setupChartTooltips();
}

setupEvents();
render();

// Quando o app está publicado na internet (https), registra o service worker
// para abrir sem conexão e poder ser instalado no celular.
// Abrindo o index.html direto do computador (file://), isso é ignorado.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' })
    .then((registration) => registration.update())
    .catch((error) => console.warn('Service worker não registrado', error));
  // Quando uma versão nova do app é instalada, recarrega a página uma vez para usá-la
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadedForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloadedForUpdate) return;
    reloadedForUpdate = true;
    window.location.reload();
  });
}
// Pede ao navegador para não apagar os dados do app quando faltar espaço
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}
