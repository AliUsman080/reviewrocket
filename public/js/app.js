/**
 * ReviewRocket Business Dashboard & Admin Workstation Client Application
 * Supports Full Multi-Tenant Isolation & SuperAdmin Global View (All Data Show)
 */

let currentTab = 'overview';
let activeUser = null;
let selectedTenantFilter = ''; // '' means all businesses for Admin
let allPlatformBusinesses = [];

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
    // If user explicitly navigated to #login or #auth, open login screen
    if (window.location.hash === '#login' || window.location.hash === '#auth') {
      showAuthLayout();
    } else {
      showLandingLayout();
    }
  }

  // Handle browser back/forward or hash changes
  window.addEventListener('hashchange', () => {
    if (!activeUser) {
      if (window.location.hash === '#login' || window.location.hash === '#auth') {
        showAuthLayout();
      } else {
        showLandingLayout();
      }
    }
  });
}

function showLandingLayout() {
  document.getElementById('landingContainer')?.classList.remove('hidden');
  document.getElementById('authContainer')?.classList.add('hidden');
  document.getElementById('appContainer')?.classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (window.lucide) window.lucide.createIcons();
}

function showAuthLayout() {
  document.getElementById('landingContainer')?.classList.add('hidden');
  document.getElementById('authContainer')?.classList.remove('hidden');
  document.getElementById('appContainer')?.classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (window.lucide) window.lucide.createIcons();
}

function showAppLayout() {
  document.getElementById('landingContainer')?.classList.add('hidden');
  document.getElementById('authContainer')?.classList.add('hidden');
  document.getElementById('appContainer')?.classList.remove('hidden');

  document.getElementById('userDisplayName').textContent = activeUser.name;
  document.getElementById('businessDisplayName').textContent = activeUser.businessName || (activeUser.role === 'ADMIN' ? 'Global Platform Administration' : 'Business Portal');
  document.getElementById('userRoleBadge').textContent = activeUser.role;

  const funnelLink = document.getElementById('sidebarPublicFunnelLink');
  if (funnelLink) {
    if (activeUser.businessSlug) {
      funnelLink.href = `/review.html?slug=${activeUser.businessSlug}`;
      funnelLink.classList.remove('hidden');
    } else {
      funnelLink.href = '/review.html?slug=finonra-finance';
      funnelLink.classList.remove('hidden');
    }
  }

  // SuperAdmin Controls
  if (activeUser.role === 'ADMIN') {
    document.getElementById('adminTabBtn')?.classList.remove('hidden');
    document.getElementById('adminTenantSelectorBar')?.classList.remove('hidden');
    document.getElementById('settingsTenantSelectWrap')?.classList.remove('hidden');
    document.getElementById('addCustomerTenantSelectWrap')?.classList.remove('hidden');
  } else {
    document.getElementById('adminTabBtn')?.classList.add('hidden');
    document.getElementById('adminTenantSelectorBar')?.classList.add('hidden');
    document.getElementById('settingsTenantSelectWrap')?.classList.add('hidden');
    document.getElementById('addCustomerTenantSelectWrap')?.classList.add('hidden');
  }

  switchTab(activeUser.role === 'ADMIN' ? 'admin' : 'overview');
  if (window.lucide) window.lucide.createIcons();
}

window.showLanding = function() {
  window.location.hash = '';
  showLandingLayout();
};

window.showLogin = function() {
  window.location.hash = '#login';
  showAuthLayout();
};

