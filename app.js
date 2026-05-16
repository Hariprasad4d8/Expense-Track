// --- State ---
let transactions = [];
let settings = {};
let isLoginMode = true; // true = Login, false = Create Account
let filterState = {
  text: '',
  type: 'all',
  category: 'all',
  month: ''
};

let undoTimeout = null;
let lastDeletedTxn = null;

// --- DOM Elements ---
const DOM = {
  // Login
  loginScreen: document.getElementById('loginScreen'),
  appContainer: document.getElementById('appContainer'),
  loginForm: document.getElementById('loginForm'),
  loginUsername: document.getElementById('loginUsername'),
  loginPassword: document.getElementById('loginPassword'),
  loginMessage: document.getElementById('loginMessage'),
  btnToggleAuthMode: document.getElementById('btnToggleAuthMode'),
  btnLogin: document.getElementById('btnLogin'),
  // Summaries
  summaryIncome: document.getElementById('summaryIncome'),
  summaryExpense: document.getElementById('summaryExpense'),
  summaryNet: document.getElementById('summaryNet'),
  // Budget
  budgetFill: document.getElementById('budgetFill'),
  budgetSpent: document.getElementById('budgetSpent'),
  budgetTotal: document.getElementById('budgetTotal'),
  // Chart
  trendChart: document.getElementById('trendChart'),
  // Transactions
  transactionsList: document.getElementById('transactionsList'),
  emptyState: document.getElementById('emptyState'),
  filterType: document.getElementById('filterType'),
  filterCategory: document.getElementById('filterCategory'),
  filterMonth: document.getElementById('filterMonth'),
  searchInput: document.getElementById('searchInput'),
  btnResetFilters: document.getElementById('btnResetFilters'),
  // Modals
  transactionModal: document.getElementById('transactionModal'),
  settingsModal: document.getElementById('settingsModal'),
  dataToolsModal: document.getElementById('dataToolsModal'),
  // Forms
  transactionForm: document.getElementById('transactionForm'),
  settingsForm: document.getElementById('settingsForm'),
  // Inputs
  txnId: document.getElementById('txnId'),
  txnAmount: document.getElementById('txnAmount'),
  txnCategory: document.getElementById('txnCategory'),
  txnDate: document.getElementById('txnDate'),
  txnNote: document.getElementById('txnNote'),
  settingCurrency: document.getElementById('settingCurrency'),
  settingBudget: document.getElementById('settingBudget'),
  importFile: document.getElementById('importFile'),
  importCSVFile: document.getElementById('importCSVFile'),
  // Snackbars
  snackbarContainer: document.getElementById('snackbarContainer'),
};

// --- Initialization ---
const init = () => {
  transactions = getTransactions();
  settings = getSettings();
  setupEventListeners();

  if (!settings.auth) {
    isLoginMode = false;
  } else {
    isLoginMode = true;
  }
  
  updateAuthUI();
  
  DOM.loginScreen.classList.remove('hidden');
  DOM.appContainer.classList.add('hidden');
};

const updateAuthUI = () => {
  if (isLoginMode) {
    DOM.loginMessage.textContent = 'Welcome Back';
    DOM.btnLogin.textContent = 'Login';
    DOM.btnToggleAuthMode.textContent = 'New user? Create an account';
  } else {
    DOM.loginMessage.textContent = 'Create an Account';
    DOM.btnLogin.textContent = 'Register';
    DOM.btnToggleAuthMode.textContent = 'Already have an account? Login';
  }
  DOM.loginMessage.classList.remove('text-error');
  DOM.loginMessage.classList.add('text-secondary');
};

const unlockApp = () => {
  DOM.loginScreen.style.opacity = '0';
  setTimeout(() => {
    DOM.loginScreen.classList.add('hidden');
    DOM.appContainer.classList.remove('hidden');
    DOM.loginUsername.value = '';
    DOM.loginPassword.value = '';
  }, 250);

  const now = new Date();
  filterState.month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  DOM.filterMonth.value = filterState.month;
  updateUI();
};

