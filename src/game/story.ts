import type { Language } from "../i18n";

type Briefing = { title: string; message: string[]; source?: string };

const ru = [
  {
    title: "Проект «Маяк»",
    message: [
      "Я Мира Орлова, руководитель станции «Заря». Наша команда учёных выбрала тебя для первого запуска. В туманности застрял наш корабль «Лира». Чтобы экипаж нашёл дорогу домой, нужно зажечь двадцать искусственных звёзд.",
      "Мы научились поддерживать термоядерный синтез в космосе. Подашь слишком мало энергии — звезда погаснет. Слишком много — реакция выйдет из-под контроля.",
      "Часть карт в нашем приборе находится в суперпозиции. На каждую звезду у тебя всего 20 очков действий. Начнём с тренажёра. Я верю, что у тебя получится."
    ]
  },
  {
    title: "Первый огонь",
    message: [
      "Тренажёр отключён. Перед тобой первый настоящий маяк. Если всё получится, на мостике «Лиры» увидят его свет."
    ]
  },
  {
    title: "Три коротких",
    message: [
      "Видишь три вспышки на краю туманности? Это ответ «Лиры». Капитан просит вторую точку, чтобы проложить курс."
    ]
  },
  {
    title: "Пылевая завеса",
    message: [
      "«Лира» повернула к облаку. Сквозь пыль едва видно даже соседний маяк. В батарее осталось всего 19 квантов. Усиль импульс так, чтобы он пробил завесу, но не ослепил пилота."
    ]
  },
  {
    title: "Голос с мостика",
    source: "Мостик «Лиры»",
    message: [
      "«Заря», это капитан Рей. Слышу в наушниках гул вашего маяка. Все 240 квантов попали в канал связи. Сведи помеху к нулю. Отклонение до 20 в любую сторону я отфильтрую."
    ]
  },
  {
    title: "Развилка",
    message: [
      "Рей сообщил о двух проходах. В левом — обломки нашего зонда. Нужно осветить правый проход на всю длину. Усиль луч от резервной батареи, но не переходи за 13 тысяч квантов, иначе пыль рассеет свет в оба прохода."
    ]
  },
  {
    title: "Второй сигнал",
    message: [
      "«Лира» свернула вправо, а слева кто-то ответил. На приёмник приходит 101 квант. Добавь немного мощности, чтобы разобрать позывной. При перегрузке слабый сигнал утонет в шуме."
    ]
  },
  {
    title: "Последняя искра",
    message: [
      "Это «Иней», наш пропавший зонд! В его батарее осталось два кванта. Для запуска передатчика нужна тысяча. Усиль искру осторожно, запасной предохранитель мы уже сожгли."
    ]
  },
  {
    title: "Холодный пуск",
    message: [
      "«Иней» передал карту течений. Одно из них несёт «Лиру» прямо на обломки кометы. У маяка на повороте отказал первичный генератор. На входе ноль. Собери импульс из зарядов на картах. Факториал (!) поможет усилить малый заряд."
    ]
  },
  {
    title: "Обратная тяга",
    source: "Мостик «Лиры»",
    message: [
      "Вижу лёд прямо по курсу! Двигатель даёт тысячу квантов прямой тяги. Нам нужно от 200 до 250 квантов обратной, иначе нас развернёт боком. Для торможения выведи сигнал в минус."
    ]
  },
  {
    title: "Полпути домой",
    source: "Мостик «Лиры»",
    message: [
      "Миновали глыбу в сорока метрах от борта. Впереди старый ретранслятор с Землёй. От дежурного питания осталось 14 квантов, а для дальней связи нужно не меньше 18 тысяч. Дашь экипажу позвонить домой?"
    ]
  },
  {
    title: "Семь секунд",
    message: [
      "Механику хватило семи секунд, чтобы услышать, как дочка сказала «папа». После сеанса в антенне гуляет эхо в 900 квантов. Убери его почти полностью. Навигатор переносит помеху всего в десять квантов в обе стороны."
    ]
  },
  {
    title: "Ложная звезда",
    message: [
      "На мостике видят два одинаковых огня. Один из них — отражение. Вспышка с другого края облака выдаст его, но там оборван кабель питания. Накопи с нуля не меньше 20 тысяч квантов. Выше 22 тысяч треснет линза."
    ]
  },
  {
    title: "За зеркалом",
    message: [
      "Отражение выдало полость в облаке. Там почти нет пыли, и даже наши 20 квантов слепят камеры. Снизь яркость хотя бы вдвое. Обратный импульс здесь отключит защиту."
    ]
  },
  {
    title: "Без связи",
    message: [
      "Радиосвязь с «Лирой» оборвалась. Капитан будет искать нас по свету. Снаружи на маяк падает 73 кванта, а в полости датчик корабля различит наш сигнал только в узком окне от 20 до 25."
    ]
  },
  {
    title: "Слепое пятно",
    message: [
      "С борта пришёл снимок. Прямо по центру белое пятно. В датчике камеры накопился лишний заряд. У нас всего четыре кванта на входе. Усиль импульс и смени его знак, чтобы отвести от 100 до 108 квантов."
    ]
  },
  {
    title: "После темноты",
    message: [
      "«Лира» вышла из тени прямо под вспышку. На входе 28 тысяч квантов! Погаси почти весь поток. Оставь от 200 до 300 квантов для огней, по которым Рей выровняет корабль."
    ]
  },
  {
    title: "Ровный свет",
    message: [
      "Свет выровнялся. Теперь навигатор ведёт «Лиру» по краю ледяного роя. На входе уже 146 квантов, почти идеально. Проведи сигнал через хотя бы одну карту и удержи его в пределах допуска."
    ]
  },
  {
    title: "Тормозной импульс",
    source: "Мостик «Лиры»",
    message: [
      "Капитан Рей на связи. Лёд остался позади, вижу станцию. В батарее тормозного двигателя всего 12 квантов. Мне нужна тысяча с точностью до десяти, иначе проскочим причал или остановимся на подходе."
    ]
  },
  {
    title: "В створе",
    message: [
      "Шлюз открыт. Зажги левый огонь посадочного коридора. Бортовые камеры совсем рядом, поэтому хватит десяти квантов с допуском в один. Два уже поступают от шлюза."
    ]
  },
  {
    title: "Огонь у причала",
    message: [
      "Левый огонь горит. У правого сгорел генератор, а вместе с ним погас и прожектор шлюза. Придётся запитать оба с нуля. На тысяче квантов сработает замок, выше 1010 защита закроет шлюз. «Лира» ждёт твоего сигнала."
    ]
  }
];

