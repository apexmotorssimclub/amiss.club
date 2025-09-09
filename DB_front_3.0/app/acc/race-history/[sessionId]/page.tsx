import SessionDetailsClient from './SessionDetailsClient';

export default function SessionDetails({ params }: { params: Promise<{ sessionId: string }> }) {
  // Страница деталей ничего не сбрасывает; кнопка "← Назад к истории заездов ACC" ведёт на /acc/race-history, где состояние фильтров хранится в памяти клиента
  return <SessionDetailsClient paramsPromise={params} />;
}