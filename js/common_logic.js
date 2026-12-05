/* =========================================================
   Конференции.РФ — общий скрипт (js/common_logic.js)
   Хранилище: localStorage (users, applications) и
   sessionStorage (currentUser, nextPageNotification)
   ========================================================= */

/* ---------- Вспомогательные функции хранилища ---------- */
function getUsers() {
  try { return JSON.parse(localStorage.getItem('users')) || []; }
  catch (e) { return []; }
}
function saveUsers(users) { localStorage.setItem('users', JSON.stringify(users)); }

function getApplications() {
  try { return JSON.parse(localStorage.getItem('applications')) || []; }
  catch (e) { return []; }
}
function saveApplications(apps) {
  localStorage.setItem('applications', JSON.stringify(apps));
}

function getCurrentUser() {
  try { return JSON.parse(sessionStorage.getItem('currentUser')); }
  catch (e) { return null; }
}
function setCurrentUser(user) {
  sessionStorage.setItem('currentUser', JSON.stringify(user));
}
function logout() {
  sessionStorage.removeItem('currentUser');
  showNotification('Вы вышли из системы.', 'info');
  sessionStorage.setItem('nextPageNotification', JSON.stringify({
    text: 'Вы вышли из системы.', type: 'info'
  }));
  window.location.href = 'index.html';
}

/* ---------- Всплывающие уведомления ---------- */
let notificationTimer = null;
function showNotification(text, type) {
  const el = document.getElementById('notification');
  if (!el) return;
  el.textContent = text;
  el.className = 'notification show ' + (type || 'info');
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 3500);
}
function showNotificationFromStorage() {
  const raw = sessionStorage.getItem('nextPageNotification');
  if (!raw) return;
  sessionStorage.removeItem('nextPageNotification');
  try {
    const n = JSON.parse(raw);
    showNotification(n.text, n.type);
  } catch (e) { /* игнорируем */ }
}

/* ---------- Список помещений (для карусели) ---------- */
const ROOMS = [
  {
    name: 'Аудитория',
    file: 'img/auditoriya.webp',
    desc: 'Учебный класс с проектором и экраном'
  },
  {
    name: 'Коворкинг',
    file: 'img/kovorking.webp',
    desc: 'Гибкое пространство для обсуждений'
  },
  {
    name: 'Кинозал',
    file: 'img/kinozal.webp',
    desc: 'Просторный зал с большим экраном'
  }
];

const STATUSES = ['Новая', 'Мероприятие назначено', 'Завершено'];
const PAYMENTS = ['При очном посещении', 'Перевод по СБП'];

/* ---------- Валидация ---------- */
function setError(input, message) {
  input.classList.add('invalid');
  const errBox = document.getElementById(input.id + 'Error');
  if (errBox) errBox.textContent = message;
}
function clearError(input) {
  input.classList.remove('invalid');
  const errBox = document.getElementById(input.id + 'Error');
  if (errBox) errBox.textContent = '';
}

function validateLoginField(input) {
  const v = input.value.trim();
  if (!/^[a-zA-Z0-9]{6,}$/.test(v)) {
    setError(input, 'Логин: только латиница и цифры, не менее 6 символов.');
    return false;
  }
  clearError(input);
  return true;
}
function validatePasswordField(input) {
  const v = input.value;
  if (v.length < 8) {
    setError(input, 'Пароль: минимум 8 символов.');
    return false;
  }
  clearError(input);
  return true;
}
function validateConfirmField(passwordInput, confirmInput) {
  if (confirmInput.value !== passwordInput.value) {
    setError(confirmInput, 'Пароли не совпадают.');
    return false;
  }
  clearError(confirmInput);
  return true;
}
function validateFullNameField(input) {
  const v = input.value.trim();
  if (!v || !/^[А-ЯЁа-яё\s]+$/.test(v)) {
    setError(input, 'ФИО: только кириллица и пробелы.');
    return false;
  }
  clearError(input);
  return true;
}
function normalizePhone(value) {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('7') && digits.length === 11) digits = '8' + digits.slice(1);
  return digits;
}
function validatePhoneField(input) {
  const raw = input.value.trim();
  const okFormat =
    /^8\(\d{3}\)\d{3}-\d{2}-\d{2}$/.test(raw) ||
    /^\+7\d{10}$/.test(raw) ||
    /^8\d{10}$/.test(raw);
  if (!okFormat || normalizePhone(raw).length !== 11) {
    setError(input, 'Телефон: формат 8(XXX)XXX-XX-XX или +7XXXXXXXXXX.');
    return false;
  }
  input.value = normalizePhone(raw);
  clearError(input);
  return true;
}
function validateEmailField(input) {
  const v = input.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
    setError(input, 'Email: введите адрес в формате name@domain.ru');
    return false;
  }
  clearError(input);
  return true;
}

