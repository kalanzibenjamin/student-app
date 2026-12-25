import {
  initializeStudentAuth,
  startStudentSignIn,
  studentApiRequest,
} from "../auth.js";
import { preventPasswordWhitespace } from "../utils/password-input.js";
import {
  clearStudentPasswordSetupProgress,
  getStudentPasswordSetupProgressKey,
  hasCompletedStudentPasswordSetup,
  markStudentPasswordSetupComplete,
} from "../utils/student-signup-progress.js";
import { storeStudentProfile } from "../utils/student-profile.js";

const signupPage = document.querySelector('[data-page="student-signup"]');

if (signupPage) {
  const signupIntroduction = signupPage.querySelector("#signup-introduction");
  const signInButton = signupPage.querySelector("#student-sign-in");
  const passwordSetupSection = signupPage.querySelector("#student-password-setup");
  const passwordSetupForm = signupPage.querySelector("#student-password-form");
  const passwordSetupButton = signupPage.querySelector("#set-student-password");
  const passwordSetupButtonLabel = passwordSetupButton.querySelector("span");
  const passwordSetupTitle = signupPage.querySelector("#password-setup-title");
  const newPasswordInput = signupPage.querySelector("#new-student-password");
  const confirmPasswordInput = signupPage.querySelector("#confirm-student-password");
  const passwordMatchIndicator = signupPage.querySelector("#password-match-indicator");
  const passwordMatchIcon = passwordMatchIndicator.querySelector("i");
  const passwordMatchMessage = signupPage.querySelector("#password-match-message");
  const passwordStrengthMeter = signupPage.querySelector("#password-strength-meter");
  const passwordStrengthLabel = signupPage.querySelector("#password-strength-label");
  const registeredSection = signupPage.querySelector("#student-registered");
  const resetPasswordButton = signupPage.querySelector("#reset-student-password");
  const cancelPasswordResetButton = signupPage.querySelector("#cancel-password-reset");
  const message = signupPage.querySelector("#signup-message");
  const signInButtonLabel = signInButton.querySelector("span");
  let authMethod;
  let passwordSetupProgressKey;
  let isSettingPassword = false;
  let isPasswordReset = false;
  let passwordWarningTimeout;
  let messageBeforePasswordWarning;

  function showMessage(text, type = "info") {
    message.textContent = text;
    message.dataset.type = type;
    message.hidden = !text;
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

  function updatePasswordMatch() {
    const matches =
      confirmPasswordInput.value.length > 0 &&
      newPasswordInput.value === confirmPasswordInput.value;
    passwordSetupButton.disabled =
      isSettingPassword ||
      newPasswordInput.value.length < newPasswordInput.minLength ||
      !matches;

    if (!confirmPasswordInput.value) {
      passwordMatchIndicator.hidden = true;
      return;
    }

    passwordMatchIndicator.hidden = false;
    passwordMatchIndicator.dataset.state = matches ? "match" : "mismatch";
    passwordMatchIcon.classList.toggle("fa-check-circle", matches);
    passwordMatchIcon.classList.toggle("fa-times-circle", !matches);
    passwordMatchMessage.textContent = matches ? "Passwords match." : "Passwords do not match.";
  }

  function setPasswordResetMode(enabled) {
    isPasswordReset = enabled;
    passwordSetupTitle.textContent = enabled ? "RESET ACCOUNT PASSWORD" : "SET ACCOUNT PASSWORD";
    passwordSetupButtonLabel.textContent = enabled ? "Reset password" : "Set password";
  }

  function updatePasswordStrength() {
    const password = newPasswordInput.value;
    if (!password) {
      passwordStrengthMeter.dataset.strength = "empty";
      passwordStrengthMeter.setAttribute("aria-valuenow", "0");
      passwordStrengthMeter.setAttribute("aria-valuetext", "No password entered");
      passwordStrengthLabel.textContent = "Start typing";
      return;
    }

    const characters = Array.from(password);
    const uniqueRatio = new Set(characters).size / characters.length;
    const characterTypes = [
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /[0-9]/.test(password),
      /[^A-Za-z0-9]/.test(password),
    ].filter(Boolean).length;
    let strength = password.length < 8 ? 1 : password.length < 12 ? 2 : password.length < 16 ? 3 : 4;
    if (uniqueRatio <= 0.5) strength = Math.min(strength, 1);
    else if (uniqueRatio < 0.8) strength = Math.min(strength, 2);
    if (characterTypes < 2) strength = Math.min(strength, 3);
    if (password.length >= 8 && uniqueRatio >= 0.8 && characterTypes >= 3) {
      strength = Math.min(strength + 1, 4);
    }
    if (/(.)\1{2,}/u.test(password)) strength = Math.max(strength - 1, 1);

    const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
    const label = strengthLabels[strength];
    passwordStrengthMeter.dataset.strength = label.toLowerCase();
    passwordStrengthMeter.setAttribute("aria-valuenow", String(strength));
    passwordStrengthMeter.setAttribute("aria-valuetext", `${label} password`);
    passwordStrengthLabel.textContent = label;
  }

  passwordSetupForm.querySelectorAll("[data-password-toggle]").forEach((toggle) => {
    const passwordInput = toggle.closest(".auth-password-control").querySelector("input");
    toggle.addEventListener("click", () => {
      const isVisible = passwordInput.type !== "text";
      passwordInput.type = isVisible ? "text" : "password";
      toggle.setAttribute("aria-label", isVisible ? "Hide password" : "Show password");
      toggle.setAttribute("aria-pressed", String(isVisible));
      toggle.querySelector("i")?.classList.toggle("fa-eye", isVisible);
      toggle.querySelector("i")?.classList.toggle("fa-eye-slash", !isVisible);
    });
  });

  preventPasswordWhitespace(newPasswordInput, showPasswordSpaceWarning);
  preventPasswordWhitespace(confirmPasswordInput, showPasswordSpaceWarning);

  newPasswordInput.addEventListener("input", () => {
    updatePasswordMatch();
    updatePasswordStrength();
  });
  confirmPasswordInput.addEventListener("input", updatePasswordMatch);
  updatePasswordMatch();
  updatePasswordStrength();

  function showRegistered(data, isExistingAccount = false) {
    const student = data.profile;
    const registrationNumber = data.enrolment?.registrationNumber;
    if (!student || typeof registrationNumber !== "string") {
      throw new Error("The Student API returned an incomplete enrollment profile.");
    }
    clearStudentPasswordSetupProgress(passwordSetupProgressKey);
    setPasswordResetMode(false);
    storeStudentProfile({ ...student, registrationNumber });
    signupIntroduction.hidden = true;
    passwordSetupSection.hidden = true;
    cancelPasswordResetButton.hidden = true;
    signInButton.hidden = true;
    registeredSection.hidden = false;
    resetPasswordButton.hidden = !isExistingAccount || authMethod !== "google";
    signupPage.querySelector("#registered-details").textContent =
      `${student.name} — ${registrationNumber}`;
    showMessage(
      isExistingAccount || data.created === false
        ? "Your existing student enrollment is linked to this university account."
        : "Your student account has been created.",
      "success",
    );
  }

  async function loadOnboarding() {
    const { authenticated, method, keycloak } = await initializeStudentAuth();
    authMethod = method;
    passwordSetupProgressKey =
      method === "google"
        ? getStudentPasswordSetupProgressKey(keycloak.tokenParsed?.sub)
        : null;
    signInButton.disabled = false;
    if (!authenticated) {
      signupIntroduction.hidden = false;
      showMessage("");
      return;
    }

    signInButton.hidden = true;
    signupIntroduction.hidden = true;
    showMessage("Loading your verified university profile...");
    const data = await studentApiRequest("/api/v1/student/onboarding");
    if (data.registered) {
      showRegistered(data, true);
      return;
    }

    if (authMethod === "google") {
      if (hasCompletedStudentPasswordSetup(passwordSetupProgressKey)) {
        window.location.replace("/pages/enrollment-confirmation/");
        return;
      }
      passwordSetupSection.hidden = false;
      passwordSetupForm.hidden = false;
      showMessage("");
      return;
    }

    window.location.replace("/pages/enrollment-confirmation/");
  }

  signInButton.addEventListener("click", async () => {
    signInButton.disabled = true;
    showMessage("Redirecting to university sign-in...");
    try {
      await startStudentSignIn(window.location.href);
    } catch (error) {
      console.error("Unable to start Student Portal sign-in.", error);
      showMessage(error.message || "Unable to start sign-in. Please try again.", "error");
      signInButton.disabled = false;
    }
  });

  resetPasswordButton.addEventListener("click", () => {
    setPasswordResetMode(true);
    registeredSection.hidden = true;
    passwordSetupSection.hidden = false;
    passwordSetupForm.hidden = false;
    cancelPasswordResetButton.hidden = false;
    showMessage("");
    newPasswordInput.focus();
  });
  cancelPasswordResetButton.addEventListener("click", () => {
    setPasswordResetMode(false);
    passwordSetupForm.reset();
    updatePasswordMatch();
    updatePasswordStrength();
    passwordSetupSection.hidden = true;
    cancelPasswordResetButton.hidden = true;
    registeredSection.hidden = false;
    showMessage("Your password was not changed.");
    resetPasswordButton.focus();
  });

  passwordSetupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!passwordSetupForm.reportValidity()) return;
    if (authMethod !== "google") {
      showMessage("Sign in with your verified university Google account to set a password.", "error");
      return;
    }
    if (newPasswordInput.value !== confirmPasswordInput.value) {
      showMessage("The passwords do not match.", "error");
      confirmPasswordInput.focus();
      return;
    }

    isSettingPassword = true;
    updatePasswordMatch();
    showMessage(isPasswordReset ? "Updating your password..." : "Setting your student number password...");
    try {
      await studentApiRequest("/api/v1/student/password", {
        method: "POST",
        body: { password: newPasswordInput.value },
      });
      passwordSetupForm.reset();
      updatePasswordMatch();
      updatePasswordStrength();
      if (isPasswordReset) {
        setPasswordResetMode(false);
        passwordSetupSection.hidden = true;
        cancelPasswordResetButton.hidden = true;
        registeredSection.hidden = false;
        showMessage("Your password was reset. Your existing enrollment is unchanged.", "success");
        resetPasswordButton.focus();
        return;
      }
      markStudentPasswordSetupComplete(passwordSetupProgressKey);
      window.location.replace("/pages/enrollment-confirmation/");
    } catch (error) {
      console.error("Student password setup failed.", error);
      showMessage(error.message || "Unable to set your password. Please try again.", "error");
    } finally {
      isSettingPassword = false;
      updatePasswordMatch();
    }
  });

  loadOnboarding().catch((error) => {
    console.error("Unable to load Student Portal onboarding.", error);
    showMessage(error.message || "Unable to connect to the university sign-in service.", "error");
    signInButton.hidden = false;
    signupIntroduction.hidden = false;
    signInButton.disabled = false;
    if (error.status === 403) {
      signInButtonLabel.textContent = "Choose another Google account";
    }
  });
}
