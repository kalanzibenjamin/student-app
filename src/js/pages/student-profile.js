import { studentApiRequest } from "../auth.js";

const profilePage = document.querySelector('[data-page="student-profile"]');

if (profilePage) {
  const status = profilePage.querySelector("[data-profile-status]");
  const setValues = (selector, value) => {
    profilePage.querySelectorAll(selector).forEach((element) => {
      element.textContent = value;
    });
  };
  const displayValue = (value) => {
    if (typeof value === "number") return String(value);
    return typeof value === "string" && value.trim() ? value.trim() : "Not available";
  };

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
}
