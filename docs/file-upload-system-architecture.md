# File Upload System Architecture

**Versie:** 1.0.0  
**Datum:** 2025-01-25  
**Status:** ✅ Production Ready

## 🎯 **Overzicht**

Het File Upload System biedt complete ondersteuning voor meerdere bestandsformaten met intelligente content extractie. Het systeem combineert client-side en server-side processing voor optimale prestaties en betrouwbaarheid.

---

## 📁 **Ondersteunde Bestandsformaten**

### **Volledig Ondersteund**
| Format | Extension | Processing | Library | Size Limit |
|--------|-----------|------------|---------|------------|
| **Plain Text** | `.txt` | Client-side | Native FileReader | 5MB |
| **Markdown** | `.md` | Client-side | Native FileReader | 5MB |
| **Word Document** | `.docx` | Client-side | mammoth.js | 10MB |
| **PDF Document** | `.pdf` | Server-side | pdf-extraction | 15MB |

### **MIME Type Mapping**
```typescript
const SUPPORTED_TYPES = {
  'text/plain': ['txt'],
  'text/markdown': ['md'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/pdf': ['pdf']
};
```

---

## 🏗️ **Architectuur Overzicht**

### **System Flow**
```mermaid
graph TD
    A[File Drop/Upload] --> B[MIME Type Detection]
    B --> C{Format Check}
    C -->|txt/md| D[Client-side FileReader]
    C -->|docx| E[Client-side Mammoth.js]
    C -->|pdf| F[Server-side API Call]
    C -->|unsupported| G[Error Handling]
    
    D --> H[Content Extracted]
    E --> H
    F --> I[PDF API Route]
    I --> J[pdf-extraction Library]
    J --> H
    
    H --> K[Token Counting]
    K --> L[UI Update]
    L --> M[Combined Processing]
```

### **Key Components**
- **`lib/file-parser.ts`**: Unified parsing interface
- **`src/app/api/parse-pdf/route.ts`**: Server-side PDF processing
- **Client-side Processors**: FileReader, mammoth.js
- **Error Recovery**: Fallback strategies en user feedback

---

## 🔧 **Technical Implementation**

### **Core Parser Module (`lib/file-parser.ts`)**

```typescript
export async function parseFileContent(file: File): Promise<ParseResult> {
  const fileType = getFileType(file);
  
  switch (fileType) {
    case 'txt':
    case 'md':
      return parseTextFile(file);
      
    case 'docx':
      return parseWordDocument(file);
      
    case 'pdf':
      return parsePDFDocument(file);
      
    default:
      throw new Error(`Unsupported file type: ${file.type}`);
  }
}
```

### **Client-side Text Processing**
```typescript
async function parseTextFile(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const content = e.target?.result as string;
      resolve({
        success: true,
        content: content.trim(),
        metadata: {
          fileSize: file.size,
          fileName: file.name,
          processingTime: Date.now() - startTime
        }
      });
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file, 'utf-8');
  });
}
```

### **Word Document Processing**
```typescript
async function parseWordDocument(file: File): Promise<ParseResult> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  
  const result = await mammoth.extractRawText({ arrayBuffer });
  
  if (result.messages.length > 0) {
    console.warn('Word parsing warnings:', result.messages);
  }
  
  return {
    success: true,
    content: result.value.trim(),
    metadata: {
      fileSize: file.size,
      fileName: file.name,
      warnings: result.messages
    }
  };
}
```

### **Server-side PDF Processing**
```typescript
// API Route: /api/parse-pdf
export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File;
  
  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  
  try {
    // Dynamic import to prevent initialization issues
    const { getTextExtractor } = await import('pdf-extraction');
    const extractor = getTextExtractor();
    
    const buffer = await file.arrayBuffer();
    const text = await extractor(buffer);
    
    return NextResponse.json({
      success: true,
      content: text.trim(),
      metadata: {
        fileSize: file.size,
        fileName: file.name
      }
    });
  } catch (error) {
    return NextResponse.json({ 
      error: 'PDF parsing failed',
      details: error.message 
    }, { status: 500 });
  }
}
```

