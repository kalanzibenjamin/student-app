import {
  initializeStudentAuth,
  signInStudentWithPassword,
  startStudentSignIn,
  studentApiRequest,
} from "../auth.js";
import { preventPasswordWhitespace } from "../utils/password-input.js";
import {
  clearStudentAccountNotice,
  getStudentAccountNotice,
} from "../utils/student-signup-progress.js";

const loginPage = document.querySelector('[data-page="student-login"]');

if (loginPage) {
  const signInButton = loginPage.querySelector("#student-login");
  const passwordForm = loginPage.querySelector("#student-password-form");
  const passwordButton = passwordForm.querySelector("button[type='submit']");
  const studentNumberInput = passwordForm.querySelector("#student-number-input");
  const passwordInput = passwordForm.querySelector("#student-password-input");
  const passwordToggle = passwordForm.querySelector("[data-password-toggle]");
  const message = loginPage.querySelector("#login-status");
  const signInButtonLabel = signInButton.querySelector("span");
  let passwordWarningTimeout;
  let messageBeforePasswordWarning;
  const loginParams = new URLSearchParams(window.location.search);
  const authErrorNotice = loginParams.get("authError") === "1";
  const storedAccountNotice = getStudentAccountNotice();
  const accountCreatedNotice =
    loginParams.get("accountCreated") === "1" || storedAccountNotice === "created";
  const accountReadyNotice =
    loginParams.get("accountReady") === "1" || storedAccountNotice === "ready";
  const enrollmentNotice = accountCreatedNotice
    ? "Your student account has been created."
    : accountReadyNotice
      ? "Your student account is already set up."
      : "";
  let skipAutomaticRedirect = Boolean(enrollmentNotice);

  function showMessage(text, type = "info") {
    message.textContent = text;
    message.dataset.type = type;
    message.hidden = !text;
  }

  if (enrollmentNotice || authErrorNotice) {
    const loginUrl = new URL(window.location.href);
    loginUrl.searchParams.delete("accountCreated");
    loginUrl.searchParams.delete("accountReady");
    loginUrl.searchParams.delete("authError");
    window.history.replaceState(
      window.history.state,
      "",
      `${loginUrl.pathname}${loginUrl.search}${loginUrl.hash}`,
    );
    showMessage(
      enrollmentNotice || "We couldn't verify your student account. Please sign in again.",
      enrollmentNotice ? "success" : "error",
    );
  }

  function showPasswordSpaceWarning() {
    const warning = "Spaces aren't allowed in passwords.";
    if (message.textContent !== warning) {
      messageBeforePasswordWarning = {
        text: message.textContent,
        type: message.dataset.type || "info",
        hidden: message.hidden,
      };
    }
    showMessage(warning, "warning");
    window.clearTimeout(passwordWarningTimeout);
    passwordWarningTimeout = window.setTimeout(() => {
      if (message.textContent !== warning) return;
      message.textContent = messageBeforePasswordWarning.text;
      message.dataset.type = messageBeforePasswordWarning.type;
      message.hidden = messageBeforePasswordWarning.hidden;
    }, 2500);
  }

  preventPasswordWhitespace(passwordInput, showPasswordSpaceWarning);

  function setPasswordVisibility(isVisible) {
    passwordInput.type = isVisible ? "text" : "password";
    if (!(passwordToggle instanceof HTMLButtonElement)) return;

    passwordToggle.setAttribute("aria-label", isVisible ? "Hide password" : "Show password");
    passwordToggle.setAttribute("aria-pressed", String(isVisible));
    passwordToggle.querySelector("i")?.classList.toggle("fa-eye", isVisible);
    passwordToggle.querySelector("i")?.classList.toggle("fa-eye-slash", !isVisible);
  }

  passwordToggle?.addEventListener("click", () => {
    setPasswordVisibility(passwordInput.type !== "text");
  });

  function storeStudent(data) {
    try {
      localStorage.setItem("clareon-current-student", JSON.stringify({
        name: data.profile.name,
        registrationNumber: data.enrolment.registrationNumber,
        studentNumber: data.profile.studentNumber,
        email: data.profile.email,
      }));
    } catch (error) {
      console.warn("Unable to save the student portal display profile.", error);
    }
  }

  async function checkSignedInStudent({ explicitSignIn = false } = {}) {
    const { authenticated } = await initializeStudentAuth();
    signInButton.disabled = false;
    passwordButton.disabled = false;
    if (skipAutomaticRedirect && !explicitSignIn) {
      skipAutomaticRedirect = false;
      clearStudentAccountNotice();
      return;
    }
    if (explicitSignIn) {
      skipAutomaticRedirect = false;
      if (enrollmentNotice) clearStudentAccountNotice();
    }
    if (!authenticated) {
      if (authErrorNotice) {
        showMessage("We couldn't verify your student account. Please sign in again.", "error");
      } else if (!enrollmentNotice) {
        showMessage("");
      }
      return;
    }

    showMessage("Checking your student account...");
    const student = await studentApiRequest("/api/v1/student/onboarding");
    if (!student.registered) {
      window.location.replace("/pages/signup/");
      return;
    }

    storeStudent(student);
    window.location.replace("/pages/dashboard/");
  }

  passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!passwordForm.reportValidity()) return;

    signInButton.disabled = true;
    passwordButton.disabled = true;
    showMessage("Signing in...");
    try {
      await signInStudentWithPassword(studentNumberInput.value.trim(), passwordInput.value);
      await checkSignedInStudent({ explicitSignIn: true });
    } catch (error) {
      console.error("Student number sign-in failed.", error);
      passwordInput.value = "";
      setPasswordVisibility(false);
      showMessage(error.message || "Unable to sign in. Please try again.", "error");
      signInButton.disabled = false;
      passwordButton.disabled = false;
    }
  });

  signInButton.addEventListener("click", async () => {
    signInButton.disabled = true;
    passwordButton.disabled = true;
    showMessage("Redirecting to university sign-in...");
    try {
      await startStudentSignIn(`${window.location.origin}/`);
    } catch (error) {
      console.error("Unable to start Student Portal sign-in.", error);
      showMessage(error.message || "Unable to start sign-in. Please try again.", "error");
      signInButton.disabled = false;
      passwordButton.disabled = false;
    }
  });

  checkSignedInStudent().catch((error) => {
    console.error("Unable to check the signed-in student account.", error);
    showMessage(error.message || "Unable to connect to the university sign-in service.", "error");
    if (error.status === 403) {
      signInButtonLabel.textContent = "Choose another Google account";
    }
    signInButton.disabled = false;
    passwordButton.disabled = false;
  });
}
