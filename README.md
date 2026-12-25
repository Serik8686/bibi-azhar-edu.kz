# Бибі-Ажар бөбекжай-балабақшасы

Сайт детского сада «Бибі-Ажар» (Түркістан облысы, Отырар ауданы, Арыс ауылы): https://bibi-azhar-edu.kz

Админка: https://bibi-azhar-edu.kz/admin (вход через GitHub, менять может только тот, у кого есть доступ к этому репозиторию).

- `public/index.html` – страница сайта: оформление, меню и названия разделов
- `public/content/` – тексты, списки фото, сотрудники, контакты. Их меняет админка
- `public/img/`, `public/docs2/`, `public/vid/` – фото, документы, видео
- `public/admin/config.yml` – какие поля видны в админке
- `public/admin/@sveltia/cms/` – редактор [Sveltia CMS](https://sveltiacms.app) 5.23.0 (MIT). Изменён только адрес файла с русским языком: он лежит рядом
- `src/worker.js` – вход через GitHub (`/api/auth`, `/api/callback`)

## Ключи для входа

1. GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
   Homepage URL: `https://bibi-azhar-edu.kz`, Authorization callback URL: `https://bibi-azhar-edu.kz/api/callback`.
2. Cloudflare → Workers & Pages → `bibi-ajar` → Settings → Variables and Secrets → два секрета (тип Secret):
   `GITHUB_CLIENT_ID` и `GITHUB_CLIENT_SECRET`.

## Запуск на своём компьютере

`npx wrangler dev` в папке проекта. Просто открыть `index.html` двойным щелчком нельзя: содержимое загружается отдельными файлами.
