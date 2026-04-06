import { useState, type FC } from "react";
import Button from "../ui/Buttons/Button";
import { Deck } from "../../engine/game/deck";

const MainScreen: FC = () => {
  const handleTest = () => {
    const deck = new Deck({ fill: true });
    console.log(deck.showCards());
  };

  return (
    <div className="w-full h-full flex flex-col justify-center items-center gap-8">
      <Button type="primary" onClick={handleTest}>
        TEST
      </Button>
      <Button type="primary">Начать игру</Button>
      <Button type="primary">Настройки</Button>
      <Button type="primary">Выйти из игры</Button>
    </div>
  );
};

export default MainScreen;
