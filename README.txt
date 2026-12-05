Конференции.РФ — структура проекта
====================================

index.html            — страница авторизации
registration.html     — страница регистрации
applications.html     — личный кабинет (просмотр заявок, отзыв)
create_application.html — формирование заявки (выбор зала каруселью)
admin.html            — панель администратора
css/styles.css        — стили (палитра и шрифты из руководства по стилю)
js/common_logic.js    — вся логика (валидация, карусель, хранение)
img/                  — изображения в webp
fonts/PT_Sans/        — шрифты PT Sans (ttf)

Вход администратора: логин Conf2027, пароль Demo77.

Файлы изображения (замените заглушки своими фото, сохранив имена):
  img/auditoriya.webp  — фото аудитории
  img/kovorking.webp   — фото коворкинга
  img/kinozal.webp     — фото кинозала
  img/fon.webp         — фон сайта (или удалите файл — останется градиент)

Подходящие фото из вашей папки img (после конвертации в webp):
  2692984_1632745507.225.jpg  ->  img/auditoriya.webp
  dizayn-interera-co-working-.webp -> img/kovorking.webp
  1679169355_design-biog-info-p-sovr.webp -> img/kinozal.webp

Данные хранятся в localStorage браузера, база данных не используется
(как договорились). Все страницы адаптированы под смартфон 390x844 px.
