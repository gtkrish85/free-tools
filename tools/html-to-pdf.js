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
        // Use the content from the iframe to ensure we capture the rendered state (styles, etc.)
        const iframeDoc = previewFrame.contentDocument || previewFrame.contentWindow.document;

        if (!iframeDoc || !iframeDoc.body || iframeDoc.body.innerHTML.trim() === '') {
            alert('Please enter some HTML content first.');
            return;
        }

        // Create a temporary container for PDF generation
        const printArea = document.createElement('div');
        printArea.style.position = 'fixed';
        printArea.style.left = '-10000px';
        printArea.style.top = '0';
        printArea.style.zIndex = '-1';

        // Set width based on paper size to ensure correct reflow
        // A4 is roughly 210mm wide. At 96 DPI, that's ~794px.
        // We set a fixed width to ensure the layout matches the "paper" feel
        const paperWidth = paperSizeData.value === 'letter' ? '816px' : '794px'; // Letter is 8.5in (~816px)
        printArea.style.width = paperWidth;

        printArea.style.background = 'white';
        printArea.style.color = 'black';

        // clone styles from the iframe head
        const styles = iframeDoc.querySelectorAll('style, link[rel="stylesheet"]');
        styles.forEach(style => {
            printArea.appendChild(style.cloneNode(true));
        });

        // clone the body content
        const bodyContent = document.createElement('div');
        bodyContent.innerHTML = iframeDoc.body.innerHTML;
        // Copy inline styles from body if any
        if (iframeDoc.body.getAttribute('style')) {
            bodyContent.setAttribute('style', iframeDoc.body.getAttribute('style'));
        }
        printArea.appendChild(bodyContent);

        document.body.appendChild(printArea);

        const opt = {
            margin: 10, // mm
            filename: filenameInput.value || 'document.pdf',
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
                scale: 2,
                logging: false,
                useCORS: true,
                letterRendering: true,
                scrollY: 0
            },
            jsPDF: {
                unit: 'mm',
                format: paperSizeData.value,
                orientation: orientationData.value
            }
        };

        // Show loading state
        const originalText = generateBtn.innerHTML;
        generateBtn.innerHTML = 'Generating...';
        generateBtn.disabled = true;

        html2pdf().set(opt).from(printArea).save().then(() => {
            // Cleanup
            document.body.removeChild(printArea);
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        }).catch(err => {
            console.error('PDF Generation Error:', err);
            alert('Error generating PDF. Please check console for details.');
            if (document.body.contains(printArea)) {
                document.body.removeChild(printArea);
            }
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        });
    }
});
