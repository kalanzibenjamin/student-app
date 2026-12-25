export function storeStudentProfile(student) {
  try {
    localStorage.setItem("clareon-current-student", JSON.stringify({
      name: student.name,
      registrationNumber: student.registrationNumber,
      studentNumber: student.studentNumber,
      email: student.email,
    }));
  } catch (error) {
    console.warn("Unable to save the student portal display profile.", error);
  }
}
