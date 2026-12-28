var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// index.js
var ALLOW = ["https://zoohc.github.io", "http://localhost:5199"];
var sha = /* @__PURE__ */ __name(async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join(""), "sha");
async function login(req, env, say) {
  try {
    const { id, key, human } = await req.json().catch(() => ({}));
    if (typeof id !== "string" || typeof key !== "string" || key.length !== 32) return say({ error: "pass" }, 401);
    if (!env.TURNSTILE) return say({ error: "setup" }, 503);
    if (typeof human !== "string" || !human || human.length > 2048) return say({ error: "human" }, 403);
    const v = await (await fetch(env.VERIFY || "https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret: env.TURNSTILE, response: human, remoteip: req.headers.get("CF-Connecting-IP") || void 0 }) })).json();
    if (!v.success || !ALLOW.some((a) => new URL(a).hostname === v.hostname)) return say({ error: "human" }, 403);
    if (env.CLAIM && /^[^\s]{1,40}$/.test(id)) await env.DB.prepare("INSERT INTO who (id, hash) SELECT ?1, ?2 WHERE NOT EXISTS (SELECT 1 FROM who)").bind(id, await sha(key)).run();
    if (!await env.DB.prepare("SELECT 1 FROM who WHERE id = ?1 AND hash = ?2").bind(id, await sha(key)).first()) return say({ error: "pass" }, 401);
    const A = "ABCDEFGHIJKLMNOPQRSTUVWXYabcdefghijklmnopqrstuvwxyz0123456789", b = [];
    while (b.length < 32) for (const x of crypto.getRandomValues(new Uint8Array(48))) if (x < 244 && b.length < 32) b.push(A[x % 61]);
    const mine = b.join("");
    await env.DB.prepare("INSERT INTO door (hash, name) VALUES (?1, ?2)").bind(await sha(mine), "device " + (/* @__PURE__ */ new Date()).toISOString().slice(0, 16)).run();
    return say({ key: mine });
  } catch (e) {
    console.error(e);
    return say({ error: "server" }, 500);
  }
}
__name(login, "login");
var index_default = {
  async fetch(req, env) {
    const from = req.headers.get("Origin"), cors = { "Access-Control-Allow-Origin": ALLOW.includes(from) ? from : ALLOW[0], "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400", "Vary": "Origin", "Cache-Control": "no-store" };
    const say = /* @__PURE__ */ __name((body, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } }), "say");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method === "GET") return say({ site: env.SITE || null, open: !!env.CLAIM && !await env.DB.prepare("SELECT 1 FROM who LIMIT 1").first() });
    if (req.method !== "POST") return say({ error: "method" }, 405);
    if (new URL(req.url).pathname === "/login") return login(req, env, say);
    const key = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    if (key.length < 20) return say({ error: "key" }, 401);
    const hash = await sha(key);
    try {
      if (!await env.DB.prepare("SELECT 1 FROM door WHERE hash = ?1").bind(hash).first()) return say({ error: "key" }, 401);
      const since = Math.max(0, parseInt(new URL(req.url).searchParams.get("since") || "0", 10) || 0), text = await req.text();
      if (text.length > 15e5) return say({ error: "size" }, 413);
      if (text.length > 2) await env.DB.prepare(`INSERT INTO rec (id, body, mod, gone, seq)
        SELECT value->>'id', value->>'body', value->>'mod', coalesce(value->>'gone', 0), (SELECT coalesce(max(seq), 0) + 1 FROM rec) FROM json_each(?1) WHERE true
        ON CONFLICT (id) DO UPDATE SET body = excluded.body, mod = excluded.mod, gone = excluded.gone, seq = excluded.seq WHERE excluded.mod > rec.mod`).bind(text).run();
      const after = new URL(req.url).searchParams.get("after"), { results } = await env.DB.prepare("SELECT id, body, mod, gone, seq FROM rec WHERE seq > ?1 OR (seq = ?1 AND ?2 IS NOT NULL AND id > ?2) ORDER BY seq, id LIMIT 400").bind(since, after).all(), end = results[results.length - 1];
      return say({ rows: results, seq: end ? end.seq : since, more: results.length === 400 ? end.id : null });
    } catch (e) {
      console.error(e);
      return say({ error: "server" }, 500);
    }
  }
};

// ../../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-bk8WzC/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = index_default;

// ../../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-bk8WzC/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
