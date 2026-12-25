const helpPage = document.querySelector('[data-page="student-help"]');

if (helpPage) {
  const searchInput = helpPage.querySelector('[data-help-search]');
  const clearButton = helpPage.querySelector('[data-help-clear]');
  const faqItems = [...helpPage.querySelectorAll('[data-help-faq]')];
  const emptyMessage = helpPage.querySelector('[data-help-empty]');
  const resultCount = helpPage.querySelector('[data-help-result-count]');

  function filterFaqs() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    let visibleCount = 0;

    faqItems.forEach((item) => {
      const matches = item.textContent.toLocaleLowerCase().includes(query);
      item.hidden = !matches;
      visibleCount += Number(matches);
    });

    emptyMessage.hidden = visibleCount > 0;
    resultCount.textContent = `Showing ${visibleCount} of ${faqItems.length} questions`;
    clearButton.hidden = query.length === 0;
  }

  searchInput.addEventListener('input', filterFaqs);
  clearButton.addEventListener('click', () => {
    searchInput.value = '';
    filterFaqs();
    searchInput.focus();
  });

  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && searchInput.value) {
      searchInput.value = '';
      filterFaqs();
    }
  });

  helpPage.querySelectorAll('.help-faq-question').forEach((button) => {
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      const answer = helpPage.querySelector(`#${button.getAttribute('aria-controls')}`);

      button.setAttribute('aria-expanded', String(!expanded));
      answer.hidden = expanded;
    });
  });
}