/* ---------- Показ / скрытие пароля ---------- */
function initializePasswordToggles() {
  const toggles = [
    { inputId: 'passwordInput',   toggleId: 'toggleLoginPassword' },
    { inputId: 'regPassword',     toggleId: 'toggleRegPassword' },
    { inputId: 'regConfirmPassword', toggleId: 'toggleRegConfirmPassword' }
  ];
  toggles.forEach(t => {
    const input = document.getElementById(t.inputId);
    const toggle = document.getElementById(t.toggleId);
    if (!input || !toggle) return;
    toggle.addEventListener('click', () => {
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      toggle.textContent = isHidden ? '\u{1F441}' : '\u{1F441}\u{200D}\u{1F5E8}';
    });
  });
}

/* =========================================================
   Страница регистрации
   ========================================================= */
function setupRegisterPage() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const login = document.getElementById('regLogin');
  const password = document.getElementById('regPassword');
  const confirm = document.getElementById('regConfirmPassword');
  const fullName = document.getElementById('regFullName');
  const phone = document.getElementById('regPhone');
  const email = document.getElementById('regEmail');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const ok =
      validateLoginField(login) &
      validatePasswordField(password) &
      validateConfirmField(password, confirm) &
      validateFullNameField(fullName) &
      validatePhoneField(phone) &
      validateEmailField(email);
    if (!ok) {
      showNotification('Проверьте правильность заполнения полей.', 'error');
      return;
    }

    const users = getUsers();
    if (users.some(u => u.login.toLowerCase() === login.value.trim().toLowerCase())) {
      setError(login, 'Такой логин уже занят.');
      showNotification('Логин уже занят. Придумайте другой.', 'error');
      return;
    }

    users.push({
      login: login.value.trim(),
      password: password.value,
      fullName: fullName.value.trim(),
      phone: phone.value.trim(),
      email: email.value.trim()
    });
    saveUsers(users);

    showNotification('Пользователь создан. Теперь войдите в систему.', 'success');
    sessionStorage.setItem('nextPageNotification', JSON.stringify({
      text: 'Регистрация прошла успешно. Войдите в систему.', type: 'success'
    }));
    window.location.href = 'index.html';
  });
}

/* =========================================================
   Страница авторизации
   ========================================================= */
function setupLoginPage() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const loginInput = document.getElementById('loginInput');
  const passwordInput = document.getElementById('passwordInput');

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const login = loginInput.value.trim();
    const password = passwordInput.value;

    /* ----- 1) Исключение для администратора -----
       Проверяем ДО валидации, чтобы короткий пароль Demo77 проходил. */
    if (login === 'Conf2027' && password === 'Demo77') {
      clearError(loginInput);
      clearError(passwordInput);
      setCurrentUser({ login: 'Conf2027', fullName: 'Администратор', isAdmin: true });
      showNotification('Вход администратора выполнен.', 'success');
      sessionStorage.setItem('nextPageNotification', JSON.stringify({
        text: 'Вход администратора выполнен.', type: 'success'
      }));
      window.location.href = 'admin.html';
      return;
    }

    /* ----- 2) Обычная валидация для остальных ----- */
    let valid = validateLoginField(loginInput);
    valid = validatePasswordField(passwordInput) && valid;
    if (!valid) {
      showNotification('Проверьте правильность заполнения полей.', 'error');
      return;
    }

    const user = getUsers().find(u => u.login.toLowerCase() === login.toLowerCase());
    if (!user || user.password !== password) {
      showNotification('Неверный логин или пароль.', 'error');
      setError(passwordInput, 'Проверьте логин и пароль.');
      return;
    }

    setCurrentUser(user);
    sessionStorage.setItem('nextPageNotification', JSON.stringify({
      text: 'Здравствуйте, ' + user.fullName + '!', type: 'success'
    }));
    window.location.href = 'applications.html';
  });
}

