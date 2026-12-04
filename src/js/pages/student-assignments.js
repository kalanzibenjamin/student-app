const assignmentsPage = document.querySelector('[data-page="student-assignments"]');

if (assignmentsPage) {
  const buttons = [...assignmentsPage.querySelectorAll('[data-assignment-filter]')];
  const assignments = [...assignmentsPage.querySelectorAll('[data-assignment-status]')];
  const courseFilter = assignmentsPage.querySelector('[data-assignment-course]');
  const emptyState = assignmentsPage.querySelector('[data-assignment-empty]');
  let selectedStatus = 'all';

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
