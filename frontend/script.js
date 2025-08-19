// Базовый URL API (локальный сервер)
const API_BASE_URL = 'http://localhost:5000';

// Учетные данные Basic Auth (из .env на сервере)
const API_USERNAME = 'admin';
const API_PASSWORD = 'change-this-password';

function authHeader() {
    const token = btoa(`${API_USERNAME}:${API_PASSWORD}`);
    return { 'Authorization': `Basic ${token}` };
}

function getOrCreateUserId() {
    const key = 'tg_user_id';
    try {
        let existing = localStorage.getItem(key);
        if (!existing) {
            existing = 'user_' + Date.now();
            localStorage.setItem(key, existing);
        }
        return existing;
    } catch (_) {
        return 'user_' + Date.now();
    }
}
const userId = getOrCreateUserId();

let pollingInterval = null;

// DOM элементы
let messageInput, sendButton, statusDiv, responseDiv, streamToggle;

function showStatus(message, type = 'success') {
    if (!statusDiv) return;
    statusDiv.textContent = message;
    statusDiv.className = 'status ' + type;
    setTimeout(() => {
        if (statusDiv) {
            statusDiv.textContent = '';
            statusDiv.className = 'status';
        }
    }, 3000);
}

async function sendMessage() {
    if (!messageInput || !sendButton) return;
    const message = messageInput.value.trim();
    if (!message) {
        showStatus('Пожалуйста, введите сообщение', 'error');
        return;
    }

    sendButton.disabled = true;
    sendButton.textContent = 'Отправка...';

    const useStream = !!(streamToggle && streamToggle.checked);

    try {
        if (useStream) {
            await sendMessageStream(message);
        } else {
            await sendMessageNonStream(message);
        }
    } catch (err) {
        showStatus(`Ошибка: ${err.message || err}`, 'error');
        console.error(err);
    } finally {
        sendButton.disabled = false;
        sendButton.textContent = 'Отправить';
        messageInput.value = '';
    }
}

async function sendMessageNonStream(message) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...authHeader(),
            },
            body: JSON.stringify({
                message,
                user_id: userId,
                username: 'web_client'
            })
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
            showStatus('Сообщение отправлено. Ожидаем ответ...', 'success');
            if (responseDiv) {
                responseDiv.innerHTML = '<span class="loading">Ожидаем обработку сообщения...</span>';
            }
            startPolling();
        } else if (response.status === 401) {
            showStatus('Ошибка авторизации (401). Проверьте логин/пароль API.', 'error');
        } else {
            showStatus(`Ошибка: ${data.error || 'Не удалось отправить сообщение'}`, 'error');
        }
    } catch (error) {
        showStatus(`Ошибка сети: ${error.message}`, 'error');
        console.error('Ошибка отправки:', error);
    }
}

async function sendMessageStream(message) {
    if (responseDiv) {
        responseDiv.textContent = '';
    }
    const resp = await fetch(`${API_BASE_URL}/api/stream`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...authHeader(),
        },
        body: JSON.stringify({
            message,
            user_id: userId,
            username: 'web_client'
        })
    });

    if (!resp.ok || !resp.body) {
        const text = await resp.text().catch(() => '');
        throw new Error(text || `Stream error: ${resp.status}`);
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let done = false;

    while (!done) {
        const { value, done: readerDone } = await reader.read();
        if (readerDone) {
            done = true;
            break;
        }
        const chunk = decoder.decode(value, { stream: true });
        if (responseDiv) {
            responseDiv.textContent += chunk;
        }
    }

    showStatus('Поток завершён', 'success');
}

// Опрос (для нестримингового случая)
async function pollResponse() {
    try {
        const resp = await fetch(`${API_BASE_URL}/api/messages/${encodeURIComponent(userId)}`, {
            headers: {
                ...authHeader(),
            }
        });
        const data = await resp.json();

        if (resp.ok && data.messages && data.messages.length > 0) {
            const last = data.messages[0];
            if (responseDiv) {
                responseDiv.innerHTML = `
                    <strong>Сообщение:</strong> ${last.message || '—'}<br><br>
                    <strong>Ответ:</strong> ${last.response || '—'}<br><br>
                    <small>Время: ${new Date(last.timestamp).toLocaleTimeString()}</small>
                `;
            }
            stopPolling();
        }
    } catch (error) {
        console.error('Ошибка опроса:', error);
    }
}

function startPolling() {
    if (pollingInterval) {
        clearInterval(pollingInterval);
    }
    pollingInterval = setInterval(pollResponse, 2000);
}

function stopPolling() {
    if (pollingInterval) {
        clearInterval(pollingInterval);
        pollingInterval = null;
    }
}

// Инициализация после загрузки DOM
document.addEventListener('DOMContentLoaded', function() {
    messageInput = document.getElementById('messageInput');
    sendButton = document.getElementById('sendButton');
    statusDiv = document.getElementById('status');
    responseDiv = document.getElementById('response');
    streamToggle = document.getElementById('streamToggle');

    if (!messageInput || !sendButton) {
        console.error('Не удалось найти необходимые элементы DOM');
        return;
    }

    sendButton.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    showStatus('Введите сообщение и нажмите "Отправить"', 'success');
});

window.addEventListener('beforeunload', () => {
    stopPolling();
});