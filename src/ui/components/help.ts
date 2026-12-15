import { ACTION_VALUE, TIME_BUDGET } from "../../engine/game/score";

const ru = `<p>Восстановите термоядерный синтез. Измените входную энергию так, чтобы результат попал в зелёный диапазон, включая границы. При недоборе звезда погаснет, при перегрузке станет чёрной дырой.</p>
<h3>Соберите контур</h3>
<p>Нажмите на карту, чтобы выложить её. Нажмите ещё раз, чтобы вернуть в руку. Числа прибавляются со своим знаком. Карта операции между числами заменяет сложение.</p>
<code>10 &nbsp; [+6] [×] [−3] &nbsp; → &nbsp; 10 + 6 × (−3) = −8</code>
<p>Первая открывающая скобка обхватывает вход. Скобка сразу после числа означает умножение. Скобки, возврат карт и запуск бесплатны.</p>
<details><summary>Все математические операции</summary>
<p>Сначала вычисляются скобки, затем функции, степени (^), умножение и деление, в конце сложение и вычитание. Степени вычисляются справа налево.</p>
<p>Положите √, x², |x|, log₂ или ! <b>после</b> числа или закрывающей скобки. Факториал перемножает целые числа от 1 до аргумента. Допустимы целые числа от 0 до 170.</p>
<code>5! = 120 &nbsp; · &nbsp; 0! = 1</code>
<p>Между числами карта − вычитает. В конце контура она меняет знак последнего числа или группы. Чтобы поменять знак всей суммы, сначала заключите её в скобки. После знака операции минус можно поставить перед аргументом.</p>
<code>10 [−] [+3] → 10 − 3 = 7<br>10 [−] → −10<br>10 [×] [−] [+3] → 10 × (−3) = −30</code>
<p>Если за числом сразу идёт отрицательная карта, её знак задаёт вычитание. Например, 10 [−2] [log₂] даёт 10 − log₂(2) = 9.</p></details>
<h3>Управляйте вероятностями</h3>
<p>Одних определённых карт в стартовой руке для победы не хватит. В раундах 1 и 2 у вас 4 золотые карты, с третьего раунда — 5. У каждой карты с символом ψ от 2 до 4 исходов со случайными начальными вероятностями. Выберите карту, чтобы сравнить шансы под графиком.</p>
<p>В начале раунда у вас 20 очков. Добор карты и каждая операция стоят одно очко. Выбор карты в меню «Операции» или правым кликом бесплатен.</p>
<p>Суперпозиция добавляет к выбранной карте от 1 до 3 разных вариантов той же категории из колоды. Интерференция меняет фазы, эволюция смешивает амплитуды. Схлопывание фиксирует один исход. Нажмите на график для анализа, прогноза и просмотра колоды.</p>
<p>Красная кнопка измерит все оставшиеся суперпозиции и активирует контур. Если после измерения выражение не определено, раунд проигран.</p>
<h3>Счёт за раунд</h3>
<p>За победу вы получите 1 очко за каждую оставшуюся секунду из первых ${TIME_BUDGET / 60} минут и ${ACTION_VALUE} очков за каждое оставшееся действие. Когда время бонуса истечёт, можно продолжать решать. В меню и на скрытой вкладке таймер останавливается.</p>
<details><summary>Клавиши</summary>
<p>1–9 — выложить карту, Shift + 1–7 — выбрать. D — добрать карту, Q — интерференция, E — эволюция. Скобки — ( и ), Backspace — убрать последний элемент. Ctrl + Enter — запуск. Esc — закрыть окно или вернуться в меню.</p></details>`;

const en = `<p>Restore nuclear fusion by bringing the input energy into the green target range. Both endpoints count. Too little energy and the star goes dark. Too much and it becomes a black hole.</p>
<h3>Build a circuit</h3>
<p>Select a card to place it in the circuit. Select it again to return it to your hand. Each number adds its signed value. An operator between numbers replaces that addition.</p>
<code>10 &nbsp; [+6] [×] [−3] &nbsp; → &nbsp; 10 + 6 × (−3) = −8</code>
<p>An opening parenthesis at the start includes the input. A parenthesis directly after a number implies multiplication. Placing cards, returning them, adding parentheses and launching are free.</p>
<details><summary>All math operations</summary>
<p>Parentheses come first, followed by functions, powers (^), multiplication and division, then addition and subtraction. Powers are evaluated from right to left.</p>
<p>Place √, x², |x|, log₂ or ! <b>after</b> a number or a closing parenthesis. A factorial multiplies all whole numbers from 1 up to the given number. It accepts whole numbers from 0 to 170.</p>
<code>5! = 120 &nbsp; · &nbsp; 0! = 1</code>
<p>The − card subtracts between two numbers. At the end of a circuit it reverses the sign of the last number or group. To negate a whole sum, put it in parentheses first. You can also place − before an operand after another operator.</p>
<code>10 [−] [+3] → 10 − 3 = 7<br>10 [−] → −10<br>10 [×] [−] [+3] → 10 × (−3) = −30</code>
<p>When a negative card immediately follows a number, its sign means subtraction. For example, 10 [−2] [log₂] gives 10 − log₂(2) = 9.</p></details>
<h3>Manage probabilities</h3>
<p>You can’t win using only the cards with definite values in your starting hand. Rounds 1 and 2 give you 4 gold cards. From round 3 onward you get 5. Each ψ card has 2 to 4 possible outcomes with random starting probabilities. Select a card to compare its chances below the graph.</p>
<p>You start each round with 20 action points. Drawing a card or performing an operation costs 1 point. Selecting a card via Operations or by right-clicking is free.</p>
<p>Superposition adds 1 to 3 different outcomes of the same type from the deck. Interference shifts phases. Evolution mixes amplitudes. Collapse fixes one outcome. Select the graph to analyze a card, preview changes or inspect the deck.</p>
<p>The red button measures all remaining superpositions and activates the circuit. If the expression is undefined after measurement, you lose the round.</p>
<h3>Scoring</h3>
<p>Win to earn 1 point per second left in the first ${TIME_BUDGET / 60} minutes and ${ACTION_VALUE} points per unused action point. You can keep solving after the time bonus expires. The timer pauses in the menu and when the tab is hidden.</p>
<details><summary>Keyboard shortcuts</summary>
<p>1–9 place a card, Shift + 1–7 select one. D draws, Q applies Interference and E applies Evolution. Use ( and ) for parentheses, Backspace to undo and Ctrl + Enter to launch. Esc closes a dialog or returns to the menu.</p></details>`;

export const help = { en, ru };
