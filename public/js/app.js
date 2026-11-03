/**
 * ReviewRocket Business Dashboard & Admin Workstation Client Application
 */

let currentTab = 'overview';
let activeUser = null;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', async () => {
  initAuthCheck();
  setupEventListeners();
  if (window.lucide) window.lucide.createIcons();
});

function initAuthCheck() {
  const token = API.getToken();
  const user = API.getUser();

  if (token && user) {
    activeUser = user;
    showAppLayout();
    loadDashboardData();
  } else {
    showAuthLayout();
  }
}

function showAuthLayout() {
  document.getElementById('authContainer').classList.remove('hidden');
  document.getElementById('appContainer').classList.add('hidden');
}

function showAppLayout() {
  document.getElementById('authContainer').classList.add('hidden');
  document.getElementById('appContainer').classList.remove('hidden');

  document.getElementById('userDisplayName').textContent = activeUser.name;
  document.getElementById('businessDisplayName').textContent = activeUser.businessName || 'Business Portal';
  document.getElementById('userRoleBadge').textContent = activeUser.role;

  if (activeUser.role === 'ADMIN') {
    document.getElementById('adminTabBtn').classList.remove('hidden');
  } else {
    document.getElementById('adminTabBtn').classList.add('hidden');
  }

  switchTab('overview');
}

function switchTab(tabId) {
  currentTab = tabId;

  // Update nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-indigo-50', 'text-indigo-700', 'font-semibold');
    btn.classList.add('text-slate-600', 'hover:bg-slate-50');
  });

  const activeBtn = document.getElementById(`nav-${tabId}`);
  if (activeBtn) {
    activeBtn.classList.add('bg-indigo-50', 'text-indigo-700', 'font-semibold');
    activeBtn.classList.remove('text-slate-600', 'hover:bg-slate-50');
  }

  // Update view panels
  document.querySelectorAll('.view-panel').forEach(panel => panel.classList.add('hidden'));
  const activePanel = document.getElementById(`panel-${tabId}`);
  if (activePanel) activePanel.classList.remove('hidden');

  if (tabId === 'overview') loadDashboardData();
  if (tabId === 'customers') loadCustomers();
  if (tabId === 'reviews') loadReviews();
  if (tabId === 'settings') loadSettings();
  if (tabId === 'admin') loadAdminPlatform();

  if (window.lucide) window.lucide.createIcons();
}

function setupEventListeners() {
  // Navigation
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      if (tab) switchTab(tab);
    });
  });

  // Logout
  document.getElementById('logoutBtn')?.addEventListener('click', () => API.logout());

  // Demo Login Buttons
  document.querySelectorAll('.demo-login-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email;
      const password = btn.dataset.password;
      await performLogin(email, password);
    });
  });

  // Login Form
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    await performLogin(email, password);
  });

  // Signup Toggle
  document.getElementById('toggleSignupBtn')?.addEventListener('click', () => {
    document.getElementById('loginCard').classList.toggle('hidden');
    document.getElementById('signupCard').classList.toggle('hidden');
  });
  document.getElementById('toggleLoginBtn')?.addEventListener('click', () => {
    document.getElementById('loginCard').classList.toggle('hidden');
    document.getElementById('signupCard').classList.toggle('hidden');
  });

  // Signup Form
  document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: document.getElementById('signupName').value,
        email: document.getElementById('signupEmail').value,
        password: document.getElementById('signupPassword').value,
        businessName: document.getElementById('signupBusinessName').value,
        category: document.getElementById('signupCategory').value,
        googlePlaceId: document.getElementById('signupPlaceId').value
      };
      const res = await API.signup(payload);
      API.setToken(res.token);
      API.setUser(res.user);
      activeUser = res.user;
      showToast('Account registered successfully! Welcome to ReviewRocket.', 'success');
      showAppLayout();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Customer Modals
  document.getElementById('openAddCustomerModalBtn')?.addEventListener('click', () => {
    document.getElementById('addCustomerModal').classList.remove('hidden');
  });
  document.getElementById('closeAddCustomerModalBtn')?.addEventListener('click', () => {
    document.getElementById('addCustomerModal').classList.add('hidden');
  });
  document.getElementById('addCustomerForm')?.addEventListener('submit', handleAddCustomer);

  // Batch CSV Modal
  document.getElementById('openBatchModalBtn')?.addEventListener('click', () => {
    document.getElementById('batchModal').classList.remove('hidden');
  });
  document.getElementById('closeBatchModalBtn')?.addEventListener('click', () => {
    document.getElementById('batchModal').classList.add('hidden');
  });
  document.getElementById('batchUploadForm')?.addEventListener('submit', handleBatchUpload);

  // Search & Filter
  document.getElementById('customerSearchInput')?.addEventListener('input', debounce(() => loadCustomers(), 300));
  document.getElementById('customerStatusFilter')?.addEventListener('change', () => loadCustomers());
  document.getElementById('reviewSentimentFilter')?.addEventListener('change', () => loadReviews());

  // Settings Form
  document.getElementById('settingsForm')?.addEventListener('submit', handleSaveSettings);

  // Print Standee
  document.getElementById('printStandeeBtn')?.addEventListener('click', () => window.print());
}

