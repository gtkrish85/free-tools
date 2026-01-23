// QR Code Generator Tool - gtkrish85
// Generate custom QR codes for various data types

let currentQRCode = null;
let currentQRData = '';

// DOM Elements
const qrTypeBtns = document.querySelectorAll('.qr-type-btn');
const inputForms = document.querySelectorAll('.input-form');
const generateBtn = document.getElementById('generateBtn');
const qrPreview = document.getElementById('qrPreview');
const qrCanvas = document.getElementById('qrCanvas');
const downloadPNG = document.getElementById('downloadPNG');
const downloadSVG = document.getElementById('downloadSVG');
const colorDark = document.getElementById('colorDark');
const colorLight = document.getElementById('colorLight');
const qrSize = document.getElementById('qrSize');
const sizeValue = document.getElementById('sizeValue');

// Input fields
const urlInput = document.getElementById('urlInput');
const textInput = document.getElementById('textInput');
const emailInput = document.getElementById('emailInput');
const emailSubject = document.getElementById('emailSubject');
const phoneInput = document.getElementById('phoneInput');
const smsPhone = document.getElementById('smsPhone');
const smsMessage = document.getElementById('smsMessage');
const wifiSSID = document.getElementById('wifiSSID');
const wifiPassword = document.getElementById('wifiPassword');
const wifiEncryption = document.getElementById('wifiEncryption');

let currentType = 'url';

// Event Listeners
qrTypeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Update active button
        qrTypeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Show corresponding form
        const type = btn.dataset.type;
        currentType = type;
        inputForms.forEach(form => {
            if (form.dataset.form === type) {
                form.classList.add('active');
            } else {
                form.classList.remove('active');
            }
        });
    });
});

// Update size display
qrSize.addEventListener('input', (e) => {
    sizeValue.textContent = e.target.value;
});

// Generate QR Code
generateBtn.addEventListener('click', generateQRCode);

// Auto-generate on color change
colorDark.addEventListener('change', () => {
    if (currentQRCode) generateQRCode();
});

colorLight.addEventListener('change', () => {
    if (currentQRCode) generateQRCode();
});

qrSize.addEventListener('change', () => {
    if (currentQRCode) generateQRCode();
});

function generateQRCode() {
    const data = getQRData();

    if (!data) {
        alert('Please fill in the required fields');
        return;
    }

    currentQRData = data;

    // Clear previous QR code
    qrCanvas.innerHTML = '';

    // Get customization options
    const size = parseInt(qrSize.value);
    const dark = colorDark.value;
    const light = colorLight.value;

    // Create QR code
    try {
        currentQRCode = new QRCode(qrCanvas, {
            text: data,
            width: size,
            height: size,
            colorDark: dark,
            colorLight: light,
            correctLevel: QRCode.CorrectLevel.H
        });

        // Show preview
        qrPreview.classList.remove('hidden');

        // Scroll to preview
        setTimeout(() => {
            qrPreview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 100);
    } catch (error) {
        console.error('QR Code generation error:', error);
        alert('Failed to generate QR code. Please check your input.');
    }
}

function getQRData() {
    switch (currentType) {
        case 'url':
            const url = urlInput.value.trim();
            if (!url) return null;
            // Add https:// if no protocol specified
            if (!url.match(/^https?:\/\//i)) {
                return 'https://' + url;
            }
            return url;

        case 'text':
            const text = textInput.value.trim();
            return text || null;

        case 'email':
            const email = emailInput.value.trim();
            if (!email) return null;
            const subject = emailSubject.value.trim();
            if (subject) {
                return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
            }
            return `mailto:${email}`;

        case 'phone':
            const phone = phoneInput.value.trim();
            return phone ? `tel:${phone}` : null;

        case 'sms':
            const smsNum = smsPhone.value.trim();
            if (!smsNum) return null;
            const message = smsMessage.value.trim();
            if (message) {
                return `SMSTO:${smsNum}:${message}`;
            }
            return `SMSTO:${smsNum}:`;

        case 'wifi':
            const ssid = wifiSSID.value.trim();
            if (!ssid) return null;
            const password = wifiPassword.value.trim();
            const encryption = wifiEncryption.value;

            // WiFi QR code format: WIFI:T:WPA;S:mynetwork;P:mypassword;;
            if (encryption === 'nopass') {
                return `WIFI:T:nopass;S:${ssid};;`;
            }
            return `WIFI:T:${encryption};S:${ssid};P:${password};;`;

        default:
            return null;
    }
}

// Download as PNG
downloadPNG.addEventListener('click', () => {
    const canvas = qrCanvas.querySelector('canvas');
    if (!canvas) {
        alert('Please generate a QR code first');
        return;
    }

    // Create download link
    canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `qrcode-${currentType}-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // Show success
        showDownloadSuccess(downloadPNG);
    });
});

// Download as SVG
downloadSVG.addEventListener('click', () => {
    const canvas = qrCanvas.querySelector('canvas');
    if (!canvas) {
        alert('Please generate a QR code first');
        return;
    }

    const size = parseInt(qrSize.value);
    const dark = colorDark.value;
    const light = colorLight.value;

    // Create SVG from QR data
    const svg = createSVGFromCanvas(canvas, size, dark, light);

    // Download SVG
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qrcode-${currentType}-${Date.now()}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Show success
    showDownloadSuccess(downloadSVG);
});

function createSVGFromCanvas(canvas, size, colorDark, colorLight) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Determine module size (how many pixels per QR module)
    const moduleSize = canvas.width / size;
    const modules = [];

    // Sample the canvas to create SVG rectangles
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const pixelX = Math.floor(x * moduleSize);
            const pixelY = Math.floor(y * moduleSize);
            const index = (pixelY * canvas.width + pixelX) * 4;

            // Check if pixel is dark
            const isDark = data[index] < 128;

            if (isDark) {
                modules.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${colorDark}"/>`);
            }
        }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 ${size} ${size}" stroke="none">
    <rect width="${size}" height="${size}" fill="${colorLight}"/>
    ${modules.join('\n    ')}
</svg>`;
}

function showDownloadSuccess(button) {
    const originalHTML = button.innerHTML;
    button.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 6L9 17L4 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Downloaded!
    `;

    setTimeout(() => {
        button.innerHTML = originalHTML;
    }, 2000);
}

// Allow Enter key to generate
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const activeForm = document.querySelector('.input-form.active');
        if (activeForm) {
            generateQRCode();
        }
    }
});
