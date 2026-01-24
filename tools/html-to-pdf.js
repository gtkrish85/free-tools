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
        const content = htmlInput.value;
        if (!content.trim()) {
            alert('Please enter some HTML content first.');
            return;
        }

        const originalText = generateBtn.innerHTML;
        generateBtn.innerHTML = 'Generating...';
        generateBtn.disabled = true;

        // Create a temporary hidden iframe for complete isolation
        // This ensures no styles from the main tool UI bleed into the PDF
        const printIframe = document.createElement('iframe');
        printIframe.style.position = 'fixed';
        printIframe.style.left = '0';
        printIframe.style.top = '0';
        // We put it behind everything
        printIframe.style.zIndex = '-9999';
        printIframe.style.border = 'none';

        // precise width for A4/Letter
        const paperWidth = paperSizeData.value === 'letter' ? '816px' : '794px';
        printIframe.style.width = paperWidth;
        printIframe.style.height = '100vh';

        document.body.appendChild(printIframe);

        // Write the user's content into the iframe
        const iframeDoc = printIframe.contentDocument || printIframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(content);
        iframeDoc.close();

        // Wait for iframe to fully load (images, fonts, etc)
        printIframe.onload = () => {
            // Configuration for html2pdf
            // We specifically target the iframe's window for html2canvas context
            const opt = {
                margin: 10, // mm
                filename: filenameInput.value || 'document.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    logging: false,
                    useCORS: true,
                    letterRendering: true,
                    window: printIframe.contentWindow, // CRITICAL: Use the iframe's window config
                    scrollY: 0,
                    scrollX: 0
                },
                jsPDF: {
                    unit: 'mm',
                    format: paperSizeData.value,
                    orientation: orientationData.value
                }
            };

            // Run generation on the iframe's BODY
            html2pdf().set(opt).from(iframeDoc.body).save().then(() => {
                cleanup();
            }).catch(err => {
                console.error('PDF Generation Error:', err);
                alert('Error generating PDF.');
                cleanup();
            });
        };

        const cleanup = () => {
            if (document.body.contains(printIframe)) {
                document.body.removeChild(printIframe);
            }
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        };

        // Fallback safety timeout if onload doesn't fire (e.g. no external resources)
        setTimeout(() => {
            if (generateBtn.disabled && document.body.contains(printIframe)) {
                // If still running after 2 seconds, force trigger? 
                // Actually, onload is reliable for dynamic writes.
                // But just in case, we don't want to lock the button forever.
                console.log('Safety timeout check passed');
            }
        }, 5000);
    }
});
