# BusPay demo
Міні-демо для курсової: оплата автобусних квитків (маршрут, дата, ціна в $; оплата; сторінка успіху; журнал; експорт у CSV; опціональна інтеграція з Google Sheets).

## Файли
- `index.html` — головна сторінка з формою (логотип/меню, деталі рейсу, оплата, журнал)
- `success.html` — сторінка "Оплата успішна"
- `config.js` — сюди вставляєш URL вебхука (Google Apps Script) для запису в Google Sheets
- `logo.svg` — логотип
- `README.md` — інструкція

---

## Запустити у VS Code локально
1. Встанови розширення **Live Server** (Ritwick Dey).
2. Відкрий папку з файлами → клацни правою по `index.html` → **Open with Live Server**.
3. Все. Сторінка відкриється в браузері. Натискай **Оплатити** — буде редірект на `success.html`, записи пишуться у таблицю знизу і в LocalStorage.

---

## Зробити як "реальний" сайт (без бекенду)
### Варіант А: GitHub Pages
1. Створи репозиторій, закинь ці файли в корінь.
2. У налаштуваннях репо → **Pages** → Source: **Deploy from a branch**, гілка `main`, папка `/root`.
3. Через хвилину сайт буде за адресою `https://<твій-нік>.github.io/<repo>/`.

### Варіант B: Netlify
1. Зайти на **netlify.com**, **New site from Git** або **Drag & Drop** (кинь всю папку).
2. Build не потрібен. Netlify дасть посилання типу `https://sweet-name.netlify.app`.

### Варіант C: Vercel
1. **Import Project** → вкажи репозиторій або завантаж папку.
2. Build теж не потрібен. Отримаєш `https://buspay-yourname.vercel.app`.

---

## Щоб записи летіли у Google Sheets
> Найпростіший безкоштовний спосіб — **Google Apps Script** як Web App.

1. Створи нову Google Таблицю. На першому рядку зроби заголовки:
   `time_iso | busNumber | fromCity | toCity | travelDate | price_usd | maskedCard | status | source`

2. У Таблиці: **Extensions → Apps Script**. Встав код нижче й збережи як `Code.gs`:

```js
function doPost(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = JSON.parse(e.postData.contents || "{}");

  const row = [
    data.time_iso || new Date().toISOString(),
    data.busNumber || "",
    data.fromCity || "",
    data.toCity || "",
    data.travelDate || "",
    data.price_usd || "",
    data.maskedCard || "",
    data.status || "",
    data.source || "web"
  ];
  ss.appendRow(row);

  return ContentService.createTextOutput(JSON.stringify({ok:true}))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. **Deploy → New deployment → Select type: Web app**  
   - Description: `BusPay webhook`  
   - **Execute as:** Me  
   - **Who has access:** Anyone  
   - Натисни **Deploy** і дозволи доступ. Скопіюй **Web app URL**.

4. Відкрий `config.js` і встав URL:
```js
window.SHEETS_WEBAPP_URL = "https://script.google.com/macros/s/XXXXXXXX/exec";
```

5. Задеплой сайт (GitHub Pages / Netlify / Vercel). Перевір оплату — у нижній таблиці з’явиться ✅, а в Google Sheets — новий рядок.

> Увага: це демо. Реальні дані карток не приймаємо, надсилаємо лише **масковані** номери.

---

## Налаштування під тебе
- Текст “Одеса → Варшава” можна змінити прямо в `index.html` (клас `.route-title` та плейсхолдери).
- Валюта — зараз USD; змінити формат можна у функції `formatMoneyUSD`.
- Колірна схема — в `:root` змінні CSS.

Гарної презентації ✨


## Реальні платежі через LiqPay
Під капотом — серверлес-функція, яка підписує платіж і повертає `data + signature`. Фронтенд відправляє форму в LiqPay.

### Vercel
1. Завантаж проєкт → **Environment Variables**:
   - `LIQPAY_PUBLIC_KEY`
   - `LIQPAY_PRIVATE_KEY`
2. Деплой. Точка виклику: `/api/create-payment`

### Netlify
1. Увімкни **Functions**. Додай env-перемінні:
   - `LIQPAY_PUBLIC_KEY`
   - `LIQPAY_PRIVATE_KEY`
2. Точка виклику: `/.netlify/functions/create-payment`
   - За бажанням, заміни шлях у `fetch()` в `index.html`.

> У LiqPay створюй рахунки в **Sandbox** для тестів. В бойовому режимі налаштуй `result_url` і `server_url` у функції.

### Шар-лінк на оплату
Після натискання **Оплатити** ми кладемо скопійований у буфер лінк виду
`https://site/index.html?from=Одеса&to=Варшава&price=35&date=2025-08-10&bus=221A&pay=1`.
Надішли його клієнту — відкриється сторінка з префілом і автоматично запустить створення платежу.



## PayPal (опціонально)
- Додай у змінні оточення (Vercel/Netlify): `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET` (з dashboard PayPal).
- В `config.js` впиши `window.PAYPAL_CLIENT_ID = "..."`.
- На сторінці зʼявиться кнопка **PayPal**. Флоу: create order → approve → capture → редірект на success.

> Кошти падають на баланс PayPal; далі ти виводиш їх на карту/рахунок у своєму PayPal акаунті.
