const studentAccountNoticeKey = "kyu-student-account-notice";
const studentAccountNoticeValues = new Set(["created", "ready"]);

export function getStudentPasswordSetupProgressKey(subject) {
  return typeof subject === "string" && subject
    ? `kyu-student-onboarding-password-set:${subject}`
    : null;
}

export function hasCompletedStudentPasswordSetup(key) {
  if (!key) return false;
  try {
    return window.sessionStorage.getItem(key) === "complete";
  } catch (error) {
    console.warn("Unable to read Student Portal signup progress.", error);
    return false;
  }
}

export function markStudentPasswordSetupComplete(key) {
  if (!key) return;
  try {
    window.sessionStorage.setItem(key, "complete");
  } catch (error) {
    console.warn("Unable to save Student Portal signup progress.", error);
  }
}

export function clearStudentPasswordSetupProgress(key) {
  if (!key) return;
  try {
    window.sessionStorage.removeItem(key);
  } catch (error) {
    console.warn("Unable to clear Student Portal signup progress.", error);
  }
}

export function saveStudentAccountNotice(notice) {
  if (!studentAccountNoticeValues.has(notice)) {
    throw new Error("Invalid Student Portal account notice.");
  }
  try {
    window.sessionStorage.setItem(studentAccountNoticeKey, notice);
    return true;
  } catch (error) {
    console.warn("Unable to save the Student Portal sign-in notice.", error);
    return false;
  }
}

export function getStudentAccountNotice() {
  try {
    const notice = window.sessionStorage.getItem(studentAccountNoticeKey);
    return studentAccountNoticeValues.has(notice) ? notice : null;
  } catch (error) {
    console.warn("Unable to read the Student Portal sign-in notice.", error);
    return null;
  }
}

export function clearStudentAccountNotice() {
  try {
    window.sessionStorage.removeItem(studentAccountNoticeKey);
  } catch (error) {
    console.warn("Unable to clear the Student Portal sign-in notice.", error);
  }
}