async function performLogin(email, password) {
  try {
    const res = await API.login(email, password);
    API.setToken(res.token);
    API.setUser(res.user);
    activeUser = res.user;
    showToast(`Welcome back, ${res.user.name}!`, 'success');
    showAppLayout();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---------------------------------------------------------------------------
// 1. DASHBOARD & TELEMETRY
// ---------------------------------------------------------------------------
async function loadDashboardData() {
  try {
    const res = await API.getDashboardMetrics();
    const m = res.metrics;

    document.getElementById('statTotalRequests').textContent = m.totalRequests;
    document.getElementById('statOpenRate').textContent = `${m.openRate}%`;
    document.getElementById('statConversionRate').textContent = `${m.reviewConversionRate}%`;
    document.getElementById('statGoogleRedirects').textContent = m.googleRedirects;
    document.getElementById('statDeflected').textContent = m.internalDeflections;
    document.getElementById('statAvgRating').textContent = `${m.averageRating} / 5.0`;

    // NPS
    const npsEl = document.getElementById('statNpsScore');
    if (npsEl) {
      npsEl.textContent = m.nps.npsScore > 0 ? `+${m.nps.npsScore}` : `${m.nps.npsScore}`;
      npsEl.className = m.nps.npsScore >= 50 ? 'text-emerald-600 font-bold' : (m.nps.npsScore >= 0 ? 'text-indigo-600 font-bold' : 'text-rose-600 font-bold');
    }
    document.getElementById('statNpsBreakdown').textContent = `${m.nps.promoterPercentage}% Promoters · ${m.nps.detractorPercentage}% Detractors`;
    document.getElementById('statSeoBoost').textContent = `${m.estimatedSeoScoreBoost} pts`;

    // Render Charts
    renderTelemetryCharts(m);

    // Recent Activity
    renderRecentActivity(m.recentActivity || []);
  } catch (err) {
    showToast(`Failed to load metrics: ${err.message}`, 'error');
  }
}

function renderRecentActivity(events) {
  const container = document.getElementById('recentActivityList');
  if (!container) return;

  if (events.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 py-3 text-center">No recent telemetry events recorded</p>`;
    return;
  }

  container.innerHTML = events.map(e => {
    let icon = 'activity';
    let color = 'text-slate-500 bg-slate-100';
    let label = e.event_type;

    if (e.event_type === 'GOOGLE_REDIRECT') {
      icon = 'star';
      color = 'text-emerald-600 bg-emerald-50';
      label = '5★ Google Review Boosted!';
    } else if (e.event_type === 'INTERNAL_FEEDBACK_SUBMITTED') {
      icon = 'shield-alert';
      color = 'text-rose-600 bg-rose-50';
      label = 'Friction Intercepted (Private)';
    } else if (e.event_type === 'INVITE_SENT') {
      icon = 'send';
      color = 'text-indigo-600 bg-indigo-50';
      label = 'Review Request Dispatched';
    } else if (e.event_type === 'LINK_CLICKED') {
      icon = 'mouse-pointer-click';
      color = 'text-amber-600 bg-amber-50';
      label = 'Customer Opened Invite Link';
    }

    const timeAgo = formatTimeAgo(new Date(e.created_at));

    return `
      <div class="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg ${color} flex items-center justify-center">
            <i data-lucide="${icon}" class="w-4 h-4"></i>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-800">${label}</p>
            <p class="text-[11px] text-slate-400">${timeAgo}</p>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
}

// ---------------------------------------------------------------------------
// 2. CUSTOMER MANAGEMENT
// ---------------------------------------------------------------------------
async function loadCustomers() {
  try {
    const search = document.getElementById('customerSearchInput')?.value || '';
    const status = document.getElementById('customerStatusFilter')?.value || '';

    const res = await API.getCustomers({ search, status });
    const tbody = document.getElementById('customerTableBody');
    if (!tbody) return;

    if (res.customers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-8 text-slate-400 text-sm">No customers found. Send your first review invite!</td></tr>`;
      return;
    }

    tbody.innerHTML = res.customers.map(c => {
      let statusBadge = '<span class="px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-600 font-medium">Pending</span>';
      if (c.status === 'SENT') statusBadge = '<span class="px-2 py-0.5 text-xs rounded-full bg-blue-50 text-blue-700 font-medium">Sent</span>';
      if (c.status === 'OPENED') statusBadge = '<span class="px-2 py-0.5 text-xs rounded-full bg-amber-50 text-amber-700 font-medium">Opened</span>';
      if (c.status === 'COMPLETED') statusBadge = '<span class="px-2 py-0.5 text-xs rounded-full bg-emerald-50 text-emerald-700 font-medium">Completed</span>';

      return `
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs text-slate-700 transition">
          <td class="py-3 px-4 font-semibold text-slate-900">${escapeHtml(c.name)}</td>
          <td class="py-3 px-4">${escapeHtml(c.phone || c.email || '-')}</td>
          <td class="py-3 px-4 font-medium text-slate-800">${escapeHtml(c.service_rendered || 'General')}</td>
          <td class="py-3 px-4">${statusBadge}</td>
          <td class="py-3 px-4">
            <a href="${c.inviteUrl}" target="_blank" class="text-indigo-600 hover:text-indigo-800 underline font-mono text-[11px] flex items-center gap-1">
              Link <i data-lucide="external-link" class="w-3 h-3"></i>
            </a>
          </td>
          <td class="py-3 px-4 text-right">
            <button onclick="resendCustomerInvite(${c.id})" title="Resend Invite" class="p-1 hover:text-indigo-600 text-slate-400 transition">
              <i data-lucide="refresh-cw" class="w-4 h-4 inline"></i>
            </button>
            <button onclick="deleteCustomer(${c.id})" title="Delete" class="p-1 hover:text-rose-600 text-slate-400 ml-2 transition">
              <i data-lucide="trash-2" class="w-4 h-4 inline"></i>
            </button>
          </td>
        </tr>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  } catch (err) {
    showToast(`Failed to load customers: ${err.message}`, 'error');
  }
}

async function handleAddCustomer(e) {
  e.preventDefault();
  try {
    const payload = {
      name: document.getElementById('newCustName').value,
      phone: document.getElementById('newCustPhone').value,
      email: document.getElementById('newCustEmail').value,
      service_rendered: document.getElementById('newCustService').value,
      amount_spent: document.getElementById('newCustAmount').value,
      request_channel: document.getElementById('newCustChannel').value
    };

    const res = await API.createCustomer(payload);
    showToast(`Review request dispatched to ${payload.name}!`, 'success');
    document.getElementById('addCustomerModal').classList.add('hidden');
    document.getElementById('addCustomerForm').reset();
    loadCustomers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleBatchUpload(e) {
  e.preventDefault();
  try {
    const fileInput = document.getElementById('csvFileInput');
    if (!fileInput.files || fileInput.files.length === 0) {
      showToast('Please select a CSV file to upload', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('csvFile', fileInput.files[0]);

    const res = await API.uploadCsv(formData);
    showToast(res.message, 'success');
    document.getElementById('batchModal').classList.add('hidden');
    document.getElementById('batchUploadForm').reset();
    loadCustomers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

window.resendCustomerInvite = async function(id) {
  try {
    const res = await API.resendInvite(id);
    showToast(res.message, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.deleteCustomer = async function(id) {
  if (!confirm('Are you sure you want to delete this customer record?')) return;
  try {
    await API.deleteCustomer(id);
    showToast('Customer deleted successfully', 'success');
    loadCustomers();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ---------------------------------------------------------------------------
// 3. REVIEWS & COMPLAINT RESOLUTION
// ---------------------------------------------------------------------------
async function loadReviews() {
  try {
    const sentiment = document.getElementById('reviewSentimentFilter')?.value || '';
    const res = await API.getMerchantReviews({ sentiment });
    const container = document.getElementById('reviewsContainer');
    if (!container) return;

    if (res.reviews.length === 0) {
      container.innerHTML = `<div class="p-12 text-center text-slate-400">No reviews found matching filter.</div>`;
      return;
    }

    container.innerHTML = res.reviews.map(r => {
      const isGoogle = r.routed_to === 'GOOGLE_MAPS';
      const badge = isGoogle
        ? `<span class="px-2.5 py-1 text-xs rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 flex items-center gap-1">
             <i data-lucide="check-circle" class="w-3.5 h-3.5"></i> Boosted to Google Maps
           </span>`
        : `<span class="px-2.5 py-1 text-xs rounded-full bg-rose-50 text-rose-700 font-semibold border border-rose-200 flex items-center gap-1">
             <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i> Shielded Friction Intercept
           </span>`;

      const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      const tagsHtml = (r.tags || []).map(t => `<span class="px-2 py-0.5 text-[10px] rounded bg-slate-100 text-slate-600 font-medium uppercase">#${t}</span>`).join(' ');

      return `
        <div class="bg-white border border-slate-200 rounded-xl p-5 mb-4 shadow-sm transition-card">
          <div class="flex items-start justify-between">
            <div>
              <div class="flex items-center gap-3">
                <span class="text-amber-500 font-bold text-lg">${stars}</span>
                <span class="text-xs font-bold text-slate-800">${escapeHtml(r.customer_name || 'Anonymous Customer')}</span>
                <span class="text-[11px] text-slate-400">(${escapeHtml(r.service_rendered || 'Service')})</span>
              </div>
              <div class="mt-2 text-xs text-slate-600 italic">
                "${escapeHtml(r.customer_feedback_text || 'No comment text provided')}"
              </div>
              ${tagsHtml ? `<div class="mt-3 flex gap-1.5">${tagsHtml}</div>` : ''}
            </div>
            <div>${badge}</div>
          </div>

          <!-- Internal Resolution Panel for Unhappy Customers -->
          ${!isGoogle ? `
            <div class="mt-4 pt-4 border-t border-slate-100 bg-slate-50 -mx-5 -mb-5 p-4 rounded-b-xl flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <span class="text-xs font-semibold text-slate-600">Ticket Status:</span>
                <select id="statusSelect-${r.id}" onchange="updateTicketStatus(${r.id})" class="text-xs border border-slate-200 rounded-lg px-2.5 py-1 bg-white font-medium">
                  <option value="OPEN" ${r.resolution_status === 'OPEN' ? 'selected' : ''}>⚠️ OPEN (Needs Attention)</option>
                  <option value="IN_PROGRESS" ${r.resolution_status === 'IN_PROGRESS' ? 'selected' : ''}>⏳ IN PROGRESS (Contacted)</option>
                  <option value="RESOLVED" ${r.resolution_status === 'RESOLVED' ? 'selected' : ''}>✅ RESOLVED (Satisfied)</option>
                </select>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="requestAiReply(${r.id})" class="text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
                  <i data-lucide="sparkles" class="w-3.5 h-3.5"></i> Gemini AI Draft Reply
                </button>
              </div>
            </div>
            <div id="aiReplyBox-${r.id}" class="hidden mt-3 p-3 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs text-slate-700"></div>
          ` : `
            <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Date: ${new Date(r.created_at).toLocaleDateString()}</span>
              <button onclick="requestAiReply(${r.id})" class="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1">
                <i data-lucide="sparkles" class="w-3.5 h-3.5"></i> AI Thank You Reply
              </button>
            </div>
            <div id="aiReplyBox-${r.id}" class="hidden mt-3 p-3 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs text-slate-700"></div>
          `}
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  } catch (err) {
    showToast(`Failed to load reviews: ${err.message}`, 'error');
  }
}

window.updateTicketStatus = async function(id) {
  try {
    const status = document.getElementById(`statusSelect-${id}`).value;
    const res = await API.updateResolutionStatus(id, status, 'Status updated via dashboard');
    showToast(res.message, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.requestAiReply = async function(id) {
  const box = document.getElementById(`aiReplyBox-${id}`);
  if (!box) return;

  box.classList.remove('hidden');
  box.innerHTML = `<span class="text-indigo-600 animate-pulse">✨ Gemini AI is generating a tailored merchant reply...</span>`;

  try {
    const res = await API.generateAiReply(id);
    box.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="font-bold text-indigo-900 block mb-1">🤖 Suggested Response:</span>
          <p class="text-slate-800 italic">"${escapeHtml(res.suggestedReply)}"</p>
        </div>
        <button onclick="copyToClipboard('${escapeJs(res.suggestedReply)}')" class="shrink-0 text-xs px-2.5 py-1 bg-white border border-indigo-200 text-indigo-700 rounded-md font-medium hover:bg-indigo-50">
          Copy
        </button>
      </div>
    `;
  } catch (err) {
    box.innerHTML = `<span class="text-rose-600">Failed to generate AI reply: ${err.message}</span>`;
  }
};

// ---------------------------------------------------------------------------
// 4. BUSINESS SETTINGS & QR STANDEE
// ---------------------------------------------------------------------------
async function loadSettings() {
  try {
    const res = await API.getBusinessProfile();
    const b = res.business;

    document.getElementById('settingBizName').value = b.name || '';
    document.getElementById('settingCategory').value = b.category || '';
    document.getElementById('settingPhone').value = b.phone || '';
    document.getElementById('settingPlaceId').value = b.google_place_id || '';
    document.getElementById('settingThreshold').value = b.sentiment_threshold || 4;
    document.getElementById('thresholdDisplayVal').textContent = `${b.sentiment_threshold || 4} Stars`;
    document.getElementById('settingSmsTemplate').value = b.custom_sms_template || '';

    // Direct Google Link preview
    document.getElementById('googleReviewLinkPreview').textContent = b.google_review_url || 'https://search.google.com/local/writereview';
    document.getElementById('googleReviewLinkPreview').href = b.google_review_url || '#';

    // QR Code
    const qrRes = await API.getBusinessQrCode();
    document.getElementById('qrCodeImg').src = qrRes.qrDataUrl;
    document.getElementById('standeeQrImg').src = qrRes.qrDataUrl;
    document.getElementById('standeeBizName').textContent = b.name;
    document.getElementById('standeeLinkText').textContent = qrRes.targetUrl;
  } catch (err) {
    showToast(`Failed to load settings: ${err.message}`, 'error');
  }
}

async function handleSaveSettings(e) {
  e.preventDefault();
  try {
    const payload = {
      name: document.getElementById('settingBizName').value,
      category: document.getElementById('settingCategory').value,
      phone: document.getElementById('settingPhone').value,
      google_place_id: document.getElementById('settingPlaceId').value,
      sentiment_threshold: parseInt(document.getElementById('settingThreshold').value, 10),
      custom_sms_template: document.getElementById('settingSmsTemplate').value
    };

    const res = await API.updateBusinessProfile(payload);
    showToast(res.message, 'success');
    loadSettings();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---------------------------------------------------------------------------
// 5. SUPERADMIN PLATFORM GOVERNANCE VIEW
// ---------------------------------------------------------------------------
async function loadAdminPlatform() {
  try {
    const res = await API.getPlatformAdminOverview();
    const p = res.platform;

    document.getElementById('adminTotalBiz').textContent = p.totalBusinesses;
    document.getElementById('adminTotalUsers').textContent = p.totalUsers;
    document.getElementById('adminTotalCust').textContent = p.totalCustomers;
    document.getElementById('adminTotalReviews').textContent = p.totalReviews;

    const tbody = document.getElementById('adminBizTableBody');
    if (!tbody) return;

    tbody.innerHTML = p.businesses.map(b => `
      <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs text-slate-700">
        <td class="py-3 px-4 font-bold text-slate-900">${escapeHtml(b.name)}</td>
        <td class="py-3 px-4 text-slate-500">${escapeHtml(b.category)}</td>
        <td class="py-3 px-4 font-mono text-[11px]">${escapeHtml(b.slug)}</td>
        <td class="py-3 px-4 font-semibold">${b.customer_count}</td>
        <td class="py-3 px-4 font-semibold">${b.review_count}</td>
        <td class="py-3 px-4">
          <a href="/review.html?slug=${b.slug}" target="_blank" class="text-indigo-600 hover:underline">
            Open Funnel ↗
          </a>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    showToast(`Failed to load admin overview: ${err.message}`, 'error');
  }
}

// ---------------------------------------------------------------------------
// UTILITIES
// ---------------------------------------------------------------------------
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-emerald-600' : (type === 'error' ? 'bg-rose-600' : 'bg-slate-800');
  toast.className = `${bg} text-white text-xs font-medium px-4 py-3 rounded-lg shadow-xl mb-2 flex items-center justify-between gap-3 animate-fade-in`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button class="opacity-75 hover:opacity-100 font-bold ml-2">&times;</button>`;

  toast.querySelector('button').addEventListener('click', () => toast.remove());
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('opacity-0', 'transition-opacity');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied to clipboard!', 'success');
  });
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeJs(str) {
  if (!str) return '';
  return String(str).replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
