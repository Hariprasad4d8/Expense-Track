const STORAGE_KEY = 'expenseTracker:data';
const CURRENT_VERSION = 1;

const DEFAULT_DATA = {
  version: CURRENT_VERSION,
  settings: {
    currencySymbol: '₹',
    budget: 0,
    auth: null
  },
  transactions: []
};

// Migration logic for future updates
const migrateData = (data) => {
  if (!data || typeof data !== 'object') return DEFAULT_DATA;
  let migrated = { ...data };

  // Example migration for future:
  // if (migrated.version === 1) {
  //   // transform data
  //   migrated.version = 2;
  // }

  // Ensure current version is set
  migrated.version = CURRENT_VERSION;
  
  if (!migrated.settings) migrated.settings = DEFAULT_DATA.settings;
  if (!migrated.transactions) migrated.transactions = [];

  return migrated;
};

const getStorageData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const data = JSON.parse(raw);
    return migrateData(data);
  } catch (err) {
    console.error('Failed to parse storage data', err);
    return DEFAULT_DATA;
  }
};

const saveStorageData = (data) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save to localStorage', err);
  }
};

const getTransactions = () => {
  return getStorageData().transactions;
};

const getSettings = () => {
  return getStorageData().settings;
};

const saveSettings = (settings) => {
  const data = getStorageData();
  data.settings = { ...data.settings, ...settings };
  saveStorageData(data);
};

const addTransaction = (txn) => {
  const data = getStorageData();
  data.transactions.push(txn);
  saveStorageData(data);
};

const updateTransaction = (updatedTxn) => {
  const data = getStorageData();
  data.transactions = data.transactions.map(t => t.id === updatedTxn.id ? updatedTxn : t);
  saveStorageData(data);
};

const deleteTransaction = (id) => {
  const data = getStorageData();
  data.transactions = data.transactions.filter(t => t.id !== id);
  saveStorageData(data);
};

const resetData = () => {
  saveStorageData(DEFAULT_DATA);
};