---

## 🎨 **User Interface Integration**

### **Drag & Drop Implementation**
```typescript
const handleDrop = useCallback(async (e: React.DragEvent) => {
  e.preventDefault();
  setDragActive(false);
  
  const files = Array.from(e.dataTransfer.files);
  const file = files[0];
  
  if (!file) return;
  
  if (!isSupportedFileType(file)) {
    setValidationError('Bestandstype niet ondersteund. Upload .txt, .md, .docx of .pdf bestanden.');
    return;
  }
  
  await handleFileUpload(file);
}, []);
```

### **Visual Feedback States**
```typescript
// Upload area styling based on state
const uploadAreaClass = `border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300 cursor-pointer group ${
  uploadHover || dragActive
    ? 'border-purple-400 bg-purple-50 shadow-lg transform scale-[1.02]'
    : 'border-purple-300 hover:border-purple-400 hover:bg-purple-25'
}`;
```

### **Success Message Integration**
```typescript
{formData.fileName && formData.uploadedFileContent && !isProcessingFile && (
  <div className="mt-4 p-4 bg-green-100 rounded-lg border border-green-200">
    <div className="text-center">
      <p className="text-green-800 font-medium mb-1">
        Bestand geüpload als extra context
      </p>
      <p className="text-green-700 text-sm">
        📁 <span className="font-mono">{formData.fileName}</span> wordt meegenomen bij het genereren
      </p>
    </div>
  </div>
)}
```

---

## 📊 **Content Separation Strategy**

### **Data Structure**
```typescript
interface BuilderFormData {
  sourceContent: string;        // Manual textarea input
  uploadedFileContent: string;  // Extracted file content
  fileName?: string;           // Original filename for reference
}
```

### **Processing Logic**
```typescript
// Content is kept separate throughout the system
const handleFileUpload = useCallback(async (file: File) => {
  setIsProcessingFile(true);
  
  try {
    const result = await parseFileContent(file);
    
    // Update form data with extracted content
    onChange({
      uploadedFileContent: result.content,
      fileName: file.name
    });
    
    setValidationError('');
  } catch (error) {
    setValidationError(`Bestand kon niet worden gelezen: ${error.message}`);
  } finally {
    setIsProcessingFile(false);
  }
}, [onChange]);
```

### **API Integration**
```typescript
// Generation API combines both sources
const combinedContent = [
  formData.sourceContent || '',
  formData.uploadedFileContent || ''
].filter(Boolean).join('\n\n');

// Send to AI with clear separation for debugging
const requestBody = {
  ...formData,
  combinedContent,
  contentSources: {
    manualText: !!formData.sourceContent,
    uploadedFile: !!formData.uploadedFileContent,
    fileName: formData.fileName
  }
};
```

---

## 🛡️ **Error Handling & Recovery**

### **Validation Layers**
1. **File Type Validation**: MIME type en extension checking
2. **Size Validation**: Per-format size limits
3. **Content Validation**: Ensure extracted content exists
4. **Processing Validation**: Handle parsing failures gracefully

### **Error Recovery Strategies**
```typescript
async function parsePDFDocument(file: File): Promise<ParseResult> {
  try {
    // Primary: Server-side processing
    return await serverSidePDFParsing(file);
  } catch (serverError) {
    console.warn('Server-side PDF parsing failed:', serverError);
    
    // Fallback: Inform user of server issue
    throw new Error('PDF processing temporarily unavailable. Please try again or use a different format.');
  }
}
```

### **User-Friendly Error Messages**
```typescript
const getErrorMessage = (error: Error, fileType: string): string => {
  if (error.message.includes('timeout')) {
    return 'Bestand is te groot of complex. Probeer een kleiner bestand.';
  }
  
  if (error.message.includes('corrupted')) {
    return 'Bestand is beschadigd. Upload een ander bestand.';
  }
  
  return `${fileType.toUpperCase()} bestand kon niet worden gelezen. Controleer of het bestand geldig is.`;
};
```

