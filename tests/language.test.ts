import { afterEach, describe, expect, it } from "vitest";
import { calculate } from "../src/engine/game/expression";
import { Round } from "../src/engine/game/round";
import { scoreRound } from "../src/engine/game/score";
import { Progress } from "../src/game/progress";
import { tutorial } from "../src/game/tutorial";
import { language, setLanguage, t, type Message } from "../src/i18n";
import { briefingView, levelView } from "../src/ui/components/campaign";
import { chainView } from "../src/ui/components/cards";
import { dialogView, menuDialog, report } from "../src/ui/components/dialogs";
import { shell } from "../src/ui/components/shell";

afterEach(() => setLanguage("en"));

describe("language preferences", () => {
  it("defaults to English and offers both languages on first launch", () => {
    const progress = new Progress(() => ({ getItem: () => null, setItem: () => {} }));
    expect(language).toBe("en");
    expect(progress.data.language).toBeUndefined();
    const first = menuDialog("language", progress);
    expect(first).toContain('data-language="en" autofocus');
    expect(first).toContain('data-language="ru"');
    expect(first).toContain('data-command="close"');
  });

  it.each([undefined, "invalid"])("retains a previous save with language %s", (old) => {
    const levels = [{ deal: new Round(0).deal, best: 410, active: { step: 3, elapsed: 2345 } }];
    let value = JSON.stringify({ language: old, levels, current: 0, sound: false, reduceMotion: true });
    const storage = () => ({
      getItem: () => value,
      setItem: (_key: string, saved: string) => {
        value = saved;
      }
    });
    const progress = new Progress(storage);
    expect(progress.data.language).toBeUndefined();
    progress.setLanguage("ru");
    const reload = new Progress(storage);
    expect(reload.data).toMatchObject({ language: "ru", levels, sound: false, reduceMotion: true });
    reload.settings(true, false);
    expect(new Progress(storage).data.language).toBe("ru");
    reload.setLanguage("en");
    expect(new Progress(storage).data).toMatchObject({ language: "en", levels });
  });
});

describe("localized game", () => {
  it.each(["en", "ru"] as const)("renders the whole campaign, tools and results in %s", (locale) => {
    setLanguage(locale);
    const progress = new Progress(() => ({ getItem: () => null, setItem: () => {} }));
    const round = new Round(1);
    const en = locale === "en";
    expect(menuDialog("settings", progress)).toContain(`data-language="${locale}" aria-pressed="true"`);
    expect(levelView(progress.data)).toContain(en ? "Project Beacon" : "Проект «Маяк»");
    expect(chainView(round).chain).toContain(en ? "Add cards" : "Добавьте карты");
    expect(round.launch()).toContain(en ? "at least one card" : "хотя бы одну карту");
    expect(calculate([1, "÷", 0]).error).toContain(en ? "zero" : "ноль");
    expect(calculate([200, "!"]).error).toMatch(en ? /factorial/i : /факториал/i);
    const views = [
      ...Array.from({ length: 21 }, (_, n) => briefingView(n)),
      ...tutorial.flatMap((step) => [step.title[locale], step.hint[locale]]),
      ...Array.from(shell.matchAll(/data-(?:copy|tip|aria)="([^"]+)"/g), (match) => t(match[1] as Message)),
      menuDialog("levels", progress),
      menuDialog("exit", progress),
      ...(["help", "reset", "analysis", "history", "inventory"] as const).map((page) =>
        dialogView(page, round, "shiftPhase")
      )
    ];
    round.act("evolve");
    views.push(dialogView("history", round, "evolve"));
    const last = new Round(20, { input: 0, min: 1000, max: 1010, hand: [10, "^", 3], deck: [] });
    for (const card of [...last.hand]) last.move(card.id);
    last.launch();
    const ending = report(last, scoreRound("stable", 7000, 20));
    expect(ending).toContain(en ? "Lyra has docked" : "«Лира» у причала");
    views.push(ending);
    for (const view of views) {
      expect(view).toBeTruthy();
      expect(/[А-яЁё]/.test(view)).toBe(!en);
    }
  });
});
