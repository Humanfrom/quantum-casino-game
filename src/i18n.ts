export type Language = "en" | "ru";
export const isLanguage = (value: unknown): value is Language => value === "en" || value === "ru";

export let language: Language = "en";
export function setLanguage(value: Language) {
  language = value;
}

const messages = {
  pageTitle: { en: "Quantum Fusion — A quantum puzzle game", ru: "Quantum Fusion — термоядерный синтез" },
  description: {
    en: "Restore nuclear fusion using numbers, mathematical operations and quantum states.",
    ru: "Восстановите термоядерный синтез с помощью чисел, математических операций и квантовых состояний."
  },
  language: { en: "Language", ru: "Язык" },
  close: { en: "Close", ru: "Закрыть" },
  start: { en: "Start", ru: "Старт" },
  continueGame: { en: "Continue", ru: "Продолжить" },
  levels: { en: "Select level", ru: "Выбрать уровень" },
  settings: { en: "Settings", ru: "Настройки" },
  exit: { en: "Exit", ru: "Выход" },
  sound: { en: "Sound", ru: "Звук" },
  help: { en: "How to play", ru: "Как играть" },
  menu: { en: "Main menu", ru: "В меню" },
  round: { en: "Round", ru: "Раунд" },
  timeHint: { en: "Earn a time bonus in the first 5 minutes", ru: "Бонус за время действует первые 5 минут" },
  reset: { en: "Restart round", ru: "Начать раунд заново" },
  kicker: { en: "A quantum puzzle game", ru: "Квантовая головоломка" },
  gameOver: { en: "Game closed", ru: "Игра завершена" },
  backToMenu: { en: "Return to main menu", ru: "Вернуться в меню" },
  reactor: { en: "Fusion reactor", ru: "Реактор термоядерного синтеза" },
  starId: { en: "Star designation", ru: "Обозначение звезды" },
  inputEnergy: { en: "Input energy", ru: "Входная энергия" },
  targetRange: { en: "Target range", ru: "Целевой диапазон" },
  quanta: { en: "quanta", ru: "квантов" },
  circuit: { en: "Fusion circuit", ru: "Контур синтеза" },
  parentheses: { en: "Parentheses", ru: "Скобки" },
  openParen: { en: "Open parenthesis", ru: "Открыть скобку" },
  closeParen: { en: "Close parenthesis", ru: "Закрыть скобку" },
  undo: { en: "Remove last item", ru: "Убрать последний элемент" },
  clear: { en: "Return all cards to your hand", ru: "Вернуть все карты в руку" },
  yourHand: { en: "Your hand", ru: "Ваша рука" },
  moveHint: { en: "Click to move", ru: "Клик — переместить" },
  selectHint: { en: "Right-click to select", ru: "Правый клик — выбрать" },
  drawHint: { en: "Draw a card for 1 action point", ru: "Взять карту из колоды за 1 очко" },
  draw: { en: "Draw", ru: "Взять" },
  points: { en: "Action points", ru: "Очки действий" },
  analysisHint: { en: "Detailed analysis and history", ru: "Подробный анализ и история" },
  wave: { en: "Wave function", ru: "Волновая функция" },
  openAnalysis: { en: "Open wave function analysis", ru: "Открыть анализ волновой функции" },
  operations: { en: "Operations", ru: "Операции" },
  selectCard: { en: "Select a card for an operation", ru: "Выбрать карту для операций" },
  launch: { en: "Launch", ru: "Запуск" },
  superpose: { en: "Superposition", ru: "Суперпозиция" },
  collapse: { en: "Collapse", ru: "Схлопнуть" },
  shiftPhase: { en: "Interference", ru: "Интерференция" },
  evolve: { en: "Evolution", ru: "Эволюция" },
  tutorial: { en: "Tutorial", ru: "Обучение" },
  levelCount: { en: "levels", ru: "уровней" },
  freePlay: { en: "Free play", ru: "Свободный режим" },
  inProgress: { en: "In progress", ru: "В процессе" },
  of: { en: "of", ru: "из" },
  from: { en: "from", ru: "от" },
  to: { en: "to", ru: "до" },
  saveWarning: {
    en: "Saving is unavailable. Reloading may erase your progress.",
    ru: "Сохранение недоступно. Прогресс может быть потерян при перезагрузке."
  },
  tempSave: {
    en: "Saving is unavailable. Progress will last until you reload.",
    ru: "Сохранение недоступно. Прогресс действует до перезагрузки."
  },
  exitSaved: { en: "Progress saved. You can close this tab.", ru: "Прогресс сохранён. Вкладку можно закрыть." },
  exitLost: { en: "Closing this tab will erase your progress.", ru: "При закрытии вкладки прогресс будет потерян." },
  emptyHand: { en: "Draw a card or return one from the circuit", ru: "Возьмите карту или верните её из контура" },
  hand: { en: "Hand", ru: "Рука" },
  chain: { en: "Circuit", ru: "Контур" },
  next: { en: "Next", ru: "Далее" },
  station: { en: "Zarya Station", ru: "Станция «Заря»" },
  prologue: { en: "Prologue", ru: "Пролог" },
  input: { en: "Input", ru: "Вход" },
  goalQuanta: { en: "Target in quanta", ru: "Цель в квантах" },
  beginTour: { en: "Start tutorial", ru: "Начать обучение" },
  begin: { en: "Start round", ru: "Начать раунд" },
  best: { en: "Best", ru: "Рекорд" },
  available: { en: "Available", ru: "Доступен" },
  locked: { en: "Locked", ru: "Закрыт" },
  project: { en: "Project Beacon", ru: "Проект «Маяк»" },
  stars: { en: "stars", ru: "звёзд" },
  afterRound: { en: "After round", ru: "После раунда" },
  returnCard: { en: "Return to hand", ru: "Вернуть в руку" },
  placeCard: { en: "Add to circuit", ru: "Добавить в контур" },
  removeParen: { en: "Remove parenthesis", ru: "Убрать скобку" },
  placeHint: { en: "Add cards from your hand", ru: "Добавьте карты из руки" },
  measureHint: { en: "Measured at launch", ru: "Измерение при запуске" },
  levelTitle: { en: "Select level", ru: "Выбор уровня" },
  exitQuestion: { en: "Exit game?", ru: "Выйти из игры?" },
  gameSounds: { en: "Game sounds", ru: "Звуки игры" },
  reduceMotion: { en: "Reduce motion", ru: "Уменьшить движение" },
  settingsSaved: {
    en: "This browser saves your settings and progress.",
    ru: "Настройки и прогресс сохраняются в этом браузере."
  },
  settingsLost: {
    en: "Settings and progress last only until you reload the page.",
    ru: "Настройки и прогресс доступны только до перезагрузки страницы."
  },
  saved: { en: "Your progress is saved in this browser.", ru: "Прогресс сохранён в этом браузере." },
  storageUnavailable: {
    en: "Browser storage is unavailable. Closing this tab will erase your progress.",
    ru: "Хранилище браузера недоступно. После закрытия вкладки прогресс будет потерян."
  },
  cancel: { en: "Cancel", ru: "Отмена" },
  quit: { en: "Exit", ru: "Выйти" },
  resetQuestion: { en: "Restart this round?", ru: "Начать раунд заново?" },
  state: { en: "State", ru: "Состояние" },
  history: { en: "History", ru: "История" },
  deck: { en: "Deck", ru: "Колода" },
  resetHint: {
    en: "You’ll get your starting hand and 20 action points back. This clears your circuit and operation history.",
    ru: "Вы получите исходную руку и 20 очков. Текущий контур и история операций будут сброшены."
  },
  restart: { en: "Restart", ru: "Начать заново" },
  stable: { en: "Fusion stabilized", ru: "Синтез стабилизирован" },
  low: { en: "The star went dark", ru: "Звезда погасла" },
  high: { en: "Black hole", ru: "Чёрная дыра" },
  invalid: { en: "Fusion interrupted", ru: "Синтез прерван" },
  restored: { en: "Reactor restored", ru: "Установка восстановлена" },
  tooLow: { en: "Not enough energy", ru: "Недостаточно энергии" },
  tooHigh: { en: "Reactor overload", ru: "Перегрузка реактора" },
  victory: { en: "Victory", ru: "Победа" },
  defeat: { en: "Defeat", ru: "Поражение" },
  projectComplete: { en: "Project Beacon complete", ru: "Проект «Маяк» завершён" },
  target: { en: "Target", ru: "Цель" },
  undefinedValue: { en: "undefined", ru: "не определено" },
  operationHistory: { en: "Operation history", ru: "История операций" },
  time: { en: "Time", ru: "Время" },
  actions: { en: "Actions", ru: "Действия" },
  total: { en: "Total", ru: "Итого" },
  unlocked: {
    en: "Free play unlocked. You can keep playing for as many rounds as you like.",
    ru: "Открыт свободный режим. Дальше можно играть без ограничения уровней."
  },
  retryHint: { en: "Select Continue to retry this round.", ru: "Нажмите «Продолжить», чтобы повторить раунд." },
  phaseUndefined: { en: "undefined", ru: "не определена" },
  mathModel: { en: "The math behind the model", ru: "Математика модели" },
  modelDetails: {
    en: "Each card has a finite-dimensional quantum state. A superposition has two to four amplitudes, one for each possible outcome. Cards are independent. Measurement selects one outcome according to the Born rule.",
    ru: "Карта представлена конечномерным состоянием. В суперпозиции от двух до четырёх амплитуд, по одной на каждый возможный исход. Карты независимы. Измерение выбирает один исход по правилу Борна."
  },
  evolutionNorm: { en: "Evolution preserves the norm. Here", ru: "Эволюция сохраняет норму. Здесь" },
  plotDetails: {
    en: "The waveform shows complex amplitudes as separate harmonics under a Gaussian envelope, one for each outcome. Cyan shows the real part of the signal and purple shows the imaginary part. Probabilities appear below the graph.",
    ru: "Осциллограмма на пульте иллюстрирует комплексные амплитуды с помощью отдельной гармоники для каждого исхода под гауссовой огибающей. Голубая линия показывает действительную часть сигнала, фиолетовая — мнимую. Вероятности указаны отдельно."
  },
  bornLink: { en: "Quantum states and the Born rule", ru: "О состояниях и правиле Борна" },
  complexPlane: { en: "Amplitudes on the complex plane", ru: "Комплексная плоскость амплитуд" },
  cardState: { en: "Card state", ru: "Состояние карты" },
  phaseHint: {
    en: "Shifting phases preserves probabilities and affects interference during the next evolution step.",
    ru: "Сдвиг фаз сохраняет вероятности и влияет на интерференцию при следующей эволюции."
  },
  evolveHint: {
    en: "Evolution mixes amplitudes. Compare the current values below with the prediction for the next step.",
    ru: "Эволюция смешивает амплитуды. Ниже показаны текущие значения и прогноз после одного шага."
  },
  certainHint: {
    en: "This card has a definite value. Put it in superposition to adjust its phases and compare predictions.",
    ru: "Состояние определено. Переведите карту в суперпозицию, чтобы управлять фазами и сравнивать прогнозы."
  },
  previewHint: {
    en: "Dashed lines show the prediction. Previews are free.",
    ru: "Пунктиром показан прогноз. Просмотр бесплатный."
  },
  before: { en: "Before the operation", ru: "До операции" },
  after: { en: "After the operation", ru: "После операции" },
  apply: { en: "Apply for 1 point", ru: "Применить за 1 очко" },
  atLaunch: { en: "at launch", ru: "запуск" },
  emptyHistory: {
    en: "No operations yet. You’ll see the card’s state before and after each quantum operation here.",
    ru: "Пока нет операций. Здесь появятся состояния карт до и после каждого квантового действия."
  },
  inspect: { en: "Inspect", ru: "Исследовать" },
  inspectHint: {
    en: "Select a card above to inspect its state.",
    ru: "Выберите карту выше, чтобы посмотреть её состояние."
  },
  inDeck: { en: "In the deck", ru: "В колоде" },
  drawOdds: {
    en: "These percentages show the chance of drawing each card. Gold cards have 2 to 4 outcomes with random starting probabilities.",
    ru: "Проценты здесь показывают шанс добора карты. У золотых карт от 2 до 4 исходов со случайными начальными вероятностями."
  },
  invalidNumber: { en: "Result out of range", ru: "Результат вне допустимого диапазона" },
  divideZero: { en: "Cannot divide by zero", ru: "Делить на ноль нельзя" },
  invalidPower: {
    en: "This power has no finite real value",
    ru: "Эта степень не даёт конечного действительного числа"
  },
  missingClose: { en: "Close the parenthesis", ru: "Закройте скобку" },
  missingOperand: {
    en: "Add a number after the operator or opening parenthesis",
    ru: "Добавьте число после знака или открывающей скобки"
  },
  invalidFactorial: {
    en: "Factorial requires a nonnegative integer",
    ru: "Факториал определён только для целых неотрицательных чисел"
  },
  factorialOverflow: {
    en: "Factorial too large. The maximum input is 170",
    ru: "Слишком большой факториал. Максимальный аргумент — 170"
  },
  invalidRoot: { en: "Cannot take the square root of a negative number", ru: "Корень из отрицательного числа" },
  invalidLog: { en: "A logarithm requires a positive number", ru: "Для логарифма нужно положительное число" },
  extraClose: { en: "Extra closing parenthesis", ru: "Лишняя закрывающая скобка" },
  alreadyDealt: { en: "Card already dealt", ru: "Карта уже выдана" },
  requiresMinus: { en: "Changing the sign requires the − outcome", ru: "Для смены знака нужен исход −" },
  longCircuit: { en: "Circuit too long", ru: "Слишком длинный контур" },
  openFirst: { en: "Open a parenthesis first", ru: "Сначала откройте скобку" },
  roundOver: { en: "Round complete", ru: "Раунд завершён" },
  noDrawPoints: {
    en: "No action points left. Build a circuit with the cards you have",
    ru: "Очки закончились. Соберите контур из доступных карт"
  },
  emptyDeck: { en: "The deck is empty", ru: "Колода пуста" },
  outOfPoints: {
    en: "No action points left. Placing cards and launching are free",
    ru: "Очки закончились. Выкладка и запуск бесплатны"
  },
  alreadyQuantum: { en: "This card is already in superposition", ru: "Карта уже в суперпозиции" },
  noCompatible: { en: "No compatible cards in the deck", ru: "Нет совместимых карт в колоде" },
  superposeFirst: { en: "Put this card in superposition first", ru: "Сначала переведите карту в суперпозицию" },
  emptyCircuit: { en: "Add at least one card to the circuit", ru: "Добавьте хотя бы одну карту в контур" },
  invalidCount: { en: "A card must have one to four outcomes", ru: "У карты должно быть от одного до четырёх исходов" },
  needOutcome: { en: "At least one additional outcome is required", ru: "Нужен хотя бы один дополнительный исход" },
  invalidDimension: {
    en: "Amplitude count must be a positive integer.",
    ru: "Количество амплитуд должно быть положительным целым числом."
  },
  dimensionMismatch: {
    en: "Amplitude count does not match the state dimension.",
    ru: "Число амплитуд не совпадает с размерностью состояния."
  },
  invalidNorm: {
    en: "Cannot normalize a zero or non-finite vector.",
    ru: "Невозможно нормировать нулевой или неконечный вектор."
  },
  invalidMatrix: { en: "The matrix contains non-finite values.", ru: "Матрица содержит неконечные значения." },
  invalidMeasurement: {
    en: "Cannot measure a non-normalizable state.",
    ru: "Невозможно измерить ненормируемое состояние."
  },
  invalidParameter: {
    en: "The quantum operation requires a finite parameter.",
    ru: "Параметр квантовой операции должен быть конечным числом."
  },
  invalidCard: { en: "Invalid card", ru: "Некорректная карта" },
  missingAmplitudes: { en: "Missing amplitudes", ru: "Нет амплитуд" },
  invalidSave: { en: "Invalid saved game", ru: "Некорректное сохранение" },
  noSelection: { en: "No card selected", ru: "Нет выбранной карты" },
  invalidProfile: { en: "Invalid profile", ru: "Некорректный профиль" },
  levelLocked: { en: "Level locked", ru: "Уровень закрыт" },
  missingGame: { en: "Game container not found.", ru: "Не найден контейнер игры." },
  missingElement: { en: "Missing interface element", ru: "Не найден элемент интерфейса" }
} satisfies Record<string, Record<Language, string>>;

export type Message = keyof typeof messages;
export const t = (key: Message) => messages[key][language];
