const schedulePage = document.querySelector('[data-page="student-schedule"]');

if (schedulePage) {
  const rangeLabel = schedulePage.querySelector('[data-range-label]');
  const currentTime = schedulePage.querySelector('[data-current-time]');
  const dayButtons = [...schedulePage.querySelectorAll('[data-day]')];
  let scheduleColumns = [...schedulePage.querySelectorAll('[data-schedule-day]')];
  const scheduleGrid = schedulePage.querySelector('.schedule-grid');
  const weekdayColumns = new Map(scheduleColumns.map((column, index) => [index + 1, column]));
  const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const weekendColumns = [createEmptyColumn(), createEmptyColumn()];
  const nowIndicator = document.createElement('div');
  const nowLabel = document.createElement('span');
  const toWeekdayIndex = (date) => Math.min((date.getDay() + 6) % 7, 4);
  const startOfWeek = (date) => {
    const monday = new Date(date);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    monday.setHours(0, 0, 0, 0);
    return monday;
  };
  const dateKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  let rangeStart = startOfWeek(new Date());
  let activeDay = toWeekdayIndex(new Date());

  nowIndicator.className = 'schedule-now-indicator';
  nowIndicator.setAttribute('aria-hidden', 'true');
  nowIndicator.append(nowLabel);

  function createEmptyColumn() {
    const column = document.createElement('div');
    const header = document.createElement('header');
    const dayName = document.createElement('span');
    const date = document.createElement('strong');
    const slots = document.createElement('div');

    column.className = 'schedule-column';
    slots.className = 'schedule-slots';
    header.append(dayName, date);
    column.append(header, slots);
    return column;
  }

  function updateCurrentTime() {
    if (!currentTime) return;

    const now = new Date();
    currentTime.dateTime = now.toISOString();
    currentTime.textContent = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const minutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
    const minutesSinceStart = minutesSinceMidnight - 8 * 60;
    const todayColumn = scheduleColumns.find((column) => column.dataset.date === dateKey(now));
    nowIndicator.remove();

    if (!todayColumn || minutesSinceStart < 0 || minutesSinceStart > 14 * 60) return;

    nowIndicator.style.setProperty('--now-offset', `${(minutesSinceStart / 60) * 64}px`);
    nowLabel.textContent = `Now · ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    todayColumn.querySelector('.schedule-slots')?.append(nowIndicator);
  }

  function formatRange(startDate) {
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 4);
    const crossesYear = startDate.getFullYear() !== endDate.getFullYear();
    const start = startDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(crossesYear && { year: 'numeric' }),
    });
    const end = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${start} - ${end}`;
  }

  function updateRange() {
    rangeLabel.textContent = formatRange(rangeStart);
    const visibleColumns = [];
    let weekendColumnIndex = 0;

    dayButtons.forEach((button, index) => {
      const date = new Date(rangeStart);
      date.setDate(date.getDate() + index);
      const dayIndex = date.getDay();
      const dayName = weekdayNames[dayIndex];
      const key = dateKey(date);
      button.querySelector('strong').textContent = String(date.getDate()).padStart(2, '0');
      button.querySelector('span').textContent = dayName.slice(0, 3);
      button.dataset.date = key;

      const column = weekdayColumns.get(dayIndex) || weekendColumns[weekendColumnIndex++];
      column.dataset.scheduleDay = String(index);
      column.dataset.date = key;
      column.querySelector('header span').textContent = dayName;
      column.querySelector('header strong').textContent = String(date.getDate()).padStart(2, '0');
      visibleColumns.push(column);
    });

    weekdayColumns.forEach((column) => column.remove());
    weekendColumns.forEach((column) => column.remove());
    scheduleGrid.append(...visibleColumns);
    scheduleColumns = visibleColumns;
  }

  function setActiveDay(index) {
    activeDay = index;
    dayButtons.forEach((button, buttonIndex) => {
      button.classList.toggle('is-active', buttonIndex === index);
      button.setAttribute('aria-pressed', String(buttonIndex === index));
    });
    scheduleColumns.forEach((column, columnIndex) => {
      column.classList.toggle('is-active', columnIndex === index);
    });
  }

  dayButtons.forEach((button) => {
    button.addEventListener('click', () => setActiveDay(Number(button.dataset.day)));
  });

  schedulePage.querySelectorAll('[data-range-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.rangeAction;
      if (action === 'previous') rangeStart.setDate(rangeStart.getDate() - 1);
      if (action === 'next') rangeStart.setDate(rangeStart.getDate() + 1);
      if (action === 'today') {
        const now = new Date();
        rangeStart = startOfWeek(now);
        activeDay = toWeekdayIndex(now);
      }
      updateRange();
      setActiveDay(activeDay);
      updateCurrentTime();
    });
  });

  updateRange();
  setActiveDay(activeDay);
  updateCurrentTime();
  window.setInterval(updateCurrentTime, 1000);
}
