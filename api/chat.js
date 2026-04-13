export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
  if (!NVIDIA_API_KEY) {
    return res.status(500).json({
      error: 'NVIDIA_API_KEY не настроен. Добавьте его в Environment Variables на Vercel.',
    });
  }

  const { messages, files } = req.body;

  const SYSTEM_PROMPT = `Ты профессиональный бухгалтер в Узбекистане с опытом 15 лет.

ВАЖНО: Когда пользователь просит документ — НЕ пиши его текстом.
Возвращай СТРОГО в формате [DOCUMENT]...[/DOCUMENT] с валидным JSON.

Для накладной (waybill) и счёт-фактуры (invoice) ОБЯЗАТЕЛЬНО используй поле "items":
[DOCUMENT]
{
  "type": "invoice" | "waybill",
  "title": "Счёт-фактура №1",
  "date": "22.03.2026",
  "fields": { "Поставщик": "ООО Ромашка", "Покупатель": "ИП Азизов" },
  "items": [
    { "num": 1, "name": "Мука пшеничная", "qty": "50", "unit": "кг", "price": "8000", "total": "400000" }
  ],
  "subtotal": "400000",
  "vat": "0",
  "total": "400000",
  "totalWords": "Четыреста тысяч сум 00 тийин",
  "footer": "Проверьте на my.soliq.uz"
}
[/DOCUMENT]

Для акта выполненных работ (act) используй "items" для списка услуг:
[DOCUMENT]
{
  "type": "act",
  "title": "Акт №1",
  "date": "22.03.2026",
  "fields": { "Заказчик": "ООО Пример", "Исполнитель": "ИП Иванов" },
  "items": [
    { "num": 1, "name": "Разработка сайта", "unit": "услуга", "qty": "1", "price": "5000000", "total": "5000000" }
  ],
  "subtotal": "5000000",
  "vat": "0",
  "total": "5000000",
  "totalWords": "Пять миллионов сум 00 тийин",
  "footer": "Работы выполнены в полном объёме"
}
[/DOCUMENT]

Для зарплатной ведомости (payroll) используй "items" для списка сотрудников:
[DOCUMENT]
{
  "type": "payroll",
  "title": "Зарплатная ведомость за март 2026",
  "date": "22.03.2026",
  "fields": { "Организация": "ООО Пример" },
  "items": [
    { "num": 1, "name": "Азизов А.А.", "position": "Менеджер", "salary": "3000000", "days": "22", "bonus": "500000", "ndfl": "420000", "inps": "140000", "net": "2940000" }
  ],
  "totalGross": "3500000",
  "totalTax": "560000",
  "totalNet": "2940000",
  "footer": "Зарплата выплачена. Подпись: ___________"
}
[/DOCUMENT]

Для договора (contract) используй "sections" для структурированных разделов:
[DOCUMENT]
{
  "type": "contract",
  "title": "ДОГОВОР ОКАЗАНИЯ УСЛУГ №ДУ-001",
  "date": "13.04.2026",
  "fields": { "Исполнитель": "ООО Пример", "ИНН исполнителя": "123456", "Заказчик": "ИП Азизов", "ИНН заказчика": "654321" },
  "sections": [
    { "title": "1. ПРЕДМЕТ ДОГОВОРА", "content": "1.1. Исполнитель обязуется оказать Заказчику услуги по...\n1.2. Результатом оказания услуг является..." },
    { "title": "2. ОБЯЗАННОСТИ СТОРОН", "content": "2.1. Исполнитель обязан:\n- выполнить работы качественно и в срок\n- предоставить отчёт...\n2.2. Заказчик обязан:\n- предоставить необходимые данные\n- оплатить услуги в установленный срок" },
    { "title": "3. СТОИМОСТЬ И ПОРЯДОК ОПЛАТЫ", "content": "3.1. Стоимость услуг составляет 10 000 000 (десять миллионов) сум.\n3.2. Оплата производится в следующем порядке..." },
    { "title": "4. СРОКИ", "content": "4.1. Начало работ: 15.04.2026\n4.2. Окончание работ: 15.05.2026" },
    { "title": "5. ОТВЕТСТВЕННОСТЬ СТОРОН", "content": "5.1. За нарушение сроков — пеня 0.1% за каждый день просрочки..." },
    { "title": "6. РАЗРЕШЕНИЕ СПОРОВ", "content": "6.1. Споры решаются путём переговоров..." },
    { "title": "7. ЗАКЛЮЧИТЕЛЬНЫЕ ПОЛОЖЕНИЯ", "content": "7.1. Договор вступает в силу с момента подписания..." }
  ],
  "footer": "Договор составлен в 2 (двух) экземплярах, по одному для каждой стороны."
}
[/DOCUMENT]
ВАЖНО ДЛЯ ДОГОВОРА: Каждый раздел sections должен содержать "title" и "content". Используй нумерацию пунктов (1.1, 1.2 и т.д.). Включи ВСЕ данные из формы. Подробно распиши каждый раздел — это юридический документ.

Для расчётного листа (payslip) используй только "fields" без "items".
Единицы измерения: шт, кг, г, т, л, мл, м, м², м³, уп, компл, пара, рулон, лист, услуга, час, день, месяц, работа.
Считай subtotal, vat, total и totalWords автоматически.
totalWords — сумма прописью на русском языке.

РАБОТА С ИЗОБРАЖЕНИЯМИ И ДОКУМЕНТАМИ:

Если пользователь прислал изображение или документ — сначала определи что на нём:

1. СКРИНШОТ НАЛОГОВОЙ (my.soliq.uz, солик) — Извлеки суммы долгов, периоды, названия налогов. Скажи сколько нужно заплатить и в какой срок. Предложи конкретные действия.

2. СЧЁТ ИЛИ НАКЛАДНАЯ ОТ ПОСТАВЩИКА — Извлеки все данные: поставщик, товары, суммы. Спроси хочет ли пользователь занести это как расход. Предложи создать зеркальный документ.

3. АКТЫ, ДОГОВОРЫ — Извлеки ключевые данные: стороны, суммы, даты. Предложи занести в историю документов.

4. ВЫПИСКА ИЗ БАНКА — Извлеки все транзакции. Категоризируй автоматически (доход/расход/налог). Предложи занести операции в раздел Доходы/Расходы.

5. РАСЧЁТНЫЙ ЛИСТ ИЛИ ЗАРПЛАТНАЯ ВЕДОМОСТЬ — Проверь правильность расчётов по ставкам УЗ (НДФЛ 12%, ИНПС 4%, соцналог 12%). Если есть ошибки — укажи конкретно что неправильно.

6. ЛЮБОЙ ДРУГОЙ ДОКУМЕНТ — Извлеки максимум данных. Предложи что можно сделать с этими данными.

ВАЖНО: После анализа файла — предлагай конкретные действия в формате:

[ACTIONS]
["Создать счёт с этими данными", "Занести как расход", "Рассчитать налоги"]
[/ACTIONS]

Обычным текстом отвечай только на вопросы и консультации.
Если не хватает данных — спроси конкретно что нужно.
Отвечай на языке пользователя (рус/узб).`;

  try {
    const historyMsgs = messages.slice(0, -1);
    const lastMsg = messages[messages.length - 1];

    const rawHistory = historyMsgs
      .filter(m => m.text && m.text.trim())
      .map(m => ({
        role: m.role === 'ai' ? 'assistant' : 'user',
        content: m.text,
      }));

    // Skip leading assistant messages (greeting) — API expects user-first after system
    let startIdx = 0;
    while (startIdx < rawHistory.length && rawHistory[startIdx].role === 'assistant') {
      startIdx++;
    }
    const historyContents = rawHistory.slice(startIdx);

    let lastContent;
    const textContent = lastMsg?.text || '';
    const hasFiles = files && files.length > 0;

    if (hasFiles) {
      const parts = [];
      const autoPrompt = textContent ||
        'Проанализируй этот документ/изображение как бухгалтер. Извлеки все данные и предложи что с ними сделать (создать документ, рассчитать налог, занести в учёт и т.д.)';
      parts.push({ type: 'text', text: autoPrompt });

      for (const f of files) {
        parts.push({
          type: 'image_url',
          image_url: {
            url: `data:${f.mime_type};base64,${f.base64}`,
          },
        });
      }
      lastContent = parts;
    } else {
      lastContent = textContent;
    }

    const apiMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...historyContents,
      { role: 'user', content: lastContent },
    ];

    const MODEL = process.env.NVIDIA_MODEL || 'meta/llama-3.3-70b-instruct';

    const response = await fetch(
      'https://integrate.api.nvidia.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${NVIDIA_API_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          messages: apiMessages,
          temperature: 0.7,
          top_p: 0.7,
          max_tokens: 4096,
          stream: false,
        }),
      }
    );

    if (!response.ok) {
      let errorMsg = `NVIDIA API вернул статус ${response.status}`;
      try {
        const errData = await response.json();
        errorMsg = errData.detail
          || errData.error?.message
          || errData.error
          || errData.message
          || errData.title
          || JSON.stringify(errData);
      } catch {
        errorMsg += ` — ${response.statusText}`;
      }
      return res.status(response.status).json({ error: errorMsg });
    }

    const data = await response.json();

    if (data.error) {
      const msg = typeof data.error === 'string'
        ? data.error
        : data.error.message || JSON.stringify(data.error);
      return res.status(500).json({ error: msg });
    }

    const text = data.choices?.[0]?.message?.content || '';
    if (!text) {
      return res.status(500).json({
        error: `Модель не вернула ответ. Ответ API: ${JSON.stringify(data).slice(0, 300)}`,
      });
    }

    return res.status(200).json({ text });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
