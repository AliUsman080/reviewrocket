/**
 * ReviewRocket Gemini AI Service
 * Generates personalized customer review drafts, feedback sentiment synthesis,
 * and AI-assisted merchant review response templates.
 */

const https = require('https');
const config = require('../config');

/**
 * Generate Google Review Drafts for Happy Customers
 * @param {Object} params
 * @param {string} params.businessName
 * @param {string} params.businessCategory
 * @param {string} params.serviceRendered
 * @param {number} params.rating
 * @param {string} params.customerName
 * @returns {Promise<Array<string>>} List of suggested review text drafts
 */
async function generateReviewDrafts({ businessName, businessCategory, serviceRendered, rating = 5, customerName }) {
  const service = serviceRendered || 'service';
  const name = customerName || 'customer';

  // If Gemini API Key is configured, attempt real Google Gemini API call
  if (config.geminiApiKey && config.geminiApiKey.trim() !== '') {
    try {
      const prompt = `You are helping a customer write a genuine, enthusiastic, 5-star Google Maps review for a local business.
Business Name: ${businessName}
Category: ${businessCategory}
Service Received: ${service}
Star Rating: ${rating}/5

Generate 3 distinct, authentic-sounding review drafts:
1. Short & enthusiastic (1-2 sentences)
2. Detailed & praise-focused (3-4 sentences highlighting staff & quality)
3. Direct & result-oriented (focusing on the great outcome of the ${service})

Return ONLY a valid JSON array of 3 strings, e.g. ["review 1", "review 2", "review 3"]. No markdown formatting, no backticks.`;

      const response = await callGeminiApi(prompt);
      const cleaned = response.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (err) {
      console.warn('Gemini API call failed, falling back to algorithmic AI drafts generator:', err.message);
    }
  }

  // Resilient Domain Fallback Generator (Ensures offline testability & 100% demo uptime)
  return [
    `Had an incredible experience with ${businessName}! The ${service} was done flawlessly and the team was polite, prompt, and professional. 5 stars all the way! ⭐⭐⭐⭐⭐`,
    `I rarely leave reviews, but ${businessName} truly earned this. From start to finish, the ${service} was top tier. Clean premises, clear pricing, and great care. Highly recommended!`,
    `Outstanding service on my ${service}! ${businessName} exceeded my expectations with their speed and attention to detail. Will definitely be returning and telling friends.`
  ];
}

/**
 * Generate Merchant Response Draft for Business Owner to reply to reviews
 * @param {Object} params
 * @param {string} params.businessName
 * @param {number} params.rating
 * @param {string} params.customerName
 * @param {string} params.feedbackText
 * @returns {Promise<string>} Suggested response
 */
async function generateMerchantResponse({ businessName, rating, customerName, feedbackText }) {
  const name = customerName || 'Valued Customer';
  const isPositive = Number(rating) >= 4;

  if (config.geminiApiKey && config.geminiApiKey.trim() !== '') {
    try {
      const prompt = `You are a professional reputation management expert helping the owner of "${businessName}" respond to a customer review.
Customer Name: ${name}
Star Rating: ${rating}/5
Feedback: "${feedbackText || 'Great experience'}"

Write a warm, brand-appropriate response. If positive, express sincere gratitude. If negative, apologize sincerely, de-escalate without making excuses, and invite them to reach out directly to management to make it right. Keep it under 75 words.`;

      const response = await callGeminiApi(prompt);
      return response.trim();
    } catch (err) {
      console.warn('Gemini response generator failed, using fallback:', err.message);
    }
  }

  // Algorithmic Fallback
  if (isPositive) {
    return `Hi ${name}, thank you so much for the glowing ${rating}-star review! Our entire team at ${businessName} is thrilled to hear you had such a wonderful experience. We look forward to serving you again soon!`;
  } else {
    return `Dear ${name}, thank you for your honest feedback. We are deeply sorry that your experience didn't reflect the high standards we set at ${businessName}. We take this very seriously and would love the opportunity to make this right. Please contact our management team directly at your earliest convenience.`;
  }
}

/**
 * Low-level Gemini REST API caller
 */
function callGeminiApi(promptText) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      contents: [{
        parts: [{ text: promptText }]
      }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 500
      }
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${config.geminiApiKey}`;

    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: 8000
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const json = JSON.parse(data);
            const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
              resolve(text);
            } else {
              reject(new Error('Empty Gemini response'));
            }
          } catch (e) {
            reject(e);
          }
        } else {
          reject(new Error(`Gemini API HTTP ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Gemini API timeout'));
    });

    req.write(payload);
    req.end();
  });
}

module.exports = {
  generateReviewDrafts,
  generateMerchantResponse
};
