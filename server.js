import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import makeWASocket, { 
  useMultiFileAuthState, 
  DisconnectReason, 
  fetchLatestBaileysVersion, 
  makeCacheableSignalKeyStore 
} from '@whiskeysockets/baileys';
import QRCode from 'qrcode';
import { Boom } from '@hapi/boom';
import P from 'pino';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Logger
const logger = P({ level: 'debug' });

// Store untuk menyimpan state koneksi dan QR code
let sock = null;
let currentQR = null;
let connectionStatus = 'disconnected'; // disconnected, connecting, connected
let loginSession = {
  phoneNumber: null,
  status: 'waiting', // waiting, qr_generated, connected
  error: null
};

// Middleware
app.use(express.static('public'));
app.use(express.json());

// Serve login page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// API endpoint untuk mendapatkan QR code
app.post('/api/request-login', async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Reset QR code
    currentQR = null;
    connectionStatus = 'connecting';
    loginSession = {
      phoneNumber,
      status: 'qr_generated',
      error: null
    };

    // Mulai koneksi Baileys
    await initializeConnection();

    res.json({
      success: true,
      message: 'Login started, QR code will be generated'
    });
  } catch (error) {
    logger.error(error, 'Error during login request');
    loginSession.error = error.message;
    res.status(500).json({ error: error.message });
  }
});

// API endpoint untuk mendapatkan QR code
app.get('/api/qrcode', async (req, res) => {
  try {
    if (currentQR) {
      res.json({
        success: true,
        qrCode: currentQR,
        status: loginSession.status
      });
    } else {
      res.json({
        success: false,
        message: 'QR code not available',
        status: loginSession.status
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API endpoint untuk mendapatkan status koneksi
app.get('/api/status', (req, res) => {
  res.json({
    connectionStatus,
    loginSession,
    phoneNumber: sock?.user?.id || null
  });
});

// API endpoint untuk logout
app.post('/api/logout', async (req, res) => {
  try {
    if (sock) {
      await sock.logout();
      sock = null;
    }
    connectionStatus = 'disconnected';
    currentQR = null;
    loginSession = {
      phoneNumber: null,
      status: 'waiting',
      error: null
    };
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Fungsi untuk inisialisasi koneksi Baileys
async function initializeConnection() {
  try {
    const { state, saveCreds } = await useMultiFileAuthState('baileys_auth_info');
    const { version, isLatest } = await fetchLatestBaileysVersion();

    logger.info(`Using WhatsApp Web version: ${version.join('.')}`);

    sock = makeWASocket({
      version,
      logger,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger)
      },
      printQRInTerminal: false
    });

    // Handle connection updates
    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      logger.debug(update, 'Connection update');

      // Handle QR code
      if (qr) {
        try {
          const qrImage = await QRCode.toDataURL(qr);
          currentQR = qrImage;
          loginSession.status = 'qr_generated';
          logger.info('QR code generated');
        } catch (error) {
          logger.error(error, 'Error generating QR code');
        }
      }

      // Handle connection status
      if (connection === 'open') {
        connectionStatus = 'connected';
        loginSession.status = 'connected';
        loginSession.error = null;
        currentQR = null;
        logger.info('Connected to WhatsApp');
      }

      if (connection === 'close') {
        connectionStatus = 'disconnected';
        const shouldReconnect = (lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut;
        
        if (shouldReconnect) {
          logger.info('Reconnecting...');
          setTimeout(() => initializeConnection(), 3000);
        } else {
          logger.info('Logged out');
          loginSession.status = 'waiting';
        }
      }
    });

    // Handle credentials update
    sock.ev.on('creds.update', saveCreds);

  } catch (error) {
    logger.error(error, 'Error initializing connection');
    connectionStatus = 'disconnected';
    loginSession.error = error.message;
    throw error;
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`\n✅ Server running on http://localhost:${PORT}`);
  console.log(`📱 Custom Baileys Login UI started\n`);
});