// --- Event Listeners ---
const setupEventListeners = () => {
  // Login
  DOM.loginForm.addEventListener('submit', handleLogin);
  DOM.btnToggleAuthMode.addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    updateAuthUI();
  });
  // Modals
  document.getElementById('btnAddTransaction').addEventListener('click', () => openTxnModal());
  document.getElementById('btnEmptyAdd').addEventListener('click', () => openTxnModal());
  document.getElementById('btnSettings').addEventListener('click', openSettingsModal);
  document.getElementById('btnDataTools').addEventListener('click', openDataToolsModal);
  
  document.querySelectorAll('.modal-cancel').forEach(btn => {
    btn.addEventListener('click', (e) => {
      closeModal(e.target.closest('.modal'));
    });
  });

  // Close modals on backdrop click or escape
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) {
        closeModal(modal);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    const openModal = document.querySelector('.modal:not(.hidden)');
    if (!openModal) return;

    if (e.key === 'Escape') {
      closeModal(openModal);
    }

    if (e.key === 'Tab') {
      const focusableElements = openModal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) { // Shift + Tab
        if (document.activeElement === firstElement) {
          lastElement.focus();
          e.preventDefault();
        }
      } else { // Tab
        if (document.activeElement === lastElement) {
          firstElement.focus();
          e.preventDefault();
        }
      }
    }
  });

  // Forms
  DOM.transactionForm.addEventListener('submit', handleTxnSubmit);
  DOM.settingsForm.addEventListener('submit', handleSettingsSubmit);

  // Filters
  DOM.searchInput.addEventListener('input', (e) => { filterState.text = e.target.value.toLowerCase(); updateUI(); });
  DOM.filterType.addEventListener('change', (e) => { filterState.type = e.target.value; updateUI(); });
  DOM.filterCategory.addEventListener('change', (e) => { filterState.category = e.target.value; updateUI(); });
  DOM.filterMonth.addEventListener('change', (e) => { filterState.month = e.target.value; updateUI(); });
  DOM.btnResetFilters.addEventListener('click', handleResetFilters);

  // Data Tools
  document.getElementById('btnExportCSV').addEventListener('click', exportCSV);
  document.getElementById('btnExportJSON').addEventListener('click', exportJSON);
  document.getElementById('btnResetData').addEventListener('click', handleResetData);
  DOM.importFile.addEventListener('change', handleImportJSON);
  DOM.importCSVFile.addEventListener('change', handleImportCSV);

  // Transaction Actions (Edit/Delete/Duplicate using event delegation)
  DOM.transactionsList.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    
    const txnId = btn.dataset.id;
    if (btn.classList.contains('btn-edit')) {
      const txn = transactions.find(t => t.id === txnId);
      if (txn) openTxnModal(txn);
    } else if (btn.classList.contains('btn-duplicate')) {
      const txn = transactions.find(t => t.id === txnId);
      if (txn) handleDuplicateTxn(txn);
    } else if (btn.classList.contains('btn-delete')) {
      handleDeleteTxn(txnId);
    }
  });
};

// --- Modals Logic ---
const openModal = (modalElement) => {
  modalElement.classList.remove('hidden');
  const firstInput = modalElement.querySelector('input, button');
  if (firstInput) firstInput.focus();
};

const closeModal = (modalElement) => {
  modalElement.classList.add('hidden');
  if (modalElement.id === 'transactionModal') {
    DOM.transactionForm.reset();
    DOM.txnId.value = '';
  }
};

const openTxnModal = (txn = null) => {
  if (txn) {
    document.getElementById('modalTitle').textContent = 'Edit Transaction';
    DOM.txnId.value = txn.id;
    document.querySelector(`input[name="txnType"][value="${txn.type}"]`).checked = true;
    DOM.txnAmount.value = txn.amount;
    DOM.txnCategory.value = txn.category;
    DOM.txnDate.value = txn.date;
    DOM.txnNote.value = txn.note || '';
  } else {
    document.getElementById('modalTitle').textContent = 'Add Transaction';
    DOM.txnId.value = '';
    DOM.transactionForm.reset();
    DOM.txnDate.value = new Date().toISOString().split('T')[0];
  }
  openModal(DOM.transactionModal);
};

