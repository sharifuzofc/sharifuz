/**
 * Fail the build if VITE_WEB3FORMS_KEY is missing.
 * CI: inject via workflow `env:` + repository secret.
 * Local: reads `.env` at project root (Vite does this for the bundle; we mirror it here).
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function fromDotEnv() {
  const path = resolve(process.cwd(), ".env");
  if (!existsSync(path)) return "";
  const text = readFileSync(path, "utf8");
  const match = text.match(/^\s*VITE_WEB3FORMS_KEY\s*=\s*(.*)$/m);
  if (!match) return "";
  return match[1].trim().replace(/^["']|["']$/g, "");
}

const raw = (process.env.VITE_WEB3FORMS_KEY ?? fromDotEnv()).trim().replace(
  /^["']|["']$/g,
  ""
);

const isPlaceholder =
  !raw ||
  /your-web3forms|access-key-here|placeholder|x{8}-x{4}|abc-123/i.test(raw);

if (isPlaceholder) {
  console.error(`
✖ VITE_WEB3FORMS_KEY is missing or still a placeholder.

  Local:  put a real key in .env (project root), then rebuild.
  CI:     add repository secret VITE_WEB3FORMS_KEY on the repo that RUNS the build
          (sharifuzofc/portfolio for the dist→Pages deploy workflow), then re-run Actions.

  Workflow step must pass:
    env:
      VITE_WEB3FORMS_KEY: \${{ secrets.VITE_WEB3FORMS_KEY }}
`);
  process.exit(1);
}

console.log(
  `[check-web3forms-key] ok (len=${raw.length}, uuid-like=${/^[0-9a-f-]{36}$/i.test(raw)})`
);