---

## 📈 **Performance Optimizations**

### **Client-side Optimizations**
- **Lazy Loading**: Dynamic imports voor libraries
- **Memory Management**: Proper cleanup van FileReader objects
- **Progress Feedback**: Loading states tijdens processing
- **Debounced Updates**: Prevent excessive re-renders

### **Server-side Optimizations**
- **Streaming**: Efficient file processing
- **Error Boundaries**: Prevent server crashes
- **Timeout Handling**: Prevent hanging requests
- **Resource Cleanup**: Proper memory management

### **Bundle Size Management**
```typescript
// Dynamic imports to keep main bundle small
const mammoth = await import('mammoth'); // Only loaded when needed
const { getTextExtractor } = await import('pdf-extraction'); // Server-side only
```

---

## 🧪 **Testing Strategy**

### **Unit Tests**
```typescript
describe('File Parser', () => {
  test('supports .txt files', async () => {
    const file = new File(['Hello world'], 'test.txt', { type: 'text/plain' });
    const result = await parseFileContent(file);
    expect(result.success).toBe(true);
    expect(result.content).toBe('Hello world');
  });
  
  test('handles unsupported files', async () => {
    const file = new File(['data'], 'test.exe', { type: 'application/exe' });
    await expect(parseFileContent(file)).rejects.toThrow('Unsupported file type');
  });
});
```

### **Integration Tests**
- Real file upload scenarios
- Server API endpoint testing
- Large file handling
- Error condition testing

### **Browser Compatibility**
- FileReader API support
- Drag & drop functionality
- Modern JavaScript features
- Progressive enhancement

---

## 🔮 **Future Enhancements**

### **Phase 2: Advanced Processing**
- **RTF Support**: Rich Text Format documents
- **PowerPoint Support**: Slide content extraction
- **Excel Support**: Spreadsheet data processing
- **Image OCR**: Text extraction from images

### **Phase 3: Intelligent Processing**
- **Content Summarization**: AI-powered content optimization
- **Format Detection**: Automatic format optimization
- **Content Validation**: AI-powered content quality checks
- **Smart Chunking**: Intelligent content splitting

### **Phase 4: Collaboration Features**
- **Multi-file Upload**: Batch processing
- **Cloud Integration**: Google Drive, OneDrive support
- **Version Control**: Track file changes
- **Collaborative Editing**: Real-time file sharing

---

## 📋 **Deployment Considerations**

### **Dependencies**
```json
{
  "mammoth": "^1.6.0",
  "pdf-extraction": "^1.0.2"
}
```

### **Environment Variables**
```env
# Optional: PDF processing timeouts
PDF_PROCESSING_TIMEOUT=30000

# Optional: File size limits
MAX_FILE_SIZE_MB=15
```

### **Server Configuration**
- **Upload Limits**: Configure Next.js body parsing limits
- **Timeout Settings**: Appropriate timeouts voor large files
- **Memory Limits**: Sufficient memory voor PDF processing
- **Error Monitoring**: Track parsing failures

---

## 🎓 **Developer Guide**

### **Adding New File Types**
1. Update `SUPPORTED_TYPES` mapping
2. Add processing function to `file-parser.ts`
3. Update UI error messages
4. Add appropriate tests
5. Update documentation

### **Customizing Size Limits**
```typescript
const FILE_SIZE_LIMITS = {
  txt: 5 * 1024 * 1024,    // 5MB
  md: 5 * 1024 * 1024,     // 5MB  
  docx: 10 * 1024 * 1024,  // 10MB
  pdf: 15 * 1024 * 1024    // 15MB
};
```

### **Error Handling Best Practices**
- Always provide user-friendly error messages
- Log detailed errors for debugging
- Implement proper fallback strategies
- Test edge cases thoroughly

---

*This documentation is maintained by the LeerLab development team. For questions or improvements, please create an issue in the GitHub repository.* 