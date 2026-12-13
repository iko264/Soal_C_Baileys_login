# Baileys Custom Login UI

Tampilan login custom yang terhubung ke Baileys WhatsApp Web API. Aplikasi ini menyediakan interface yang user-friendly untuk proses login WhatsApp.

## Fitur

- ✅ UI login custom yang modern dan responsif
- ✅ QR Code generation untuk WhatsApp login
- ✅ Real-time status monitoring
- ✅ Koneksi stabil dengan Baileys
- ✅ Logout functionality
- ✅ Mobile-friendly design

## Prasyarat

- Node.js >= 20.0.0
- npm atau pnpm

## Instalasi

1. Clone atau buat project di folder:
```bash
cd C:\laragon\www\baileys-custom-login
```

2. Install dependencies:
```bash
npm install
```

## Menjalankan Aplikasi

### Development mode (dengan auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

Server akan berjalan di `http://localhost:3000`

## Cara Penggunaan

1. **Buka aplikasi** di browser: `http://localhost:3000`

2. **Masukkan nomor telepon** WhatsApp Anda (tanpa 0 di awal, contoh: 812345678)

3. **Klik "Lanjutkan"** untuk generate QR code

4. **Scan QR code** dengan WhatsApp di ponsel Anda:
   - Buka WhatsApp
   - Ketuk Menu atau Pengaturan
   - Pilih "Linked Devices"
   - Arahkan kamera ke QR code

5. **Tunggu koneksi** - UI akan berubah menjadi "Berhasil Terhubung"

6. **Logout** - Klik tombol Logout jika ingin disconnect

## Struktur Project

```
baileys-custom-login/
├── server.js              # Backend Express server dengan Baileys
├── package.json           # Dependencies
├── public/
│   ├── login.html        # HTML UI login
│   ├── style.css         # Styling
│   └── script.js         # Frontend logic
└── baileys_auth_info/    # Auth credentials (auto-generated)
```

## API Endpoints

### POST `/api/request-login`
Request login dengan nomor telepon
```json
{
  "phoneNumber": "+628123456789"
}
```

### GET `/api/qrcode`
Mendapatkan QR code sebagai base64 image

### GET `/api/status`
Mendapatkan status koneksi saat ini
```json
{
  "connectionStatus": "connected|connecting|disconnected",
  "loginSession": { ... },
  "phoneNumber": "123456789@s.whatsapp.net"
}
```

### POST `/api/logout`
Logout dari WhatsApp

## Teknologi

- **Backend**: Node.js, Express.js, Baileys
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **QR Code**: qrcode npm package
- **Logger**: Pino

## Fitur yang Hanya Mencakup Login

Aplikasi ini **hanya fokus pada proses login** dan tidak include fitur tambahan seperti:
- Sending messages
- Receiving messages
- Contact management
- Group operations
- Dll

Hanya tampilan login yang terhubung ke Baileys sesuai scope yang diminta.

## Troubleshooting

### QR Code tidak muncul?
- Pastikan nomor telepon yang diinput benar
- Coba refresh halaman
- Check console browser untuk error messages

### Koneksi terputus?
- Nomor WhatsApp mungkin tidak valid
- Coba logout dan login ulang
- Check bahwa WhatsApp terbuka di ponsel

### Port 3000 sudah terpakai?
Edit `server.js` dan ubah:
```javascript
const PORT = 3001; // atau port lain yang tersedia
```

## Notes

- Credentials disimpan di folder `baileys_auth_info/`
- QR code valid selama ~20 detik
- Jika login berhasil, folder auth akan berisi cache WhatsApp
- Server akan auto-reconnect jika koneksi terputus (kecuali logout)

## Support

Untuk bantuan lebih lanjut, refer ke dokumentasi Baileys:
https://baileys.wiki/

---

**Created**: 2026-12-12
**Version**: 1.0.0
