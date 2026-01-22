// DOM Elements
const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const uploaderCard = document.getElementById('uploaderCard');
const processingZone = document.getElementById('processingZone');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const removeBtn = document.getElementById('removeBtn');
const convertBtn = document.getElementById('convertBtn');
const downloadBtn = document.getElementById('downloadBtn');
const progressBar = document.getElementById('progressBar');
const progressFill = document.getElementById('progressFill');

let selectedFile = null;
let convertedPdfBlob = null;

// Event Listeners
browseBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent event from bubbling to uploadZone
    fileInput.click();
});
fileInput.addEventListener('change', handleFileSelect);
removeBtn.addEventListener('click', resetUploader);
convertBtn.addEventListener('click', convertToPDF);
downloadBtn.addEventListener('click', downloadPDF);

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
    const validTypes = [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword'
    ];

    if (!validTypes.includes(file.type) && !file.name.match(/\.(docx|doc)$/i)) {
        alert('Please upload a valid Word document (.doc or .docx)');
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
    convertedPdfBlob = null;
    fileInput.value = '';

    uploadZone.classList.remove('hidden');
    processingZone.classList.add('hidden');
    progressBar.classList.add('hidden');
    progressFill.style.width = '0%';
}

// Convert to PDF
async function convertToPDF() {
    if (!selectedFile) return;

    console.log('Starting conversion for:', selectedFile.name);

    convertBtn.disabled = true;
    convertBtn.textContent = 'Converting...';
    progressBar.classList.remove('hidden');

    try {
        // Show progress
        updateProgress(10);
        console.log('Step 1: Reading file...');

        // Read the file
        const arrayBuffer = await readFileAsArrayBuffer(selectedFile);
        updateProgress(30);

        // Extract HTML from Word document using Mammoth
        console.log('Step 2: Converting Word to HTML with Mammoth...');
        const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
        console.log('Mammoth conversion complete. HTML length:', result.value.length);
        updateProgress(50);

        // Create a temporary container for the HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = result.value;
        tempDiv.style.cssText = `
            width: 210mm;
            padding: 20mm;
            background: white;
            color: black;
            font-family: 'Times New Roman', serif;
            font-size: 12pt;
            line-height: 1.6;
        `;

        // Style images
        const images = tempDiv.querySelectorAll('img');
        images.forEach(img => {
            img.style.maxWidth = '100%';
            img.style.height = 'auto';
        });

        document.body.appendChild(tempDiv);
        updateProgress(70);

        // Convert HTML to canvas
        console.log('Step 3: Converting HTML to canvas with html2canvas...');
        const canvas = await html2canvas(tempDiv, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });
        console.log('Canvas created. Size:', canvas.width, 'x', canvas.height);

        document.body.removeChild(tempDiv);
        updateProgress(85);

        // Create PDF using jsPDF
        const { jsPDF } = window.jspdf;
        const imgWidth = 210; // A4 width in mm
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgData = canvas.toDataURL('image/png');

        let heightLeft = imgHeight;
        let position = 0;

        // Add first page
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= 297; // A4 height

        // Add additional pages if needed
        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= 297;
        }

        updateProgress(95);

        // Get PDF blob
        convertedPdfBlob = pdf.output('blob');

        updateProgress(100);

        // Show success state
        setTimeout(() => {
            progressBar.classList.add('hidden');
            convertBtn.classList.add('hidden');
            downloadBtn.classList.remove('hidden');

            // Update file details
            const originalName = selectedFile.name.replace(/\.(docx|doc)$/i, '');
            fileName.textContent = originalName + '.pdf';
            fileSize.textContent = formatFileSize(convertedPdfBlob.size);
        }, 500);

    } catch (error) {
        console.error('Conversion error:', error);
        alert('An error occurred during conversion. Please try again or try a different file.');

        convertBtn.disabled = false;
        convertBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7 16L12 21M12 21L17 16M12 21V9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M20 8V6C20 4.89543 19.1046 4 18 4H6C4.89543 4 4 4.89543 4 6V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            Convert to PDF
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

function downloadPDF() {
    if (!convertedPdfBlob) {
        console.error('No PDF blob available for download!');
        return;
    }

    console.log('Starting download. Blob size:', convertedPdfBlob.size, 'bytes');

    const url = URL.createObjectURL(convertedPdfBlob);
    const a = document.createElement('a');
    a.href = url;

    const originalName = selectedFile.name.replace(/\.(docx|doc)$/i, '');
    a.download = originalName + '.pdf';

    document.body.appendChild(a);
    console.log('Triggering download click...');
    a.click();
    console.log('Click triggered. Browser should start download now.');

    // Delay cleanup for better browser compatibility
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 5000);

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
