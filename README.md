# Hisob — ИИ бухгалтер для бизнеса в Узбекистане

Умный бухгалтерский помощник на базе ИИ, разработанный специально для Узбекистана (НСБУ, НК РУз).

## Стек

- **Frontend:** Next.js 14 App Router + TypeScript + Tailwind CSS + shadcn/ui
- **Database:** PostgreSQL (Supabase) + Prisma ORM
- **Auth:** NextAuth v4 (Google OAuth)
- **AI:** NVIDIA NIM API (Llama 3.3 70B Instruct)

## Функции

- **ИИ Бухгалтер** — чат с ИИ для консультаций, анализа документов, расчёта налогов
- **Документы** — генерация счёт-фактур, актов, накладных, договоров через ИИ
- **Доходы / Расходы** — учёт финансовых операций
- **Налоговый калькулятор** — УСН, ОСН, зарплатные налоги
- **Сотрудники** — управление штатом, расчётные листы
- **Календарь** — дедлайны налогов, отчётов, зарплаты
- **Настройки** — реквизиты компании

## Установка

```bash
npm install
```

## Настройка

Создайте `.env.local`:

```env
DATABASE_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
NVIDIA_API_KEY=your-nvidia-key
NEXTAUTH_SECRET=your-secret
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

Синхронизируйте базу данных:

```bash
npx prisma db push
```

## Запуск

```bash
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000).
