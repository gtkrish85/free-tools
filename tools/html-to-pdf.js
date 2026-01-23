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

        // Create a temporary container for the PDF generation
        // We put it in the DOM but hidden from view, so it renders styles
        // However, html2pdf needs it to be visible or at least rendered.
        // A common trick is to put it in a container that is absolute positioned off-screen.
        const container = document.createElement('div');
        container.innerHTML = content;
        container.style.width = '100%'; 
        // We might want to set a fixed width to simulate A4 if needed, but let's let html2pdf handle it.
        // To ensure styles load, if the user has <link> or <style> in their HTML, it works best if attached to body.
        
        // We'll wrap it in a dedicated print container
        const printArea = document.createElement('div');
        printArea.style.position = 'fixed';
        printArea.style.left = '-9999px';
        printArea.style.top = '0';
        printArea.style.width = '800px'; // Approx A4 width in pixels at standard DPI
        printArea.style.background = 'white';
        printArea.style.color = 'black'; // Force black text on white background by default
        printArea.appendChild(container);
        document.body.appendChild(printArea);

        const opt = {
            margin:       10, // mm
            filename:     filenameInput.value || 'document.pdf',
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, logging: false, useCORS: true },
            jsPDF:        { 
                unit: 'mm', 
                format: paperSizeData.value, 
                orientation: orientationData.value 
            }
        };

        // Show loading state
        const originalText = generateBtn.innerHTML;
        generateBtn.innerHTML = 'Generating...';
        generateBtn.disabled = true;

        html2pdf().set(opt).from(container).save().then(() => {
            // Cleanup
            document.body.removeChild(printArea);
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        }).catch(err => {
            console.error('PDF Generation Error:', err);
            alert('Error generating PDF. Please check your HTML code.');
            document.body.removeChild(printArea);
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        });
    }
});
