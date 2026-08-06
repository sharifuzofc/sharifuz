/**
 * Contact form state machine + validation + Web3Forms submit.
 * Vanilla module (this site is Vite MPA, not React) - same role as a useContactForm hook.
 *
 * Web3Forms autoresponder (visitor confirmation email):
 * enable under https://web3forms.com/ → your form → Autoresponse.
 * Free tier supports a simple confirmation template; no extra payload required.
 *
 * @typedef {'idle' | 'submitting' | 'success' | 'error'} ContactFormState
 * @typedef {{ name?: string, email?: string, message?: string, projectTypes?: string, rateLimit?: string }} ContactFieldErrors
 * @typedef {{
 *   state: ContactFormState,
 *   values: { name: string, email: string, message: string, projectTypes: string[], botcheck: string },
 *   errors: ContactFieldErrors,
 *   submittedName: string,
 *   submittedEmail: string,
 *   statusMessage: string,
 * }} ContactFormSnapshot
 */

export const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
export const PROJECT_TYPES = /** @type {const} */ ([
  "Web",
  "SQA",
  "Design",
  "Video",
  "Mixed",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_SUBMIT_MS = 3000;
const RATE_LIMIT_MS = 60_000;
const FETCH_TIMEOUT_MS = 15_000;
const RATE_KEY = "contactFormLastSuccessAt";
const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 5000;
const IS_DEV = Boolean(import.meta.env?.DEV);
/** Anti-bot traps: on in production, off in Vite DEV for rapid manual testing */
const SPAM_GUARDS = !IS_DEV;

/**
 * Sanitise env key - strip whitespace and accidental wrapping quotes.
 * @param {unknown} raw
 */
function resolveAccessKey(raw) {
  const key = String(raw ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
  if (!key) return "";
  // Treat .env.example placeholder as missing so we fail fast (not a silent 400)
  if (/your-web3forms|access-key-here|placeholder|abc-123/i.test(key)) return "";
  return key;
}

const ACCESS_KEY = resolveAccessKey(import.meta.env?.VITE_WEB3FORMS_KEY);

if (IS_DEV) {
  const raw = import.meta.env?.VITE_WEB3FORMS_KEY;
  console.info(
    "[w3f] key status:",
    raw == null
      ? "undefined"
      : raw === ""
        ? "empty string"
        : ACCESS_KEY
          ? `ok (len=${ACCESS_KEY.length}, uuid-like=${/^[0-9a-f-]{36}$/i.test(ACCESS_KEY)})`
          : "placeholder or invalid - replace .env value and restart Vite"
  );
}

/**
 * Keep only known types, preserve PROJECT_TYPES order, dedupe.
 * @param {unknown} raw
 * @returns {string[]}
 */
export function normaliseProjectTypes(raw) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(/[,|]/).map((s) => s.trim()).filter(Boolean)
      : [];
  const set = new Set(
    list.filter((t) =>
      PROJECT_TYPES.includes(/** @type {typeof PROJECT_TYPES[number]} */ (t))
    )
  );
  return PROJECT_TYPES.filter((t) => set.has(t));
}

/**
 * @param {string} value
 * @param {number} maxLen
 */
function sanitise(value, maxLen) {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * @param {Record<string, unknown>} fields
 */
function buildPayload(fields) {
  /** @type {Record<string, string>} */
  const body = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v == null) continue;
    const s = String(v).trim();
    if (!s) continue;
    body[k] = s;
  }
  return body;
}

/**
 * Project type is optional — empty selection is valid.
 * @param {string} name
 * @param {string} email
 * @param {string} message
 * @param {string[]} [_projectTypes]
 * @returns {ContactFieldErrors}
 */
export function validateContactFields(name, email, message, _projectTypes = []) {
  /** @type {ContactFieldErrors} */
  const errors = {};
  const n = sanitise(name, MAX_NAME);
  const e = sanitise(email, MAX_EMAIL);
  const m = sanitise(message, MAX_MESSAGE);

  if (!n) errors.name = "Please enter your name.";
  else if (n.length < 2) errors.name = "Name needs at least 2 characters.";

  if (!e) errors.email = "Please enter your email.";
  else if (!EMAIL_RE.test(e)) errors.email = "Enter a valid email address.";

  if (!m) errors.message = "Tell me a bit about what you’re building.";
  else if (m.length < 10) errors.message = "A little more detail helps - 10+ characters.";

  return errors;
}

/**
 * @param {{ accessKey?: string, onChange?: (snap: ContactFormSnapshot) => void }} [options]
 */
export function createContactFormController(options = {}) {
  const accessKey = resolveAccessKey(options.accessKey ?? ACCESS_KEY);
  const mountedAt = Date.now();
  /** Sync in-flight guard - state updates alone cannot block a second click */
  let inFlight = false;

  /** @type {ContactFormSnapshot} */
  let snap = {
    state: "idle",
    values: {
      name: "",
      email: "",
      message: "",
      projectTypes: [],
      botcheck: "",
    },
    errors: {},
    submittedName: "",
    submittedEmail: "",
    statusMessage: "",
  };

  function emit() {
    options.onChange?.(getSnapshot());
  }

  function getSnapshot() {
    return {
      state: snap.state,
      values: {
        ...snap.values,
        projectTypes: [...snap.values.projectTypes],
      },
      errors: { ...snap.errors },
      submittedName: snap.submittedName,
      submittedEmail: snap.submittedEmail,
      statusMessage: snap.statusMessage,
    };
  }

  /**
   * @param {Partial<ContactFormSnapshot['values']>} patch
   */
  function setValues(patch) {
    const next = { ...snap.values, ...patch };
    if (patch.projectTypes !== undefined) {
      next.projectTypes = normaliseProjectTypes(patch.projectTypes);
    }
    snap.values = next;
  }

  /**
   * Toggle a project type in/out of the multi-select list.
   * @param {string} type
   */
  function toggleProjectType(type) {
    const label = PROJECT_TYPES.includes(/** @type {any} */ (type)) ? type : "";
    if (!label) return;
    const prev = snap.values.projectTypes;
    const next = prev.includes(label)
      ? prev.filter((t) => t !== label)
      : [...prev, label];
    snap.values = {
      ...snap.values,
      projectTypes: normaliseProjectTypes(next),
    };
    emit();
  }

  /**
   * @param {'name' | 'email' | 'message' | 'projectTypes'} field
   */
  function validateField(field) {
    const all = validateContactFields(
      snap.values.name,
      snap.values.email,
      snap.values.message,
      snap.values.projectTypes
    );
    if (all[field]) {
      snap.errors = { ...snap.errors, [field]: all[field] };
    } else {
      const next = { ...snap.errors };
      delete next[field];
      snap.errors = next;
    }
    emit();
    return !snap.errors[field];
  }

  function validateAll() {
    snap.errors = validateContactFields(
      snap.values.name,
      snap.values.email,
      snap.values.message,
      snap.values.projectTypes
    );
    emit();
    return Object.keys(snap.errors).length === 0;
  }

  function rateLimited() {
    if (!SPAM_GUARDS) return 0;
    try {
      const last = Number(sessionStorage.getItem(RATE_KEY) || 0);
      if (!last) return 0;
      const left = RATE_LIMIT_MS - (Date.now() - last);
      return left > 0 ? left : 0;
    } catch {
      return 0;
    }
  }

  function markRateLimit() {
    if (!SPAM_GUARDS) return;
    try {
      sessionStorage.setItem(RATE_KEY, String(Date.now()));
    } catch {
      /* private mode */
    }
  }

  function fakeSuccess() {
    snap.state = "success";
    snap.submittedName = sanitise(snap.values.name, MAX_NAME) || "there";
    snap.submittedEmail = sanitise(snap.values.email, MAX_EMAIL);
    snap.statusMessage = "Sent - I’ll reply within 24h";
    snap.errors = {};
    emit();
  }

  function reset() {
    snap = {
      state: "idle",
      values: {
        name: "",
        email: "",
        message: "",
        projectTypes: [],
        botcheck: "",
      },
      errors: {},
      submittedName: "",
      submittedEmail: "",
      statusMessage: "",
    };
    emit();
  }

  function clearErrorBanner() {
    if (snap.state === "error") {
      snap.state = "idle";
      snap.statusMessage = "";
      const next = { ...snap.errors };
      delete next.rateLimit;
      snap.errors = next;
      emit();
    }
  }

  /**
   * @param {number} status
   * @param {{ message?: string } | null} data
   */
  function rejectMessage(status, data) {
    if (IS_DEV) {
      return `Web3Forms error (${status}): ${data?.message ?? "unknown"}`;
    }
    return "Couldn't send - please try again, or email me directly at sharifuzofc@gmail.com";
  }

  /**
   * @returns {Promise<{ ok: boolean, firstInvalid?: keyof ContactFieldErrors }>}
   */
  async function submit() {
    if (inFlight || snap.state === "submitting") {
      return { ok: false };
    }
    inFlight = true;

    try {
      // Honeypot - client-side only; never send botcheck to the API
      if (sanitise(snap.values.botcheck, 200)) {
        fakeSuccess();
        return { ok: true };
      }

      if (SPAM_GUARDS && Date.now() - mountedAt < MIN_SUBMIT_MS) {
        fakeSuccess();
        return { ok: true };
      }

      const wait = rateLimited();
      if (wait > 0) {
        const secs = Math.ceil(wait / 1000);
        snap.state = "error";
        snap.statusMessage = `Please wait ${secs}s before sending another message.`;
        snap.errors = { ...snap.errors, rateLimit: snap.statusMessage };
        emit();
        return { ok: false };
      }

      if (!validateAll()) {
        const order = /** @type {const} */ (["name", "email", "message"]);
        const firstInvalid = order.find((k) => snap.errors[k]);
        return { ok: false, firstInvalid };
      }

      if (!accessKey) {
        console.error(
          "[w3f] VITE_WEB3FORMS_KEY is missing or still a placeholder. Check .env at project root and restart Vite."
        );
        snap.state = "error";
        snap.statusMessage = IS_DEV
          ? "Form is not configured - set VITE_WEB3FORMS_KEY in .env (real Web3Forms key) and restart Vite."
          : "Form is not configured. Please email me directly at sharifuzofc@gmail.com";
        emit();
        return { ok: false };
      }

      const name = sanitise(snap.values.name, MAX_NAME);
      const email = sanitise(snap.values.email, MAX_EMAIL);
      const message = sanitise(snap.values.message, MAX_MESSAGE);
      const projectTypes = normaliseProjectTypes(snap.values.projectTypes);
      const projectTypeStr = projectTypes.join(", ");

      const payload = buildPayload({
        access_key: accessKey,
        name,
        email,
        message,
        project_type: projectTypeStr,
        subject: projectTypeStr
          ? `New project inquiry - ${name} (${projectTypeStr})`
          : `New project inquiry - ${name}`,
        from_name: "sharifuz.dev portfolio",
      });

      if (!payload.access_key || !payload.name || !payload.email || !payload.message || !payload.subject) {
        snap.state = "error";
        snap.statusMessage = rejectMessage(0, { message: "missing required fields" });
        emit();
        return { ok: false };
      }

      snap.state = "submitting";
      snap.statusMessage = "Sending…";
      snap.errors = {};
      emit();

      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), FETCH_TIMEOUT_MS);

      try {
        const res = await fetch(WEB3FORMS_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          signal: abort.signal,
          body: JSON.stringify(payload),
        });

        const data = /** @type {{ success?: boolean, message?: string }} */ (
          await res.json().catch(() => ({}))
        );

        if (!res.ok || !data?.success) {
          console.error("[w3f] rejected:", res.status, data);
          snap.state = "error";
          snap.statusMessage = rejectMessage(res.status, data);
          emit();
          return { ok: false };
        }

        markRateLimit();
        snap.state = "success";
        snap.submittedName = name;
        snap.submittedEmail = email;
        snap.statusMessage = "Sent - I’ll reply within 24h";
        emit();
        return { ok: true };
      } catch (err) {
        const aborted = err instanceof DOMException && err.name === "AbortError";
        console.error("[w3f] network:", aborted ? "timeout" : "failed");
        snap.state = "error";
        snap.statusMessage = IS_DEV
          ? `Web3Forms error: ${aborted ? "request timed out (15s)" : "network failure"}`
          : "Couldn't send - please try again, or email me directly at sharifuzofc@gmail.com";
        emit();
        return { ok: false };
      } finally {
        clearTimeout(timer);
      }
    } finally {
      inFlight = false;
    }
  }

  return {
    getSnapshot,
    setValues,
    toggleProjectType,
    validateField,
    validateAll,
    submit,
    reset,
    clearErrorBanner,
    PROJECT_TYPES,
  };
}
