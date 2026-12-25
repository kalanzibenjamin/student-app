const materialsPage = document.querySelector('[data-page="student-course-materials"]');

if (materialsPage) {
  const search = materialsPage.querySelector('[data-material-search]');
  const filter = materialsPage.querySelector('[data-material-filter]');
  const units = [...materialsPage.querySelectorAll('.materials-unit')];
  const resources = [...materialsPage.querySelectorAll('.materials-resource')];
  const empty = materialsPage.querySelector('[data-material-empty]');
  const requestedResourceId = new URLSearchParams(window.location.search).get('resource');
  const requestedResource = resources.find(
    (resource) =>
      resource.dataset.resourceId === requestedResourceId &&
      resource.dataset.resourceType === 'assignment',
  );
  let selectedResourceId = requestedResource?.dataset.resourceId || null;

  if (requestedResource && filter) {
    filter.value = 'assignment';
    filter.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function applyFilters() {
    const query = search?.value.trim().toLowerCase() || '';
    const type = filter?.value || 'all';
    let visibleResources = 0;

    resources.forEach((resource) => {
      const matchesType = type === 'all' || resource.dataset.resourceType === type;
      const matchesSelectedResource =
        !selectedResourceId || resource.dataset.resourceId === selectedResourceId;
      const searchableText = `${resource.dataset.resourceName} ${resource.closest('.materials-unit').dataset.unit} ${resource.textContent}`.toLowerCase();
      const matchesQuery = !query || searchableText.includes(query);
      resource.hidden = !(matchesType && matchesQuery && matchesSelectedResource);
      if (!resource.hidden) visibleResources += 1;
    });

    units.forEach((unit) => {
      unit.hidden = !unit.querySelector('.materials-resource:not([hidden])');
    });

    if (empty) empty.hidden = visibleResources !== 0;
  }

  const clearDeepLinkSelection = () => {
    selectedResourceId = null;
    applyFilters();
  };

  search?.addEventListener('input', clearDeepLinkSelection);
  filter?.addEventListener('change', clearDeepLinkSelection);
  applyFilters();
}