window.simulateLandingFunnel = function(stars) {
  const simOutput = document.getElementById('simulatorOutput');
  const simButtons = document.querySelectorAll('.sim-star-btn');
  if (!simOutput) return;

  simButtons.forEach(btn => {
    const val = parseInt(btn.dataset.simStar, 10);
    btn.classList.toggle('text-amber-500', val <= stars);
    btn.classList.toggle('text-slate-300', val > stars);
  });

  if (stars >= 4) {
    if (window.confetti) {
      window.confetti({ particleCount: 75, spread: 70, origin: { y: 0.7 } });
    }
    simOutput.innerHTML = `
      <div class="p-6 bg-emerald-50 border-2 border-emerald-300 rounded-3xl text-left shadow-lg">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-black uppercase text-emerald-800 flex items-center gap-1.5 font-heading">
            <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i> PROMOTER ROUTING ACTIVATED (${stars}★ Rating)
          </span>
          <span class="text-[10px] bg-emerald-200 text-emerald-950 font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-300">Public Google Boost</span>
        </div>
        <p class="text-xs text-slate-800 font-bold mb-3">Customer rated <b>${stars} Stars</b>! ReviewRocket immediately routes them to your Google Maps listing.</p>
        <div class="bg-white p-3.5 rounded-2xl border border-emerald-200 text-xs text-slate-800 space-y-2">
          <div class="text-[10px] font-extrabold text-emerald-700 uppercase flex items-center gap-1">
            <i data-lucide="sparkles" class="w-3.5 h-3.5 text-amber-500"></i> Gemini AI Synthesized Review Ready for 1-Tap Copy:
          </div>
          <p class="italic text-slate-900 font-medium">"Outstanding service and highly skilled professionals! From start to finish, the entire experience was prompt, transparent, and top-tier. 5 stars all the way! ⭐⭐⭐⭐⭐"</p>
        </div>
        <div class="mt-4 pt-3 border-t border-emerald-200 flex items-center justify-between text-xs">
          <span class="text-emerald-800 font-extrabold flex items-center gap-1.5"><i data-lucide="trending-up" class="w-4 h-4 text-emerald-600"></i> Google Local 3-Pack Rank: +15 pts</span>
          <a href="/review.html?slug=apex-auto-repair" target="_blank" class="text-emerald-700 hover:text-emerald-900 font-extrabold flex items-center gap-1">
            Try Live Demo <i data-lucide="external-link" class="w-3 h-3"></i>
          </a>
        </div>
      </div>
    `;
  } else {
    simOutput.innerHTML = `
      <div class="p-6 bg-red-50 border-2 border-red-300 rounded-3xl text-left shadow-lg">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-black uppercase text-red-800 flex items-center gap-1.5 font-heading">
            <i data-lucide="shield-alert" class="w-4 h-4 text-[#E5252A]"></i> SENTIMENT SHIELD ACTIVATED (${stars}★ Rating)
          </span>
          <span class="text-[10px] bg-red-200 text-red-950 font-extrabold px-2.5 py-0.5 rounded-full border border-red-300">Private Internal Shield</span>
        </div>
        <p class="text-xs text-slate-800 font-bold mb-3">Customer rated <b>${stars} Stars</b>! ReviewRocket <b>shields</b> your Google Maps profile.</p>
        <div class="bg-white p-3.5 rounded-2xl border border-red-200 text-xs text-slate-800 space-y-2">
          <div class="text-[10px] font-extrabold text-red-700 uppercase flex items-center gap-1">
            <i data-lucide="lock" class="w-3.5 h-3.5 text-red-600"></i> Intercepted to Internal Manager Resolution Ticket:
          </div>
          <p class="text-slate-800 font-medium leading-relaxed">Negative feedback is collected privately with customer contact details for direct owner de-escalation. Zero 1★ or 2★ review reaches Google Maps!</p>
        </div>
        <div class="mt-4 pt-3 border-t border-red-200 flex items-center justify-between text-xs">
          <span class="text-red-700 font-extrabold flex items-center gap-1.5"><i data-lucide="shield-check" class="w-4 h-4 text-red-600"></i> Google Public Leak: 0% (100% Intercepted)</span>
          <span class="text-slate-600 font-bold">Manager Alert Dispatched</span>
        </div>
      </div>
    `;
  }

  if (window.lucide) window.lucide.createIcons();
};

