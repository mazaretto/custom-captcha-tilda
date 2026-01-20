/**
 * Кастомная капча для Tilda
 * 
 * Универсальное решение для блокировки отправки форм до прохождения капчи.
 * Капча автоматически перехватывает отправку форм и требует от пользователя
 * выбрать правильную фигуру из предложенных вариантов.
 * 
 * Особенности безопасности:
 * - Использует случайные ID вместо явных названий фигур в DOM
 * - Маппинг ID -> фигура хранится только в памяти JavaScript
 * - Сохраняет статус решения в localStorage и sessionStorage
 * - Поддержка старых браузеров с fallback механизмами
 * 
 * @version 1.0.0
 * @author Custom Tilda Captcha
 */

(function() {
    'use strict';

    /**
     * Конфигурация капчи
     * 
     * @type {Object}
     * @property {string[]} figures - Список доступных фигур для капчи
     * @property {number} zIndex - Z-index для попапа капчи (максимальный приоритет)
     * @property {string} popupId - Уникальный ID для попапа капчи
     * @property {string} sessionKey - Ключ для сохранения статуса в хранилище
     */
    const CONFIG = {
        figures: ['собака', 'самолет', 'машина', 'флаг', 'ключ', 'сердце', 'солнце', 'человек'],
        zIndex: 9999999999999,
        popupId: 'tilda-custom-captcha-popup',
        sessionKey: 'tilda_captcha_solved'
    };

    /**
     * SVG иконки для фигур
     * 
     * Каждая фигура имеет свою SVG иконку, которая отображается в капче.
     * Использование SVG вместо эмодзи повышает безопасность, так как боты
     * не могут легко распознать SVG через стандартные методы.
     * 
     * @type {Object<string, string>}
     */
    const SVG_ICONS = {
        'собака': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5 14.5 7.62 14.5 9 13.38 11.5 12 11.5z" fill="currentColor"/></svg>',
        'самолет': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="currentColor"/></svg>',
        'машина': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z" fill="currentColor"/></svg>',
        'флаг': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z" fill="currentColor"/></svg>',
        'ключ': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M17 8h-1V6c0-2.76-2.24-5-5-5S6 3.24 6 6v2H5c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM12 3c1.66 0 3 1.34 3 3v2H9V6c0-1.66 1.34-3 3-3z" fill="currentColor"/></svg>',
        'сердце': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" fill="currentColor"/></svg>',
        'солнце': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v4M12 19v4M23 12h-4M5 12H1M20.66 3.34l-2.83 2.83M6.17 17.83l-2.83 2.83M20.66 20.66l-2.83-2.83M6.17 6.17L3.34 3.34" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
        'человек': '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/></svg>'
    };

    /**
     * Состояние капчи
     * 
     * Хранит текущее состояние капчи и маппинг ID -> фигуры.
     * Важно: idToFigureMap хранится только в памяти и не попадает в DOM,
     * что обеспечивает безопасность от ботов.
     * 
     * @type {Object}
     * @property {boolean} isSolved - Флаг решения капчи в текущей сессии
     * @property {HTMLFormElement|null} currentForm - Текущая форма, для которой открыта капча
     * @property {HTMLButtonElement|null} currentSubmitButton - Кнопка отправки текущей формы
     * @property {string|null} currentTargetFigure - Название целевой фигуры (хранится в памяти)
     * @property {string|null} currentTargetId - ID целевой фигуры (для проверки)
     * @property {Object<string, string>} idToFigureMap - Маппинг случайных ID -> названия фигур
     */
    let captchaState = {
        isSolved: false,
        currentForm: null,
        currentSubmitButton: null,
        currentTargetFigure: null,
        currentTargetId: null,
        idToFigureMap: {} // Маппинг случайных ID -> названия фигур (хранится только в памяти)
    };

    /**
     * Проверяет поддержку localStorage и sessionStorage
     * 
     * Выполняет проверку доступности хранилища через попытку записи и чтения.
     * Это необходимо для старых браузеров, где хранилище может быть недоступно
     * (например, в режиме приватного просмотра или при отключенных cookies).
     * 
     * @param {string} type - Тип хранилища: 'localStorage' или 'sessionStorage'
     * @returns {boolean} - true, если хранилище доступно, иначе false
     */
    function storageAvailable(type) {
        var storage;
        try {
            storage = window[type];
            // Пробуем записать и удалить тестовое значение
            var x = '__storage_test__';
            storage.setItem(x, x);
            storage.removeItem(x);
            return true;
        } catch (e) {
            // Если произошла ошибка (например, QuotaExceededError или SecurityError)
            return false;
        }
    }

    /**
     * Проверяет, решена ли капча
     * 
     * Проверяет статус решения капчи в следующем порядке:
     * 1. sessionStorage (приоритет для текущей сессии)
     * 2. localStorage (резервное хранилище)
     * 3. Состояние в памяти (fallback)
     * 
     * Это обеспечивает надежную работу даже при проблемах с хранилищем.
     * 
     * @returns {boolean} - true, если капча уже решена, иначе false
     */
    function isCaptchaSolved() {
        // Проверяем sessionStorage
        if (storageAvailable('sessionStorage')) {
            try {
                if (sessionStorage.getItem(CONFIG.sessionKey) === 'true') {
                    return true;
                }
            } catch (e) {
                // Игнорируем ошибки
            }
        }

        // Проверяем localStorage
        if (storageAvailable('localStorage')) {
            try {
                if (localStorage.getItem(CONFIG.sessionKey) === 'true') {
                    return true;
                }
            } catch (e) {
                // Игнорируем ошибки
            }
        }

        // Проверяем состояние в памяти
        return captchaState.isSolved;
    }

    /**
     * Помечает капчу как решенную
     * 
     * Сохраняет статус решения в оба хранилища (localStorage и sessionStorage)
     * для максимальной надежности. Также обновляет флаг в памяти.
     * 
     * После вызова этой функции капча не будет показываться повторно
     * до закрытия браузера (sessionStorage) или очистки данных (localStorage).
     */
    function markCaptchaSolved() {
        captchaState.isSolved = true;

        // Сохраняем в sessionStorage
        if (storageAvailable('sessionStorage')) {
            try {
                sessionStorage.setItem(CONFIG.sessionKey, 'true');
            } catch (e) {
                // Игнорируем ошибки
            }
        }

        // Сохраняем в localStorage
        if (storageAvailable('localStorage')) {
            try {
                localStorage.setItem(CONFIG.sessionKey, 'true');
            } catch (e) {
                // Игнорируем ошибки
            }
        }
    }

    /**
     * Генерирует случайный уникальный ID
     * 
     * Создает уникальный идентификатор на основе:
     * - Двух случайных чисел в base36 (алфавитно-цифровая система)
     * - Текущей временной метки в base36
     * 
     * Это обеспечивает высокую уникальность и непредсказуемость ID,
     * что критично для безопасности капчи.
     * 
     * @returns {string} - Случайный уникальный ID
     * @example
     * generateRandomId() // "k3j2h1g9f8e7d6c5b4a3t2s1r0"
     */
    function generateRandomId() {
        return Math.random().toString(36).substring(2, 15) + 
               Math.random().toString(36).substring(2, 15) + 
               Date.now().toString(36);
    }

    /**
     * Перемешивает массив (алгоритм Фишера-Йетса)
     * 
     * Эффективный алгоритм случайного перемешивания массива с равномерным
     * распределением. Используется для случайного порядка фигур в капче.
     * 
     * @param {Array} array - Исходный массив для перемешивания
     * @returns {Array} - Новый массив с перемешанными элементами
     */
    function shuffleArray(array) {
        const arr = [...array];
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    /**
     * Создает стили для капчи
     */
    function createStyles() {
        const styleId = 'tilda-custom-captcha-styles';
        if (document.getElementById(styleId)) {
            return;
        }

        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
            #${CONFIG.popupId} {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.6);
                backdrop-filter: blur(4px);
                z-index: ${CONFIG.zIndex};
                display: flex;
                align-items: center;
                justify-content: center;
                opacity: 0;
                animation: captchaFadeIn 0.3s ease-out forwards;
                font-family: Arial, sans-serif;
            }

            @keyframes captchaFadeIn {
                from {
                    opacity: 0;
                }
                to {
                    opacity: 1;
                }
            }

            .captcha-container {
                background: #ffffff;
                border-radius: 12px;
                padding: 24px;
                max-width: 400px;
                width: 90%;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
                position: relative;
                transform: scale(0.95);
                animation: captchaSlideIn 0.3s ease-out forwards;
            }

            @keyframes captchaSlideIn {
                from {
                    transform: scale(0.95) translateY(-10px);
                    opacity: 0;
                }
                to {
                    transform: scale(1) translateY(0);
                    opacity: 1;
                }
            }

            .captcha-close {
                position: absolute;
                top: 12px;
                right: 12px;
                width: 32px;
                height: 32px;
                border: none;
                background: transparent;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                transition: background-color 0.2s;
                padding: 0;
            }

            .captcha-close:hover {
                background: #f0f0f0;
            }

            .captcha-close svg {
                width: 20px;
                height: 20px;
                stroke: #666;
            }

            .captcha-title {
                color: #333;
                font-size: 18px;
                font-weight: 600;
                text-align: center;
                margin-bottom: 16px;
                line-height: 1.4;
                font-family: Arial, sans-serif;
            }

            .captcha-question {
                color: #333;
                font-size: 14px;
                text-align: center;
                margin-bottom: 20px;
                font-weight: 400;
                font-family: Arial, sans-serif;
            }

            .captcha-question .target-figure {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 32px;
                height: 32px;
                margin: 0 4px;
                vertical-align: middle;
                color: #4a90e2;
                animation: captchaPulse 2s ease-in-out infinite;
            }

            .captcha-question .target-figure svg {
                width: 100%;
                height: 100%;
            }

            @keyframes captchaPulse {
                0%, 100% {
                    transform: scale(1);
                }
                50% {
                    transform: scale(1.15);
                }
            }

            .captcha-options {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 12px;
                margin-bottom: 16px;
            }

            .captcha-option {
                background: #f8f8f8;
                border: 2px solid #e0e0e0;
                border-radius: 8px;
                padding: 16px 8px;
                cursor: pointer;
                transition: all 0.2s ease;
                text-align: center;
                display: flex;
                align-items: center;
                justify-content: center;
                position: relative;
                overflow: hidden;
                aspect-ratio: 1;
            }

            .captcha-option svg {
                width: 40px;
                height: 40px;
                color: #666;
                transition: all 0.2s;
            }

            .captcha-option:hover {
                background: #f0f0f0;
                border-color: #ccc;
                transform: translateY(-2px);
            }

            .captcha-option:hover svg {
                color: #4a90e2;
                transform: scale(1.1);
            }

            .captcha-option.selected {
                background: #e8f4fd;
                border-color: #4a90e2;
                transform: scale(1.05);
            }

            .captcha-option.selected svg {
                color: #4a90e2;
            }

            .captcha-option.correct {
                background: #d4edda;
                border-color: #28a745;
                animation: captchaCorrect 0.4s ease-out;
            }

            .captcha-option.correct svg {
                color: #28a745;
            }

            @keyframes captchaCorrect {
                0% {
                    transform: scale(1.05);
                }
                50% {
                    transform: scale(1.15) rotate(5deg);
                }
                100% {
                    transform: scale(1.05);
                }
            }

            .captcha-option.incorrect {
                background: #f8d7da;
                border-color: #dc3545;
                animation: captchaShake 0.4s ease-out;
            }

            .captcha-option.incorrect svg {
                color: #dc3545;
            }

            @keyframes captchaShake {
                0%, 100% {
                    transform: translateX(0);
                }
                25% {
                    transform: translateX(-8px);
                }
                75% {
                    transform: translateX(8px);
                }
            }

            .captcha-message {
                text-align: center;
                color: #333;
                font-size: 13px;
                margin-top: 12px;
                min-height: 20px;
                opacity: 0;
                transition: opacity 0.3s;
                font-family: Arial, sans-serif;
            }

            .captcha-message.show {
                opacity: 1;
            }

            .captcha-message.error {
                color: #dc3545;
            }

            .captcha-message.success {
                color: #28a745;
            }

            @media (max-width: 640px) {
                .captcha-container {
                    padding: 20px 16px;
                    max-width: 90%;
                }

                .captcha-title {
                    font-size: 16px;
                    margin-bottom: 12px;
                }

                .captcha-question {
                    font-size: 13px;
                    margin-bottom: 16px;
                }

                .captcha-question .target-figure {
                    width: 28px;
                    height: 28px;
                }

                .captcha-options {
                    gap: 8px;
                }

                .captcha-option {
                    padding: 12px 6px;
                }

                .captcha-option svg {
                    width: 32px;
                    height: 32px;
                }

                .captcha-message {
                    font-size: 12px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    /**
     * Генерирует случайные фигуры для капчи с безопасными ID
     * 
     * Выполняет следующие действия:
     * 1. Случайно выбирает 3 фигуры из доступных
     * 2. Выбирает одну из них как целевую (правильный ответ)
     * 3. Генерирует уникальные случайные ID для каждой фигуры
     * 4. Создает маппинг ID -> фигура (хранится только в памяти)
     * 5. Сохраняет маппинг в captchaState для последующей проверки
     * 
     * Безопасность: Названия фигур никогда не попадают в DOM,
     * используются только случайные ID.
     * 
     * @returns {Object} - Объект с целевой фигурой, её ID и списком опций
     * @returns {string} returns.target - Название целевой фигуры
     * @returns {string} returns.targetId - Случайный ID целевой фигуры
     * @returns {Array<Object>} returns.options - Массив опций с фигурами и их ID
     */
    function generateCaptchaOptions() {
        const shuffled = shuffleArray(CONFIG.figures);
        const targetFigure = shuffled[0];
        const options = shuffled.slice(0, 3);
        const shuffledOptions = shuffleArray(options);

        // Создаем маппинг случайных ID -> фигуры (хранится только в памяти)
        const idToFigureMap = {};
        const figureToIdMap = {};
        
        // Генерируем уникальные ID для каждой фигуры
        shuffledOptions.forEach(figure => {
            let randomId;
            do {
                randomId = generateRandomId();
            } while (idToFigureMap[randomId]); // Убеждаемся, что ID уникален
            
            idToFigureMap[randomId] = figure;
            figureToIdMap[figure] = randomId;
        });

        // Сохраняем маппинг в состоянии
        captchaState.idToFigureMap = idToFigureMap;
        captchaState.currentTargetFigure = targetFigure;
        captchaState.currentTargetId = figureToIdMap[targetFigure];

        return {
            target: targetFigure,
            targetId: figureToIdMap[targetFigure],
            options: shuffledOptions.map(figure => ({
                figure: figure,
                id: figureToIdMap[figure]
            }))
        };
    }

    /**
     * Создает HTML для капчи (безопасно, без явных названий фигур)
     */
    function createCaptchaHTML(targetFigure, targetId, options) {
        const targetSvg = SVG_ICONS[targetFigure];
        // Используем только случайные ID, без названий фигур
        const optionsHTML = options.map(option => {
            const svg = SVG_ICONS[option.figure];
            // Используем только случайный ID, никаких названий фигур
            return `<div class="captcha-option" data-id="${option.id}">${svg}</div>`;
        }).join('');

        return `
            <div class="captcha-container">
                <button class="captcha-close" aria-label="Закрыть">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
                <div class="captcha-title">Проверка безопасности</div>
                <div class="captcha-question">
                    Пожалуйста, докажите, что вы человек, выбрав 
                    <span class="target-figure">${targetSvg}</span>
                </div>
                <div class="captcha-options">
                    ${optionsHTML}
                </div>
                <div class="captcha-message" id="captcha-message"></div>
            </div>
        `;
    }

    /**
     * Показывает сообщение в капче
     * 
     * Отображает текстовое сообщение пользователю (успех, ошибка и т.д.)
     * с автоматическим скрытием через 3 секунды.
     * 
     * @param {string} text - Текст сообщения
     * @param {string} [type=''] - Тип сообщения: 'success', 'error' или пустая строка
     */
    function showMessage(text, type = '') {
        const messageEl = document.getElementById('captcha-message');
        if (messageEl) {
            messageEl.textContent = text;
            messageEl.className = `captcha-message show ${type}`;
            setTimeout(() => {
                messageEl.className = 'captcha-message';
            }, 3000);
        }
    }

    /**
     * Обработчик выбора фигуры пользователем
     * 
     * Выполняет безопасную проверку выбранной фигуры:
     * 1. Получает ID выбранной опции из data-id атрибута
     * 2. Находит соответствующую фигуру через маппинг в памяти
     * 3. Сравнивает ID и фигуру с целевыми значениями
     * 4. При правильном ответе: помечает капчу решенной и отправляет форму
     * 5. При неправильном: показывает ошибку и сбрасывает выбор
     * 
     * Безопасность: Проверка происходит через сравнение ID и маппинг в памяти,
     * никаких явных строковых сравнений названий фигур.
     * 
     * @param {Event} event - Событие клика на опцию
     * @param {string} targetId - ID правильной (целевой) фигуры
     * @param {HTMLElement} popup - Элемент попапа капчи
     */
    function handleFigureSelect(event, targetId, popup) {
        const option = event.currentTarget;
        const selectedId = option.getAttribute('data-id');

        // Убираем выделение с других опций
        document.querySelectorAll('.captcha-option').forEach(opt => {
            opt.classList.remove('selected', 'correct', 'incorrect');
        });

        // Выделяем выбранную
        option.classList.add('selected');

        // Безопасная проверка: сравниваем ID через маппинг в памяти
        // Никаких явных названий фигур в DOM или проверке
        const selectedFigure = captchaState.idToFigureMap[selectedId];
        const isCorrect = selectedId === targetId && selectedFigure === captchaState.currentTargetFigure;

        // Дополнительная проверка безопасности
        if (!selectedFigure || !captchaState.currentTargetFigure) {
            option.classList.add('incorrect');
            showMessage('✗ Ошибка проверки. Попробуйте еще раз', 'error');
            setTimeout(() => {
                option.classList.remove('selected', 'incorrect');
            }, 1000);
            return;
        }

        // Проверяем правильность
        if (isCorrect) {
            option.classList.add('correct');
            showMessage('✓ Правильно! Капча пройдена', 'success');

            // Помечаем капчу как решенную (в localStorage и sessionStorage)
            markCaptchaSolved();

            // Сохраняем ссылки на форму и кнопку ДО закрытия попапа,
            // так как closeCaptcha() очищает эти ссылки
            const formToSubmit = captchaState.currentForm;
            const buttonToClick = captchaState.currentSubmitButton;

            // Закрываем попап через небольшую задержку
            setTimeout(() => {
                closeCaptcha();
                // Отправляем форму через механизм Tilda после закрытия попапа
                // Автоматически кликаем кнопку, на которую пользователь изначально нажал
                setTimeout(() => {
                    if (formToSubmit && buttonToClick) {
                        // Программно вызываем клик на кнопке, что запустит обработчик Tilda
                        // Это автоматически отправит форму после решения капчи
                        const clickEvent = new MouseEvent('click', {
                            bubbles: true,
                            cancelable: true,
                            view: window
                        });
                        buttonToClick.dispatchEvent(clickEvent);
                    }
                }, 100);
            }, 1000);
        } else {
            option.classList.add('incorrect');
            showMessage('✗ Неправильно. Попробуйте еще раз', 'error');
            
            // Сбрасываем выбор через анимацию
            setTimeout(() => {
                option.classList.remove('selected', 'incorrect');
            }, 1000);
        }
    }

    /**
     * Открывает попап с капчей
     * 
     * Создает и отображает попап с капчей для указанной формы.
     * Выполняет следующие действия:
     * 1. Сохраняет ссылки на форму и кнопку отправки
     * 2. Генерирует случайные опции с безопасными ID
     * 3. Создает HTML попапа
     * 4. Добавляет обработчики событий (клики, закрытие)
     * 5. Вставляет попап в DOM
     * 
     * @param {HTMLFormElement} form - Форма, для которой открывается капча
     * @param {HTMLButtonElement} submitButton - Кнопка отправки формы
     */
    function openCaptcha(form, submitButton) {
        // Сохраняем ссылки на форму и кнопку
        captchaState.currentForm = form;
        captchaState.currentSubmitButton = submitButton;

        // Генерируем новые опции с безопасными ID
        const { target, targetId, options } = generateCaptchaOptions();

        // Создаем попап
        const popup = document.createElement('div');
        popup.id = CONFIG.popupId;
        popup.innerHTML = createCaptchaHTML(target, targetId, options);

        // Добавляем обработчики событий для опций
        const optionElements = popup.querySelectorAll('.captcha-option');
        optionElements.forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();
                // Передаем только targetId, без названия фигуры
                handleFigureSelect(e, targetId, popup);
            });
        });

        // Обработчик закрытия по крестику
        const closeBtn = popup.querySelector('.captcha-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeCaptcha();
            });
        }

        // Обработчик закрытия по клику на фон
        popup.addEventListener('click', (e) => {
            if (e.target === popup) {
                closeCaptcha();
            }
        });

        // Предотвращаем закрытие при клике на контейнер
        const container = popup.querySelector('.captcha-container');
        if (container) {
            container.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        }

        // Добавляем попап на страницу
        document.body.appendChild(popup);
    }

    /**
     * Закрывает попап капчи
     * 
     * Плавно скрывает попап с анимацией и удаляет его из DOM.
     * Очищает состояние капчи, включая маппинг ID -> фигуры для безопасности.
     * 
     * Важно: Флаг isSolved не очищается, чтобы капча не показывалась повторно.
     */
    function closeCaptcha() {
        const popup = document.getElementById(CONFIG.popupId);
        if (popup) {
            popup.style.animation = 'captchaFadeIn 0.3s ease-out reverse';
            setTimeout(() => {
                popup.remove();
            }, 300);
        }
        // Очищаем состояние (но не флаг isSolved и не маппинг до следующей генерации)
        captchaState.currentForm = null;
        captchaState.currentSubmitButton = null;
        captchaState.currentTargetFigure = null;
        captchaState.currentTargetId = null;
        // Очищаем маппинг для безопасности
        captchaState.idToFigureMap = {};
    }

    /**
     * Перехватывает событие отправки формы
     * 
     * Обработчик события 'submit' формы. Проверяет, решена ли капча:
     * - Если решена: разрешает отправку формы
     * - Если не решена: блокирует отправку и открывает капчу
     * 
     * Используется как дополнительный механизм перехвата наряду с обработчиком клика.
     * 
     * @param {Event} event - Событие submit формы
     */
    function interceptFormSubmit(event) {
        const form = event.target.closest('form');
        if (!form) return;

        const submitButton = form.querySelector('button[type="submit"].t-submit');
        if (!submitButton) return;

        // Если капча уже решена в сессии, разрешаем отправку
        if (isCaptchaSolved()) {
            return; // Разрешаем отправку
        }

        // Блокируем отправку
        event.preventDefault();
        event.stopPropagation();

        // Открываем капчу
        openCaptcha(form, submitButton);
    }

    /**
     * Инициализация капчи
     */
    function init() {
        // Создаем стили
        createStyles();

        // Перехватываем клики на кнопки submit
        document.addEventListener('click', function(event) {
            const submitButton = event.target.closest('button[type="submit"].t-submit');
            if (submitButton) {
                const form = submitButton.closest('form');
                if (form) {
                    // Если капча уже решена в сессии, разрешаем отправку
                    if (isCaptchaSolved()) {
                        return; // Разрешаем отправку
                    }
                    
                    event.preventDefault();
                    event.stopPropagation();
                    openCaptcha(form, submitButton);
                }
            }
        }, true); // Используем capture phase для перехвата

        // Также перехватываем событие submit формы
        document.addEventListener('submit', interceptFormSubmit, true);
    }

    /**
     * Автоматическая инициализация при загрузке страницы
     * 
     * Проверяет состояние загрузки DOM и инициализирует капчу:
     * - Если DOM еще загружается: ждет события DOMContentLoaded
     * - Если DOM уже загружен: инициализирует сразу
     */
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
