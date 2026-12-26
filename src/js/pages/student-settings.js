import { getTheme, setTheme } from '../components/theme.js';
import { studentApiRequest } from '../auth.js';

const settingsPage = document.querySelector('[data-page="student-settings"]');

if (settingsPage) {
  const themeChoices = [...settingsPage.querySelectorAll('[data-theme-choice]')];
  const languageSelect = settingsPage.querySelector('[data-setting-language]');
  const attendanceNotifications = settingsPage.querySelector('[data-setting-attendance-notifications]');
  const assignmentReminders = settingsPage.querySelector('[data-setting-assignment-reminders]');
  const alternateToggle = settingsPage.querySelector('[data-setting-alternate]');
  const alternationSettings = settingsPage.querySelector('[data-alternation-settings]');
  const alternationStatus = settingsPage.querySelector('[data-alternation-status]');
  let alternationView = null;
  const locationToggle = settingsPage.querySelector('[data-location-toggle]');

  function updateThemeChoices() {
    let storedTheme = localStorage.getItem('clareon-theme');
    if (!storedTheme) storedTheme = 'system';

    themeChoices.forEach((choice) => {
      const selected = choice.dataset.themeChoice === storedTheme;
      choice.classList.toggle('is-active', selected);
      choice.setAttribute('aria-checked', String(selected));
    });
  }

  themeChoices.forEach((choice) => {
    choice.addEventListener('click', () => {
      setTheme(choice.dataset.themeChoice);
      updateThemeChoices();
    });
  });

  const savedLanguage = localStorage.getItem('clareon-language') || 'en';
  if (languageSelect) {
    languageSelect.value = savedLanguage;
    languageSelect.addEventListener('change', () => {
      localStorage.setItem('clareon-language', languageSelect.value);
    });
  }

  attendanceNotifications.checked =
    localStorage.getItem('clareon-attendance-notifications') !== 'false';
  assignmentReminders.checked =
    localStorage.getItem('clareon-assignment-reminders') !== 'false';

  attendanceNotifications.addEventListener('change', () => {
    localStorage.setItem(
      'clareon-attendance-notifications',
      String(attendanceNotifications.checked),
    );
  });

  assignmentReminders.addEventListener('change', () => {
    localStorage.setItem(
      'clareon-assignment-reminders',
      String(assignmentReminders.checked),
    );
  });

  function renderAlternation(view) {
    if (
      !view ||
      typeof view.eligible !== 'boolean' ||
      typeof view.canChange !== 'boolean' ||
      !Number.isInteger(view.remainingChanges) ||
      !Number.isInteger(view.maxChanges)
    ) {
      throw new Error('The Academic API returned an invalid session alternation response.');
    }

    if (!view.eligible) {
      alternationSettings.hidden = true;
      return;
    }
    if (
      !['Day', 'Evening'].includes(view.homeSession) ||
      !['Day', 'Evening'].includes(view.currentSession)
    ) {
      throw new Error('The Academic API returned an invalid session alternation response.');
    }

    alternationView = view;
    alternationSettings.hidden = false;
    alternateToggle.checked = view.currentSession !== view.homeSession;
    alternateToggle.disabled = !view.canChange;
    const targetSession = view.homeSession === 'Day' ? 'Evening' : 'Day';
    alternateToggle.setAttribute('aria-label', `Switch to ${targetSession} sessions`);
    alternationStatus.textContent = view.canChange
      ? `${view.currentSession} session selected. ${view.remainingChanges} of ${view.maxChanges} changes remaining this semester.`
      : `Session changes are paused. You are currently in the ${view.currentSession} cohort.`;
  }

  async function loadAlternation() {
    try {
      const view = await studentApiRequest('/api/v1/student/alternation');
      renderAlternation(view);
    } catch (error) {
      alternationSettings.hidden = false;
      alternateToggle.disabled = true;
      alternationStatus.textContent =
        error instanceof Error ? error.message : 'Unable to check session alternation.';
      alternationStatus.dataset.state = 'error';
      console.error('Unable to load student session alternation.', error);
    }
  }

  alternateToggle.addEventListener('change', async () => {
    const previousValue = !alternateToggle.checked;
    alternateToggle.disabled = true;
    alternationStatus.textContent = 'Updating your study session…';
    const homeSession = alternationView.homeSession;
    const targetSession = alternateToggle.checked
      ? homeSession === 'Day' ? 'Evening' : 'Day'
      : homeSession;
    try {
      const view = await studentApiRequest('/api/v1/student/alternation', {
        method: 'POST',
        body: { targetSession },
      });
      alternationStatus.dataset.state = '';
      renderAlternation(view);
    } catch (error) {
      alternateToggle.checked = previousValue;
      alternateToggle.disabled = !alternationView?.canChange;
      alternationStatus.textContent =
        error instanceof Error ? error.message : 'Unable to update your study session.';
      alternationStatus.dataset.state = 'error';
      console.error('Unable to change student session alternation.', error);
    }
  });

  void loadAlternation();

  async function requestLocation() {
    if (!navigator.geolocation) {
      locationToggle.querySelector('span').textContent = 'Unavailable';
      locationToggle.disabled = true;
      return;
    }

    locationToggle.disabled = true;
    locationToggle.querySelector('span').textContent = 'Requesting';

    navigator.geolocation.getCurrentPosition(
      () => {
        localStorage.setItem('clareon-location-enabled', 'true');
        locationToggle.querySelector('span').textContent = 'Enabled';
        locationToggle.classList.add('is-active');
      },
      () => {
        localStorage.setItem('clareon-location-enabled', 'false');
        locationToggle.querySelector('span').textContent = 'Enable';
        locationToggle.classList.remove('is-active');
        locationToggle.disabled = false;
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }

  if (localStorage.getItem('clareon-location-enabled') === 'true') {
    locationToggle.querySelector('span').textContent = 'Enabled';
    locationToggle.classList.add('is-active');
  }

  locationToggle.addEventListener('click', requestLocation);
  updateThemeChoices();
  getTheme();
}
