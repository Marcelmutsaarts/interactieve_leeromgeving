export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-purple-900 mb-8">
          Preview Leeromgeving
        </h1>
        <p className="text-gray-600">
          Preview ID: {id}
        </p>
        <div className="mt-8 text-center">
          <p className="text-muted-foreground">
            🚧 Preview interface komt hier - Fase 2.3
          </p>
        </div>
      </div>
    </div>
  );
} 