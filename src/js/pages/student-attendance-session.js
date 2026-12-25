import {
  DEMO_CAMPUS_ATTENDANCE_LOCATION,
  checkCurrentLocation,
  getLocationErrorMessage,
} from '../shared/attendance-location.js';

// Set false to disable the mock until a real active-session service is connected.
const ATTENDANCE_DEMO_ENABLED = true;
const CHECK_IN_PATH = '/pages/attendance/check-in/';
const demoSession = ATTENDANCE_DEMO_ENABLED
  ? {
      id: 'dbs-2301-demo-session',
      eventKey: 'dbs-2301-monday',
      courseCode: 'DBS 2301',
      courseName: 'Database Systems',
      venue: 'ICT Building - Room 2',
      ...DEMO_CAMPUS_ATTENDANCE_LOCATION,
    }
  : null;

const page = document.querySelector('.student-layout');
const isCheckInPage = document.body.dataset.page === 'student-attendance-checkin';
const sessionStorageKeys = demoSession
  ? { confirmed: `clareon-attendance-confirmed-${demoSession.id}` }
  : null;

function readSessionValue(key) {
  try {
    return window.sessionStorage.getItem(key);
  } catch (error) {
    console.warn('Unable to read the attendance demo session state.', error);
    return null;
  }
}

function writeSessionValue(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn('Unable to save the attendance demo session state.', error);
    return false;
  }
}

function setScheduleFeedback(status, message, isError = false) {
  status.hidden = false;
  status.textContent = message;
  status.classList.toggle('is-error', isError);
}

function checkScheduleLocation(button, status) {
  button.disabled = true;
  button.querySelector('span').textContent = 'Checking location…';
  setScheduleFeedback(status, 'Allow location access to check whether you are near the lecture venue.');

  checkCurrentLocation(demoSession)
    .then(() => {
      if (!writeSessionValue(sessionStorageKeys.confirmed, 'true')) {
        setScheduleFeedback(status, 'This tab could not save the demo check-in state. Please try again.', true);
        button.disabled = false;
        button.querySelector('span').textContent = 'Try again';
        return;
      }

      setScheduleFeedback(status, 'Location confirmed. Opening the demo check-in…');
      window.location.assign(CHECK_IN_PATH);
    })
    .catch((error) => {
      setScheduleFeedback(status, getLocationErrorMessage(error), true);
      button.disabled = false;
      button.querySelector('span').textContent = 'Try again';
    });
}

function renderScheduleCheckIn() {
  const pageType = document.body.dataset.page;
  if (!page || !demoSession || !['student-schedule', 'student-dashboard'].includes(pageType)) return;

  const activeLecture = page.querySelector(`[data-schedule-event="${demoSession.eventKey}"]`);
  const button = activeLecture?.querySelector('[data-schedule-checkin]');
  const statusSelector = pageType === 'student-dashboard'
    ? '[data-dashboard-checkin-status]'
    : '[data-schedule-checkin-status]';
  const status = page.querySelector(statusSelector);
  if (!button || !status) return;

  button.hidden = false;
  if (readSessionValue(sessionStorageKeys.confirmed) === 'true') {
    button.disabled = true;
    button.querySelector('span').textContent = 'Checked in (demo)';
    setScheduleFeedback(status, 'Your location passed the demo check. No official attendance record was created.');
    return;
  }

  button.addEventListener('click', () => checkScheduleLocation(button, status));
}

function renderCheckInPage() {
  const activeSessionStatus = document.querySelector('[data-active-session-status]');
  if (activeSessionStatus && demoSession) activeSessionStatus.textContent = 'Active';

  if (!isCheckInPage) return;

  const state = document.querySelector('[data-checkin-state]');
  const title = document.querySelector('[data-checkin-title]');
  const description = document.querySelector('[data-checkin-description]');
  const course = document.querySelector('[data-checkin-course]');
  const venue = document.querySelector('[data-checkin-venue]');

  if (!demoSession) {
    state.classList.add('attendance-checkin__state--waiting');
    title.textContent = 'No active lecture session';
    description.textContent = 'There is no active attendance demo session right now.';
    course.textContent = 'No active course';
    venue.textContent = 'Venue unavailable';
    return;
  }

  const confirmed = readSessionValue(sessionStorageKeys.confirmed) === 'true';

  course.textContent = `${demoSession.courseCode} · ${demoSession.courseName}`;
  venue.textContent = demoSession.venue;
  if (!confirmed) {
    state.classList.add('attendance-checkin__state--waiting');
    title.textContent = 'No check-in to show';
    description.textContent =
      'Return to the Schedule page and check in from the active lecture while the demo session is active.';
    return;
  }

  state.classList.add('attendance-checkin__state--success');
  title.textContent = 'You’re within the check-in area';
  description.textContent =
    'Your location passed the demo distance check. No official attendance record was created.';
}

renderCheckInPage();
renderScheduleCheckIn();
