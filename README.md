# Payment Service
## Возможности

* Создание счёта на оплату с расчётом комиссии
* Хранение денежных сумм в минимальных единицах валюты, чтобы избежать ошибок с floating point
* Приём webhook от платёжной системы
* Проверка HMAC-SHA256 подписи webhook
* Проверка актуальности timestamp
* Защита от повторной отправки webhook через Redis nonce
* Идемпотентное зачисление средств при статусе `paid`
* Получение текущего статуса счёта
* Автоматические тесты

## Требования

Для запуска проекта необходимы:

* Node.js
* MongoDB, запущенный локально на порту `27017`
* Redis-совместимый сервер, запущенный локально на порту `6379`

Для Windows можно использовать Memurai Developer как Redis-совместимый сервер.

## Установка

```bash
npm install
```

## Переменные окружения

Создайте файл `.env` на основе `.env.example`:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/payment_service
REDIS_URL=redis://127.0.0.1:6379
WEBHOOK_TIME_TOLERANCE_SECONDS=300
```

## Запуск проекта в режиме разработки

```bash
npm run dev
```

Проверка работоспособности сервиса:

```http
GET /health
```

Ожидаемый ответ:

```json
{
  "status": "ok"
}
```

## Создание тестового мерчанта

Для ручной проверки API можно создать тестового мерчанта:

```bash
npm run seed:merchant
```

Команда создаст или обновит тестового мерчанта и выведет его `merchantId`.

Настройки тестового мерчанта по умолчанию:

```txt
feeBps = 250
webhookSecret = test_webhook_secret
```

`250` basis points означает комиссию `2.5%`.

## API

### Создание счёта

```http
POST /invoice
Content-Type: application/json
```

Тело запроса:

```json
{
  "amount": "100.00",
  "currency": "USD",
  "merchantId": "MERCHANT_ID"
}
```

Пример ответа:

```json
{
  "invoiceId": "INVOICE_ID",
  "merchantId": "MERCHANT_ID",
  "status": "pending",
  "currency": "USD",
  "amount": "100.00",
  "fee": "2.50",
  "amountToReceive": "97.50",
  "amountMinor": 10000,
  "feeMinor": 250,
  "amountToReceiveMinor": 9750,
  "feeBps": 250,
  "creditedAt": null
}
```

### Получение счёта

```http
GET /invoice/:id
```

Пример ответа:

```json
{
  "invoiceId": "INVOICE_ID",
  "merchantId": "MERCHANT_ID",
  "status": "pending",
  "currency": "USD",
  "amount": "100.00",
  "fee": "2.50",
  "amountToReceive": "97.50",
  "amountMinor": 10000,
  "feeMinor": 250,
  "amountToReceiveMinor": 9750,
  "feeBps": 250,
  "creditedAt": null
}
```

### Webhook оплаты

```http
POST /webhook
Content-Type: application/json
X-Signature: HMAC_SHA256_HEX_SIGNATURE
X-Timestamp: CURRENT_UNIX_TIMESTAMP_IN_MILLISECONDS
X-Nonce: UNIQUE_NONCE
```

Тело запроса:

```json
{
  "invoiceId": "INVOICE_ID",
  "status": "paid"
}
```

Поддерживаемые статусы:

```txt
paid
failed
```

Пример ответа при успешной оплате:

```json
{
  "invoiceId": "INVOICE_ID",
  "status": "paid",
  "processed": true,
  "creditedAmountMinor": 9750
}
```

Повторная отправка webhook со статусом `paid` для одного и того же счёта не создаёт повторное зачисление.

## Подпись webhook

Подпись рассчитывается с помощью HMAC-SHA256 от сырого тела запроса.

Используемый секрет берётся из настроек мерчанта:

```txt
webhookSecret = test_webhook_secret
```

Пример тела webhook:

```json
{
  "invoiceId": "INVOICE_ID",
  "status": "paid"
}
```

Важно: подпись считается именно от raw body, а не от уже распарсенного JSON.

## Тесты

Запуск тестов:

```bash
npm test
```

Тесты проверяют:

* расчёт комиссии
* проверку HMAC-SHA256 подписи
* отклонение webhook с неверной подписью
* идемпотентность webhook при повторной доставке

## Сборка проекта

```bash
npm run build
```

## Принятые допущения

* Сумма принимается как строка или число, но внутри системы хранится в минимальных единицах валюты.
* Например, `100.00` хранится как `10000`.
* Комиссия мерчанта хранится в basis points.
* `250` basis points означает `2.5%`.
* Подпись webhook рассчитывается через HMAC-SHA256 от raw body.
* Допустимое отклонение `X-Timestamp` по умолчанию составляет 5 минут.
* `X-Nonce` хранится в Redis с TTL для защиты от replay attack.
* Зачисление средств защищено идемпотентным обновлением invoice и уникальным индексом на balance operation.
* Реальная интеграция с платёжной системой не реализована, так как она не требуется по условию задания.