const openSettingsModal = () => {
  DOM.settingCurrency.value = settings.currencySymbol;
  DOM.settingBudget.value = settings.budget || 0;
  openModal(DOM.settingsModal);
};

const openDataToolsModal = () => {
  openModal(DOM.dataToolsModal);
};

// --- Form Handlers ---
const handleLogin = (e) => {
  e.preventDefault();
  const username = DOM.loginUsername.value.trim();
  const password = DOM.loginPassword.value;
  
  if (!username || !password) return alert('Username and password are required');
  
  if (!isLoginMode) {
    // Register
    saveSettings({ auth: { username, password } });
    settings = getSettings();
    unlockApp();
  } else {
    // Login
    if (settings.auth && settings.auth.username === username && settings.auth.password === password) {
      unlockApp();
    } else {
      DOM.loginPassword.value = '';
      DOM.loginMessage.textContent = 'Invalid username or password.';
      DOM.loginMessage.classList.add('text-error');
      DOM.loginMessage.classList.remove('text-secondary');
    }
  }
};

const handleTxnSubmit = (e) => {
  e.preventDefault();
  const type = document.querySelector('input[name="txnType"]:checked').value;
  const amount = parseFloat(DOM.txnAmount.value);
  const category = DOM.txnCategory.value.trim();
  const date = DOM.txnDate.value;
  const note = DOM.txnNote.value.trim();
  const id = DOM.txnId.value;

  if (!amount || amount <= 0) return alert('Amount must be positive');
  if (!category) return alert('Category is required');

  const txn = {
    id: id || generateId(),
    type,
    amount,
    category,
    date,
    note,
    createdAt: id ? transactions.find(t => t.id === id).createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (id) {
    updateTransaction(txn);
  } else {
    addTransaction(txn);
  }

  transactions = getTransactions();
  updateUI();
  closeModal(DOM.transactionModal);
};

const handleSettingsSubmit = (e) => {
  e.preventDefault();
  const currencySymbol = DOM.settingCurrency.value.trim() || '₹';
  const budget = parseFloat(DOM.settingBudget.value) || 0;
  
  saveSettings({ currencySymbol, budget });
  settings = getSettings();
  updateUI();
  closeModal(DOM.settingsModal);
};

const handleResetFilters = () => {
  const now = new Date();
  filterState = {
    text: '',
    type: 'all',
    category: 'all',
    month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  };
  DOM.searchInput.value = '';
  DOM.filterType.value = 'all';
  DOM.filterCategory.value = 'all';
  DOM.filterMonth.value = filterState.month;
  updateUI();
};

const handleDuplicateTxn = (txn) => {
  document.getElementById('modalTitle').textContent = 'Duplicate Transaction';
  DOM.txnId.value = ''; // new ID on save
  document.querySelector(`input[name="txnType"][value="${txn.type}"]`).checked = true;
  DOM.txnAmount.value = txn.amount;
  DOM.txnCategory.value = txn.category;
  DOM.txnDate.value = new Date().toISOString().split('T')[0]; // Set to today
  DOM.txnNote.value = txn.note ? txn.note + ' (Copy)' : '';
  openModal(DOM.transactionModal);
};

// --- Delete & Undo ---
const handleDeleteTxn = (id) => {
  const txn = transactions.find(t => t.id === id);
  if (!txn) return;
  
  lastDeletedTxn = { ...txn };
  deleteTransaction(id);
  transactions = getTransactions();
  updateUI();
  
  showSnackbar(`Deleted ${txn.category} transaction`, 'Undo', () => {
    addTransaction(lastDeletedTxn);
    transactions = getTransactions();
    lastDeletedTxn = null;
    updateUI();
  });
};

const showSnackbar = (message, actionText = null, onAction = null) => {
  const sb = document.createElement('div');
  sb.className = 'snackbar';
  
  const textSpan = document.createElement('span');
  textSpan.textContent = message;
  sb.appendChild(textSpan);
  
  if (actionText && onAction) {
    const actionBtn = document.createElement('button');
    actionBtn.textContent = actionText;
    actionBtn.onclick = () => {
      onAction();
      sb.remove();
    };
    sb.appendChild(actionBtn);
  }

  DOM.snackbarContainer.appendChild(sb);
  
  setTimeout(() => {
    sb.style.opacity = '0';
    setTimeout(() => sb.remove(), 250);
  }, 5000);
};

// --- Core UI Updates ---
const updateUI = () => {
  populateCategoryFilter();
  
  const filtered = filterTransactions();
  renderTransactions(filtered);
  
  const thisMonthTxns = transactions.filter(t => t.date.startsWith(filterState.month));
  renderDashboard(thisMonthTxns);
};

const filterTransactions = () => {
  return transactions.filter(t => {
    if (filterState.type !== 'all' && t.type !== filterState.type) return false;
    if (filterState.category !== 'all' && t.category !== filterState.category) return false;
    if (filterState.month && !t.date.startsWith(filterState.month)) return false;
    if (filterState.text && (!t.note || !t.note.toLowerCase().includes(filterState.text))) return false;
    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date)); // Sort desc by date
};

const populateCategoryFilter = () => {
  const categories = [...new Set(transactions.map(t => t.category))].sort();
  
  const currentVal = DOM.filterCategory.value;
  DOM.filterCategory.innerHTML = `<option value="all">All Categories</option>` +
    categories.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
  
  if (categories.includes(currentVal)) {
    DOM.filterCategory.value = currentVal;
  }
};

const renderTransactions = (txns) => {
  DOM.transactionsList.innerHTML = '';
  
  if (txns.length === 0) {
    DOM.emptyState.classList.remove('hidden');
    return;
  }
  
  DOM.emptyState.classList.add('hidden');
  
  const grouped = groupBy(txns, t => t.date);
  
  Object.keys(grouped).sort((a,b) => new Date(b) - new Date(a)).forEach(date => {
    const groupTxns = grouped[date];
    const dateStr = formatDate(date);
    
    // Subtotal for the day
    let dailyNet = groupTxns.reduce((sum, t) => t.type === 'income' ? sum + t.amount : sum - t.amount, 0);
    const netClass = dailyNet >= 0 ? 'text-success' : 'text-error';
    
    const groupHTML = `
      <div class="date-group">
        <div class="date-group-header">
          <span>${dateStr}</span>
          <span class="${netClass}">${formatCurrency(dailyNet, settings.currencySymbol)}</span>
        </div>
        ${groupTxns.map((t, index) => `
          <div class="txn-item animate-in" style="animation-delay: ${index * 0.05}s">
            <div class="txn-left">
              <span class="txn-category">${escapeHTML(t.category)}</span>
              ${t.note ? `<span class="txn-note">${escapeHTML(t.note)}</span>` : ''}
            </div>
            <div class="txn-right">
              <span class="txn-amount ${t.type === 'income' ? 'text-success' : 'text-error'}">
                ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, settings.currencySymbol)}
              </span>
              <div class="txn-actions">
                <button class="btn btn-ghost btn-duplicate" data-id="${t.id}" aria-label="Duplicate">📋</button>
                <button class="btn btn-ghost btn-edit" data-id="${t.id}" aria-label="Edit">✏️</button>
                <button class="btn btn-ghost btn-delete" data-id="${t.id}" aria-label="Delete">🗑️</button>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    DOM.transactionsList.insertAdjacentHTML('beforeend', groupHTML);
  });
};