const en = [
  {
    title: "Project Beacon",
    message: [
      "I’m Mira Orlova, director of Zarya Station. Our scientists chose you for the first ignition. Our ship Lyra is trapped in the nebula. To guide the crew home, we need to light twenty artificial stars.",
      "We’ve found a way to sustain nuclear fusion in space. Feed a star too little energy and it goes dark. Too much and the reaction spins out of control.",
      "Some of the cards in our apparatus are in superposition. You have just 20 action points per star. Let’s start in the simulator. I know you can do this."
    ]
  },
  {
    title: "First Light",
    message: [
      "The simulator is offline. This is your first real beacon. If we get it right, the crew on Lyra’s bridge will see its light."
    ]
  },
  {
    title: "Three Short Flashes",
    message: [
      "See those three flashes at the edge of the nebula? That’s Lyra answering us. The captain needs a second point of light to plot a course."
    ]
  },
  {
    title: "A Veil of Dust",
    message: [
      "Lyra has turned toward the cloud. Even the next beacon is barely visible through the dust. We have just 19 quanta left in the battery. Boost the pulse enough to pierce the veil without blinding the pilot."
    ]
  },
  {
    title: "A Voice from the Bridge",
    source: "Lyra · Bridge",
    message: [
      "Zarya, Captain Ray here. I can hear your beacon humming in my headset. All 240 quanta leaked into the comms channel. Bring the interference down to zero. I can filter out up to 20 quanta either way."
    ]
  },
  {
    title: "The Fork",
    message: [
      "Ray sees two passages ahead. Debris from our probe blocks the left one. Light up the right passage all the way through. Boost the beam from the backup battery, but don’t exceed 13,000 quanta or the dust will scatter light into both passages."
    ]
  },
  {
    title: "A Second Signal",
    message: [
      "Lyra turned right, and someone answered from the left. The receiver reads 101 quanta. Give it a little more power so we can hear the call sign. Too much and the noise will drown it out."
    ]
  },
  {
    title: "The Last Spark",
    message: [
      "It’s Frost, our missing probe! Its battery has two quanta left. The transmitter needs a thousand to start. Amplify that spark carefully. We’ve already blown the spare fuse."
    ]
  },
  {
    title: "Cold Start",
    message: [
      "Frost sent us a map of the currents. One is carrying Lyra straight toward a comet’s debris trail. The beacon at the turn has lost its primary generator. Input is zero. Build a pulse from the charges on your cards. A factorial (!) can amplify a small charge."
    ]
  },
  {
    title: "Reverse Thrust",
    source: "Lyra · Bridge",
    message: [
      "Ice dead ahead! The engine is putting out a thousand quanta of forward thrust. We need 200 to 250 quanta in reverse or we’ll spin sideways. Make the signal negative to slow us down."
    ]
  },
  {
    title: "Halfway Home",
    source: "Lyra · Bridge",
    message: [
      "That ice missed our hull by forty meters. There’s an old relay to Earth ahead. Standby power is down to 14 quanta, and we need at least 18,000 for a long-range transmission. Can you give the crew a chance to call home?"
    ]
  },
  {
    title: "Seven Seconds",
    message: [
      "Seven seconds was enough for our engineer to hear his daughter say “Daddy.” The call left a 900-quanta echo in the antenna. Clear as much of it as you can. Navigation can tolerate just ten quanta on either side of zero."
    ]
  },
  {
    title: "A False Star",
    message: [
      "The bridge crew can see two identical lights. One is a reflection. A flash from the far side of the cloud will tell us which, but the power cable there has snapped. Build up at least 20,000 quanta from zero. Any more than 22,000 will crack the lens."
    ]
  },
  {
    title: "Through the Mirror",
    message: [
      "The reflection revealed a hollow in the cloud. There’s so little dust inside that even our 20 quanta blind the cameras. Cut the brightness by at least half. A negative pulse would disable the shield."
    ]
  },
  {
    title: "Radio Silence",
    message: [
      "We’ve lost radio contact with Lyra. The captain will be looking for our light. The beacon receives 73 quanta from outside, but inside the hollow the ship’s sensor can only pick up signals between 20 and 25."
    ]
  },
  {
    title: "Blind Spot",
    message: [
      "Lyra sent us an image with a white spot right in the center. Excess charge has built up in the camera sensor. We have just four quanta of input. Amplify the pulse and reverse its sign to drain 100 to 108 quanta."
    ]
  },
  {
    title: "Out of the Dark",
    message: [
      "Lyra came out of the shadow just as a flare hit. We’ve got 28,000 quanta coming in! Absorb almost all of it. Leave 200 to 300 quanta for the lights Ray needs to line up the ship."
    ]
  },
  {
    title: "Steady Light",
    message: [
      "The light is steady. Navigation is guiding Lyra along the edge of an ice field. The input is already at 146 quanta, almost perfect. Pass it through at least one card and keep the output within tolerance."
    ]
  },
  {
    title: "Braking Pulse",
    source: "Lyra · Bridge",
    message: [
      "Captain Ray here. We’re clear of the ice. I can see the station. The braking thruster has just 12 quanta in its battery. I need a thousand, give or take ten, or we’ll overshoot the dock or stop short."
    ]
  },
  {
    title: "On Approach",
    message: [
      "The airlock is open. Light the left side of the approach corridor. The ship’s cameras are so close that ten quanta will do, give or take one. The airlock is already supplying two."
    ]
  },
  {
    title: "The Docking Light",
    message: [
      "The left light is on. The generator on the right burned out and took the airlock floodlight with it. Power both from zero. A thousand quanta will engage the latch. Above 1,010 the airlock will seal itself. Lyra is waiting for your signal."
    ]
  }
];

export const briefings: Record<Language, Briefing[]> = { en, ru };
export const finale: Record<Language, string> = {
  en: "Lyra has docked. Everyone is home. Your twenty stars now light the way for other ships.",
  ru: "«Лира» у причала. Весь экипаж дома. Теперь твои двадцать звёзд освещают дорогу другим кораблям."
};
