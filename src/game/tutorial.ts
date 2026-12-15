import type { Language } from "../i18n";
import type { Round } from "../engine/game/round";

type Step = {
  target: string;
  title: Record<Language, string>;
  hint: Record<Language, string>;
  action?: "first" | "last" | "draw" | "evolve" | "launch";
};

export const tutorial: Step[] = [
  {
    target: ".reactor",
    title: { en: "Power the reactor", ru: "Запитайте реактор" },
    hint: {
      en: "The input is 10 quanta. To light the star, bring the energy up to 42–48 quanta. Both endpoints count.",
      ru: "На входе 10 квантов. Чтобы зажечь звезду, доведите энергию до 42–48. Обе границы подходят."
    }
  },
  {
    target: "#hand .card:first-child",
    action: "first",
    title: { en: "Start with multiplication", ru: "Начните с умножения" },
    hint: {
      en: "Select the × card. It will go after 10 in the circuit. Moving cards between your hand and the circuit is free.",
      ru: "Нажмите на карту ×. Она встанет в контур после числа 10. Выкладывать карты и возвращать их в руку можно бесплатно."
    }
  },
  {
    target: ".deck",
    action: "draw",
    title: { en: "Draw a card", ru: "Возьмите карту" },
    hint: {
      en: "Select the deck. Drawing costs 1 of your 20 action points. This time you’ll draw +4.",
      ru: "Нажмите на колоду. Добор стоит 1 из 20 очков действий. В этом раунде вам придёт +4."
    }
  },
  {
    target: "#hand .card:last-child",
    action: "last",
    title: { en: "Build 10 × 4", ru: "Соберите 10 × 4" },
    hint: {
      en: "Select +4. After the × sign, the card becomes a multiplier. That gives you 40 quanta.",
      ru: "Нажмите на +4. После знака × эта карта станет множителем. Получится 40 квантов."
    }
  },
  {
    target: "#hand .card:first-child",
    action: "first",
    title: { en: "Add a superposition", ru: "Добавьте суперпозицию" },
    hint: {
      en: "Select the gold card with +2, +5 and +8. With no operator in between, its value will be added. You’ll find out which value at launch.",
      ru: "Нажмите на золотую карту +2, +5, +8. Без знака операции число прибавится. Какое именно — узнаем при запуске."
    }
  },
  {
    target: ".wave",
    title: { en: "Compare probabilities", ru: "Сравните вероятности" },
    hint: {
      en: "The starting probabilities are random. Compare the percentages below the graph to find the most likely outcome. Any of the three can occur at launch.",
      ru: "Начальные вероятности случайны. Сравните проценты под графиком и найдите самый вероятный исход. При запуске может выпасть любой из трёх."
    }
  },
  {
    target: '.actions [data-command="evolve"]',
    action: "evolve",
    title: { en: "Change the odds", ru: "Измените шансы" },
    hint: {
      en: "Select Evolution. For 1 point you can change the probabilities on the graph while keeping all three possible outcomes.",
      ru: "Нажмите «Эволюция». За 1 очко вы измените вероятности на графике, сохранив все три варианта."
    }
  },
  {
    target: ".dial button",
    action: "launch",
    title: { en: "Launch fusion", ru: "Запустите синтез" },
    hint: {
      en: "Press the red button. The card will settle on one value, giving you 42, 45 or 48 quanta. You win in every case!",
      ru: "Нажмите красную кнопку. Карта примет одно значение, и вы получите 42, 45 или 48 квантов. Любой исход даст победу!"
    }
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
