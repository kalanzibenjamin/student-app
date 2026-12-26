import { studentApiRequest } from '../auth.js';

const notificationsPage = document.querySelector('[data-page="student-notifications"]');

if (notificationsPage) {
  const filters = [...notificationsPage.querySelectorAll('[data-notification-filter]')];
  const list = notificationsPage.querySelector('[data-notification-list]');
  const empty = notificationsPage.querySelector('[data-notification-empty]');
  const markAllButton = notificationsPage.querySelector('[data-mark-all-read]');
  let activeFilter = 'all';
  let notifications = [];

  function formatDate(value) {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  function createNotification(notification) {
    const article = document.createElement('article');
    const icon = document.createElement('span');
    const body = document.createElement('div');
    const meta = document.createElement('span');
    const category = document.createElement('strong');
    const time = document.createElement('time');
    const title = document.createElement('h2');
    const message = document.createElement('p');
    const readButton = document.createElement('button');

    article.className = `notification-item${notification.readAt ? '' : ' is-unread'}`;
    icon.className = 'notification-item__icon notification-item__icon--purple';
    icon.innerHTML = '<i class="fas fa-arrows-left-right" aria-hidden="true"></i>';
    body.className = 'notification-item__body';
    meta.className = 'notification-item__meta';
    category.textContent = notification.type.replaceAll('_', ' ');
    time.dateTime = notification.createdAt;
    time.textContent = formatDate(notification.createdAt);
    meta.append(category, time);
    title.textContent = notification.title;
    message.className = 'notification-item__message';
    message.textContent = notification.message;
    body.append(meta, title, message);

    if (!notification.readAt) {
      readButton.type = 'button';
      readButton.className = 'notification-item__read';
      readButton.setAttribute('aria-label', `Mark ${notification.title} as read`);
      readButton.innerHTML = '<span aria-hidden="true"></span>';
      readButton.addEventListener('click', async () => {
        await markRead(notification.id);
      });
    }

    article.append(icon, body);
    if (!notification.readAt) article.append(readButton);
    return article;
  }

  function visibleNotifications() {
    return notifications.filter((notification) =>
      activeFilter === 'all' ||
      (activeFilter === 'unread' && !notification.readAt) ||
      notification.type === activeFilter
    );
  }

  function render() {
    const visible = visibleNotifications();
    list.replaceChildren(...visible.map(createNotification));
    empty.hidden = visible.length > 0;
    empty.textContent = activeFilter === 'unread'
      ? 'You’re all caught up.'
      : 'No notifications in this view yet.';
    const unreadCount = notifications.filter((notification) => !notification.readAt).length;
    document.querySelectorAll('.student-notification-count').forEach((badge) => {
      badge.dataset.count = String(unreadCount);
      badge.textContent = String(unreadCount);
      badge.hidden = unreadCount === 0;
    });
    markAllButton.disabled = unreadCount === 0;
  }

  async function markRead(notificationId) {
    try {
      await studentApiRequest(
        `/api/v1/student/notifications/${encodeURIComponent(notificationId)}/read`,
        { method: 'PATCH' },
      );
      notifications = notifications.map((notification) =>
        notification.id === notificationId
          ? { ...notification, readAt: new Date().toISOString() }
          : notification
      );
      render();
    } catch (error) {
      console.error('Unable to mark notification read.', error);
      empty.hidden = false;
      empty.textContent = 'This notification could not be marked read. Try again.';
    }
  }

  filters.forEach((button) => {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.notificationFilter;
      filters.forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      render();
    });
  });

  markAllButton.addEventListener('click', async () => {
    const unread = notifications.filter((notification) => !notification.readAt);
    await Promise.all(unread.map((notification) => markRead(notification.id)));
  });

  void studentApiRequest('/api/v1/student/notifications')
    .then((response) => {
      if (!Array.isArray(response?.items)) {
        throw new Error('The notifications API returned an invalid response.');
      }
      notifications = response.items;
      render();
    })
    .catch((error) => {
      console.error('Unable to load student notifications.', error);
      empty.hidden = false;
      empty.textContent = 'Notifications could not be loaded. Try again later.';
    });
}
