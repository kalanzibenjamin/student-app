// Set false to disable the mock until a real active-session service is connected.
const ATTENDANCE_DEMO_ENABLED = true;
const CHECK_IN_PATH = '/pages/attendance/check-in/';
const demoSession = ATTENDANCE_DEMO_ENABLED
  ? {
      id: 'csn-2101-demo-session',
      courseCode: 'CSN 2101',
      courseName: 'Computer Networks',
      venue: 'ICT Building - Room 2',
      latitude: 0.3476,
      longitude: 32.6293,
      radiusMeters: 150,
    }
  : null;

const page = document.querySelector('.student-layout');
const isCheckInPage = document.body.dataset.page === 'student-attendance-checkin';
const sessionStorageKeys = demoSession
  ? {
      dismissed: `clareon-attendance-dismissed-${demoSession.id}`,
      confirmed: `clareon-attendance-confirmed-${demoSession.id}`,
    }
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

function createAttendancePrompt() {
  const dialog = document.createElement('dialog');
  dialog.className = 'attendance-prompt';
  dialog.setAttribute('aria-labelledby', 'attendance-prompt-title');
  dialog.setAttribute('aria-describedby', 'attendance-prompt-description');
  dialog.innerHTML = `
    <div class="attendance-prompt__card">
      <button class="attendance-prompt__close" type="button" aria-label="Dismiss attendance prompt">
        <i class="fas fa-xmark" aria-hidden="true"></i>
      </button>
      <span class="attendance-prompt__icon" aria-hidden="true">
        <i class="fas fa-location-dot"></i>
      </span>
      <p class="attendance-prompt__eyebrow">Active lecture · Demo</p>
      <h2 id="attendance-prompt-title">Are you present?</h2>
      <p id="attendance-prompt-description" class="attendance-prompt__course"></p>
      <p class="attendance-prompt__venue"></p>
      <p class="attendance-prompt__note">
        Choosing “I’m present” checks this device’s location against the lecture area.
        Your location is not sent to a server or saved.
      </p>
      <p class="attendance-prompt__status" role="status" aria-live="polite"></p>
      <div class="attendance-prompt__actions">
        <button class="attendance-prompt__dismiss" type="button">Not now</button>
        <button class="attendance-prompt__confirm" type="button">
          <i class="fas fa-location-crosshairs" aria-hidden="true"></i>
          <span>I’m present</span>
        </button>
      </div>
    </div>
  </dialog>
  `;

  dialog.querySelector('.attendance-prompt__course').textContent =
    `${demoSession.courseCode} · ${demoSession.courseName}`;
  dialog.querySelector('.attendance-prompt__venue').textContent =
    `${demoSession.venue} · within ${demoSession.radiusMeters} m`;
  document.body.append(dialog);
  return dialog;
}

function openAttendancePrompt() {
  if (!page || !demoSession || isCheckInPage || !window.HTMLDialogElement) return;
  if (readSessionValue(sessionStorageKeys.dismissed) || readSessionValue(sessionStorageKeys.confirmed)) return;

  const dialog = createAttendancePrompt();
  const closeButton = dialog.querySelector('.attendance-prompt__close');
  const dismissButton = dialog.querySelector('.attendance-prompt__dismiss');
  const confirmButton = dialog.querySelector('.attendance-prompt__confirm');
  const status = dialog.querySelector('.attendance-prompt__status');
  let requestNumber = 0;

  const closePrompt = () => {
    requestNumber += 1;
    writeSessionValue(sessionStorageKeys.dismissed, 'true');
    if (dialog.open) dialog.close();
  };

  const setError = (message) => {
    confirmButton.disabled = false;
    confirmButton.querySelector('span').textContent = 'Try again';
    status.textContent = message;
    status.classList.add('is-error');
  };

  const checkLocation = () => {
    if (!navigator.geolocation) {
      setError('Location services are unavailable in this browser.');
      return;
    }

    const activeRequest = ++requestNumber;
    confirmButton.disabled = true;
    confirmButton.querySelector('span').textContent = 'Checking location…';
    status.classList.remove('is-error');
    status.textContent = 'Allow location access to check whether you are near the lecture venue.';

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (activeRequest !== requestNumber || !dialog.open) return;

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
          setError(
            `You appear to be about ${Math.round(distance)} m from the venue. Move closer and try again.`,
          );
          return;
        }

        if (distance + accuracy > demoSession.radiusMeters) {
          setError('Your location is too imprecise near the edge of the check-in area. Try again with a clearer GPS signal.');
          return;
        }

        status.classList.remove('is-error');
        status.textContent = 'Location confirmed. Opening the demo check-in…';
        if (!writeSessionValue(sessionStorageKeys.confirmed, 'true')) {
          setError('This tab could not save the demo check-in state. Please try again.');
          return;
        }
        window.location.assign(CHECK_IN_PATH);
      },
      (error) => {
        if (activeRequest !== requestNumber || !dialog.open) return;

        const messages = {
          1: 'Location access was denied. Allow it in your browser settings, then try again.',
          2: 'Your location could not be determined. Check that location services are enabled and try again.',
          3: 'The location request timed out. Try again when location services are available.',
        };
        setError(messages[error.code] || 'Unable to check your location. Please try again.');
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
    );
  };

  closeButton.addEventListener('click', closePrompt);
  dismissButton.addEventListener('click', closePrompt);
  confirmButton.addEventListener('click', checkLocation);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closePrompt();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closePrompt();
  });

  dialog.showModal();
  closeButton.focus();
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
      'Return to the Attendance page and confirm your presence while the demo session is active.';
    return;
  }

  state.classList.add('attendance-checkin__state--success');
  title.textContent = 'You’re within the check-in area';
  description.textContent =
    'Your location passed the demo distance check. No official attendance record was created.';
}

renderCheckInPage();
openAttendancePrompt();