/* =========================================================
   Страница просмотра заявок (личный кабинет)
   ========================================================= */
function setupApplicationsPage() {
  const tableBody = document.getElementById('applicationsList');
  if (!tableBody) return;

  const user = getCurrentUser();
  if (!user || user.isAdmin) {
    window.location.href = 'index.html';
    return;
  }

  const nameEl = document.getElementById('currentUserName');
  if (nameEl) nameEl.textContent = user.fullName;

  const apps = getApplications().filter(a => a.userLogin === user.login);
  renderUserApplications(tableBody, apps);

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  const createBtn = document.getElementById('createAppBtn');
  if (createBtn) createBtn.addEventListener('click', () => {
    window.location.href = 'create_application.html';
  });

  const overlay = document.getElementById('reviewOverlay');
  const textarea = document.getElementById('reviewText');
  const saveBtn = document.getElementById('saveReviewBtn');
  const cancelBtn = document.getElementById('cancelReviewBtn');
  let reviewAppId = null;

  function openReview(appId, current) {
    reviewAppId = appId;
    if (textarea) textarea.value = current || '';
    if (overlay) overlay.classList.add('open');
  }
  function closeReview() { if (overlay) overlay.classList.remove('open'); }

  if (saveBtn) saveBtn.addEventListener('click', () => {
    const all = getApplications();
    const app = all.find(a => a.id === reviewAppId);
    if (app) {
      app.review = (textarea ? textarea.value.trim() : '');
      saveApplications(all);
    }
    closeReview();
    showNotification('Отзыв сохранён. Спасибо!', 'success');
    renderUserApplications(tableBody,
      getApplications().filter(a => a.userLogin === user.login));
  });
  if (cancelBtn) cancelBtn.addEventListener('click', closeReview);
  if (overlay) overlay.addEventListener('click', e => { if (e.target === overlay) closeReview(); });

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-review]');
    if (!btn || btn.disabled) return;
    const id = Number(btn.getAttribute('data-review'));
    const app = getApplications().find(a => a.id === id);
    if (app) openReview(id, app.review || '');
  });
}

function renderUserApplications(tbody, apps) {
  tbody.innerHTML = '';
  if (!apps.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 7;
    cell.textContent = 'Заявок пока нет. Нажмите «Создать новую заявку».';
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }
  apps.forEach(app => {
    const tr = document.createElement('tr');
    const done = app.status === 'Завершено';
    const reviewBtn = document.createElement('button');
    reviewBtn.type = 'button';
    reviewBtn.textContent = app.review ? 'Изменить отзыв' : 'Оставить отзыв';
    reviewBtn.disabled = !done;
    reviewBtn.setAttribute('data-review', app.id);
    if (!done) reviewBtn.title = 'Отзыв можно оставить только после завершения мероприятия';

    const cells = [app.id, app.room, app.date, app.time, app.payment, app.status];
    cells.forEach(text => {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    });
    const reviewTd = document.createElement('td');
    reviewTd.appendChild(reviewBtn);
    if (done && app.review) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = '«' + app.review + '»';
      reviewTd.appendChild(p);
    }
    tr.appendChild(reviewTd);
    tbody.appendChild(tr);
  });
}

