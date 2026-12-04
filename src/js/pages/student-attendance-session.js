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
      latitude: 0.3476,
      longitude: 32.6293,
      radiusMeters: 150,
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

function distanceBetweenMeters(latitudeA, longitudeA, latitudeB, longitudeB) {
  const earthRadiusMeters = 6_371_000;
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(latitudeB - latitudeA);
  const longitudeDifference = toRadians(longitudeB - longitudeA);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(latitudeA)) *
      Math.cos(toRadians(latitudeB)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function setScheduleFeedback(status, message, isError = false) {
  status.hidden = false;
  status.textContent = message;
  status.classList.toggle('is-error', isError);
}

function checkScheduleLocation(button, status) {
  if (!navigator.geolocation) {
    setScheduleFeedback(status, 'Location services are unavailable in this browser.', true);
    return;
  }

  button.disabled = true;
  button.querySelector('span').textContent = 'Checking location…';
  setScheduleFeedback(status, 'Allow location access to check whether you are near the lecture venue.');

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const distance = distanceBetweenMeters(
        position.coords.latitude,
        position.coords.longitude,
        demoSession.latitude,
        demoSession.longitude,
      );
      const accuracy = Number.isFinite(position.coords.accuracy)
        ? position.coords.accuracy
        : 0;

      if (distance > demoSession.radiusMeters) {
        setScheduleFeedback(
          status,
          `You appear to be about ${Math.round(distance)} m from the venue. Move closer and try again.`,
          true,
        );
        button.disabled = false;
        button.querySelector('span').textContent = 'Try again';
        return;
      }

      if (distance + accuracy > demoSession.radiusMeters) {
        setScheduleFeedback(
          status,
          'Your location is too imprecise near the edge of the check-in area. Try again with a clearer GPS signal.',
          true,
        );
        button.disabled = false;
        button.querySelector('span').textContent = 'Try again';
        return;
      }

      if (!writeSessionValue(sessionStorageKeys.confirmed, 'true')) {
        setScheduleFeedback(status, 'This tab could not save the demo check-in state. Please try again.', true);
        button.disabled = false;
        button.querySelector('span').textContent = 'Try again';
        return;
      }

      setScheduleFeedback(status, 'Location confirmed. Opening the demo check-in…');
      window.location.assign(CHECK_IN_PATH);
    },
    (error) => {
      const messages = {
        1: 'Location access was denied. Allow it in your browser settings, then try again.',
        2: 'Your location could not be determined. Check that location services are enabled and try again.',
        3: 'The location request timed out. Try again when location services are available.',
      };
      setScheduleFeedback(
        status,
        messages[error.code] || 'Unable to check your location. Please try again.',
        true,
      );
      button.disabled = false;
      button.querySelector('span').textContent = 'Try again';
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
  );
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
