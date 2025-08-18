import SessionDetailsClient from './SessionDetailsClient';

export default async function SessionDetails({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  // Страница деталей ничего не сбрасывает; кнопка "← Назад к истории заездов ACC" ведёт на /acc/race-history, где состояние фильтров хранится в памяти клиента
  return <SessionDetailsClient sessionId={sessionId} />;
}