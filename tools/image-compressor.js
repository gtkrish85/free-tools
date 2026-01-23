// Image Compressor Tool - gtkrish85
// Process images client-side for privacy and speed

const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const processingZone = document.getElementById('processingZone');
const imagesList = document.getElementById('imagesList');
const compressBtn = document.getElementById('compressBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const qualitySlider = document.getElementById('qualitySlider');
const qualityValue = document.getElementById('qualityValue');

let selectedImages = [];
let compressedImages = [];

// Update quality display
qualitySlider.addEventListener('input', (e) => {
    qualityValue.textContent = e.target.value;
});

// Event Listeners
browseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
});

fileInput.addEventListener('change', handleFileSelect);
compressBtn.addEventListener('click', compressAllImages);
downloadAllBtn.addEventListener('click', downloadAllImages);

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

    const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
    if (files.length > 0) {
        handleFiles(files);
    }
});

uploadZone.addEventListener('click', () => fileInput.click());

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    handleFiles(files);
}

function handleFiles(files) {
    selectedImages = [];
    imagesList.innerHTML = '';

    files.forEach((file, index) => {
        if (file.size > 10 * 1024 * 1024) {
            alert(`${file.name} is too large. Maximum file size is 10MB.`);
            return;
        }

        selectedImages.push({
            file: file,
            id: index,
            name: file.name,
            originalSize: file.size
        });

        createImagePreview(file, index);
    });

    if (selectedImages.length > 0) {
        uploadZone.classList.add('hidden');
        processingZone.classList.remove('hidden');
        downloadAllBtn.classList.add('hidden');
    }
}

function createImagePreview(file, index) {
    const reader = new FileReader();
    reader.onload = (e) => {
        const previewDiv = document.createElement('div');
        previewDiv.className = 'file-preview';
        previewDiv.style.marginBottom = '16px';
        previewDiv.innerHTML = `
            <div style="display: flex; align-items: center; gap: 16px;">
                <img src="${e.target.result}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px;">
                <div style="flex: 1;">
                    <h4 style="color: #fff; margin: 0 0 4px 0; font-size: 14px;">${file.name}</h4>
                    <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 13px;">
                        Original: <strong>${formatFileSize(file.size)}</strong>
                        <span id="compressed-${index}" style="display: none;">
                            → Compressed: <strong style="color: #4caf50;" id="compressed-size-${index}"></strong>
                            (<span id="savings-${index}"></span> saved)
                        </span>
                    </p>
                    <div class="progress-bar hidden" id="progress-${index}" style="margin-top: 8px;">
                        <div class="progress-fill"></div>
                    </div>
                </div>
                <button class="remove-btn" onclick="removeImage(${index})" style="flex-shrink: 0;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
                    </svg>
                </button>
            </div>
        `;
        imagesList.appendChild(previewDiv);
    };
    reader.readAsDataURL(file);
}

function removeImage(index) {
    selectedImages = selectedImages.filter(img => img.id !== index);
    if (selectedImages.length === 0) {
        resetUploader();
    } else {
        // Rebuild the list
        imagesList.innerHTML = '';
        selectedImages.forEach((img, newIndex) => {
            img.id = newIndex;
            createImagePreview(img.file, newIndex);
        });
    }
}

function resetUploader() {
    selectedImages = [];
    compressedImages = [];
    imagesList.innerHTML = '';
    fileInput.value = '';
    uploadZone.classList.remove('hidden');
    processingZone.classList.add('hidden');
    downloadAllBtn.classList.add('hidden');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

async function compressAllImages() {
    compressBtn.disabled = true;
    compressBtn.textContent = 'Compressing...';
    compressedImages = [];

    const quality = qualitySlider.value / 100;

    for (let i = 0; i < selectedImages.length; i++) {
        const img = selectedImages[i];
        const progressBar = document.getElementById(`progress-${i}`);
        progressBar.classList.remove('hidden');

        try {
            const compressedBlob = await compressImage(img.file, quality);
            compressedImages.push({
                blob: compressedBlob,
                name: img.name,
                originalSize: img.originalSize,
                compressedSize: compressedBlob.size
            });

            // Update UI
            const compressedInfo = document.getElementById(`compressed-${i}`);
            const compressedSize = document.getElementById(`compressed-size-${i}`);
            const savings = document.getElementById(`savings-${i}`);

            compressedInfo.style.display = 'inline';
            compressedSize.textContent = formatFileSize(compressedBlob.size);

            const savedBytes = img.originalSize - compressedBlob.size;
            const savedPercent = Math.round((savedBytes / img.originalSize) * 100);
            savings.textContent = `${savedPercent}%`;

            progressBar.classList.add('hidden');
        } catch (error) {
            console.error(`Error compressing ${img.name}:`, error);
            alert(`Failed to compress ${img.name}`);
        }
    }

    compressBtn.disabled = false;
    compressBtn.textContent = 'Compress Images';
    downloadAllBtn.classList.remove('hidden');
}

function compressImage(file, quality) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = async () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                // Try multiple formats and pick the smallest
                const compressionAttempts = [];

                // 1. Try original format with compression
                const originalFormat = file.type === 'image/png' ? 'image/png' :
                    file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';

                const originalFormatBlob = await new Promise((res) => {
                    canvas.toBlob((blob) => res(blob), originalFormat, quality);
                });
                if (originalFormatBlob) {
                    compressionAttempts.push(originalFormatBlob);
                }

                // 2. Try WebP (usually the most efficient)
                const webpBlob = await new Promise((res) => {
                    canvas.toBlob((blob) => res(blob), 'image/webp', quality);
                });
                if (webpBlob) {
                    compressionAttempts.push(webpBlob);
                }

                // 3. If PNG, also try JPEG (good for photos without transparency)
                if (file.type === 'image/png') {
                    const jpegBlob = await new Promise((res) => {
                        canvas.toBlob((blob) => res(blob), 'image/jpeg', quality);
                    });
                    if (jpegBlob) {
                        compressionAttempts.push(jpegBlob);
                    }
                }

                // Find the smallest blob
                let smallestBlob = originalFormatBlob;
                let smallestSize = originalFormatBlob.size;

                for (const blob of compressionAttempts) {
                    if (blob && blob.size < smallestSize) {
                        smallestBlob = blob;
                        smallestSize = blob.size;
                    }
                }

                // CRITICAL: If compression made it bigger, use original file
                if (smallestSize >= file.size) {
                    // Return the original file as a blob
                    resolve(file);
                } else {
                    resolve(smallestBlob);
                }
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

function downloadAllImages() {
    compressedImages.forEach((img, index) => {
        const link = document.createElement('a');
        const url = URL.createObjectURL(img.blob);
        link.href = url;

        // Add "compressed" prefix to filename
        const nameParts = img.name.split('.');
        const extension = nameParts.pop();
        const baseName = nameParts.join('.');
        link.download = `${baseName}-compressed.${extension}`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up
        setTimeout(() => URL.revokeObjectURL(url), 100);
    });
}