/* =========================================================
   Страница формирования заявки + карусель выбора зала
   ========================================================= */
function setupCreateApplicationPage() {
  const form = document.getElementById('applicationForm');
  if (!form) return;

  const user = getCurrentUser();
  if (!user || user.isAdmin) {
    window.location.href = 'index.html';
    return;
  }

  const nameEl = document.getElementById('currentUserName');
  if (nameEl) nameEl.textContent = user.fullName;

  /* ----- Карусель залов ----- */
  const track = document.getElementById('roomTrack');
  const dotsBox = document.getElementById('roomDots');
  const select = document.getElementById('roomSelect');
  const prevBtn = document.getElementById('roomPrev');
  const nextBtn = document.getElementById('roomNext');
  let index = 0;

  if (track && dotsBox && select) {
    ROOMS.forEach((room, i) => {
      const slide = document.createElement('div');
      slide.className = 'carousel-slide' + (i === 0 ? ' selected' : '');
      slide.setAttribute('data-index', i);

      const img = document.createElement('img');
      img.src = room.file;
      img.alt = room.name;
      img.onerror = () => { img.style.display = 'none'; };

      const caption = document.createElement('div');
      caption.className = 'slide-caption';
      const name = document.createElement('div');
      name.className = 'slide-name';
      name.textContent = room.name;
      const desc = document.createElement('div');
      desc.className = 'slide-desc';
      desc.textContent = room.desc;
      caption.appendChild(name);
      caption.appendChild(desc);
      slide.appendChild(img);
      slide.appendChild(caption);
      slide.addEventListener('click', () => { goTo(i); selectRoom(i); });
      track.appendChild(slide);

      const dot = document.createElement('span');
      dot.className = 'dot' + (i === 0 ? ' active' : '');
      dot.addEventListener('click', () => { goTo(i); selectRoom(i); });
      dotsBox.appendChild(dot);

      const option = document.createElement('option');
      option.value = room.name;
      option.textContent = room.name;
      select.appendChild(option);
    });

    // Автовыбор первого зала, чтобы select не остался пустым
    select.value = ROOMS[0].name;
  }

  function goTo(i) {
    if (!track || !dotsBox) return;
    index = (i + ROOMS.length) % ROOMS.length;
    track.style.transform = 'translateX(-' + index * 100 + '%)';
    dotsBox.querySelectorAll('.dot').forEach((d, k) =>
      d.classList.toggle('active', k === index));
    track.querySelectorAll('.carousel-slide').forEach((s, k) =>
      s.classList.toggle('selected', k === index));
  }
  function selectRoom(i) {
    if (select && ROOMS[i]) select.value = ROOMS[i].name;
  }

  if (prevBtn) prevBtn.addEventListener('click', () => { goTo(index - 1); selectRoom(index); });
  if (nextBtn) nextBtn.addEventListener('click', () => { goTo(index + 1); selectRoom(index); });
  if (select) select.addEventListener('change', () => {
    const i = ROOMS.findIndex(r => r.name === select.value);
    if (i >= 0) goTo(i);
  });

  /* ----- Дата и время ----- */
  const dateInput = document.getElementById('startDate');
  if (dateInput) {
    const today = new Date().toISOString().slice(0, 10);
    dateInput.min = today;
  }

  const timeSelect = document.getElementById('startTime');
  if (timeSelect) {
    for (let h = 9; h <= 20; h++) {
      for (const m of ['00', '30']) {
        if (h === 20 && m === '30') break;
        const t = String(h).padStart(2, '0') + ':' + m;
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        timeSelect.appendChild(opt);
      }
    }
  }

  /* ----- Кнопки «Выйти» и «Назад» — с защитой от null ----- */
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  const backBtn = document.getElementById('backBtn');
  if (backBtn) backBtn.addEventListener('click', () => {
    window.location.href = 'applications.html';
  });

  /* ----- Отправка формы ----- */
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!dateInput || !dateInput.value) {
      showNotification('Укажите дату начала конференции.', 'error');
      return;
    }
    if (!select || !select.value) {
      showNotification('Выберите помещение.', 'error');
      return;
    }
    const paymentEl = document.getElementById('paymentSelect');

    const apps = getApplications();
    const id = apps.length ? Math.max(...apps.map(a => a.id)) + 1 : 1;
    apps.push({
      id: id,
      userLogin: user.login,
      fullName: user.fullName,
      room: select.value,
      date: dateInput.value,
      time: timeSelect ? timeSelect.value : '',
      payment: paymentEl ? paymentEl.value : PAYMENTS[0],
      status: 'Новая',
      review: ''
    });
    saveApplications(apps);
    sessionStorage.setItem('nextPageNotification', JSON.stringify({
      text: 'Заявка №' + id + ' отправлена на рассмотрение администратору.',
      type: 'success'
    }));
    window.location.href = 'applications.html';
  });
}

