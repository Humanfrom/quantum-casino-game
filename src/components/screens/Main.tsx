import type { FC } from "react";
import Button from "../ui/Buttons/Button";

const MainScreen: FC = () => {
  return (
    <div className="w-full h-full flex flex-col justify-center items-center gap-8">
      <Button type="primary">Начать игру</Button>
      <Button type="primary">Настройки</Button>
      <Button type="primary">Выйти из игры</Button>
    </div>
  );
};

export default MainScreen;
