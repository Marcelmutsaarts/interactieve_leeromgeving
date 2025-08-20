import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    console.log('📄 PDF parsing endpoint called');
    
    // Get the uploaded file from FormData
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ 
        success: false, 
        error: 'Geen bestand ontvangen' 
      }, { status: 400 });
    }

    console.log(`📋 Processing PDF: ${file.name} (${Math.round(file.size/1024)}KB)`);

    // Check file type
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ 
        success: false, 
        error: 'Alleen PDF bestanden zijn toegestaan' 
      }, { status: 400 });
    }

    // Check file size (15MB limit)
    const maxSize = 15 * 1024 * 1024; // 15MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        success: false, 
        error: 'Bestand is te groot. Maximum grootte: 15MB' 
      }, { status: 400 });
    }

    // Dynamic import with any type to avoid TypeScript issues
    console.log('📚 Loading pdf-extraction dynamically...');
    const pdfExtraction = (await import('pdf-extraction' as any)).default;

    // Convert File to Buffer for pdf-extraction
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    console.log('🔄 Starting PDF text extraction...');
    
    // Extract text using pdf-extraction
    const data = await pdfExtraction(buffer);
    
    console.log(`✅ PDF parsed successfully! Text length: ${data.text.length}`);
    
    // Check if we got any text
    if (!data.text || data.text.trim().length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Geen tekst gevonden in het PDF document. Het bestand kan gescanned images bevatten.' 
      });
    }

    // Return success response
    return NextResponse.json({
      success: true,
      text: data.text.trim(),
      pages: data.pages || 'Unknown',
      meta: data.meta || {}
    });

  } catch (error: any) {
    console.error('❌ PDF parsing error:', error);
    
    return NextResponse.json({ 
      success: false, 
      error: `PDF parsing mislukt: ${error.message || 'Onbekende fout'}` 
    }, { status: 500 });
  }
} 