const renderDashboard = (txns) => {
  let income = 0;
  let expense = 0;

  txns.forEach(t => {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  });

  const net = income - expense;

  DOM.summaryIncome.textContent = formatCurrency(income, settings.currencySymbol);
  DOM.summaryExpense.textContent = formatCurrency(expense, settings.currencySymbol);
  DOM.summaryNet.textContent = formatCurrency(net, settings.currencySymbol);
  DOM.summaryNet.className = `summary-value ${net >= 0 ? 'text-success' : 'text-error'}`;

  // Budget
  if (settings.budget > 0) {
    const pct = Math.min(100, (expense / settings.budget) * 100);
    DOM.budgetFill.style.width = `${pct}%`;
    
    DOM.budgetFill.className = 'budget-fill';
    if (pct >= 100) DOM.budgetFill.classList.add('danger');
    else if (pct >= 80) DOM.budgetFill.classList.add('warning');

    DOM.budgetSpent.textContent = `${formatCurrency(expense, settings.currencySymbol)} spent`;
    DOM.budgetTotal.textContent = `of ${formatCurrency(settings.budget, settings.currencySymbol)}`;
  } else {
    DOM.budgetFill.style.width = '0%';
    DOM.budgetSpent.textContent = 'No budget set';
    DOM.budgetTotal.textContent = '';
  }

  drawChart(txns, filterState.month);
  renderCategoryBreakdown(txns);
};

