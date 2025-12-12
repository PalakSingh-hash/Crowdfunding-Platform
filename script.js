(function () {
 
  const STORAGE = {
    campaigns: 'bl_campaigns',
    users: 'bl_users',
    currentUser: 'bl_currentUser',
    donations: 'bl_donations'
  };

  function getCampaigns() {
    return JSON.parse(localStorage.getItem(STORAGE.campaigns) || '[]');
  }
  function saveCampaigns(list) {
    localStorage.setItem(STORAGE.campaigns, JSON.stringify(list));
  }
  function getUsers() {
    return JSON.parse(localStorage.getItem(STORAGE.users) || '[]');
  }
  function saveUsers(list) {
    localStorage.setItem(STORAGE.users, JSON.stringify(list));
  }
  function getCurrentUser() {
    return JSON.parse(localStorage.getItem(STORAGE.currentUser) || 'null');
  }
  function setCurrentUser(u) {
    localStorage.setItem(STORAGE.currentUser, JSON.stringify(u));
  }
  function clearCurrentUser() {
    localStorage.removeItem(STORAGE.currentUser);
  }
  function getDonations() {
    return JSON.parse(localStorage.getItem(STORAGE.donations) || '[]');
  }
  function saveDonations(list) {
    localStorage.setItem(STORAGE.donations, JSON.stringify(list));
  }

 
  function $(id) { return document.getElementById(id); }
  function formatCurrency(n) { return '₹' + Number(n).toLocaleString('en-IN'); }

  
  function setupHeader() {
    const user = getCurrentUser();
    const loginLink = document.getElementById('login-link');
    const logoutBtn = document.getElementById('logoutBtn');
    if (!loginLink || !logoutBtn) return;
    if (user) {
      loginLink.classList.add('hidden');
      logoutBtn.classList.remove('hidden');
      logoutBtn.textContent = `Logout (${user.username})`;
      logoutBtn.onclick = () => {
        clearCurrentUser();
        location.reload();
      };
    } else {
      loginLink.classList.remove('hidden');
      logoutBtn.classList.add('hidden');
    }
  }

  // PAGE: index.html
  function renderHome() {
    const listEl = $('campaignsList');
    const noneEl = $('noCampaigns');
    if(!listEl) return;
    const campaigns = getCampaigns();
    listEl.innerHTML = '';
    if (!campaigns.length) {
      noneEl.classList.remove('hidden');
      return;
    }
    noneEl.classList.add('hidden');

    campaigns.forEach(c => {
      const el = document.createElement('div');
      el.className = 'campaign-card';
      const img = c.image || '';
      const raised = Number(c.raised || 0);
      const goal = Number(c.goal || 0);
      el.innerHTML = `
        <div class="campaign-image"><img src="${img || 'https://via.placeholder.com/400x220?text=No+Image'}" alt="${escapeHtml(c.title)}" /></div>
        <div class="campaign-body">
          <h3>${escapeHtml(c.title)}</h3>
          <p class="muted small">${escapeHtml(c.description || '')}</p>
          <div class="meta">
            <span>${formatCurrency(raised)} raised</span>
            <span>of ${formatCurrency(goal)}</span>
          </div>
          <div class="card-actions">
            <button class="btn small" data-id="${c.id}" data-action="donate">Donate</button>
          </div>
        </div>
      `;
      listEl.appendChild(el);
    });

  
    listEl.querySelectorAll('button[data-action="donate"]').forEach(btn => {
      btn.addEventListener('click', e => {
        const cid = btn.getAttribute('data-id');
        const user = getCurrentUser();
        if(!user) {
          // not logged in: ask to login
          if (confirm('You must be logged in to donate. Go to login page?')) {
            location.href = 'login.html';
          }
          return;
        }
        openDonateModal(cid);
      });
    });
  }

  // Donate modal logic
  function openDonateModal(campaignId) {
    const modal = $('donateModal');
    const titleEl = $('donateModalTitle');
    const cam = getCampaigns().find(x => x.id === campaignId);
    if (!cam) return alert('Campaign not found');
    titleEl.textContent = `Donate to "${cam.title}"`;
    $('donateCampaignId').value = campaignId;
    $('paymentMode').value = '';
    $('donateAmount').value = '';
    modal.classList.remove('hidden');

    const closeBtn = $('closeDonate');
    closeBtn.onclick = () => modal.classList.add('hidden');

    const form = $('donateForm');
    form.onsubmit = function (ev) {
      ev.preventDefault();
      const mode = $('paymentMode').value;
      const amount = Number($('donateAmount').value);
      if (!mode) return alert('Select a payment mode.');
      if (!amount || amount <= 0) return alert('Enter a valid amount.');
      processDonation(campaignId, amount, mode);
      modal.classList.add('hidden');
    };
  }

  function processDonation(campaignId, amount, mode) {
    const user = getCurrentUser();
    if(!user) return alert('Please login to donate.');

    const campaigns = getCampaigns();
    const idx = campaigns.findIndex(c => c.id === campaignId);
    if (idx === -1) return alert('Campaign not found');
    campaigns[idx].raised = Number(campaigns[idx].raised || 0) + Number(amount);
    saveCampaigns(campaigns);

    const donations = getDonations();
    donations.push({
      id: 'd_' + Date.now(),
      campaignId,
      userEmail: user.email,
      username: user.username,
      amount: Number(amount),
      mode,
      date: new Date().toISOString()
    });
    saveDonations(donations);

    alert('Thank you for your donation!');
    // refresh relevant pages
    if (document.location.pathname.endsWith('index.html') || document.location.pathname.endsWith('/')) {
      renderHome();
    }
   
    renderProgress();
    renderMyDonations();
  }

  function setupCreateCampaign() {
    const form = $('createCampaignForm');
    if (!form) return;
    form.onsubmit = function (ev) {
      ev.preventDefault();
      const title = $('campTitle').value.trim();
      const image = $('campImage').value.trim();
      const description = $('campDesc').value.trim();
      const goal = Number($('campGoal').value);
      const message = $('createMessage');
      message.textContent = '';
      if (!title || !description || !goal || goal <= 0) {
        message.textContent = 'Please fill all required fields correctly.';
        message.classList.add('error');
        return;
      }
      const campaigns = getCampaigns();
      const newCamp = {
        id: 'c_' + Date.now(),
        title,
        image,
        description,
        goal: goal,
        raised: 0,
        createdAt: new Date().toISOString()
      };
      campaigns.unshift(newCamp);
      saveCampaigns(campaigns);
      message.textContent = 'Campaign created successfully!';
      message.classList.remove('error');
      message.classList.add('success');

     
      setTimeout(() => location.href = 'index.html', 800);
    };
  }

  // PAGE: createAccount.html
  function setupSignup() {
    const form = $('signupForm');
    if(!form) return;
    form.onsubmit = function(ev) {
      ev.preventDefault();
      const username = $('username').value.trim();
      const email = $('email').value.trim().toLowerCase();
      const password = $('password').value;
      const msg = $('signupMessage');
      msg.textContent = '';

      if (!username || !email || !password) {
        msg.textContent = 'All fields are required.'; msg.className = 'form-message error'; return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.textContent = 'Invalid email format.'; msg.className = 'form-message error'; return;
      }
      if (password.length < 6) {
        msg.textContent = 'Password must be at least 6 characters.'; msg.className = 'form-message error'; return;
      }

      const users = getUsers();
      if (users.some(u => u.email === email)) {
        msg.textContent = 'Email already registered. Please login.'; msg.className = 'form-message error'; return;
      }
      users.push({ username, email, password });
      saveUsers(users);
      setCurrentUser({ username, email });
      msg.textContent = 'Account created and logged in!';
      msg.className = 'form-message success';
      setTimeout(() => location.href = 'index.html', 800);
    };
  }

 
  function setupLogin() {
    const form = $('loginForm');
    if(!form) return;
    form.onsubmit = function(ev) {
      ev.preventDefault();
      const email = $('loginEmail').value.trim().toLowerCase();
      const password = $('loginPassword').value;
      const msg = $('loginMessage');
      msg.textContent = '';

      const users = getUsers();
      const user = users.find(u => u.email === email && u.password === password);
      if (!user) {
        msg.textContent = 'Invalid credentials.'; msg.className = 'form-message error'; return;
      }
      setCurrentUser({ username: user.username, email: user.email });
      msg.textContent = 'Logged in!';
      msg.className = 'form-message success';
      setTimeout(() => location.href = 'index.html', 600);
    };
  }

  
  function renderMyDonations() {
    const el = $('donationHistory');
    const please = $('pleaseLogin');
    if(!el) return;
    const user = getCurrentUser();
    el.innerHTML = '';
    if(!user) {
      please.classList.remove('hidden'); el.classList.add('hidden'); return;
    }
    please.classList.add('hidden'); el.classList.remove('hidden');

    const donations = getDonations().filter(d => d.userEmail === user.email);
    if (!donations.length) {
      el.innerHTML = '<div class="empty-state">You have not made any donations yet.</div>';
      return;
    }
    const campaigns = getCampaigns();
    const list = document.createElement('div');
    list.className = 'donation-list';
    donations.forEach(d => {
      const camp = campaigns.find(c => c.id === d.campaignId);
      const card = document.createElement('div');
      card.className = 'donation-item';
      card.innerHTML = `
        <div><strong>${escapeHtml(camp ? camp.title : 'Campaign')}</strong></div>
        <div class="muted small">${new Date(d.date).toLocaleString()}</div>
        <div>${formatCurrency(d.amount)} — ${escapeHtml(d.mode)}</div>
      `;
      list.appendChild(card);
    });
    el.appendChild(list);
  }


  function renderProgress() {
    const el = $('progressList');
    const none = $('noProgress');
    if(!el) return;
    const campaigns = getCampaigns();
    el.innerHTML = '';
    if (!campaigns.length) {
      none.classList.remove('hidden'); return;
    }
    none.classList.add('hidden');
    campaigns.forEach(c => {
      const card = document.createElement('div');
      card.className = 'campaign-card';
      const pct = Math.min(100, Math.round((Number(c.raised || 0) / Number(c.goal || 1)) * 100));
      card.innerHTML = `
        <div class="campaign-image"><img src="${c.image || 'https://via.placeholder.com/400x220?text=No+Image'}" alt="${escapeHtml(c.title)}" /></div>
        <div class="campaign-body">
          <h3>${escapeHtml(c.title)}</h3>
          <p class="muted small">${escapeHtml(c.description || '')}</p>
          <div class="meta">
            <span>${formatCurrency(c.raised || 0)} raised</span>
            <span>of ${formatCurrency(c.goal || 0)}</span>
          </div>
          <div class="progress-bar-outer">
            <div class="progress-bar-inner" style="width:${pct}%"></div>
          </div>
        </div>
      `;
      el.appendChild(card);
    });
  }


  function escapeHtml(s) {
    if (!s) return '';
    return s.replace(/[&<>"']/g, function (m) {
      return ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[m];
    });
  }

  function init() {
    setupHeader();
   
    renderHome();
    setupCreateCampaign();
    setupSignup();
    setupLogin();
    renderMyDonations();
    renderProgress();

    const closeDonate = $('closeDonate');
    if (closeDonate) closeDonate.onclick = () => {
      const modal = $('donateModal');
      if (modal) modal.classList.add('hidden');
    };
  }

 
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
