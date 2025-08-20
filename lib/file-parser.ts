import mammoth from 'mammoth';

/**
 * Result interface for file parsing operations
 */
export interface ParseResult {
  content: string;
  success: boolean;
  error?: string;
  fileName?: string;
  fileSize?: number;
}

/**
 * Supported file types for content extraction
 */
export const SUPPORTED_FILE_TYPES = {
  TEXT: ['.txt', '.md'],
  WORD: ['.docx'],
  PDF: ['.pdf']
};

/**
 * Maximum file size limits (in bytes)
 */
export const FILE_SIZE_LIMITS = {
  TEXT: 5 * 1024 * 1024,    // 5MB
  WORD: 10 * 1024 * 1024,   // 10MB  
  PDF: 15 * 1024 * 1024     // 15MB
} as const;

/**
 * Parse text files (.txt, .md)
 */
async function parseTextFile(file: File): Promise<ParseResult> {
  try {
    const content = await file.text();
    
    if (!content.trim()) {
      return {
        content: '',
        success: false,
        error: 'Het bestand lijkt leeg te zijn.'
      };
    }

    return {
      content: content.trim(),
      success: true,
      fileName: file.name,
      fileSize: file.size
    };
  } catch (error) {
    return {
      content: '',
      success: false,
      error: `Fout bij het lezen van tekstbestand: ${error instanceof Error ? error.message : 'Onbekende fout'}`
    };
  }
}

/**
 * Parse Word documents (.docx)
 */
async function parseWordFile(file: File): Promise<ParseResult> {
  try {
    // Convert File to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Extract text using mammoth.js
    const result = await mammoth.extractRawText({ arrayBuffer });
    
    if (!result.value.trim()) {
      return {
        content: '',
        success: false,
        error: 'Geen tekst gevonden in het Word document. Controleer of het document content bevat.'
      };
    }

    // Log warnings if any (non-blocking)
    if (result.messages.length > 0) {
      console.warn('Word parsing warnings:', result.messages);
    }

    return {
      content: result.value.trim(),
      success: true,
      fileName: file.name,
      fileSize: file.size
    };
  } catch (error) {
    return {
      content: '',
      success: false,
      error: `Fout bij het lezen van Word document: ${error instanceof Error ? error.message : 'Onbekende fout'}`
    };
  }
}

/**
 * Parse PDF documents (.pdf) - SIMPLE SERVER-SIDE APPROACH
 * Note: This requires server-side processing since pdf-parse is a Node.js library
 */
async function parsePdfFile(file: File): Promise<ParseResult> {
  console.log(`🔄 Starting PDF parsing via server for: ${file.name} (${Math.round(file.size/1024)}KB)`);
  
  try {
    // Create FormData to send file to server
    const formData = new FormData();
    formData.append('file', file);
    
    console.log('📡 Sending PDF to server for parsing...');
    
    // Send to our new PDF parsing endpoint
    const response = await fetch('/api/parse-pdf', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Server error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || 'PDF parsing failed');
    }

    if (!result.text || !result.text.trim()) {
      return {
        content: '',
        success: false,
        error: 'Geen tekst gevonden in het PDF document. Het bestand kan gescanned images bevatten.'
      };
    }

    console.log(`✅ PDF parsing completed! Text length: ${result.text.length} characters`);
    
    return {
      content: result.text.trim(),
      success: true,
      fileName: file.name,
      fileSize: file.size
    };
  } catch (error) {
    console.error('❌ PDF parsing failed:', error);
    return {
      content: '',
      success: false,
      error: `PDF parsing mislukt: ${error instanceof Error ? error.message : 'Onbekende fout'}. Probeer het bestand om te zetten naar .docx of .txt formaat.`
    };
  }
}

/**
 * Get file extension from filename
 */
function getFileExtension(filename: string): string {
  return filename.toLowerCase().substring(filename.lastIndexOf('.')); 
}

/**
 * Check if file type is supported
 */
export function isSupportedFileType(filename: string): boolean {
  const extension = getFileExtension(filename);
  
  return [...SUPPORTED_FILE_TYPES.TEXT, ...SUPPORTED_FILE_TYPES.WORD, ...SUPPORTED_FILE_TYPES.PDF]
    .includes(extension);
}

/**
 * Get appropriate file size limit for file type
 */
function getFileSizeLimit(filename: string): number {
  const extension = getFileExtension(filename);
  
  if (SUPPORTED_FILE_TYPES.TEXT.includes(extension)) {
    return FILE_SIZE_LIMITS.TEXT;
  } else if (SUPPORTED_FILE_TYPES.WORD.includes(extension)) {
    return FILE_SIZE_LIMITS.WORD;
  } else if (SUPPORTED_FILE_TYPES.PDF.includes(extension)) {
    return FILE_SIZE_LIMITS.PDF;
  }
  
  return FILE_SIZE_LIMITS.TEXT; // Default
}

/**
 * Main function to parse file content based on file type
 */
export async function parseFileContent(file: File): Promise<ParseResult> {
  // Check if file type is supported
  if (!isSupportedFileType(file.name)) {
    const extension = getFileExtension(file.name);
    return {
      content: '',
      success: false,
      error: `Bestandstype "${extension}" wordt niet ondersteund. Ondersteunde formaten: .txt, .md, .docx, .pdf`
    };
  }

  // Check file size
  const sizeLimit = getFileSizeLimit(file.name);
  if (file.size > sizeLimit) {
    const sizeMB = Math.round(sizeLimit / (1024 * 1024));
    return {
      content: '',
      success: false,
      error: `Bestand is te groot. Maximum grootte voor dit bestandstype: ${sizeMB}MB`
    };
  }

  // Route to appropriate parser based on file extension
  const extension = getFileExtension(file.name);
  
  if (SUPPORTED_FILE_TYPES.TEXT.includes(extension)) {
    return parseTextFile(file);
  } else if (SUPPORTED_FILE_TYPES.WORD.includes(extension)) {
    return parseWordFile(file);
  } else if (SUPPORTED_FILE_TYPES.PDF.includes(extension)) {
    return parsePdfFile(file);
  }

  // This shouldn't happen due to earlier check, but just in case
  return {
    content: '',
    success: false,
    error: 'Onbekend bestandsformaat'
  };
} 