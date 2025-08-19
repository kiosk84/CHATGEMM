import asyncio
import json
import os
from aiogram import Bot, Dispatcher, types
from aiogram.filters import Command
import logging
import requests

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Замените на токен вашего бота
BOT_TOKEN = "8164880598:AAGSKkUAyYQwNuZpEtxumjz-rwojOXNUb8A"

# URL вашего локального сервера (через ngrok)
SERVER_URL = "https://a8856d0b18c5.ngrok-free.app"

# Файл для хранения последнего ответа
RESPONSES_FILE = "responses.json"

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

def save_response(user_id, message, response):
    """Сохраняет ответ в JSON файл"""
    data = {}
    if os.path.exists(RESPONSES_FILE):
        with open(RESPONSES_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
    
    data[str(user_id)] = {
        "message": message,
        "response": response,
        "timestamp": asyncio.get_event_loop().time()
    }
    
    with open(RESPONSES_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

@dp.message(Command("start"))
async def cmd_start(message: types.Message):
    await message.answer("Привет! Я интегрированный бот. Отправь мне сообщение!")

@dp.message(Command("web"))
async def cmd_web(message: types.Message):
    await message.answer("Этот бот интегрирован с веб-интерфейсом!")

@dp.message()
async def echo_message(message: types.Message):
    user_id = str(message.from_user.id)
    user_message = message.text
    
    logger.info(f"Получено сообщение от {user_id}: {user_message}")
    
    try:
        # Отправляем сообщение на локальный сервер
        response = requests.post(f"{SERVER_URL}/bot_message", json={
            "user_id": user_id,
            "message": user_message,
            "username": message.from_user.username or message.from_user.first_name
        })
        
        if response.status_code == 200:
            response_data = response.json()
            response_text = response_data.get("response", f"Вы отправили: '{user_message}'")
        else:
            response_text = f"Вы отправили: '{user_message}'. Ответ от сервера: {response.status_code}"
            
    except Exception as e:
        logger.error(f"Ошибка отправки на сервер: {str(e)}")
        response_text = f"Вы отправили: '{user_message}'. (Локальный ответ)"
    
    # Сохраняем ответ
    save_response(user_id, user_message, response_text)
    
    # Отправляем ответ пользователю
    await message.answer(response_text)

async def main():
    print("Телеграм-бот запущен и интегрирован с веб-сервером...")
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())