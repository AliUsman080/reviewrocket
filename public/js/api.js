/**
 * ReviewRocket Frontend API Client
 * Centralized Fetch Wrapper with JWT Injection and Multi-Tenant Query Support
 */

const API = {
  baseUrl: '/api',

  getToken() {
    return localStorage.getItem('rr_token');
  },

  setToken(token) {
    if (token) localStorage.setItem('rr_token', token);
    else localStorage.removeItem('rr_token');
  },

  getUser() {
    try {
      return JSON.parse(localStorage.getItem('rr_user'));
    } catch {
      return null;
    }
  },

  setUser(user) {
    if (user) localStorage.setItem('rr_user', JSON.stringify(user));
    else localStorage.removeItem('rr_user');
  },

  logout() {
    this.setToken(null);
    this.setUser(null);
    window.location.href = '/';
  },

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (options.body && options.body instanceof FormData) {
      delete headers['Content-Type']; // Let browser set multipart boundary
    }

    let response;
    try {
      response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers
      });
    } catch {
      throw new Error('Unable to reach the server. Please check your connection and try again.');
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      if (response.status === 401 && !endpoint.includes('/auth/login')) {
        this.logout();
      }
      throw new Error((data && data.error) || `Request failed with status ${response.status}`);
    }

    return data || {};
  },

  // Auth
  login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  signup(payload) {
    return this.request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getMe() {
    return this.request('/auth/me');
  },

  // Business
  getBusinessProfile(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/business/profile?${qs}`);
  },

  updateBusinessProfile(payload) {
    return this.request('/business/profile', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  getBusinessQrCode(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/business/qr-code?${qs}`);
  },

  // Customers
  getCustomers(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/customers?${qs}`);
  },

  createCustomer(payload) {
    return this.request('/customers', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  resendInvite(id) {
    return this.request(`/customers/${id}/resend`, { method: 'POST' });
  },

  deleteCustomer(id) {
    return this.request(`/customers/${id}`, { method: 'DELETE' });
  },

  uploadCsv(formData) {
    return this.request('/customers/batch-upload', {
      method: 'POST',
      body: formData
    });
  },

  // Reviews
  getMerchantReviews(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/reviews/merchant?${qs}`);
  },

  updateResolutionStatus(reviewId, status, notes) {
    return this.request(`/reviews/merchant/${reviewId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ resolution_status: status, internal_notes: notes })
    });
  },

  generateAiReply(reviewId) {
    return this.request(`/reviews/merchant/${reviewId}/ai-reply`, {
      method: 'POST'
    });
  },

  // Telemetry Analytics
  getDashboardMetrics(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/analytics/dashboard?${qs}`);
  },

  getPlatformAdminOverview() {
    return this.request('/analytics/platform');
  },

  // Public Landing Funnel API
  getReviewLanding(token, slug) {
    const qs = new URLSearchParams({ token: token || '', slug: slug || '' }).toString();
    return this.request(`/reviews/landing?${qs}`);
  },

  submitReviewFeedback(payload) {
    return this.request('/reviews/submit', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};
