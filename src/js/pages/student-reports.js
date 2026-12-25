const reportsPage = document.querySelector('[data-page="student-reports"]');

if (reportsPage) {
  const form = reportsPage.querySelector('[data-report-form]');
  const status = reportsPage.querySelector('[data-report-status]');

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!status) return;

    status.textContent =
      'Demo only: your report was not sent or saved. A live portal would provide a reference number and status here.';
    status.hidden = false;
  });
}