function switchTab(tabId) {
  currentTab = tabId;

  // Update nav buttons — state is owned by .nav-btn-active in the light theme
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('nav-btn-active');
  });

  const activeBtn = document.getElementById(`nav-${tabId}`)
    || (tabId === 'admin' ? document.getElementById('adminTabBtn') : null);
  if (activeBtn) {
    activeBtn.classList.add('nav-btn-active');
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

  // Global Admin Tenant Scope Filter Selector
  document.getElementById('adminGlobalTenantSelect')?.addEventListener('change', (e) => {
    selectedTenantFilter = e.target.value;
    const selectedOpt = e.target.options[e.target.selectedIndex];
    document.getElementById('adminActiveTenantName').textContent = selectedOpt ? selectedOpt.textContent : 'All Businesses (Global Aggregate)';

    // Sync settings selector
    const settingsSelect = document.getElementById('settingsTenantSelect');
    if (settingsSelect && selectedTenantFilter) settingsSelect.value = selectedTenantFilter;

    // Reload active tab with new scope
    if (currentTab === 'overview') loadDashboardData();
    if (currentTab === 'customers') loadCustomers();
    if (currentTab === 'reviews') loadReviews();
    if (currentTab === 'settings') loadSettings();
  });

  // Settings Tenant Selector (for Admin)
  document.getElementById('settingsTenantSelect')?.addEventListener('change', (e) => {
    selectedTenantFilter = e.target.value;
    const adminSelect = document.getElementById('adminGlobalTenantSelect');
    if (adminSelect) adminSelect.value = selectedTenantFilter;
    loadSettings();
  });

  // Signup Toggle
  document.getElementById('toggleSignupBtn')?.addEventListener('click', () => {
    document.getElementById('loginCard').classList.add('hidden');
    document.getElementById('signupCard').classList.remove('hidden');
  });
  document.getElementById('toggleLoginBtn')?.addEventListener('click', () => {
    document.getElementById('signupCard').classList.add('hidden');
    document.getElementById('loginCard').classList.remove('hidden');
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
    selectedTenantFilter = '';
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
    const params = {};
    if (activeUser.role === 'ADMIN' && selectedTenantFilter) {
      params.business_id = selectedTenantFilter;
    }

    const res = await API.getDashboardMetrics(params);
    const m = res.metrics;

    // Populate Admin Tenant Selectors if businesses returned
    if (res.businesses && res.businesses.length > 0) {
      allPlatformBusinesses = res.businesses;
      populateAdminTenantDropdowns(res.businesses);
    }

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
      npsEl.className = m.nps.npsScore >= 50 ? 'text-amber-400 font-black text-4xl' : (m.nps.npsScore >= 0 ? 'text-white font-black text-4xl' : 'text-rose-400 font-black text-4xl');
    }
    document.getElementById('statNpsBreakdown').textContent = `${m.nps.promoterPercentage}% Promoters · ${m.nps.detractorPercentage}% Detractors`;
    document.getElementById('statSeoBoost').textContent = `+${m.estimatedSeoScoreBoost} pts`;

    // Render Charts
    renderTelemetryCharts(m);

    // Recent Activity
    renderRecentActivity(m.recentActivity || []);
  } catch (err) {
    showToast(`Failed to load metrics: ${err.message}`, 'error');
  }
}

function populateAdminTenantDropdowns(businesses) {
  const adminSelect = document.getElementById('adminGlobalTenantSelect');
  const settingsSelect = document.getElementById('settingsTenantSelect');
  const modalCustSelect = document.getElementById('newCustBusinessSelect');

  if (adminSelect && adminSelect.options.length <= 1) {
    adminSelect.innerHTML = `<option value="">🌐 All Businesses (Platform Global)</option>` +
      businesses.map(b => `<option value="${b.id}">${b.name} (${b.category})</option>`).join('');
    if (selectedTenantFilter) adminSelect.value = selectedTenantFilter;
  }

  if (settingsSelect && settingsSelect.options.length === 0) {
    settingsSelect.innerHTML = businesses.map(b => `<option value="${b.id}">${b.name} (${b.category})</option>`).join('');
    if (selectedTenantFilter) settingsSelect.value = selectedTenantFilter;
  }

  if (modalCustSelect && modalCustSelect.options.length === 0) {
    modalCustSelect.innerHTML = businesses.map(b => `<option value="${b.id}">${b.name}</option>`).join('');
  }
}

