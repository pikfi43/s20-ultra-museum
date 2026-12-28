# Galaxy S20 Ultra: The Ultra Experience

**[Открыть сайт](https://s20-ultra-experience.dinikxi.workers.dev/)**, 178 деталей и 11 залов.

Интерактивный музей одного телефона. Модель SM-G988B собрана с нуля в Blender из 178 отдельных деталей, её можно разобрать, просветить рентгеном, разрезать и собрать обратно.

![Обзор](docs/images/overview.webp)
![Разборка](docs/images/disassemble.webp)

## Запуск

    npm install
    npm run dev

Готовые модели лежат в репозитории, Blender для запуска не нужен.

| Команда | Что делает |
|---|---|
| `npm run build`, `npm run preview` | Продакшн-сборка и просмотр |
| `npm test` | Модульные тесты |
| `npm run test:e2e` | Сценарии в Chrome (сначала `npm run build`) |
| `npm run model` | Пересборка модели из скриптов Blender |
| `npm run share` | Сборка, доступная с телефона в той же сети Wi-Fi: `http://адрес-компьютера:4173` |
| `node scripts/audit.mjs`, `node scripts/phone.mjs webkit portrait` | Обход всех залов, проверка касаний в WebKit и Chrome |
| `node scripts/measure.mjs fps`, `leak`, `load` | Замеры на запущенном `preview` |

На хостинг выкладывается папка `dist` целиком. Заголовки безопасности лежат в `public/_headers` и попадают в сборку сами, локальный просмотр отдаёт те же. Декодеру текстур нужен `unsafe-eval`, поэтому сборка выносит его в отдельный `basis/ktx2-worker.js` со своей политикой, а у страницы она остаётся строгой (`scripts/basis-worker.ts`).

## Документы

- [Источники и что они подтверждают](docs/REFERENCE_CATALOG.md)
- [Состояние, проверки, ограничения](docs/STATUS.md)
- [Устройство кода](docs/ARCHITECTURE.md)
- [Как строится модель](docs/BLENDER_PIPELINE.md)

## Лицензии

Код: [MIT](LICENSE). Модели, текстуры и картинки: [CC BY-NC 4.0](ASSETS.md). Чужие компоненты: [THIRD_PARTY.md](THIRD_PARTY.md).

Неофициальный учебный фан-проект, не связан с Samsung. Подробнее в [TRADEMARKS.md](TRADEMARKS.md).
