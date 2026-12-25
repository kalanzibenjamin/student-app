import {
  initializeStudentAuth,
  signOutStudent,
  studentApiRequest,
} from "../auth.js";
import {
  clearStudentPasswordSetupProgress,
  saveStudentAccountNotice,
  getStudentPasswordSetupProgressKey,
  hasCompletedStudentPasswordSetup,
} from "../utils/student-signup-progress.js";

const confirmationPage = document.querySelector(
  '[data-page="student-enrollment-confirmation"]',
);

if (confirmationPage) {
  const onboardingSection = confirmationPage.querySelector("#student-onboarding");
  const onboardingForm = confirmationPage.querySelector("#onboarding-form");
  const offeringSearch = confirmationPage.querySelector("#offering-search");
  const offeringEditor = confirmationPage.querySelector("#offering-editor");
  const offeringOptions = confirmationPage.querySelector("#offering-options");
  const offeringSuggestions = confirmationPage.querySelector("#offering-suggestions");
  const offeringNoMatches = confirmationPage.querySelector("#offering-no-matches");
  const selectedOffering = confirmationPage.querySelector("#selected-offering");
  const selectedOfferingName = confirmationPage.querySelector("#selected-offering-name");
  const selectedOfferingMeta = confirmationPage.querySelector("#selected-offering-meta");
  const editOfferingButton = confirmationPage.querySelector("#edit-offering");
  const daySuffixField = confirmationPage.querySelector("#day-suffix-field");
  const daySuffixOptions = daySuffixField.querySelectorAll('input[name="daySuffix"]');
  const eveningSuffixNote = confirmationPage.querySelector("#evening-suffix-note");
  const registrationPreview = confirmationPage.querySelector("#registration-preview");
  const createAccountButton = confirmationPage.querySelector("#create-account");
  const message = confirmationPage.querySelector("#confirmation-message");
  let profile;
  let offerings = [];
  let currentSuggestions = [];
  let activeSuggestionIndex = -1;
  let selectedOfferingId;
  let passwordSetupProgressKey;

  function showMessage(text, type = "info") {
    message.textContent = text;
    message.dataset.type = type;
    message.hidden = !text;
  }

  async function redirectToSignIn(data, created) {
    if (
      !data.profile ||
      typeof data.profile.name !== "string" ||
      typeof data.enrolment?.registrationNumber !== "string"
    ) {
      throw new Error("The Student API returned an incomplete enrollment profile.");
    }
    clearStudentPasswordSetupProgress(passwordSetupProgressKey);
    const notice = created ? "accountCreated" : "accountReady";
    const signInMessage = created
      ? "Your student account has been created."
      : "Your student account is already set up.";
    const signInUrl = `${window.location.origin}/?${notice}=1`;
    saveStudentAccountNotice(created ? "created" : "ready");
    showMessage(`${signInMessage} Redirecting to sign in...`, "success");
    try {
      await signOutStudent(signInUrl);
    } catch (error) {
      console.error("Unable to sign out after student enrollment confirmation.", error);
      window.location.replace(signInUrl);
    }
  }

  function updateRegistrationPreview() {
    const offering = offerings.find((item) => item.id === selectedOfferingId);
    if (!profile || !offering) {
      daySuffixField.hidden = true;
      daySuffixOptions.forEach((input) => {
        input.required = false;
        input.checked = false;
      });
      eveningSuffixNote.hidden = true;
      registrationPreview.textContent = "Choose an offering to preview your number.";
      createAccountButton.disabled = true;
      return;
    }

    const isDayOffering = offering.mode === "DAY";
    const selectedDaySuffix = daySuffixField.querySelector(
      'input[name="daySuffix"]:checked',
    )?.value;
    const suffix = isDayOffering ? selectedDaySuffix : "PE";
    daySuffixField.hidden = !isDayOffering;
    daySuffixOptions.forEach((input) => {
      input.required = isDayOffering;
    });
    eveningSuffixNote.hidden = offering.mode !== "EVENING";
    if (!suffix) {
      registrationPreview.textContent = "Choose sponsorship to complete the reg. number.";
      createAccountButton.disabled = true;
      return;
    }

    const studentNumber = profile.studentNumber;
    registrationPreview.textContent = [
      studentNumber.slice(0, 2),
      "U",
      offering.code,
      studentNumber.slice(-5),
      suffix,
    ].join("/");
    createAccountButton.disabled = false;
  }

  function closeOfferingSuggestions() {
    offeringSuggestions.hidden = true;
    offeringSearch.setAttribute("aria-expanded", "false");
    offeringSearch.removeAttribute("aria-activedescendant");
    activeSuggestionIndex = -1;
  }

  function setActiveSuggestion(index) {
    const options = [...offeringOptions.querySelectorAll('[role="option"]')];
    if (!options.length) return;
    activeSuggestionIndex = (index + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      option.setAttribute("aria-selected", String(optionIndex === activeSuggestionIndex));
    });
    offeringSearch.setAttribute("aria-activedescendant", options[activeSuggestionIndex].id);
  }

  function chooseOffering(offering) {
    selectedOfferingId = offering.id;
    selectedOfferingName.textContent = offering.programName;
    selectedOfferingMeta.textContent = [
      offering.code,
      offering.campusName,
      offering.mode === "DAY" ? "Day" : "Evening",
    ].join(" · ");
    selectedOffering.hidden = false;
    offeringEditor.hidden = true;
    daySuffixOptions.forEach((input) => {
      input.checked = false;
    });
    closeOfferingSuggestions();
    updateRegistrationPreview();
  }

  function renderOfferings() {
    const query = offeringSearch.value.trim().toLocaleUpperCase();
    offeringOptions.replaceChildren();
    offeringNoMatches.hidden = true;
    activeSuggestionIndex = -1;
    offeringSearch.removeAttribute("aria-activedescendant");
    if (!query) {
      currentSuggestions = [];
      closeOfferingSuggestions();
      return;
    }

    currentSuggestions = offerings
      .filter((offering) => offering.code.toLocaleUpperCase().includes(query))
      .slice(0, 8);
    if (!currentSuggestions.length) {
      offeringNoMatches.hidden = false;
    } else {
      currentSuggestions.forEach((offering, index) => {
        const option = document.createElement("button");
        const name = document.createElement("span");
        const details = document.createElement("span");
        const mode = document.createElement("span");

        option.type = "button";
        option.className = "student-offering-suggestion";
        option.tabIndex = -1;
        option.id = `student-offering-option-${index + 1}`;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.dataset.offeringSuggestion = String(index);
        name.className = "student-offering-suggestion__name";
        name.textContent = offering.programName;
        details.className = "student-offering-suggestion__details";
        details.textContent = `${offering.code} · ${offering.campusName}`;
        mode.className = "student-offering-suggestion__mode";
        mode.textContent = offering.mode === "DAY" ? "Day" : "Evening";
        option.append(name, details, mode);
        offeringOptions.append(option);
      });
    }
    offeringSuggestions.hidden = false;
    offeringSearch.setAttribute("aria-expanded", "true");
  }

  function populateOfferings(items) {
    offerings = items;
    renderOfferings();
  }

  async function loadConfirmation() {
    const auth = await initializeStudentAuth();
    if (!auth.authenticated) {
      window.location.replace("/pages/signup/");
      return;
    }

    passwordSetupProgressKey =
      auth.method === "google"
        ? getStudentPasswordSetupProgressKey(auth.keycloak.tokenParsed?.sub)
        : null;
    showMessage("Loading your verified university profile...");
    const data = await studentApiRequest("/api/v1/student/onboarding");
    if (data.registered) {
      await redirectToSignIn(data, false);
      return;
    }

    if (
      auth.method === "google" &&
      !hasCompletedStudentPasswordSetup(passwordSetupProgressKey)
    ) {
      window.location.replace("/pages/signup/");
      return;
    }
    if (
      !data.profile ||
      typeof data.profile.name !== "string" ||
      typeof data.profile.email !== "string" ||
      typeof data.profile.studentNumber !== "string" ||
      !Array.isArray(data.offerings)
    ) {
      throw new Error("The Student API returned an incomplete onboarding response.");
    }

    profile = data.profile;
    confirmationPage.querySelector("#student-name").textContent = profile.name;
    confirmationPage.querySelector("#student-email").textContent = profile.email;
    confirmationPage.querySelector("#student-number").textContent = profile.studentNumber;
    confirmationPage.querySelector("#student-entry-year").textContent = String(profile.entryYear);
    populateOfferings(data.offerings);
    onboardingSection.hidden = false;
    if (!offerings.length) {
      onboardingForm.hidden = true;
      showMessage(
        "There are no open offerings for your entry year yet. Please contact the university.",
        "error",
      );
      return;
    }
    onboardingForm.hidden = false;
    showMessage("Choose the course offering shown on your university placement.");
  }

  offeringSearch.addEventListener("input", renderOfferings);
  offeringSearch.addEventListener("keydown", (event) => {
    const optionsVisible = !offeringSuggestions.hidden && currentSuggestions.length > 0;
    if (event.key === "ArrowDown" && optionsVisible) {
      event.preventDefault();
      setActiveSuggestion(activeSuggestionIndex + 1);
    } else if (event.key === "ArrowUp" && optionsVisible) {
      event.preventDefault();
      setActiveSuggestion(activeSuggestionIndex - 1);
    } else if (event.key === "Enter" && optionsVisible) {
      event.preventDefault();
      const index = activeSuggestionIndex < 0 ? 0 : activeSuggestionIndex;
      if (currentSuggestions[index]) chooseOffering(currentSuggestions[index]);
    } else if (event.key === "Escape" && !offeringSuggestions.hidden) {
      event.preventDefault();
      closeOfferingSuggestions();
    }
  });
  offeringOptions.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Element && event.target.closest("[data-offering-suggestion]")) {
      event.preventDefault();
    }
  });
  offeringOptions.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const option = target?.closest("[data-offering-suggestion]");
    if (!option) return;
    const offering = currentSuggestions[Number(option.dataset.offeringSuggestion)];
    if (offering) chooseOffering(offering);
  });
  document.addEventListener("pointerdown", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest(".student-offering-code-field")) return;
    closeOfferingSuggestions();
  });
  daySuffixOptions.forEach((input) => {
    input.addEventListener("change", updateRegistrationPreview);
  });
  editOfferingButton.addEventListener("click", () => {
    selectedOfferingId = undefined;
    selectedOffering.hidden = true;
    offeringEditor.hidden = false;
    daySuffixOptions.forEach((input) => {
      input.checked = false;
    });
    updateRegistrationPreview();
    offeringSearch.focus();
    renderOfferings();
  });

  onboardingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!onboardingForm.reportValidity()) return;

    const offering = offerings.find((item) => item.id === selectedOfferingId);
    if (!offering) {
      showMessage("Choose an available course offering.", "error");
      return;
    }

    const body = { programOfferingId: offering.id };
    if (offering.mode === "DAY") {
      body.daySuffix = daySuffixField.querySelector(
        'input[name="daySuffix"]:checked',
      )?.value;
    }

    createAccountButton.disabled = true;
    showMessage("Creating your student account...");
    try {
      const result = await studentApiRequest("/api/v1/student/onboarding", {
        method: "POST",
        body,
      });
      if (typeof result.created !== "boolean") {
        throw new Error("The Student API did not confirm whether the account was created.");
      }
      await redirectToSignIn(result, result.created);
    } catch (error) {
      console.error("Student account creation failed.", error);
      showMessage(error.message || "Unable to create the account. Please try again.", "error");
      createAccountButton.disabled = false;
    }
  });

  loadConfirmation().catch((error) => {
    console.error("Unable to load Student enrollment confirmation.", error);
    showMessage(error.message || "Unable to load your student details. Please try again.", "error");
  });
}
