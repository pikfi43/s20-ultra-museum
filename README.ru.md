# Galaxy S20 Ultra: The Ultra Experience

[English](README.md)

Интерактивный 3D-музей смартфона Samsung Galaxy S20 Ultra 5G (SM-G988B) в браузере. Модель построена скриптами Blender из 178 деталей: её можно разобрать, просветить рентгеном, разрезать и собрать обратно.

**[Открыть сайт](https://s20-ultra-experience.dinikxi.workers.dev/)**

![Обзор](docs/images/overview.webp)
![Разборка](docs/images/disassemble.webp)

## Возможности

- 11 залов: устройство, разборка по уровням, лаборатории камер, дисплея и инженерная, бесконечный зум, сборка, фотостудия, хронология, сравнение.
- Русский и английский интерфейс.
- Мышь и касания, отдельные раскладки для телефона в вертикальном и горизонтальном положении.
- Три профиля качества.
- Строгая политика безопасности содержимого.

## Технологии

React, TypeScript, Three.js, React Three Fiber, Vite, Zustand. Модель: Blender (bpy), glTF Transform, KTX2, Meshopt. Тесты: Vitest и Playwright.

## Запуск

Нужны Node.js и npm. Готовые модели лежат в репозитории, Blender для запуска не требуется.

    npm install
    npm run dev

| Команда | Назначение |
|---|---|
| `npm run build` | Проверка типов и продакшн-сборка в `dist` |
| `npm run preview` | Просмотр сборки с теми же заголовками, что на хостинге |
| `npm run share` | Сборка, доступная другим устройствам локальной сети на порту 4173 |
| `npm test` | Модульные тесты |
| `npm run test:e2e` | Сценарии в Chrome, после `npm run build` |
| `npm run model` | Пересборка модели из скриптов Blender |
| `node scripts/audit.mjs` | Обход залов: перевод, перекрытия элементов, ошибки |
| `node scripts/phone.mjs webkit portrait` | Проверка раскладки и касаний |
| `node scripts/measure.mjs fps` | Замеры на запущенном `preview`: также `leak` и `load` |

## Развёртывание

На статический хостинг выкладывается содержимое `dist`. Файл `public/_headers` задаёт заголовки безопасности и попадает в сборку. Декодеру текстур Basis требуется `unsafe-eval`, поэтому сборка выносит его в отдельный воркер `basis/ktx2-worker.js` с собственной политикой; политика страницы остаётся строгой (`scripts/basis-worker.ts`).

## Документация

- [Архитектура](docs/ARCHITECTURE.md)
- [Построение модели](docs/BLENDER_PIPELINE.md)
- [Источники](docs/REFERENCE_CATALOG.md)
- [Проверки и ограничения](docs/STATUS.md)

## Лицензии

Код: [MIT](LICENSE). Модели, текстуры и изображения: [CC BY-NC 4.0](ASSETS.md). Сторонние компоненты: [THIRD_PARTY.md](THIRD_PARTY.md).

Неофициальный учебный проект, не связанный с Samsung Electronics. Подробнее в [TRADEMARKS.md](TRADEMARKS.md).
