import type { Round } from "../engine/game/round";

type Step = {
  target: string;
  title: string;
  hint: string;
  action?: "first" | "last" | "draw" | "evolve" | "launch";
};

export const tutorial: Step[] = [
  {
    target: ".reactor",
    title: "Запитайте реактор",
    hint: "На входе 10 квантов. Чтобы зажечь звезду, доведите энергию до 42–48. Обе границы подходят."
  },
  {
    target: "#hand .card:first-child",
    action: "first",
    title: "Начните с умножения",
    hint: "Нажмите на карту ×. Она встанет в контур после числа 10. Выкладывать карты и возвращать их в руку можно бесплатно."
  },
  {
    target: ".deck",
    action: "draw",
    title: "Возьмите карту",
    hint: "Нажмите на колоду. Добор стоит 1 из 20 очков действий. В этом раунде вам придёт +4."
  },
  {
    target: "#hand .card:last-child",
    action: "last",
    title: "Соберите 10 × 4",
    hint: "Нажмите на +4. После знака × эта карта станет множителем. Получится 40 квантов."
  },
  {
    target: "#hand .card:first-child",
    action: "first",
    title: "Добавьте суперпозицию",
    hint: "Нажмите на золотую карту +2, +5, +8. Без знака операции число прибавится. Какое именно — узнаем при запуске."
  },
  {
    target: ".wave",
    title: "Сравните вероятности",
    hint: "Начальные вероятности случайны. Сравните проценты под графиком и найдите самый вероятный исход. При запуске может выпасть любой из трёх."
  },
  {
    target: '.actions [data-command="evolve"]',
    action: "evolve",
    title: "Измените шансы",
    hint: "Нажмите «Эволюция». За 1 очко вы измените вероятности на графике, сохранив все три варианта."
  },
  {
    target: ".dial button",
    action: "launch",
    title: "Запустите синтез",
    hint: "Нажмите красную кнопку. Карта примет одно значение, и вы получите 42, 45 или 48 квантов. Любой исход даст победу!"
  }
];

// Restoring a step replays the same deterministic actions, without measuring a card.
export function applyStep(round: Round, index: number) {
  switch (tutorial[index].action) {
    case "first":
      return round.move(round.hand[0].id);
    case "last":
      return round.move(round.hand[round.hand.length - 1].id);
    case "draw":
      return round.draw();
    case "evolve":
      return round.act("evolve");
  }
}