function renderRecentActivity(events) {
  const container = document.getElementById('recentActivityList');
  if (!container) return;

  if (events.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400 py-4 text-center font-medium">No recent telemetry events recorded</p>`;
    return;
  }

  container.innerHTML = events.map(e => {
    let icon = 'activity';
    let color = 'text-slate-500 bg-slate-100';
    let label = e.event_type;

    if (e.event_type === 'GOOGLE_REDIRECT') {
      icon = 'star';
      color = 'text-amber-600 bg-amber-50 border border-amber-200';
      label = '5★ Google Review Boosted!';
    } else if (e.event_type === 'INTERNAL_FEEDBACK_SUBMITTED') {
      icon = 'shield-alert';
      color = 'text-rose-600 bg-rose-50 border border-rose-200';
      label = 'Friction Intercepted (Private)';
    } else if (e.event_type === 'INVITE_SENT') {
      icon = 'send';
      color = 'text-blue-600 bg-blue-50 border border-blue-200';
      label = 'Review Request Dispatched';
    } else if (e.event_type === 'LINK_CLICKED') {
      icon = 'mouse-pointer-click';
      color = 'text-indigo-600 bg-indigo-50 border border-indigo-200';
      label = 'Customer Opened Invite Link';
    }

    const timeAgo = formatTimeAgo(new Date(e.created_at));
    const bizBadge = e.business_name ? `<span class="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded ml-2">${escapeHtml(e.business_name)}</span>` : '';

    return `
      <div class="flex items-center justify-between py-3 border-b border-slate-100 last:border-0 hover:bg-slate-50/50 px-2 rounded-xl transition">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl ${color} flex items-center justify-center shrink-0">
            <i data-lucide="${icon}" class="w-4 h-4"></i>
          </div>
          <div>
            <div class="flex items-center">
              <p class="text-xs font-bold text-slate-800">${label}</p>
              ${bizBadge}
            </div>
            <p class="text-[11px] text-slate-400 font-medium">${timeAgo}</p>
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
    const params = { search, status };

    if (activeUser.role === 'ADMIN' && selectedTenantFilter) {
      params.business_id = selectedTenantFilter;
    }

    const res = await API.getCustomers(params);
    const tbody = document.getElementById('customerTableBody');
    if (!tbody) return;

    if (res.customers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-400 text-xs font-medium">No customers found. Send your first review invite!</td></tr>`;
      return;
    }

    tbody.innerHTML = res.customers.map(c => {
      let statusBadge = '<span class="px-2.5 py-0.5 text-[10px] rounded-full bg-slate-100 text-slate-600 font-bold">Pending</span>';
      if (c.status === 'SENT') statusBadge = '<span class="px-2.5 py-0.5 text-[10px] rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">Sent</span>';
      if (c.status === 'OPENED') statusBadge = '<span class="px-2.5 py-0.5 text-[10px] rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200">Opened</span>';
      if (c.status === 'COMPLETED') statusBadge = '<span class="px-2.5 py-0.5 text-[10px] rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">Completed</span>';

      const bizNameDisplay = c.business_name
        ? `<span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[11px]">${escapeHtml(c.business_name)}</span>`
        : `<span class="text-slate-400">-</span>`;

      return `
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs text-slate-700 transition">
          <td class="py-3.5 px-4 font-bold text-slate-900">${escapeHtml(c.name)}</td>
          <td class="py-3.5 px-4">${bizNameDisplay}</td>
          <td class="py-3.5 px-4 text-slate-500">${escapeHtml(c.phone || c.email || '-')}</td>
          <td class="py-3.5 px-4 font-medium text-slate-800">${escapeHtml(c.service_rendered || 'General')}</td>
          <td class="py-3.5 px-4">${statusBadge}</td>
          <td class="py-3.5 px-4">
            <a href="${c.inviteUrl}" target="_blank" class="text-blue-700 hover:text-blue-900 underline font-mono text-[11px] flex items-center gap-1 font-bold">
              Review Link <i data-lucide="external-link" class="w-3 h-3"></i>
            </a>
          </td>
          <td class="py-3.5 px-4 text-right">
            <button onclick="resendCustomerInvite(${c.id})" title="Resend Invite" class="p-1.5 hover:text-blue-700 hover:bg-blue-50 rounded-lg text-slate-400 transition">
              <i data-lucide="refresh-cw" class="w-4 h-4 inline"></i>
            </button>
            <button onclick="deleteCustomer(${c.id})" title="Delete" class="p-1.5 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-slate-400 ml-1 transition">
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

    if (activeUser.role === 'ADMIN') {
      const selectedBiz = document.getElementById('newCustBusinessSelect')?.value;
      if (selectedBiz) payload.business_id = parseInt(selectedBiz, 10);
    }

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
    if (activeUser.role === 'ADMIN' && selectedTenantFilter) {
      formData.append('business_id', selectedTenantFilter);
    }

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
    const params = { sentiment };
    if (activeUser.role === 'ADMIN' && selectedTenantFilter) {
      params.business_id = selectedTenantFilter;
    }

    const res = await API.getMerchantReviews(params);
    const container = document.getElementById('reviewsContainer');
    if (!container) return;

    if (res.reviews.length === 0) {
      container.innerHTML = `<div class="p-12 text-center text-slate-400 font-medium">No reviews found matching this filter.</div>`;
      return;
    }

    container.innerHTML = res.reviews.map(r => {
      const isGoogle = r.routed_to === 'GOOGLE_MAPS';
      const badge = isGoogle
        ? `<span class="px-3 py-1 text-xs rounded-full bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 flex items-center gap-1.5 shadow-sm">
             <i data-lucide="check-circle" class="w-3.5 h-3.5 text-emerald-600"></i> Boosted to Google Maps
           </span>`
        : `<span class="px-3 py-1 text-xs rounded-full bg-rose-50 text-rose-800 font-bold border border-rose-200 flex items-center gap-1.5 shadow-sm">
             <i data-lucide="shield-alert" class="w-3.5 h-3.5 text-rose-600"></i> Shielded Friction Intercept
           </span>`;

      const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      const tagsHtml = (r.tags || []).map(t => `<span class="px-2 py-0.5 text-[10px] rounded-md bg-slate-100 text-slate-600 font-bold uppercase tracking-wider">#${t}</span>`).join(' ');

      const bizBadge = r.business_name
        ? `<span class="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200 font-black text-[10px] tracking-wide uppercase">${escapeHtml(r.business_name)}</span>`
        : '';

      return `
        <div class="theme-card p-6 mb-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2.5 flex-wrap">
                <span class="text-amber-500 font-black text-xl tracking-wide">${stars}</span>
                <span class="text-sm font-extrabold text-slate-900 font-heading">${escapeHtml(r.customer_name || 'Anonymous Customer')}</span>
                <span class="text-xs text-slate-400 font-medium">(${escapeHtml(r.service_rendered || 'Service')})</span>
                ${bizBadge}
              </div>
              <div class="mt-2.5 text-xs text-slate-700 italic leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                "${escapeHtml(r.customer_feedback_text || 'No comment text provided')}"
              </div>
              ${tagsHtml ? `<div class="mt-3 flex flex-wrap gap-1.5">${tagsHtml}</div>` : ''}
            </div>
            <div>${badge}</div>
          </div>

          <!-- Internal Resolution Panel for Unhappy Customers -->
          ${!isGoogle ? `
            <div class="mt-4 pt-4 border-t border-slate-100 bg-rose-50/40 -mx-6 -mb-6 p-4 rounded-b-2xl flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-slate-700">Ticket Status:</span>
                <select id="statusSelect-${r.id}" onchange="updateTicketStatus(${r.id})" class="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-bold text-slate-800">
                  <option value="OPEN" ${r.resolution_status === 'OPEN' ? 'selected' : ''}>⚠️ OPEN (Needs Attention)</option>
                  <option value="IN_PROGRESS" ${r.resolution_status === 'IN_PROGRESS' ? 'selected' : ''}>⏳ IN PROGRESS (Contacted)</option>
                  <option value="RESOLVED" ${r.resolution_status === 'RESOLVED' ? 'selected' : ''}>✅ RESOLVED (Satisfied)</option>
                </select>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="requestAiReply(${r.id})" class="text-xs bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
                  <i data-lucide="sparkles" class="w-3.5 h-3.5 text-blue-600"></i> Gemini AI Draft Reply
                </button>
              </div>
            </div>
            <div id="aiReplyBox-${r.id}" class="hidden mt-4 p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-slate-800"></div>
          ` : `
            <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span class="font-medium">Logged: ${new Date(r.created_at).toLocaleDateString()}</span>
              <button onclick="requestAiReply(${r.id})" class="text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1">
                <i data-lucide="sparkles" class="w-3.5 h-3.5 text-amber-500"></i> AI Appreciation Reply
              </button>
            </div>
            <div id="aiReplyBox-${r.id}" class="hidden mt-3 p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-slate-800"></div>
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
    const res = await API.updateResolutionStatus(id, status, 'Status updated via ReviewRocket workstation');
    showToast(res.message, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

window.requestAiReply = async function(id) {
  const box = document.getElementById(`aiReplyBox-${id}`);
  if (!box) return;

  box.classList.remove('hidden');
  box.innerHTML = `<span class="text-blue-700 font-bold flex items-center gap-2"><i data-lucide="loader" class="w-4 h-4 animate-spin"></i> Gemini AI is generating a tailored merchant reply...</span>`;
  if (window.lucide) window.lucide.createIcons();

  try {
    const res = await API.generateAiReply(id);
    box.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <span class="font-extrabold text-blue-950 block mb-1 font-heading">🤖 Suggested Merchant Response:</span>
          <p class="text-slate-800 italic font-medium leading-relaxed">"${escapeHtml(res.suggestedReply)}"</p>
        </div>
        <button onclick="copyToClipboard(this.dataset.reply)" data-reply="${escapeHtml(res.suggestedReply)}" class="shrink-0 text-xs px-3 py-1.5 bg-white border border-blue-200 text-blue-800 rounded-lg font-bold hover:bg-blue-50 shadow-sm transition">
          Copy
        </button>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  } catch (err) {
    box.innerHTML = `<span class="text-rose-600 font-bold">Failed to generate AI reply: ${err.message}</span>`;
  }
};

// ---------------------------------------------------------------------------
// 4. BUSINESS SETTINGS & QR STANDEE
// ---------------------------------------------------------------------------
async function loadSettings() {
  try {
    const params = {};
    if (activeUser.role === 'ADMIN' && selectedTenantFilter) {
      params.business_id = selectedTenantFilter;
    }

    const res = await API.getBusinessProfile(params);
    const b = res.business;

    if (res.allBusinesses && res.allBusinesses.length > 0) {
      populateAdminTenantDropdowns(res.allBusinesses);
    }

    document.getElementById('settingBizName').value = b.name || '';
    document.getElementById('settingCategory').value = b.category || '';
    document.getElementById('settingPhone').value = b.phone || '';
    document.getElementById('settingPlaceId').value = b.google_place_id || '';
    const autoReviewUrl = b.google_place_id
      ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(b.google_place_id)}`
      : '';
    document.getElementById('settingGoogleReviewUrl').value =
      b.google_review_url && b.google_review_url !== autoReviewUrl ? b.google_review_url : '';
    document.getElementById('settingThreshold').value = b.sentiment_threshold || 4;
    document.getElementById('thresholdDisplayVal').textContent = `${b.sentiment_threshold || 4} Stars`;
    document.getElementById('settingSmsTemplate').value = b.custom_sms_template || '';

    // Direct Google Link preview & configuration warning
    const googleConfigured = Boolean(b.google_place_id || b.google_review_url);
    const previewEl = document.getElementById('googleReviewLinkPreview');
    previewEl.textContent = b.google_review_url || 'Not configured';
    previewEl.href = b.google_review_url || '#';
    previewEl.classList.toggle('pointer-events-none', !b.google_review_url);
    document.getElementById('googleReviewConfigWarning').classList.toggle('hidden', googleConfigured);

    // QR Code
    const qrRes = await API.getBusinessQrCode(params);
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
      google_place_id: document.getElementById('settingPlaceId').value.trim(),
      google_review_url: document.getElementById('settingGoogleReviewUrl').value.trim(),
      sentiment_threshold: parseInt(document.getElementById('settingThreshold').value, 10),
      custom_sms_template: document.getElementById('settingSmsTemplate').value
    };

    if (activeUser.role === 'ADMIN' && selectedTenantFilter) {
      payload.business_id = parseInt(selectedTenantFilter, 10);
    }

    const res = await API.updateBusinessProfile(payload);
    showToast(res.message, 'success');
    loadSettings();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---------------------------------------------------------------------------
// 5. SUPERADMIN PLATFORM GOVERNANCE VIEW (ALL DATA SHOW)
// ---------------------------------------------------------------------------
async function loadAdminPlatform() {
  try {
    const res = await API.getPlatformAdminOverview();
    const p = res.platform;

    document.getElementById('adminTotalBiz').textContent = p.totalBusinesses;
    document.getElementById('adminTotalUsers').textContent = p.totalUsers;
    document.getElementById('adminTotalCust').textContent = p.totalCustomers;
    document.getElementById('adminTotalReviews').textContent = p.totalReviews;

    // Platform Businesses Table
    const tbodyBiz = document.getElementById('adminBizTableBody');
    if (tbodyBiz) {
      tbodyBiz.innerHTML = p.businesses.map(b => `
        <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs text-slate-700">
          <td class="py-3.5 px-4 font-bold text-slate-900">${escapeHtml(b.name)}</td>
          <td class="py-3.5 px-4 text-slate-500 font-medium">${escapeHtml(b.category)}</td>
          <td class="py-3.5 px-4 font-mono text-[11px] font-bold text-blue-700">${escapeHtml(b.slug)}</td>
          <td class="py-3.5 px-4 font-bold text-slate-800">${b.customer_count}</td>
          <td class="py-3.5 px-4 font-bold text-slate-800">${b.review_count}</td>
          <td class="py-3.5 px-4 font-extrabold text-amber-600">⭐ ${b.avg_rating || '5.0'} / 5.0</td>
          <td class="py-3.5 px-4 text-right">
            <div class="flex items-center justify-end gap-2">
              <button onclick="filterByAdminTenantFromButton(this)" data-biz-id="${b.id}" data-biz-name="${escapeHtml(b.name)}" class="px-2.5 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg font-bold text-[11px] transition">
                Filter Workstation
              </button>
              <a href="/review.html?slug=${b.slug}" target="_blank" class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] flex items-center gap-1 transition">
                Funnel ↗
              </a>
            </div>
          </td>
        </tr>
      `).join('');
    }

    // Platform Users Table
    const tbodyUsers = document.getElementById('adminUsersTableBody');
    if (tbodyUsers) {
      tbodyUsers.innerHTML = p.users.map(u => {
        let roleBadge = '<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">STAFF</span>';
        if (u.role === 'ADMIN') roleBadge = '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black text-[10px] border border-amber-300">SUPERADMIN</span>';
        if (u.role === 'BUSINESS_OWNER') roleBadge = '<span class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px] border border-blue-200">OWNER</span>';

        return `
          <tr class="border-b border-slate-100 hover:bg-slate-50 text-xs text-slate-700">
            <td class="py-3.5 px-4 font-bold text-slate-900">${escapeHtml(u.name)}</td>
            <td class="py-3.5 px-4 text-slate-500 font-mono text-[11px]">${escapeHtml(u.email)}</td>
            <td class="py-3.5 px-4">${roleBadge}</td>
            <td class="py-3.5 px-4 font-bold text-slate-800">${escapeHtml(u.business_name || 'System Level')}</td>
            <td class="py-3.5 px-4 text-right text-slate-400 font-medium">${new Date(u.created_at).toLocaleDateString()}</td>
          </tr>
        `;
      }).join('');
    }

    if (window.lucide) window.lucide.createIcons();
  } catch (err) {
    showToast(`Failed to load admin overview: ${err.message}`, 'error');
  }
}

window.filterByAdminTenant = function(bizId, bizName) {
  selectedTenantFilter = String(bizId);
  const adminSelect = document.getElementById('adminGlobalTenantSelect');
  if (adminSelect) adminSelect.value = selectedTenantFilter;
  document.getElementById('adminActiveTenantName').textContent = bizName;
  showToast(`Workstation filtered to: ${bizName}`, 'info');
  switchTab('overview');
};

window.filterByAdminTenantFromButton = function(button) {
  if (!button) return;
  window.filterByAdminTenant(button.dataset.bizId, button.dataset.bizName || '');
};

// ---------------------------------------------------------------------------
// UTILITIES
// ---------------------------------------------------------------------------
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const bg = type === 'success' ? 'bg-emerald-600' : (type === 'error' ? 'bg-rose-600' : 'bg-slate-900');
  toast.className = `${bg} text-white text-xs font-bold px-4 py-3 rounded-xl shadow-2xl mb-2 flex items-center justify-between gap-3 animate-fade-in pointer-events-auto border border-white/10`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button class="opacity-75 hover:opacity-100 font-black ml-2">&times;</button>`;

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

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
