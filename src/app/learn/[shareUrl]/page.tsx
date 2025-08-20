import StudentInterface from './StudentInterface';

export default async function StudentPage({ params }: { params: Promise<{ shareUrl: string }> }) {
  const { shareUrl } = await params;
  
  return <StudentInterface shareUrl={shareUrl} />;
} 