const assignmentsPage = document.querySelector('[data-page="student-assignments"]');

if (assignmentsPage) {
  const buttons = [...assignmentsPage.querySelectorAll('[data-assignment-filter]')];
  const assignments = [...assignmentsPage.querySelectorAll('[data-assignment-status]')];
  const courseFilter = assignmentsPage.querySelector('[data-assignment-course]');
  const emptyState = assignmentsPage.querySelector('[data-assignment-empty]');
  let selectedStatus = 'all';

  const updateAssignmentCountdowns = () => {
    assignments
      .filter((assignment) => assignment.dataset.assignmentStatus === 'ongoing')
      .forEach((assignment) => {
        const countdown = assignment.querySelector('[data-assignment-countdown]');
        const dueAt = assignment.dataset.dueAt;
        if (!countdown || !dueAt) return;

        const dueDate = new Date(dueAt);
        if (Number.isNaN(dueDate.getTime())) {
          countdown.textContent = 'Due date unavailable';
          return;
        }

        const now = new Date();
        const nowDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const dueDay = Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
        const daysRemaining = Math.max(0, Math.ceil((dueDay - nowDay) / 86400000));
        const label = daysRemaining === 1 ? '1 day left' : `${daysRemaining} days left`;

        countdown.textContent = label;
        countdown.setAttribute('aria-label', `Expires in ${label}`);
      });
  };

  updateAssignmentCountdowns();
  window.setInterval(updateAssignmentCountdowns, 60 * 60 * 1000);

  const applyFilters = () => {
    let visibleCount = 0;
    assignments.forEach((assignment) => {
      const matchesStatus =
        selectedStatus === 'all' || assignment.dataset.assignmentStatus === selectedStatus;
      const matchesCourse =
        !courseFilter || courseFilter.value === 'all' || assignment.dataset.courseUnit === courseFilter.value;
      assignment.hidden = !matchesStatus || !matchesCourse;
      if (!assignment.hidden) visibleCount += 1;
    });

    if (emptyState) emptyState.hidden = visibleCount > 0;
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      selectedStatus = button.dataset.assignmentFilter || 'all';
      buttons.forEach((item) => {
        const isActive = item === button;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-pressed', String(isActive));
      });
      applyFilters();
    });
  });

  courseFilter?.addEventListener('change', applyFilters);
}
