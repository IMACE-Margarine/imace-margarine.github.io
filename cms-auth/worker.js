/**
 * GitHub sign-in for the CMS: a Cloudflare Worker.
 *
 * Decap's github backend signs an editor in through a popup, and needs a
 * server for one step of it: swapping GitHub's one-time code for a token,
 * which takes the OAuth app's client secret, and a secret cannot live in the
 * browser. Netlify's OAuth service did this while the site was on Netlify;
 * GitHub Pages has no server, so this Worker does it. Setup is in
 * docs/cms.md, "Authentication".
 *
 *   /auth      Decap opens this in the popup. Redirects to GitHub.
 *   /callback  GitHub comes back here with a code. The Worker swaps it for a
 *              token and hands the token to the CMS window that opened it.
 *
 * Settings (Worker → Settings → Variables and secrets):
 *
 *   GITHUB_CLIENT_ID      the OAuth app's client ID
 *   GITHUB_CLIENT_SECRET  its client secret, as a secret
 *   ALLOWED_ORIGINS       where the CMS runs, comma-separated:
 *                         https://www.margarines.org
 *
 * ALLOWED_ORIGINS is what stops another website from taking an editor's
 * token. Once an editor has authorised the app, GitHub skips its consent
 * screen, so any page that opened this popup would receive a token unless
 * the token only goes to the site's own pages.
 */

const SCOPES = new Set(['public_repo', 'repo']);
const COOKIE = 'cms_auth_state';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/auth') return start(url, env);
    if (url.pathname === '/callback') return finish(request, url, env);
    return new Response('Not found', { status: 404 });
  },
};

/** Sends the popup to GitHub, with a one-time state kept in a cookie. */
const start = (url, env) => {
  const scope = SCOPES.has(url.searchParams.get('scope')) ? url.searchParams.get('scope') : 'public_repo';
  const state = crypto.randomUUID();
  const github = new URL('https://github.com/login/oauth/authorize');
  github.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${url.origin}/callback`,
    scope,
    state,
  });
  return new Response(null, {
    status: 302,
    headers: {
      location: github.href,
      'set-cookie': `${COOKIE}=${state}; Path=/callback; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
    },
  });
};

/** Checks the state, swaps the code for a token and answers the CMS. */
const finish = async (request, url, env) => {
  const state = request.headers.get('cookie')?.match(new RegExp(`${COOKIE}=([^;]+)`))?.[1];
  if (!state || state !== url.searchParams.get('state')) {
    return reply(env, 'error', { message: 'The sign-in expired or did not start here. Close this window and try again.' });
  }

  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code: url.searchParams.get('code'),
      redirect_uri: `${url.origin}/callback`,
    }),
  });
  const { access_token: token, error_description: problem } = await response.json();
  return token
    ? reply(env, 'success', { token, provider: 'github' })
    : reply(env, 'error', { message: problem ?? 'GitHub did not return a token.' });
};

/**
 * The popup's last page: Decap's handshake. It announces itself to the window
 * that opened it, waits for that window to answer, and posts the result to it
 * only if the answer comes from an allowed origin.
 */
const reply = (env, status, content) => {
  const origins = (env.ALLOWED_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean);
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  /* JSON.stringify makes them JavaScript string literals; `<` is escaped so
     nothing in them can close the script element. */
  const js = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
  const html = `<!doctype html>
<meta charset="utf-8">
<title>Signing in</title>
<script>
  const origins = ${js(origins)};
  window.addEventListener('message', (event) => {
    if (!origins.includes(event.origin)) return;
    window.opener.postMessage(${js(message)}, event.origin);
  });
  window.opener.postMessage('authorizing:github', '*');
</script>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      /* The state is used once. */
      'set-cookie': `${COOKIE}=; Path=/callback; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
    },
  });
};
