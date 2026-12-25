import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const ROOT = process.cwd();
const PORT = Number(process.env.SECURITY_TEST_PORT || "3100");
const HOST = "127.0.0.1";
const EXTERNAL_BASE_URL = process.env.BASE_URL?.replace(/\/$/, "") || "";
const BASE_URL = EXTERNAL_BASE_URL || `http://${HOST}:${PORT}`;

let passed = 0;
let failed = 0;

function record(ok, label, detail = "") {
  if (ok) {
    passed++;
    console.log(`[PASS] ${label}${detail ? ` — ${detail}` : ""}`);
  } else {
    failed++;
    console.error(`[FAIL] ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/status`);
      if (res.status === 200) return true;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

function stopChild(child) {
  if (!child || child.exitCode !== null) return;
  try {
    child.kill("SIGTERM");
  } catch {
    // ignore
  }
  if (process.platform === "win32" && child.pid) {
    try {
      spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], {
        stdio: "ignore",
      });
    } catch {
      // ignore
    }
  }
}

async function runHttpChecks() {
  console.log(`\nRunning HTTP defensive security checks against ${BASE_URL}\n`);

  // 1. Auth protection on APIs (401)
  const authGetRoutes = [
    "/api/tmdb/search?q=severance",
    "/api/tmdb/trending",
    "/api/tmdb/discover?type=tv",
    "/api/tmdb/tv/1396",
    "/api/tmdb/movie/550",
    "/api/tmdb/person/1",
  ];
  for (const route of authGetRoutes) {
    const res = await fetch(`${BASE_URL}${route}`);
    record(res.status === 401, `Auth GET ${route}`, `status=${res.status}`);
  }

  const sameOriginHeaders = {
    Origin: BASE_URL,
    "Content-Type": "application/json",
  };
  const delAccRes = await fetch(`${BASE_URL}/api/account/delete`, {
    method: "DELETE",
    headers: sameOriginHeaders,
  });
  record(delAccRes.status === 401, "Auth DELETE /api/account/delete", `status=${delAccRes.status}`);

  const pushPostRes = await fetch(`${BASE_URL}/api/push/subscribe`, {
    method: "POST",
    headers: sameOriginHeaders,
    body: JSON.stringify({}),
  });
  record(pushPostRes.status === 401, "Auth POST /api/push/subscribe", `status=${pushPostRes.status}`);

  const pushDelRes = await fetch(`${BASE_URL}/api/push/subscribe`, {
    method: "DELETE",
    headers: sameOriginHeaders,
    body: JSON.stringify({}),
  });
  record(pushDelRes.status === 401, "Auth DELETE /api/push/subscribe", `status=${pushDelRes.status}`);

  // 2. Cron fail-closed (401)
  const cronNoAuth = await fetch(`${BASE_URL}/api/cron/releases`);
  record(cronNoAuth.status === 401, "Cron without Authorization", `status=${cronNoAuth.status}`);

  const cronBadAuth = await fetch(`${BASE_URL}/api/cron/releases`, {
    headers: { Authorization: "Bearer invalid-token" },
  });
  record(cronBadAuth.status === 401, "Cron with invalid Bearer token", `status=${cronBadAuth.status}`);

  // 3. CSRF Origin / Sec-Fetch-Site blocking (403)
  const csrfDelAcc = await fetch(`${BASE_URL}/api/account/delete`, {
    method: "DELETE",
    headers: { Origin: "https://evil.example" },
  });
  record(csrfDelAcc.status === 403, "CSRF DELETE /api/account/delete (evil Origin)", `status=${csrfDelAcc.status}`);

  const csrfPushPost = await fetch(`${BASE_URL}/api/push/subscribe`, {
    method: "POST",
    headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  record(csrfPushPost.status === 403, "CSRF POST /api/push/subscribe (evil Origin)", `status=${csrfPushPost.status}`);

  const csrfPushDel = await fetch(`${BASE_URL}/api/push/subscribe`, {
    method: "DELETE",
    headers: { "Sec-Fetch-Site": "cross-site", "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  record(csrfPushDel.status === 403, "CSRF DELETE /api/push/subscribe (cross-site)", `status=${csrfPushDel.status}`);

  // 4. Protected pages redirect to /login
  const protectedPages = [
    "/series",
    "/filmes",
    "/calendario",
    "/amigos",
    "/listas",
    "/explorar",
    "/perfil",
  ];
  for (const page of protectedPages) {
    const res = await fetch(`${BASE_URL}${page}`, { redirect: "manual" });
    const loc = res.headers.get("location") || "";
    const ok = (res.status === 307 || res.status === 302) && loc.includes("/login");
    record(ok, `Protected page redirect ${page}`, `status=${res.status}, location=${loc}`);
  }

  // 5. Open redirect defense on /auth/callback
  const cbRes = await fetch(`${BASE_URL}/auth/callback?next=//evil.example`, {
    redirect: "manual",
  });
  const cbLoc = cbRes.headers.get("location") || "";
  record(
    (cbRes.status === 307 || cbRes.status === 302) &&
      cbLoc.includes("/login?error=auth_callback_failed") &&
      !cbLoc.includes("evil.example"),
    "Open redirect blocked on /auth/callback",
    `status=${cbRes.status}, location=${cbLoc}`
  );

  // 6. HTTP Security Headers on /login
  const loginRes = await fetch(`${BASE_URL}/login`);
  record(loginRes.status === 200, "GET /login accessible", `status=${loginRes.status}`);

  const hsts = loginRes.headers.get("strict-transport-security") || "";
  record(hsts.includes("max-age=63072000"), "Header Strict-Transport-Security", hsts || "missing");

  const csp = loginRes.headers.get("content-security-policy") || "";
  record(
    csp.includes("default-src 'self'") &&
      csp.includes("frame-ancestors 'none'") &&
      csp.includes("object-src 'none'"),
    "Header Content-Security-Policy",
    csp ? "present" : "missing"
  );

  const xfo = loginRes.headers.get("x-frame-options") || "";
  record(xfo === "DENY", "Header X-Frame-Options", xfo || "missing");

  const xcto = loginRes.headers.get("x-content-type-options") || "";
  record(xcto === "nosniff", "Header X-Content-Type-Options", xcto || "missing");

  const refPol = loginRes.headers.get("referrer-policy") || "";
  record(refPol === "strict-origin-when-cross-origin", "Header Referrer-Policy", refPol || "missing");

  const permPol = loginRes.headers.get("permissions-policy") || "";
  record(permPol.includes("camera=()"), "Header Permissions-Policy", permPol || "missing");

  // 7. Google Play public endpoints (200 OK)
  for (const pubRoute of ["/privacidade", "/termos", "/excluir-conta"]) {
    const res = await fetch(`${BASE_URL}${pubRoute}`);
    record(res.status === 200, `Public legal route ${pubRoute}`, `status=${res.status}`);
  }

  const assetRes = await fetch(`${BASE_URL}/.well-known/assetlinks.json`);
  let assetOk = assetRes.status === 200;
  let assetDetail = `status=${assetRes.status}`;
  if (assetOk) {
    try {
      const json = await assetRes.json();
      assetOk =
        Array.isArray(json) &&
        json.length > 0 &&
        Array.isArray(json[0]?.relation) &&
        json[0].relation.includes("delegate_permission/common.handle_all_urls") &&
        json[0]?.target?.namespace === "android_app";
      assetDetail = `package=${json?.[0]?.target?.package_name || "unknown"}`;
    } catch {
      assetOk = false;
      assetDetail = "invalid JSON";
    }
  }
  record(assetOk, "Public TWA /.well-known/assetlinks.json", assetDetail);
}

function runStaticAndUnitChecks() {
  console.log("\nRunning unit & static security invariant checks\n");

  // Callback open redirect guard
  const callbackSrc = fs.readFileSync(
    path.join(ROOT, "src/app/auth/callback/route.ts"),
    "utf8"
  );
  record(
    callbackSrc.includes('!next.startsWith("//")') &&
      callbackSrc.includes('!next.startsWith("/\\\\")'),
    "Source check: /auth/callback blocks // and /\\ redirects"
  );

  // PostgREST sanitization + UUID/hex validation in useSocial.ts
  const socialSrc = fs.readFileSync(
    path.join(ROOT, "src/lib/queries/useSocial.ts"),
    "utf8"
  );
  record(
    socialSrc.includes(".replace(/[,().%*\\\\]/g, \"\")"),
    "Source check: useSearchProfiles sanitizes PostgREST syntax chars"
  );
  record(
    socialSrc.includes("^#[0-9A-Fa-f]{6}$"),
    "Source check: useUpdateProfile validates hex avatar_color"
  );
  record(
    socialSrc.includes("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"),
    "Source check: useBlockUser validates UUID before .or()"
  );

  // Allowlists in discover route
  const discoverSrc = fs.readFileSync(
    path.join(ROOT, "src/app/api/tmdb/discover/route.ts"),
    "utf8"
  );
  record(
    discoverSrc.includes("ALLOWED_ORIGINS") &&
      discoverSrc.includes("ALLOWED_SORTS") &&
      discoverSrc.includes("/^\\d{1,5}$/") &&
      discoverSrc.includes("/^\\d{1,6}$/"),
    "Source check: /api/tmdb/discover enforces strict allowlists"
  );

  // Rate limiter behavioral test
  const rateLimitPath = path.join(ROOT, "src/lib/rateLimit.ts");
  const testCode = `
    import { checkRateLimit } from ${JSON.stringify(new URL(`file:///${rateLimitPath.replace(/\\/g, "/")}`).href)};
    const r1 = checkRateLimit("test:unit", 3, 60000);
    const r2 = checkRateLimit("test:unit", 3, 60000);
    const r3 = checkRateLimit("test:unit", 3, 60000);
    const r4 = checkRateLimit("test:unit", 3, 60000);
    const ok = r1.allowed && r2.allowed && r3.allowed && !r4.allowed && r4.retryAfterSeconds >= 1;
    if (!ok) {
      console.error(JSON.stringify({ r1, r2, r3, r4 }));
      process.exit(1);
    }
    console.log("RATE_LIMIT_OK");
  `;
  const rlRun = spawnSync(
    process.execPath,
    ["--experimental-strip-types", "--input-type=module", "-e", testCode],
    { encoding: "utf8" }
  );
  record(
    rlRun.status === 0 && (rlRun.stdout || "").includes("RATE_LIMIT_OK"),
    "Unit test: checkRateLimit allows 3 and blocks 4th request",
    rlRun.status !== 0 ? (rlRun.stderr || "").trim().slice(0, 120) : "retryAfter>=1s"
  );
}

async function main() {
  let child = null;
  try {
    if (!EXTERNAL_BASE_URL) {
      const nextBin = path.join(ROOT, "node_modules/next/dist/bin/next");
      if (!fs.existsSync(path.join(ROOT, ".next"))) {
        throw new Error("Build .next não encontrado. Execute `npm run build` antes.");
      }
      child = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", HOST], {
        cwd: ROOT,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const ready = await waitForServer(BASE_URL, 25000);
      if (!ready) {
        throw new Error(`Servidor local não respondeu em ${BASE_URL} dentro de 25s.`);
      }
    }

    await runHttpChecks();
    runStaticAndUnitChecks();
  } finally {
    stopChild(child);
  }

  console.log(`\nSecurity check summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[ERROR]", err instanceof Error ? err.message : err);
  process.exit(1);
});