const renderCategoryBreakdown = (txns) => {
  const expenses = txns.filter(t => t.type === 'expense');
  const catTotals = {};
  expenses.forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });

  const sortedCats = Object.entries(catTotals).sort((a,b) => b[1] - a[1]);
  let topCats = sortedCats.slice(0, 3);
  let otherSum = sortedCats.slice(3).reduce((sum, [_, amt]) => sum + amt, 0);

  if (otherSum > 0) {
    topCats.push(['Other', otherSum]);
  }

  const listEl = document.getElementById('categoryBreakdownList');
  if (!listEl) return;

  if (topCats.length === 0) {
    listEl.innerHTML = '<p class="text-secondary text-sm">No expenses this month.</p>';
    return;
  }

  const maxAmt = Math.max(...topCats.map(c => c[1]));

  listEl.innerHTML = topCats.map(([cat, amt]) => `
    <div class="category-item-wrapper">
      <div class="category-item">
        <span>${escapeHTML(cat)}</span>
        <span class="text-error">${formatCurrency(amt, settings.currencySymbol)}</span>
      </div>
      <div class="budget-bar" style="height: 4px; margin-top: 4px;">
        <div class="budget-fill" style="width: ${(amt / maxAmt) * 100}%"></div>
      </div>
    </div>
  `).join('');
};

