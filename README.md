# КОКС · Mini App “Копчи & Автоматы”

Демо-слоты для Telegram Mini Apps. Без реальных денег. Для развлечения.

## Файлы
- `index.html` — разметка и модалки
- `style.css` — стили, адаптация под тему Telegram
- `app.js` — логика игры, хаптика, автоспин, сохранение состояния
- `assets/logo.svg` — логотип КОКС

## Деплой (GitHub Pages)
1. Публичный репозиторий → загрузить файлы в корень.
2. Settings → Pages → Deploy from a branch → `main / root`.
3. Ссылка: `https://username.github.io/<repo>/`.

## Подключение в BotFather → Mini Apps
- URL: `https://username.github.io/<repo>/`
- Название: “КОКС: Копчи & Автоматы”
- Иконка: `assets/logo.svg`

## Примечания
- Баланс и настройки сохраняются в `localStorage`.
- Волатильность меняет веса и выплаты.
- Telegram MainButton: “СПИН”.
- Звуковой сигнал через WebAudio.
