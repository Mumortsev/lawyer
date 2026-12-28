# Два сайта на GitHub Pages

- [ЮРИСТ93](https://mumortsev.github.io/lawyer/) — услуги, практика, публикации и контакты.
- [ГАЗ-ЮРИСТ93](https://mumortsev.github.io/lawyer/gas/) — ситуации при подключении газа и демонстрационный разбор документов.

Мобильные сцены управляются прокруткой. [Галерея, Фемида и дела, 14 с](https://mumortsev.github.io/lawyer/mobile.mp4?v=route15b) · [От линии «Весна» до формы, 30 с](https://mumortsev.github.io/lawyer/gas/mobile.mp4?v=route15b). Для быстрого перехода есть ссылка «Направления» и кнопки выбора сезона. На газовом сайте выберите ситуацию, способ и время связи, затем скопируйте готовый текст заявки.

Обе версии предназначены для показа. Индексация отключена через noindex. Обращения и файлы не отправляются. Роли команды и описания заменяют материалы, права на которые предстоит подтвердить.

## Разработка

Из корня с Node.js 24 выполните `npm ci`. Запускайте `npm run dev:jurist` или `npm run dev:gas`. Исходники Astro, стили и локальные ресурсы лежат отдельно в `apps/jurist93` и `apps/gas-jurist93`.

- `npm run check` проверяет типы.
- `npm run build:jurist` и `npm run build:gas` создают отдельные сборки в dist/demo каждого приложения.
- `npm run pages` собирает artifacts/pages. При отправке в main workflow .github/workflows/pages.yml публикует этот каталог.
- `npm run build:production` готовит два каталога dist/standalone для разных корневых доменов, включая sitemap.xml и robots.txt. Для одного приложения доступна команда `npm run build:production -w jurist93` или `npm run build:production -w gas-jurist93` без генерации карт.
- После обеих сборок запустите `python tests/prototypes.py` с установленными Playwright и Chromium.
- Для проверки анимаций запустите на локальной копии Pages `python tests/pipeline.py`, `python tests/justice.py` и `python tests/swipe.py`. Путь по умолчанию `http://127.0.0.1:4051/lawyer/` можно изменить переменной `SITE`.

## Перенос

Перед отдельным запуском согласуйте сведения, права на материалы, юридические тексты и обработку обращений. Проверьте site в конфигурации Astro и canonical в HTML. В автономном профиле индексация разрешена. Размещайте содержимое соответствующего dist/standalone в корне своего домена. Демо на Pages остаются отдельной сборкой.

[Проверки](docs/QA_REPORT.md) · [Состояние](PROJECT_STATE.md)
