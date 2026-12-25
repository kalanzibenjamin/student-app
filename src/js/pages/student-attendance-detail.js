const detailPage = document.querySelector('[data-page="student-attendance-detail"]');

if (detailPage) {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code")?.trim();
  const name = params.get("name")?.trim();

  if (code) {
    detailPage.querySelectorAll("[data-detail-code]").forEach((element) => {
      element.textContent = code;
    });
  }
  if (name) {
    detailPage.querySelectorAll("[data-detail-name]").forEach((element) => {
      element.textContent = name;
    });
    document.title = `${name} Attendance | Student Portal`;
  }
}
