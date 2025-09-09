
import ACSessionDetailsClient from './ACSessionDetailsClient';

export default async function SessionDetails({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <ACSessionDetailsClient sessionId={parseInt(sessionId)} />;
}
