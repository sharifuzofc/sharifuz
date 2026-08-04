/**
 * Presentational contact form binder — keeps markup in index.html
 * and wires it to createContactFormController (useContactForm equivalent).
 */

import {
  createContactFormController,
  PROJECT_TYPES,
} from "./useContactForm.js";

const REDUCE_MOTION = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** @type {AbortController | null} */
let mountAbort = null;

/**
 * @param {HTMLFormElement} form
 * @param {AbortSignal} signal
 */
export function mountContactForm(form, signal) {
  const fieldsRoot = form.querySelector("[data-contact-fields]");
  const successRoot = form.querySelector("[data-contact-success]");
  const statusLive = form.querySelector("[data-contact-status]");
  const errorBanner = form.querySelector("[data-contact-error]");
  const submitBtn = form.querySelector('[data-contact-submit], button[type="submit"]');
  const submitLabel = form.querySelector("[data-contact-submit-label]");
  const rateHint = form.querySelector("[data-contact-rate-hint]");

  const nameEl = /** @type {HTMLInputElement | null} */ (form.querySelector("#contact-name"));
  const emailEl = /** @type {HTMLInputElement | null} */ (form.querySelector("#contact-email"));
  const messageEl = /** @type {HTMLTextAreaElement | null} */ (
    form.querySelector("#contact-message")
  );
  const botEl = /** @type {HTMLInputElement | null} */ (form.querySelector("#contact-botcheck"));
  const typeInput = /** @type {HTMLInputElement | null} */ (form.querySelector("#contact-type"));
  const typeRow = form.querySelector('[role="radiogroup"]');
  const pills = /** @type {HTMLButtonElement[]} */ ([
    ...form.querySelectorAll(".contact-type-pill"),
  ]);

  const nameErr = form.querySelector("#contact-name-error");
  const emailErr = form.querySelector("#contact-email-error");
  const messageErr = form.querySelector("#contact-message-error");
  const typeErr = form.querySelector("#contact-type-error");

  const successTitle = form.querySelector("[data-success-title]");
  const successBody = form.querySelector("[data-success-body]");
  const sendAnother = form.querySelector("[data-contact-reset]");
  const retryBtn = form.querySelector("[data-contact-retry]");

  const controller = createContactFormController({
    onChange: render,
  });

  const on = /** @type {AddEventListenerOptions} */ ({ signal });

  function autosize() {
    if (!messageEl) return;
    messageEl.style.height = "auto";
    const styles = getComputedStyle(messageEl);
    const line =
      parseFloat(styles.lineHeight) || parseFloat(styles.fontSize) * 1.4 || 22;
    const pad =
      (parseFloat(styles.paddingTop) || 0) + (parseFloat(styles.paddingBottom) || 0);
    const minH = line * 4 + pad;
    const maxH = line * 10 + pad;
    const next = Math.min(Math.max(messageEl.scrollHeight, minH), maxH);
    messageEl.style.height = `${next}px`;
    messageEl.style.overflowY =
      messageEl.scrollHeight > maxH + 1 ? "auto" : "hidden";
  }

  /**
   * @param {HTMLElement | null} el
   * @param {HTMLElement | null} errEl
   * @param {string | undefined} msg
   */
  function setFieldError(el, errEl, msg) {
    if (!errEl) return;
    if (msg) {
      errEl.textContent = msg;
      errEl.hidden = false;
      el?.classList.add("is-invalid");
      el?.setAttribute("aria-invalid", "true");
    } else {
      errEl.textContent = "";
      errEl.hidden = true;
      el?.classList.remove("is-invalid");
      el?.removeAttribute("aria-invalid");
    }
  }

  /**
   * @param {string} type
   * @param {{ focus?: boolean }} [opts]
   */
  function selectType(type, opts = {}) {
    const label = PROJECT_TYPES.includes(/** @type {any} */ (type)) ? type : "Web";
    controller.setValues({ projectType: label });
    if (typeInput) typeInput.value = label;
    pills.forEach((pill) => {
      const onPill = (pill.dataset.type || "") === label;
      pill.setAttribute("aria-checked", onPill ? "true" : "false");
      pill.tabIndex = onPill ? 0 : -1;
      pill.setAttribute("aria-pressed", onPill ? "true" : "false");
      if (onPill && opts.focus) pill.focus({ preventScroll: false });
    });
    controller.validateField("projectType");
  }

  function syncInputsFromDom() {
    controller.setValues({
      name: nameEl?.value || "",
      email: emailEl?.value || "",
      message: messageEl?.value || "",
      botcheck: botEl?.value || "",
      projectType: typeInput?.value || "Web",
    });
  }

  /**
   * @param {import('./useContactForm.js').ContactFormSnapshot} snap
   */
  function render(snap) {
    const busy = snap.state === "submitting";
    const success = snap.state === "success";
    const error = snap.state === "error";

    if (fieldsRoot) {
      fieldsRoot.hidden = success;
      fieldsRoot.setAttribute("aria-hidden", success ? "true" : "false");
      if (!REDUCE_MOTION()) fieldsRoot.classList.toggle("is-exit", success);
    }
    if (successRoot) {
      successRoot.hidden = !success;
      successRoot.setAttribute("aria-hidden", success ? "false" : "true");
      if (!REDUCE_MOTION()) successRoot.classList.toggle("is-enter", success);
    }

    const disableFields = busy || success;
    [nameEl, emailEl, messageEl, ...pills, submitBtn].forEach((el) => {
      if (!el) return;
      if ("disabled" in el) el.disabled = disableFields;
    });

    if (snap.state === "idle" || snap.state === "success") {
      const idleEmpty =
        snap.state === "idle" &&
        !snap.values.name &&
        !snap.values.email &&
        !snap.values.message;
      if (idleEmpty || snap.state === "success") {
        if (nameEl) nameEl.value = snap.values.name;
        if (emailEl) emailEl.value = snap.values.email;
        if (messageEl) {
          messageEl.value = snap.values.message;
          autosize();
        }
      }
    }

    pills.forEach((pill) => {
      const onPill = (pill.dataset.type || "") === snap.values.projectType;
      pill.setAttribute("aria-checked", onPill ? "true" : "false");
      pill.setAttribute("aria-pressed", onPill ? "true" : "false");
      if (!pills.includes(/** @type {HTMLButtonElement} */ (document.activeElement))) {
        pill.tabIndex = onPill ? 0 : -1;
      }
    });
    if (typeInput) typeInput.value = snap.values.projectType;

    setFieldError(nameEl, nameErr, snap.errors.name);
    setFieldError(emailEl, emailErr, snap.errors.email);
    setFieldError(messageEl, messageErr, snap.errors.message);
    setFieldError(typeRow, typeErr, snap.errors.projectType);

    if (submitBtn) {
      submitBtn.setAttribute("aria-busy", busy ? "true" : "false");
      submitBtn.classList.toggle("is-sending", busy);
    }
    if (submitLabel) {
      while (submitLabel.firstChild) submitLabel.removeChild(submitLabel.firstChild);
      if (busy) {
        const spin = document.createElement("span");
        spin.className = "contact-spinner";
        spin.setAttribute("aria-hidden", "true");
        submitLabel.appendChild(spin);
        submitLabel.appendChild(document.createTextNode(" Sending…"));
      } else {
        submitLabel.appendChild(document.createTextNode("Send it "));
        const arrow = document.createElement("span");
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        submitLabel.appendChild(arrow);
      }
    }

    if (errorBanner) {
      errorBanner.hidden = !error;
      while (errorBanner.firstChild) errorBanner.removeChild(errorBanner.firstChild);
      if (error) {
        const msg = snap.statusMessage || "";
        const isFriendlySendFail = msg.startsWith("Couldn't send");
        if (!import.meta.env.DEV && isFriendlySendFail) {
          errorBanner.appendChild(
            document.createTextNode(
              "Couldn't send — please try again, or email me directly at "
            )
          );
          const mail = document.createElement("a");
          mail.className = "contact-error-mail";
          mail.href = "mailto:sharifuzofc@gmail.com";
          mail.textContent = "sharifuzofc@gmail.com";
          errorBanner.appendChild(mail);
        } else {
          errorBanner.textContent = msg;
        }
      }
    }
    if (retryBtn) retryBtn.hidden = !error;

    if (rateHint) {
      const showRate = Boolean(snap.errors.rateLimit);
      rateHint.hidden = !showRate;
      rateHint.textContent = snap.errors.rateLimit || "";
    }

    if (statusLive) {
      if (success) {
        const first = (snap.submittedName || "there").split(/\s+/)[0];
        statusLive.textContent = `${snap.statusMessage}. Thanks ${first}, your message landed. I'll get back to you at ${snap.submittedEmail}.`;
      } else if (error) {
        statusLive.textContent = snap.statusMessage;
      } else if (busy) {
        statusLive.textContent = "Sending…";
      } else {
        statusLive.textContent = "";
      }
    }

    if (success && successTitle) {
      successTitle.textContent = "✓  Sent — I'll reply within 24h";
    }
    if (success && successBody) {
      const first = (snap.submittedName || "there").split(/\s+/)[0];
      successBody.textContent = `Thanks ${first}, your message landed. I'll get back to you at ${snap.submittedEmail}.`;
    }
  }

  selectType("Web");
  autosize();
  render(controller.getSnapshot());

  nameEl?.addEventListener(
    "blur",
    () => {
      syncInputsFromDom();
      controller.validateField("name");
    },
    on
  );
  emailEl?.addEventListener(
    "blur",
    () => {
      syncInputsFromDom();
      controller.validateField("email");
    },
    on
  );
  messageEl?.addEventListener(
    "blur",
    () => {
      syncInputsFromDom();
      controller.validateField("message");
    },
    on
  );
  messageEl?.addEventListener(
    "input",
    () => {
      syncInputsFromDom();
      autosize();
      if (messageEl.classList.contains("is-invalid")) {
        controller.validateField("message");
      }
    },
    on
  );
  nameEl?.addEventListener(
    "input",
    () => {
      syncInputsFromDom();
      if (nameEl.classList.contains("is-invalid")) controller.validateField("name");
      controller.clearErrorBanner();
    },
    on
  );
  emailEl?.addEventListener(
    "input",
    () => {
      syncInputsFromDom();
      if (emailEl.classList.contains("is-invalid")) controller.validateField("email");
      controller.clearErrorBanner();
    },
    on
  );

  pills.forEach((pill, index) => {
    pill.setAttribute("role", "radio");
    pill.addEventListener(
      "click",
      () => {
        selectType(pill.dataset.type || "Web", { focus: true });
        controller.clearErrorBanner();
      },
      on
    );
    pill.addEventListener(
      "keydown",
      (e) => {
        const key = e.key;
        if (
          !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", " "].includes(key)
        ) {
          return;
        }
        e.preventDefault();
        if (key === " ") {
          selectType(pill.dataset.type || "Web", { focus: true });
          return;
        }
        let next = index;
        if (key === "ArrowRight" || key === "ArrowDown") next = (index + 1) % pills.length;
        if (key === "ArrowLeft" || key === "ArrowUp")
          next = (index - 1 + pills.length) % pills.length;
        if (key === "Home") next = 0;
        if (key === "End") next = pills.length - 1;
        selectType(pills[next].dataset.type || "Web", { focus: true });
      },
      on
    );
  });

  // Single submit path: form onSubmit only (button is type="submit", no onClick)
  form.addEventListener(
    "submit",
    async (e) => {
      e.preventDefault();
      syncInputsFromDom();
      const result = await controller.submit();
      if (!result.ok && result.firstInvalid) {
        const map = {
          name: nameEl,
          email: emailEl,
          message: messageEl,
          projectType:
            pills.find((p) => p.getAttribute("aria-checked") === "true") || pills[0],
        };
        const target = map[result.firstInvalid];
        if (target && typeof target.focus === "function") {
          target.focus({ preventScroll: false });
        }
      }
    },
    on
  );

  sendAnother?.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      controller.reset();
      selectType("Web");
      nameEl?.focus({ preventScroll: false });
    },
    on
  );

  retryBtn?.addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      // Do not clear error then submit in two steps that can race — just re-submit
      form.requestSubmit();
    },
    on
  );
}

/** Boot — called from main.js; tears down prior listeners (Vite HMR-safe) */
export function initContactForm() {
  const form = /** @type {HTMLFormElement | null} */ (
    document.querySelector("[data-contact-form]")
  );
  if (!form) return;

  mountAbort?.abort();
  mountAbort = new AbortController();
  mountContactForm(form, mountAbort.signal);
}