// --- Canvas Chart ---
const drawChart = (txns, monthStr) => {
  const canvas = DOM.trendChart;
  const ctx = canvas.getContext('2d');
  
  // Clear
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (!monthStr || txns.length === 0) {
    ctx.fillStyle = '#6E6E6E';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data to chart', canvas.width/2, canvas.height/2);
    return;
  }

  // Get daily expenses for the month
  const [year, month] = monthStr.split('-');
  const daysInMonth = new Date(year, month, 0).getDate();
  
  const dailySpend = Array(daysInMonth).fill(0);
  txns.filter(t => t.type === 'expense').forEach(t => {
    const day = parseInt(t.date.split('-')[2], 10) - 1;
    dailySpend[day] += t.amount;
  });

  // Calculate cumulative spend
  const cumulative = [];
  let sum = 0;
  for (let i = 0; i < daysInMonth; i++) {
    sum += dailySpend[i];
    cumulative.push(sum);
  }

  const maxVal = Math.max(...cumulative, settings.budget || 0, 1); // Avoid div by 0
  
  // Draw Area Chart
  const padding = 10;
  const chartW = canvas.width - padding * 2;
  const chartH = canvas.height - padding * 2;
  
  ctx.beginPath();
  ctx.moveTo(padding, canvas.height - padding);
  
  cumulative.forEach((val, i) => {
    const x = padding + (i / (daysInMonth - 1)) * chartW;
    const y = (canvas.height - padding) - (val / maxVal) * chartH;
    ctx.lineTo(x, y);
  });
  
  // Close area
  ctx.lineTo(canvas.width - padding, canvas.height - padding);
  ctx.closePath();
  
  // Gradient fill
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, 'rgba(239, 68, 68, 0.3)'); // error color with alpha
  gradient.addColorStop(1, 'rgba(239, 68, 68, 0.0)');
  ctx.fillStyle = gradient;
  ctx.fill();
  
  // Stroke line
  ctx.beginPath();
  cumulative.forEach((val, i) => {
    const x = padding + (i / (daysInMonth - 1)) * chartW;
    const y = (canvas.height - padding) - (val / maxVal) * chartH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#EF4444'; // error color
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw Budget Line if exists
  if (settings.budget > 0 && settings.budget <= maxVal * 1.5) { // don't draw if budget is way off chart
    const y = (canvas.height - padding) - (settings.budget / maxVal) * chartH;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(canvas.width - padding, y);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)'; // warning color
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
};

// --- Data Tools (Export/Import/Reset) ---
const exportCSV = () => {
  if (transactions.length === 0) return alert('No transactions to export.');
  const headers = ['ID', 'Date', 'Type', 'Category', 'Amount', 'Note', 'Payment Method'];
  const rows = transactions.map(t => [
    t.id, t.date, t.type, escapeHTML(t.category), t.amount, escapeHTML(t.note || ''), t.paymentMethod || ''
  ]);
  
  const csvContent = [headers, ...rows]
    .map(e => e.map(item => `"${String(item).replace(/"/g, '""')}"`).join(','))
    .join('\n');
    
  downloadFile('transactions.csv', 'text/csv', csvContent);
};

const exportJSON = () => {
  const data = getStorageData();
  downloadFile('vault_backup.json', 'application/json', JSON.stringify(data, null, 2));
};

const downloadFile = (filename, type, content) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const handleImportJSON = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const data = JSON.parse(event.target.result);
      if (!data.transactions || !Array.isArray(data.transactions)) {
        throw new Error('Invalid schema: Missing transactions array');
      }
      // Simple validation
      data.transactions.forEach(t => {
        if (!t.id || !t.type || !t.amount || !t.date || !t.category) {
          throw new Error('Invalid transaction schema found');
        }
      });
      
      saveStorageData(data);
      init(); // Reload all state
      closeModal(DOM.dataToolsModal);
      showSnackbar('Data imported successfully');
    } catch (err) {
      alert(`Import failed: ${err.message}`);
    }
  };
  reader.readAsText(file);
  e.target.value = ''; // reset input
};

const handleImportCSV = (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const text = event.target.result;
      const rows = text.split('\n').map(row => row.trim()).filter(row => row);
      if (rows.length < 2) throw new Error('CSV is empty or missing headers');

      const headers = rows[0].split(',').map(h => h.replace(/"/g, '').toLowerCase());
      
      let importedCount = 0;
      for (let i = 1; i < rows.length; i++) {
        // Basic CSV splitting (does not handle commas inside quotes well, but sufficient for simple data)
        const cols = rows[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
        if (!cols) continue;
        
        const rowData = cols.map(c => c.replace(/^"|"$/g, '').trim());
        
        const txn = {
          id: generateId(),
          type: 'expense',
          amount: 0,
          category: 'Imported',
          date: new Date().toISOString().split('T')[0],
          note: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        headers.forEach((header, index) => {
          if (rowData[index] === undefined) return;
          const val = rowData[index];
          
          if (header.includes('type')) txn.type = val.toLowerCase() === 'income' ? 'income' : 'expense';
          else if (header.includes('amount')) txn.amount = parseFloat(val) || 0;
          else if (header.includes('category')) txn.category = val;
          else if (header.includes('date')) txn.date = new Date(val).toISOString().split('T')[0];
          else if (header.includes('note')) txn.note = val;
        });

        if (txn.amount > 0) {
          addTransaction(txn);
          importedCount++;
        }
      }

      init(); // Reload
      closeModal(DOM.dataToolsModal);
      showSnackbar(`Imported ${importedCount} transactions from CSV`);
    } catch (err) {
      alert(`CSV Import failed: ${err.message}`);
    }
  };
  reader.readAsText(file);
  e.target.value = ''; // reset input
};

const handleResetData = () => {
  if (confirm('Are you sure you want to delete all data? This cannot be undone.')) {
    resetData();
    init();
    closeModal(DOM.dataToolsModal);
    showSnackbar('All data reset');
  }
};

// Start App
init();
