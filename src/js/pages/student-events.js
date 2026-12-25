import {
  DEMO_CAMPUS_ATTENDANCE_LOCATION,
  checkCurrentLocation,
  getLocationErrorMessage,
} from '../shared/attendance-location.js';

const eventsPage = document.querySelector('[data-page="student-events"]');

if (eventsPage) {
  const filters = [...eventsPage.querySelectorAll('[data-event-filter]')];
  const events = [...eventsPage.querySelectorAll('[data-event-category]')];
  const count = eventsPage.querySelector('[data-events-count]');
  const empty = eventsPage.querySelector('[data-events-empty]');

  function applyFilter(activeFilter) {
    let visibleCount = 0;

    events.forEach((event) => {
      const isVisible =
        activeFilter === 'all' || event.dataset.eventCategory === activeFilter;
      event.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (count) {
      count.textContent = `${visibleCount} upcoming ${visibleCount === 1 ? 'event' : 'events'}`;
    }
    if (empty) empty.hidden = visibleCount !== 0;
  }

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      const activeFilter = button.dataset.eventFilter;
      filters.forEach((filter) => {
        const isActive = filter === button;
        filter.classList.toggle('is-active', isActive);
        filter.setAttribute('aria-pressed', String(isActive));
      });
      applyFilter(activeFilter);
    });
  });

  applyFilter('all');

  const activeAttendance = eventsPage.querySelector('[data-event-attendance-open="true"]');
  const checkInButton = activeAttendance?.querySelector('[data-event-checkin]');
  const attendanceStatus = activeAttendance?.closest('.event-card')
    ?.querySelector('[data-event-attendance-status]');
  const attendanceKey = `clareon-event-attendance-demo-${activeAttendance?.dataset.eventId}`;

  function setAttendanceStatus(message, isError = false) {
    if (!attendanceStatus) return;
    attendanceStatus.hidden = false;
    attendanceStatus.textContent = message;
    attendanceStatus.classList.toggle('is-error', isError);
  }

  function readDemoAttendance() {
    try {
      return window.sessionStorage.getItem(attendanceKey) === 'true';
    } catch (error) {
      console.warn('Unable to read the event attendance demo state.', error);
      return false;
    }
  }

  function saveDemoAttendance() {
    try {
      window.sessionStorage.setItem(attendanceKey, 'true');
      return true;
    } catch (error) {
      console.warn('Unable to save the event attendance demo state.', error);
      return false;
    }
  }

  if (checkInButton && attendanceStatus) {
    if (readDemoAttendance()) {
      checkInButton.disabled = true;
      checkInButton.querySelector('span').textContent = 'Present (demo)';
      setAttendanceStatus('Location was confirmed for this demo. No official attendance record was created.');
    } else {
      checkInButton.addEventListener('click', () => {
        checkInButton.disabled = true;
        checkInButton.querySelector('span').textContent = 'Checking location…';
        setAttendanceStatus('Allow location access to check whether you are near the event venue.');

        checkCurrentLocation(DEMO_CAMPUS_ATTENDANCE_LOCATION)
          .then(() => {
            if (!saveDemoAttendance()) {
              setAttendanceStatus('This tab could not save the demo check-in. Please try again.', true);
              checkInButton.disabled = false;
              checkInButton.querySelector('span').textContent = 'Try again';
              return;
            }

            checkInButton.querySelector('span').textContent = 'Present (demo)';
            setAttendanceStatus('Location confirmed for this demo. No official attendance record was created.');
          })
          .catch((error) => {
            setAttendanceStatus(getLocationErrorMessage(error, 'event venue'), true);
            checkInButton.disabled = false;
            checkInButton.querySelector('span').textContent = 'Try again';
          });
      });
    }
  }
}
