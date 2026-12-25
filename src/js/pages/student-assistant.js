const assistantPage = document.querySelector('[data-page="student-assistant"]');

if (assistantPage) {
  const form = assistantPage.querySelector('[data-assistant-form]');
  const input = assistantPage.querySelector('[data-assistant-input]');
  const sendButton = assistantPage.querySelector('[data-assistant-send]');
  const thread = assistantPage.querySelector('[data-assistant-thread]');
  const scrollSegments = [...assistantPage.querySelectorAll('[data-assistant-scroll-segment]')];
  const status = assistantPage.querySelector('[data-assistant-status]');
  const studentMain = assistantPage.closest('.student-main');
  const visualViewport = window.visualViewport;

  function updateAssistantViewport() {
    if (!studentMain) return;

    const viewportTop = Math.max(0, visualViewport?.offsetTop || 0);
    const viewportHeight = visualViewport?.height || window.innerHeight;
    const keyboardInset = Math.max(0, window.innerHeight - viewportHeight - viewportTop);

    studentMain.style.setProperty('--assistant-viewport-top', `${viewportTop}px`);
    studentMain.style.setProperty('--assistant-keyboard-inset', `${keyboardInset}px`);
  }

  function updateSendButton() {
    sendButton.disabled = input.value.trim().length === 0;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 128)}px`;
  }

  function updateScrollIndicator() {
    const scrollableDistance = thread.scrollHeight - thread.clientHeight;
    const progress = scrollableDistance > 0 ? thread.scrollTop / scrollableDistance : 0;
    const activeIndex = Math.round(progress * (scrollSegments.length - 1));

    scrollSegments.forEach((segment, index) => {
      segment.classList.toggle('is-active', index === activeIndex);
    });
  }

  input.addEventListener('input', updateSendButton);
  input.addEventListener('keydown', (event) => {
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.isComposing ||
      event.repeat
    ) {
      return;
    }

    event.preventDefault();
    form.requestSubmit();
  });
  thread.addEventListener('scroll', updateScrollIndicator, { passive: true });
  window.addEventListener('resize', updateScrollIndicator);
  window.addEventListener('resize', updateAssistantViewport);
  visualViewport?.addEventListener('resize', updateAssistantViewport);
  visualViewport?.addEventListener('resize', updateScrollIndicator);
  visualViewport?.addEventListener('scroll', updateAssistantViewport);
  input.addEventListener('focus', updateAssistantViewport);
  input.addEventListener('blur', updateAssistantViewport);

  assistantPage.querySelectorAll('[data-assistant-prompt]').forEach((prompt) => {
    prompt.addEventListener('click', () => {
      input.value = prompt.dataset.assistantPrompt;
      updateSendButton();
      input.focus();
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (sendButton.disabled) return;

    const article = document.createElement('article');
    const body = document.createElement('div');
    const meta = document.createElement('div');
    const author = document.createElement('strong');
    const example = document.createElement('span');
    const bubble = document.createElement('div');
    const message = document.createElement('p');

    article.className = 'assistant-message assistant-message--user';
    body.className = 'assistant-message__body';
    meta.className = 'assistant-message__meta';
    author.textContent = 'You';
    example.textContent = 'Preview';
    bubble.className = 'assistant-message__bubble';
    message.textContent = input.value.trim();
    meta.append(author, example);
    bubble.append(message);
    body.append(meta, bubble);
    article.append(body);
    thread.append(article);

    input.value = '';
    updateSendButton();
    thread.scrollTop = thread.scrollHeight;
    updateScrollIndicator();
    status.textContent = "Preview only. The AI service isn't connected, so no reply was generated.";
  });

  updateScrollIndicator();
  updateAssistantViewport();
}
