document.addEventListener('DOMContentLoaded', () => {
    const htmlInput = document.getElementById('htmlInput');
    const previewFrame = document.getElementById('previewFrame');
    const generateBtn = document.getElementById('generateBtn');
    const clearBtn = document.getElementById('clearBtn');
    const paperSizeData = document.getElementById('paperSize');
    const orientationData = document.getElementById('orientation');
    const filenameInput = document.getElementById('filename');

    // Initial Preview
    updatePreview();

    // Event Listeners
    htmlInput.addEventListener('input', updatePreview);

    clearBtn.addEventListener('click', () => {
        htmlInput.value = '';
        updatePreview();
    });

    generateBtn.addEventListener('click', generatePDF);

    function updatePreview() {
        const content = htmlInput.value;
        const doc = previewFrame.contentDocument || previewFrame.contentWindow.document;
        doc.open();
        doc.write(content);
        doc.close();
    }

    function generatePDF() {
        // Use the preview iframe to ensure we're getting the browser's parsed version of the code
        const iframeDoc = previewFrame.contentDocument || previewFrame.contentWindow.document;

        if (!iframeDoc || !iframeDoc.body || iframeDoc.body.innerHTML.trim() === '') {
            alert('Please enter some HTML content first.');
            return;
        }

        // Create a temporary container for PDF generation
        // We place it strictly UNDER the current UI but on-screen to ensure the browser renders it fully.
        const printArea = document.createElement('div');
        printArea.id = 'pdf-print-area'; // Add ID for debugging
        printArea.style.position = 'absolute';
        printArea.style.left = '0';
        printArea.style.top = '0';
        printArea.style.zIndex = '-9999';

        // Enable decent resolution mapping
        // A4 Width ~ 794px at 96DPI. We use a slightly larger width for better clarity.
        const paperWidth = paperSizeData.value === 'letter' ? '816px' : '794px';
        printArea.style.width = paperWidth;
        printArea.style.minHeight = '100vh'; // Ensure it has height
        printArea.style.background = '#ffffff';
        printArea.style.color = '#000000';
        // Reset styles to prevent inheritance from the tool UI
        printArea.style.fontFamily = 'initial';
        printArea.style.fontSize = 'initial';
        printArea.style.lineHeight = 'initial';
        printArea.style.textAlign = 'initial';

        // 1. Clone Styles
        // We look for styles in the iframe's head AND body (just in case)
        const styles = iframeDoc.querySelectorAll('style, link[rel="stylesheet"]');
        if (styles.length > 0) {
            styles.forEach(style => {
                // We must clone because the node is in a different document context
                printArea.appendChild(style.cloneNode(true));
            });
        }

        // 2. Clone Body Content
        // We create a wrapper to emulate the body styling
        const bodyWrapper = document.createElement('div');
        bodyWrapper.className = 'pdf-body-wrapper';
        bodyWrapper.innerHTML = iframeDoc.body.innerHTML;

        // Copy attributes from the iframe body (classes, inline styles)
        if (iframeDoc.body.getAttribute('class')) {
            bodyWrapper.className += ' ' + iframeDoc.body.getAttribute('class');
        }
        if (iframeDoc.body.getAttribute('style')) {
            const existingStyle = bodyWrapper.getAttribute('style') || '';
            bodyWrapper.setAttribute('style', existingStyle + '; ' + iframeDoc.body.getAttribute('style'));
        }

        printArea.appendChild(bodyWrapper);
        document.body.appendChild(printArea);

        // Wait for images to load if any
        const images = printArea.querySelectorAll('img');
        const totalImages = images.length;

        // Configuration for html2pdf
        const opt = {
            margin: 10, // mm
            filename: filenameInput.value || 'document.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
                scale: 2,
                logging: false,
                useCORS: true,
                letterRendering: true,
                scrollY: 0,
                scrollX: 0,
                windowWidth: parseInt(paperWidth, 10)
            },
            jsPDF: {
                unit: 'mm',
                format: paperSizeData.value,
                orientation: orientationData.value
            }
        };

        const originalText = generateBtn.innerHTML;
        generateBtn.innerHTML = 'Generating...';
        generateBtn.disabled = true;

        // Helper to run the generation
        const runGeneration = () => {
            html2pdf().set(opt).from(printArea).save().then(() => {
                cleanup();
            }).catch(err => {
                console.error('PDF Generation Error:', err);
                alert('Error generating PDF.');
                cleanup();
            });
        };

        const cleanup = () => {
            if (document.body.contains(printArea)) {
                document.body.removeChild(printArea);
            }
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        };

        // Small delay to ensure DOM is painted, or wait for images
        setTimeout(runGeneration, 500);
    }
});
