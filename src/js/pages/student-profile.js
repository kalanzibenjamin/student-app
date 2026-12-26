import { studentApiRequest } from "../auth.js";

const profilePage = document.querySelector('[data-page="student-profile"]');

if (profilePage) {
  const status = profilePage.querySelector("[data-profile-status]");
  const alternationSection = profilePage.querySelector("[data-profile-alternation]");
  const alternationBadge = profilePage.querySelector("[data-profile-alternation-badge]");
  const homeSession = profilePage.querySelector("[data-profile-home-session]");
  const currentSession = profilePage.querySelector("[data-profile-current-session]");
  const remainingChanges = profilePage.querySelector("[data-profile-alternation-remaining]");
  const latestChange = profilePage.querySelector("[data-profile-alternation-latest]");
  const sessionChangeSection = profilePage.querySelector("[data-profile-session-change]");
  const sessionChangeRoute = profilePage.querySelector("[data-profile-session-change-route]");
  const sessionChangeDate = profilePage.querySelector("[data-profile-session-change-date]");
  const phoneForm = profilePage.querySelector("[data-phone-verification-form]");
  const phoneInput = profilePage.querySelector("#student-contact-phone");
  const phoneSubmit = profilePage.querySelector("[data-phone-verification-submit]");
  const phoneStatus = profilePage.querySelector("[data-phone-verification-status]");
  const phoneMessage = profilePage.querySelector("[data-phone-verification-message]");
  const phoneVerifiedCard = profilePage.querySelector("[data-phone-verified-card]");
  const phoneVerifiedNumber = profilePage.querySelector("[data-phone-verification-number]");
  const phoneVerifiedDate = profilePage.querySelector("[data-phone-verification-date]");
  const phoneChangeButton = profilePage.querySelector("[data-phone-verification-change]");
  const phoneFormLabel = profilePage.querySelector("[data-phone-verification-form-label]");
  const phoneDisconnectButton = profilePage.querySelector("[data-phone-verification-disconnect]");
  const phoneCodePanel = profilePage.querySelector("[data-phone-verification-code]");
  const phoneCode = profilePage.querySelector("[data-phone-verification-value]");
  const phoneDestination = profilePage.querySelector("[data-phone-verification-destination]");
  const phoneExpiry = profilePage.querySelector("[data-phone-verification-expiry]");
  const phoneWhatsappLink = profilePage.querySelector("[data-phone-verification-whatsapp]");
  let phonePollTimer;
  let phoneRequestPending = false;
  let phoneDisconnectPending = false;
  let whatsappConnected = false;
  let currentVerifiedPhone = null;
  let currentPendingPhone = null;
  let currentPhoneView = null;
  let phoneChangeExpanded = false;
  const setValues = (selector, value) => {
    profilePage.querySelectorAll(selector).forEach((element) => {
      element.textContent = value;
    });
  };
  const displayValue = (value) => {
    if (typeof value === "number") return String(value);
    return typeof value === "string" && value.trim() ? value.trim() : "Not available";
  };

  function formatChange(value) {
    if (!value || typeof value.changedAt !== "string") return "No changes recorded";
    const date = new Date(value.changedAt);
    const formatted = Number.isNaN(date.getTime())
      ? value.changedAt
      : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    return `${value.fromSession} → ${value.toSession} · ${formatted}`;
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  }

  function renderPhoneVerification(view) {
    currentPhoneView = view;
    const botPaused = view.paused === true;
    whatsappConnected = view.connected && !botPaused;
    const verifiedPhone = typeof view.verifiedPhoneNumber === "string"
      ? view.verifiedPhoneNumber
      : null;
    const pendingPhone = typeof view.pendingPhoneNumber === "string"
      ? view.pendingPhoneNumber
      : null;
    if (verifiedPhone && !pendingPhone && currentPendingPhone) {
      phoneChangeExpanded = false;
    }
    if (!verifiedPhone) phoneChangeExpanded = false;
    currentVerifiedPhone = verifiedPhone;
    currentPendingPhone = pendingPhone;
    phoneInput.value = pendingPhone || "";
    phoneVerifiedCard.hidden = !verifiedPhone;
    phoneChangeButton.hidden = !verifiedPhone || Boolean(pendingPhone);
    phoneChangeButton.setAttribute("aria-expanded", String(phoneChangeExpanded));
    phoneChangeButton.querySelector("span").textContent =
      phoneChangeExpanded ? "Hide form" : "Change number";
    phoneForm.hidden = Boolean(verifiedPhone && !pendingPhone && !phoneChangeExpanded);
    phoneFormLabel.textContent = verifiedPhone
      ? "Verify a new number"
      : "Verify your number";
    phoneVerifiedNumber.textContent = verifiedPhone || "";
    phoneVerifiedDate.textContent = typeof view.verifiedAt === "string"
      ? `Verified ${formatDate(view.verifiedAt)}`
      : "Verified for this account";
    phoneDisconnectButton.disabled = phoneDisconnectPending || phoneRequestPending;
    phoneStatus.textContent = pendingPhone
      ? "Verification pending"
      : verifiedPhone
        ? "Verified"
        : "Not verified";
    phoneStatus.dataset.state = pendingPhone ? "pending" : verifiedPhone ? "verified" : "unverified";
    if (verifiedPhone && !pendingPhone) {
      phoneMessage.textContent = "Your WhatsApp number is linked to your student account.";
    } else if (pendingPhone) {
      const expiry = typeof view.pendingExpiresAt === "string"
        ? ` Request expires ${formatDate(view.pendingExpiresAt)}.`
        : "";
      const currentNumber = verifiedPhone
        ? " Your current verified number remains active until you finish."
        : "";
      phoneMessage.textContent = phoneCodePanel.hidden
        ? `A verification request is active for ${pendingPhone}.${expiry}${currentNumber} Send a new code if you no longer have it.`
        : `Send the code below from ${pendingPhone}.${expiry}${currentNumber}`;
    } else {
      phoneMessage.textContent = verifiedPhone
        ? "Your WhatsApp number is verified. Choose Change number to replace it."
        : "Verify a WhatsApp number to link it to your student account.";
    }

    if (!view.connected) {
      phoneMessage.textContent += " Verification is temporarily unavailable because the university WhatsApp account is offline.";
    } else if (botPaused) {
      phoneMessage.textContent += " Verification is paused by the university. Try again later.";
    }
    phoneSubmit.disabled = !view.connected || phoneRequestPending || phoneDisconnectPending;
    phoneSubmit.textContent = pendingPhone
      ? "Generate a new code"
      : verifiedPhone
        ? "Verify a new number"
        : "Verify number";
    if (!pendingPhone && verifiedPhone) {
      phoneCodePanel.hidden = true;
      window.clearTimeout(phonePollTimer);
    }
    return Boolean(pendingPhone);
  }

  async function loadPhoneVerification({ quiet = false } = {}) {
    try {
      const view = await studentApiRequest("/api/v1/student/phone-verification");
      if (
        !view ||
        typeof view.connected !== "boolean" ||
        !(
          view.verifiedPhoneNumber === null ||
          typeof view.verifiedPhoneNumber === "string"
        ) ||
        !(
          view.pendingPhoneNumber === null ||
          typeof view.pendingPhoneNumber === "string"
        ) ||
        (view.paused !== undefined && typeof view.paused !== "boolean")
      ) {
        throw new Error("The Student API returned an invalid phone verification status.");
      }
      const pending = renderPhoneVerification(view);
      if (pending) {
        window.clearTimeout(phonePollTimer);
        phonePollTimer = window.setTimeout(
          () => void loadPhoneVerification({ quiet: true }),
          5000,
        );
      }
      return view;
    } catch (error) {
      console.error("Unable to load student phone verification status.", error);
      if (!quiet) {
        phoneStatus.textContent = "Status unavailable";
        phoneStatus.dataset.state = "unverified";
        phoneMessage.textContent =
          error instanceof Error ? error.message : "Phone verification status could not be loaded.";
      }
      phoneSubmit.disabled = true;
      return null;
    }
  }

  phoneForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const enteredPhone = phoneInput.value.trim();
    if (!enteredPhone) return;

    phoneRequestPending = true;
    phoneSubmit.disabled = true;
    phoneMessage.textContent = "Preparing your verification code…";
    phoneCodePanel.hidden = true;
    let shouldRefreshStatus = false;
    try {
      const result = await studentApiRequest("/api/v1/student/phone-verification", {
        method: "POST",
        body: { phoneNumber: enteredPhone },
      });
      if (result.status === "verified") {
        phoneChangeExpanded = false;
        phoneMessage.textContent = `This number is already verified: ${result.phoneNumber}.`;
        shouldRefreshStatus = true;
        return;
      }
      if (
        result.status !== "pending" ||
        typeof result.code !== "string" ||
        typeof result.botPhoneNumber !== "string" ||
        !/^\+?\d{8,15}$/.test(result.botPhoneNumber) ||
        typeof result.expiresAt !== "string"
      ) {
        throw new Error("The Student API returned an incomplete verification request.");
      }
      phoneCode.textContent = result.code;
      phoneDestination.textContent = result.botPhoneNumber;
      phoneExpiry.textContent = formatDate(result.expiresAt);
      phoneWhatsappLink.href =
        `https://wa.me/${result.botPhoneNumber.replace(/\D/g, "")}?text=${encodeURIComponent(result.code)}`;
      phoneWhatsappLink.hidden = false;
      phoneCodePanel.hidden = false;
      phoneMessage.textContent = `Open WhatsApp and send the code from ${result.phoneNumber}.`;
      shouldRefreshStatus = true;
    } catch (error) {
      console.error("Unable to start student phone verification.", error);
      phoneMessage.textContent =
        error instanceof Error ? error.message : "Phone verification could not be started.";
    } finally {
      phoneRequestPending = false;
      if (shouldRefreshStatus) {
        await loadPhoneVerification({ quiet: true });
      } else {
        phoneSubmit.disabled = !whatsappConnected;
      }
    }
  });

  phoneChangeButton.addEventListener("click", () => {
    phoneChangeExpanded = !phoneChangeExpanded;
    phoneForm.hidden = !phoneChangeExpanded;
    phoneChangeButton.setAttribute("aria-expanded", String(phoneChangeExpanded));
    phoneChangeButton.querySelector("span").textContent =
      phoneChangeExpanded ? "Hide form" : "Change number";
    if (phoneChangeExpanded) {
      phoneMessage.textContent = whatsappConnected
        ? "Enter a new number to replace your current verified WhatsApp number."
        : "A new number can be added after university WhatsApp verification is available.";
      phoneInput.focus();
    } else {
      phoneMessage.textContent = "Your WhatsApp number is verified.";
    }
  });

  phoneDisconnectButton.addEventListener("click", async () => {
    if (!currentVerifiedPhone || phoneRequestPending || phoneDisconnectPending) return;
    const pendingNote = currentPendingPhone
      ? " This will also cancel your pending number verification."
      : "";
    if (
      !window.confirm(
        `Disconnect ${currentVerifiedPhone} from your student account?${pendingNote}`,
      )
    ) {
      return;
    }

    phoneDisconnectPending = true;
    phoneDisconnectButton.disabled = true;
    phoneSubmit.disabled = true;
    phoneMessage.textContent = "Disconnecting your WhatsApp number…";
    try {
      await studentApiRequest("/api/v1/student/phone-verification", {
        method: "DELETE",
      });
      window.clearTimeout(phonePollTimer);
      phoneCodePanel.hidden = true;
      phoneWhatsappLink.hidden = true;
      phoneWhatsappLink.removeAttribute("href");
      renderPhoneVerification({
        ...currentPhoneView,
        verifiedPhoneNumber: null,
        verifiedAt: null,
        pendingPhoneNumber: null,
        pendingExpiresAt: null,
      });
      phoneMessage.textContent = "Your WhatsApp number has been disconnected.";
      const refreshed = await loadPhoneVerification({ quiet: true });
      if (!refreshed) {
        phoneMessage.textContent =
          "Your number was disconnected, but its latest status could not be refreshed.";
      }
    } catch (error) {
      console.error("Unable to disconnect the student WhatsApp number.", error);
      phoneMessage.textContent =
        error instanceof Error ? error.message : "The WhatsApp number could not be disconnected.";
    } finally {
      phoneDisconnectPending = false;
      phoneSubmit.disabled = !whatsappConnected || phoneRequestPending;
      phoneDisconnectButton.disabled = !currentVerifiedPhone;
    }
  });

  async function loadAlternation() {
    try {
      const view = await studentApiRequest("/api/v1/student/alternation");
      if (!view || typeof view.eligible !== "boolean") {
        throw new Error("The Academic API returned an invalid session alternation response.");
      }
      if (!view.eligible) {
        alternationSection.hidden = true;
        return;
      }
      if (
        !["Day", "Evening"].includes(view.homeSession) ||
        !["Day", "Evening"].includes(view.currentSession)
      ) {
        throw new Error("The Academic API returned incomplete session alternation details.");
      }
      alternationSection.hidden = false;
      homeSession.textContent = view.homeSession;
      currentSession.textContent = view.currentSession;
      remainingChanges.textContent =
        `${view.remainingChanges} of ${view.maxChanges} remaining`;
      latestChange.textContent = formatChange(view.latestChange);
      if (view.latestChange) {
        sessionChangeSection.hidden = false;
        sessionChangeRoute.textContent =
          `${view.latestChange.fromSession} → ${view.latestChange.toSession}`;
        const changedAt = new Date(view.latestChange.changedAt);
        sessionChangeDate.textContent = Number.isNaN(changedAt.getTime())
          ? view.latestChange.changedAt
          : changedAt.toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            });
      } else {
        sessionChangeSection.hidden = true;
      }
      const alternated = view.currentSession !== view.homeSession;
      alternationBadge.textContent = alternated ? "Alternate session" : "Home session";
      alternationBadge.dataset.state = alternated ? "alternate" : "home";
    } catch (error) {
      console.error("Unable to load student session alternation.", error);
      alternationSection.hidden = false;
      latestChange.textContent =
        error instanceof Error ? error.message : "Session alternation could not be loaded.";
    }
  }

  async function loadProfile() {
    try {
      const student = await studentApiRequest("/api/v1/student/onboarding");
      const profile = student.profile;
      const enrolment = student.enrolment;

      if (
        student.registered !== true ||
        !profile ||
        !enrolment ||
        typeof profile.name !== "string" ||
        typeof profile.email !== "string" ||
        typeof profile.studentNumber !== "string" ||
        typeof enrolment.registrationNumber !== "string"
      ) {
        throw new Error("The Student API returned an incomplete student profile.");
      }

      const name = profile.name.trim();
      const email = profile.email.trim();
      const studentNumber = profile.studentNumber.trim();
      if (!name || !email || !studentNumber || !enrolment.registrationNumber.trim()) {
        throw new Error("The Student API returned an incomplete student profile.");
      }

      const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
      const studyMode =
        enrolment.studyMode === "DAY"
          ? "Day"
          : enrolment.studyMode === "EVENING"
            ? "Evening"
            : "Not available";
      const sponsorship =
        typeof enrolment.sponsorship === "string"
          ? enrolment.sponsorship.charAt(0).toUpperCase() +
            enrolment.sponsorship.slice(1)
          : "Not available";

      setValues("[data-profile-avatar]", initials);
      setValues("[data-profile-name]", name);
      setValues("[data-profile-email]", email);
      setValues("[data-profile-registration]", enrolment.registrationNumber.trim());
      setValues("[data-profile-student-number]", studentNumber);
      setValues("[data-profile-programme]", displayValue(enrolment.programName));
      setValues("[data-profile-offering]", displayValue(enrolment.offeringCode));
      setValues("[data-profile-campus]", displayValue(enrolment.campusName));
      setValues("[data-profile-study-mode]", studyMode);
      setValues("[data-profile-sponsorship]", sponsorship);
      setValues(
        "[data-profile-entry-year]",
        displayValue(profile.entryYear ?? enrolment.studentEntryYear ?? enrolment.entryYear),
      );
    } catch (error) {
      console.error("Unable to load the verified student profile.", error);
      if (status) {
        status.textContent = "Unable to load your profile. Refresh the page to try again.";
        status.hidden = false;
      }
    }
  }

  loadProfile();
  void loadAlternation();
  void loadPhoneVerification();
}