/* =========================================================
   Панель администратора
   ========================================================= */
function setupAdminPage() {
  const cardsBox = document.getElementById('adminCards');
  if (!cardsBox) return;

  const user = getCurrentUser();
  if (!user || !user.isAdmin) {
    window.location.href = 'index.html';
    return;
  }
  const nameEl = document.getElementById('currentUserName');
  if (nameEl) nameEl.textContent = 'Администратор';

  const statusFilter = document.getElementById('statusFilter');
  const searchInput = document.getElementById('adminSearch');

  if (statusFilter) statusFilter.addEventListener('change', renderCards);
  if (searchInput) searchInput.addEventListener('input', renderCards);
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  function renderCards() {
    const filter = statusFilter ? statusFilter.value : 'Все';
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const apps = getApplications().filter(a => {
      const byStatus = filter === 'Все' || a.status === filter;
      const byQuery = !query ||
        a.fullName.toLowerCase().includes(query) ||
        a.room.toLowerCase().includes(query) ||
        String(a.id) === query;
      return byStatus && byQuery;
    });
    cardsBox.innerHTML = '';
    if (!apps.length) {
      cardsBox.innerHTML = '<p class="hint">Заявок по заданным условиям не найдено.</p>';
      return;
    }
    apps.forEach(app => {
      const card = document.createElement('div');
      card.className = 'app-card status-' +
        (app.status === 'Мероприятие назначено' ? 'Назначено'
          : app.status === 'Завершено' ? 'Завершено' : 'Nova');

      const idLine = document.createElement('div');
      idLine.className = 'card-id';
      idLine.textContent = 'Заявка №' + app.id + ' • ' + app.status;

      const room = document.createElement('div');
      room.className = 'card-room';
      room.textContent = app.room;

      const info = document.createElement('div');
      info.innerHTML =
        '<b>' + escapeHtml(app.fullName) + '</b><br>' +
        'Логин: ' + escapeHtml(app.userLogin) + '<br>' +
        'Дата: ' + escapeHtml(app.date) + ' в ' + escapeHtml(app.time) + '<br>' +
        'Оплата: ' + escapeHtml(app.payment);
      if (app.review) {
        info.innerHTML += '<br><i>Отзыв: «' + escapeHtml(app.review) + '»</i>';
      }

      const statusSelect = document.createElement('select');
      STATUSES.forEach(s => {
        const o = document.createElement('option');
        o.value = s;
        o.textContent = s;
        if (s === app.status) o.selected = true;
        statusSelect.appendChild(o);
      });
      statusSelect.addEventListener('change', () => {
        const all = getApplications();
        const target = all.find(a => a.id === app.id);
        if (target) {
          target.status = statusSelect.value;
          saveApplications(all);
          showNotification('Статус заявки №' + app.id + ' изменён на «' + statusSelect.value + '».', 'success');
          renderCards();
        }
      });

      card.appendChild(idLine);
      card.appendChild(room);
      card.appendChild(info);
      card.appendChild(statusSelect);
      cardsBox.appendChild(card);
    });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  renderCards();
}