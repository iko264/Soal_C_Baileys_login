let statusCheckInterval = null;
let qrCheckInterval = null;

// Elements
const steps = {
    phone: document.getElementById('step-phone'),
    qr: document.getElementById('step-qr'),
    connected: document.getElementById('step-connected'),
    error: document.getElementById('step-error')
};

const phoneInput = document.getElementById('phoneInput');
const qrImage = document.getElementById('qrImage');
const qrLoading = document.getElementById('qrLoading');
const statusText = document.getElementById('statusText');
const statusDot = document.getElementById('statusDot');
const errorMessage = document.getElementById('errorMessage');
const connectedInfo = document.getElementById('connectedInfo');

/**
 * Request login dengan nomor telepon
 */
async function requestLogin() {
    const phoneNumber = phoneInput.value.trim();

    if (!phoneNumber) {
        alert('Masukkan nomor telepon terlebih dahulu');
        return;
    }

    if (phoneNumber.length < 9 || phoneNumber.length > 12) {
        alert('Nomor telepon tidak valid. Contoh: 812345678');
        return;
    }

    // Validasi hanya angka
    if (!/^\d+$/.test(phoneNumber)) {
        alert('Nomor telepon hanya boleh berisi angka');
        return;
    }

    try {
        // Disable button
        const btn = event.target;
        btn.disabled = true;
        btn.innerHTML = '<span>Memproses...</span>';

        // Send request to server
        const response = await fetch('/api/request-login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                phoneNumber: '+62' + phoneNumber
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Gagal memulai login');
        }

        // Show QR step
        showStep('qr');
        startQRPolling();
        startStatusPolling();

        // Re-enable button
        btn.disabled = false;
        btn.innerHTML = '<span>Lanjutkan</span>';

    } catch (error) {
        console.error('Error:', error);
        alert('Error: ' + error.message);
        const btn = event.target;
        btn.disabled = false;
        btn.innerHTML = '<span>Lanjutkan</span>';
    }
}

/**
 * Polling untuk mendapatkan QR code
 */
async function startQRPolling() {
    // Clear any existing intervals
    if (qrCheckInterval) clearInterval(qrCheckInterval);

    // Show loading
    qrLoading.style.display = 'flex';

    qrCheckInterval = setInterval(async () => {
        try {
            const response = await fetch('/api/qrcode');
            const data = await response.json();

            if (data.success && data.qrCode) {
                qrImage.src = data.qrCode;
                qrLoading.style.display = 'none';
            }
        } catch (error) {
            console.error('Error fetching QR code:', error);
        }
    }, 500);
}

/**
 * Polling untuk status koneksi
 */
async function startStatusPolling() {
    // Clear any existing intervals
    if (statusCheckInterval) clearInterval(statusCheckInterval);

    statusCheckInterval = setInterval(async () => {
        try {
            const response = await fetch('/api/status');
            const data = await response.json();

            const { connectionStatus, loginSession, phoneNumber } = data;

            // Update status text
            switch (connectionStatus) {
                case 'connecting':
                    statusText.textContent = 'Menunggu scan QR code...';
                    statusDot.style.background = '#ffa500';
                    break;
                case 'connected':
                    statusText.textContent = 'Terhubung!';
                    statusDot.style.background = '#4caf50';
                    clearInterval(statusCheckInterval);
                    clearInterval(qrCheckInterval);
                    setTimeout(() => showConnectedStep(phoneNumber), 500);
                    break;
                default:
                    statusText.textContent = 'Menunggu scan...';
                    statusDot.style.background = '#667eea';
            }

            // Check for errors
            if (loginSession.error) {
                clearInterval(statusCheckInterval);
                clearInterval(qrCheckInterval);
                showErrorStep(loginSession.error);
            }

        } catch (error) {
            console.error('Error checking status:', error);
        }
    }, 1000);
}

/**
 * Tampilkan step tertentu
 */
function showStep(stepName) {
    // Hide all steps
    Object.values(steps).forEach(step => {
        if (step) step.classList.remove('active');
    });

    // Show selected step
    if (steps[stepName]) {
        steps[stepName].classList.add('active');
    }
}

/**
 * Tampilkan step connected
 */
function showConnectedStep(phoneNumber) {
    showStep('connected');

    if (phoneNumber) {
        const cleanNumber = phoneNumber.replace(/[^\d]/g, '');
        const displayNumber = '+' + cleanNumber;
        connectedInfo.textContent = `Nomor ${displayNumber} telah berhasil terhubung ke WhatsApp`;
    }

    // Clear intervals
    if (qrCheckInterval) clearInterval(qrCheckInterval);
    if (statusCheckInterval) clearInterval(statusCheckInterval);
}

/**
 * Tampilkan step error
 */
function showErrorStep(error) {
    showStep('error');
    errorMessage.textContent = error || 'Terjadi kesalahan saat menghubungkan. Silakan coba lagi.';

    // Clear intervals
    if (qrCheckInterval) clearInterval(qrCheckInterval);
    if (statusCheckInterval) clearInterval(statusCheckInterval);
}

/**
 * Kembali ke step phone
 */
function goBackToPhone() {
    // Clear intervals
    if (qrCheckInterval) clearInterval(qrCheckInterval);
    if (statusCheckInterval) clearInterval(statusCheckInterval);

    // Reset form
    phoneInput.value = '';
    qrImage.src = '';
    qrLoading.style.display = 'none';
    errorMessage.textContent = '';

    // Show phone step
    showStep('phone');
    phoneInput.focus();
}

/**
 * Logout dari WhatsApp
 */
async function logout() {
    if (!confirm('Yakin ingin logout dari WhatsApp?')) {
        return;
    }

    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });

        const data = await response.json();

        if (response.ok) {
            goBackToPhone();
            alert('Berhasil logout');
        } else {
            alert('Error: ' + data.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error: ' + error.message);
    }
}

/**
 * Handle Enter key on phone input
 */
phoneInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        requestLogin.call({ target: document.querySelector('.btn-primary') });
    }
});

/**
 * Handle only number input
 */
phoneInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^\d]/g, '');
});

/**
 * Check initial status on page load
 */
window.addEventListener('load', async () => {
    try {
        const response = await fetch('/api/status');
        const data = await response.json();

        const { connectionStatus, loginSession } = data;

        // Jika sudah connected, tampilkan connected step
        if (connectionStatus === 'connected') {
            showConnectedStep(data.phoneNumber);
        }
        // Jika sedang connecting, tampilkan QR step dan mulai polling
        else if (connectionStatus === 'connecting' || loginSession.status === 'qr_generated') {
            showStep('qr');
            startQRPolling();
            startStatusPolling();
        }

    } catch (error) {
        console.error('Error checking initial status:', error);
    }

    // Focus on input
    phoneInput.focus();
});

/**
 * Clean up intervals when page unloads
 */
window.addEventListener('beforeunload', () => {
    if (qrCheckInterval) clearInterval(qrCheckInterval);
    if (statusCheckInterval) clearInterval(statusCheckInterval);
});
