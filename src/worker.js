// Вход в админку (/admin) через GitHub.
// Обычные страницы и картинки Cloudflare отдаёт сам, сюда попадают только запросы без готового файла.
// Нужны два секрета в настройках Worker: GITHUB_CLIENT_ID и GITHUB_CLIENT_SECRET.
const COOKIE = "__Host-cms_state";

const page = (body, status = 200, headers = {}) =>
  new Response(`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Вход</title><body style="font:18px/1.5 system-ui;margin:40px">${body}</body></html>`, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", ...headers },
  });

// Передаёт результат окну админки. Токен уходит только на свой же адрес сайта.
const finish = (origin, status, content) => {
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const js = JSON.stringify({ origin, message }).replace(/</g, "\\u003c");
  return page(
    `<p>${status === "success" ? "Готово, окно сейчас закроется." : "Войти не получилось. Закройте окно и попробуйте ещё раз."}</p>
<script>{const d=${js};
addEventListener("message",e=>{if(e.origin===d.origin&&e.source===opener&&e.data==="authorizing:github")opener.postMessage(d.message,d.origin)});
opener?.postMessage("authorizing:github",d.origin)}</script>`,
    200,
    { "set-cookie": `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0` },
  );
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { GITHUB_CLIENT_ID: id, GITHUB_CLIENT_SECRET: secret } = env;

    if (url.pathname === "/api/auth") {
      if (!id || !secret) return page("<p>Вход ещё не настроен: в Cloudflare не добавлены ключи GITHUB_CLIENT_ID и GITHUB_CLIENT_SECRET.</p>", 503);
      const state = crypto.randomUUID();
      const to = new URL("https://github.com/login/oauth/authorize");
      to.search = new URLSearchParams({ client_id: id, redirect_uri: `${url.origin}/api/callback`, scope: "public_repo", state });
      return new Response(null, {
        status: 302,
        headers: { location: to.href, "cache-control": "no-store", "set-cookie": `${COOKIE}=${state}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600` },
      });
    }

    if (url.pathname === "/api/callback") {
      const cookie = (request.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
      const code = url.searchParams.get("code");
      if (!cookie || cookie !== url.searchParams.get("state")) return finish(url.origin, "error", { provider: "github", error: "Устаревший запрос на вход, попробуйте ещё раз" });
      if (!code || !id || !secret) return finish(url.origin, "error", { provider: "github", error: "GitHub не подтвердил вход" });
      try {
        const res = await fetch("https://github.com/login/oauth/access_token", {
          method: "POST",
          headers: { accept: "application/json", "content-type": "application/json", "user-agent": "bibi-azhar-admin" },
          body: JSON.stringify({ client_id: id, client_secret: secret, code, redirect_uri: `${url.origin}/api/callback` }),
        });
        const data = await res.json();
        if (!data.access_token) return finish(url.origin, "error", { provider: "github", error: data.error_description || "GitHub не выдал доступ" });
        return finish(url.origin, "success", { provider: "github", token: data.access_token });
      } catch {
        return finish(url.origin, "error", { provider: "github", error: "Нет связи с GitHub" });
      }
    }

    return new Response("Not found", { status: 404 });
  },
};
