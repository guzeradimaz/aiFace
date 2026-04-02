# AI Face & Body Editor

Android-приложение для AI-обработки фотографий лица и тела. Построено на React Native с использованием Kie.ai API для генерации.

## Возможности

- **AI-редактирование фото** — загрузите фото и примените AI-обработку по текстовому промпту
- **Готовые пресеты** — Smooth Skin, Enhance Eyes, Makeup, Slim Face, White Teeth, Anti-Age, Hair Color, Glamour, Sun Tan
- **Кастомные промпты** — опишите желаемый результат текстом
- **3 способа загрузки** — галерея, камера, файловый менеджер
- **Галерея результатов** — все обработанные фото сохраняются локально с возможностью сравнения до/после

## Стек

- **React Native 0.84** — Android
- **Kie.ai API** — AI image-to-image generation (модель `google/nano-banana-edit`)
- **AsyncStorage** — локальное хранение данных (Base64)
- **React Navigation** — навигация (bottom tabs)
- **react-native-image-picker** — выбор фото из галереи / камера
- **@react-native-documents/picker** — выбор файлов из файлового менеджера

## Архитектура

```
src/
├── api/
│   └── KieAIService.ts        # Kie.ai API: upload, createTask, polling
├── screens/
│   ├── EditorScreen.tsx        # Главный экран: загрузка + редактирование
│   └── GalleryScreen.tsx       # Галерея сохранённых результатов
└── storage/
    └── PhotoStorage.ts         # AsyncStorage wrapper для фото
```

## Запуск

```bash
npm install
npx react-native run-android
```

## API

Используется [Kie.ai API](https://docs.kie.ai/) для AI-генерации изображений:
- `POST /api/v1/jobs/createTask` — создание задачи
- `GET /api/v1/jobs/recordInfo?taskId=...` — проверка статуса
- Upload endpoint для загрузки base64-изображений
