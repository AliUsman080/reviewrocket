/**
 * ReviewRocket QR Code Service
 * Generates scan-to-rate QR codes for counter stands, business cards, and receipt inserts
 */

const QRCode = require('qrcode');

/**
 * Generate a PNG Data URL for a review destination URL
 * @param {string} url - Target URL
 * @param {Object} options - QR customization options
 * @returns {Promise<string>} Base64 Data URL (data:image/png;base64,...)
 */
async function generateQrDataUrl(url, options = {}) {
  const defaultOptions = {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    quality: 0.95,
    margin: 2,
    color: {
      dark: '#1e293b',  // Slate 800
      light: '#ffffff'
    },
    width: options.width || 320,
    ...options
  };

  return await QRCode.toDataURL(url, defaultOptions);
}

/**
 * Generate SVG string for vector printing
 * @param {string} url
 * @returns {Promise<string>} SVG string
 */
async function generateQrSvg(url) {
  return await QRCode.toString(url, { type: 'svg', margin: 2 });
}

module.exports = {
  generateQrDataUrl,
  generateQrSvg
};
