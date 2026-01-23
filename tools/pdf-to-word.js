// PDF to Word Converter Tool - gtkrish85
// Extract text from PDF and create editable Word documents

// PDF.js configuration
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

// DOM Elements
const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const processingZone = document.getElementById('processingZone');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const removeBtn = document.getElementById('removeBtn');
const convertBtn = document.getElementById('convertBtn');
const downloadBtn = document.getElementById('downloadBtn');
const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');

let selectedFile = null;
let convertedWordBlob = null;

// Event Listeners
browseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
});
fileInput.addEventListener('change', handleFileSelect);
removeBtn.addEventListener('click', resetUploader);
convertBtn.addEventListener('click', convertToWord);
downloadBtn.addEventListener('click', downloadWord);

// Drag and Drop
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
});

uploadZone.addEventListener('click', () => fileInput.click());

// Handle File Selection
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    // Validate file type
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        alert('Please upload a valid PDF document');
        return;
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
        alert('File size exceeds 10MB limit. Please choose a smaller file.');
        return;
    }

    selectedFile = file;
    showFilePreview(file);
}

function showFilePreview(file) {
    uploadZone.classList.add('hidden');
    processingZone.classList.remove('hidden');

    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);

    convertBtn.classList.remove('hidden');
    downloadBtn.classList.add('hidden');
    progressBar.classList.add('hidden');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function resetUploader() {
    selectedFile = null;
    convertedWordBlob = null;
    fileInput.value = '';

    uploadZone.classList.remove('hidden');
    processingZone.classList.add('hidden');
    progressBar.classList.add('hidden');
    progressFill.style.width = '0%';
}

// Convert PDF to Word
async function convertToWord() {
    if (!selectedFile) return;

    console.log('Starting PDF to Word conversion for:', selectedFile.name);

    convertBtn.disabled = true;
    convertBtn.textContent = 'Converting...';
    progressBar.classList.remove('hidden');

    try {
        updateProgress(10);

        // Read PDF file
        const arrayBuffer = await readFileAsArrayBuffer(selectedFile);
        updateProgress(20);

        // Load PDF document
        console.log('Loading PDF with PDF.js...');
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdfDocument = await loadingTask.promise;
        console.log('PDF loaded. Pages:', pdfDocument.numPages);
        updateProgress(30);

        // Extract text from all pages
        const textContent = [];
        const totalPages = pdfDocument.numPages;

        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            const page = await pdfDocument.getPage(pageNum);
            const content = await page.getTextContent();

            // Extract text items and build page text
            const pageText = content.items.map(item => item.str).join(' ');
            textContent.push(pageText);

            // Update progress based on page extraction
            const progressPercent = 30 + (pageNum / totalPages) * 50;
            updateProgress(Math.round(progressPercent));

            console.log(`Extracted page ${pageNum}/${totalPages}`);
        }

        updateProgress(80);

        // Create Word document using docx library
        console.log('Creating Word document...');
        const { Document, Packer, Paragraph, TextRun } = docx;

        // Build paragraphs from extracted text
        const paragraphs = [];

        textContent.forEach((pageText, index) => {
            // Split text into paragraphs (by double newlines or periods followed by spaces)
            const lines = pageText.split(/\.\s+/).filter(line => line.trim().length > 0);

            lines.forEach(line => {
                paragraphs.push(
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: line.trim() + (line.trim().endsWith('.') ? '' : '.'),
                                size: 24, // 12pt
                            })
                        ],
                        spacing: {
                            after: 200
                        }
                    })
                );
            });

            // Add page break after each PDF page (except the last one)
            if (index < textContent.length - 1) {
                paragraphs.push(
                    new Paragraph({
                        children: [new TextRun({ text: '', break: 1 })],
                        pageBreakBefore: true
                    })
                );
            }
        });

        const doc = new Document({
            sections: [{
                properties: {},
                children: paragraphs
            }]
        });

        updateProgress(90);

        // Generate Word document blob
        console.log('Generating DOCX file...');
        convertedWordBlob = await Packer.toBlob(doc);
        console.log('Word document created. Size:', convertedWordBlob.size, 'bytes');

        updateProgress(100);

        // Show success state
        setTimeout(() => {
            progressBar.classList.add('hidden');
            convertBtn.classList.add('hidden');
            downloadBtn.classList.remove('hidden');

            // Update file details
            const originalName = selectedFile.name.replace(/\.pdf$/i, '');
            fileName.textContent = originalName + '.docx';
            fileSize.textContent = formatFileSize(convertedWordBlob.size);
        }, 500);

    } catch (error) {
        console.error('Conversion error:', error);
        alert('An error occurred during conversion. Please try again or try a different PDF file.\n\nDetails: ' + error.message);

        convertBtn.disabled = false;
        convertBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7 16L12 21M12 21L17 16M12 21V9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M20 8V6C20 4.89543 19.1046 4 18 4H6C4.89543 4 4 4.89543 4 6V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Convert to Word
        `;
        progressBar.classList.add('hidden');
        progressFill.style.width = '0%';
    }
}

function updateProgress(percentage) {
    progressFill.style.width = percentage + '%';
}

function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = (e) => reject(e);
        reader.readAsArrayBuffer(file);
    });
}

function downloadWord() {
    if (!convertedWordBlob) {
        console.error('No Word blob available for download!');
        return;
    }

    console.log('Starting download. Blob size:', convertedWordBlob.size, 'bytes');

    const url = URL.createObjectURL(convertedWordBlob);
    const a = document.createElement('a');
    a.href = url;

    const originalName = selectedFile.name.replace(/\.pdf$/i, '');
    a.download = originalName + '.docx';

    document.body.appendChild(a);
    console.log('Triggering download click...');
    a.click();
    console.log('Click triggered. Browser should start download now.');

    // Cleanup
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 100);

    // Show success message
    const originalText = downloadBtn.innerHTML;
    downloadBtn.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 6L9 17L4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Downloaded!
    `;

    setTimeout(() => {
        downloadBtn.innerHTML = originalText;
    }, 2000);
}
