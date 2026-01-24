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
        const printIframe = document.createElement('iframe');
        printIframe.style.position = 'fixed';
        printIframe.style.left = '0';
        printIframe.style.top = '0';
        // We put it behind everything BUT we ensure it's "visible" to the browser engine
        printIframe.style.zIndex = '-9999';
        printIframe.style.border = 'none';

        // Match A4/Letter size to prevent reflow issues
        const width = paperSizeData.value === 'letter' ? '816px' : '794px';
        printIframe.style.width = width;
        printIframe.style.minHeight = '1000px';
        printIframe.style.height = 'auto';
        printIframe.style.background = '#ffffff';

        document.body.appendChild(printIframe);

        // Write the user's content into the iframe
        const iframeDoc = printIframe.contentDocument || printIframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(content);

        // Inject a normalizer style to ensure good PDF rendering
        iframeDoc.write(`
            <style>
                html, body {
                    margin: 0;
                    padding: 0;
                    background: #fff;
                    width: 100%;
                    height: auto;
                    color: #000;
                    -webkit-print-color-adjust: exact;
                }
                * {
                    box-sizing: border-box;
                }
                img {
                    max-width: 100%;
                }
            </style>
        `);
        iframeDoc.close();

        let isGenerating = false;

        // Helper to perform the capture
        const doCapture = () => {
            if (isGenerating) return;
            isGenerating = true;

            const opt = {
                margin: 0,
                filename: filenameInput.value || 'document.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    logging: false,
                    useCORS: true,
                    // Critical options for layout preservation
                    windowWidth: parseInt(width, 10),
                    width: parseInt(width, 10),
                    scrollY: 0,
                    x: 0,
                    y: 0,
                    window: printIframe.contentWindow // Use iframe window context
                },
                jsPDF: {
                    unit: 'pt',
                    format: paperSizeData.value,
                    orientation: orientationData.value
                },
                pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
            };

            // Use html2pdf worker API properly
            html2pdf().set(opt).from(iframeDoc.body).save()
                .then(() => {
                    // Success logic
                    cleanup();
                })
                .catch(err => {
                    console.error('PDF Generation Error:', err);
                    alert('Error generating PDF. Please check console for details.');
                    cleanup();
                });
        };

        const cleanup = () => {
            if (document.body.contains(printIframe)) {
                // Remove after a slight delay to ensure download starts
                setTimeout(() => {
                    document.body.removeChild(printIframe);
                    generateBtn.innerHTML = originalText;
                    generateBtn.disabled = false;
                }, 1000);
            } else {
                generateBtn.innerHTML = originalText;
                generateBtn.disabled = false;
            }
        };

        // Trigger logic:
        // document.close() is synchronous, but image loading is not.
        // We'll trust onload, but we MUST have a fail-safe race condition check
        // because sometimes onload fires instantaneously if no external resources.

        if (iframeDoc.readyState === 'complete') {
            setTimeout(doCapture, 500);
        } else {
            printIframe.onload = () => {
                setTimeout(doCapture, 500);
            };
        }

        // Fallback safety timeout
        setTimeout(() => {
            if (!isGenerating && document.body.contains(printIframe)) {
                console.log('Forcing capture via timeout');
                doCapture();
            }
        }, 3000);
    }
});
