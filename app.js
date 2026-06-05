// Configuration and Constants
const STORAGE_KEY = 'khun_fah_tracker_data';

// Definition of categories with their Thai labels, FontAwesome icons, and colors
const CATEGORIES = {
  income: {
    salary: { name: 'เงินเดือน', icon: 'fa-wallet', color: '#3b82f6', bg: '#eff6ff' },
    investment: { name: 'การลงทุน', icon: 'fa-chart-line', color: '#10b981', bg: '#ecfdf5' },
    business: { name: 'ธุรกิจ/ค้าขาย', icon: 'fa-briefcase', color: '#f59e0b', bg: '#fffbeb' },
    other_income: { name: 'รายรับอื่นๆ', icon: 'fa-coins', color: '#84cc16', bg: '#f7fee7' }
  },
  expense: {
    food: { name: 'อาหารและเครื่องดื่ม', icon: 'fa-utensils', color: '#f43f5e', bg: '#fff1f2' },
    travel: { name: 'การเดินทาง/พาหนะ', icon: 'fa-car', color: '#06b6d4', bg: '#ecfeff' },
    shopping: { name: 'ช้อปปิ้ง', icon: 'fa-shopping-bag', color: '#ec4899', bg: '#fdf2f8' },
    bills: { name: 'บิล/ค่าสาธารณูปโภค', icon: 'fa-bolt', color: '#eab308', bg: '#fef9c3' },
    entertainment: { name: 'ความบันเทิง', icon: 'fa-gamepad', color: '#a855f7', bg: '#faf5ff' },
    other_expense: { name: 'รายจ่ายอื่นๆ', icon: 'fa-tags', color: '#64748b', bg: '#f1f5f9' }
  }
};

// Initial state
let transactions = [];
let expenseChartInstance = null;
let currentFormType = 'expense'; // Default to expense

// Sample Data to seed if LocalStorage is empty
const SAMPLE_TRANSACTIONS = [
  {
    id: 'sample-1',
    type: 'income',
    amount: 45000,
    category: 'salary',
    date: getOffsetDateString(0), // Today
    note: 'เงินเดือนประจำเดือนมิถุนายน'
  },
  {
    id: 'sample-2',
    type: 'expense',
    amount: 250,
    category: 'food',
    date: getOffsetDateString(-1), // Yesterday
    note: 'มื้อกลางวันร้านส้มตำปากซอย'
  },
  {
    id: 'sample-3',
    type: 'expense',
    amount: 120,
    category: 'travel',
    date: getOffsetDateString(-1), // Yesterday
    note: 'ค่าโดยสารรถไฟฟ้า BTS'
  },
  {
    id: 'sample-4',
    type: 'expense',
    amount: 2450,
    category: 'bills',
    date: getOffsetDateString(-2), // 2 days ago
    note: 'ค่าไฟฟ้าประจำบ้าน'
  },
  {
    id: 'sample-5',
    type: 'expense',
    amount: 1890,
    category: 'shopping',
    date: getOffsetDateString(-3), // 3 days ago
    note: 'เสื้อคลุมใส่ทำงานตัวใหม่'
  },
  {
    id: 'sample-6',
    type: 'income',
    amount: 2500,
    category: 'other_income',
    date: getOffsetDateString(-4), // 4 days ago
    note: 'ขายกระเป๋าเป้มือสอง'
  }
];

// Helper to get formatted date string (YYYY-MM-DD) relative to today
function getOffsetDateString(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
}

// Utility Functions
function formatMoney(amount) {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    minimumFractionDigits: 2
  }).format(amount);
}

function formatThaiDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const thaiMonths = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
  ];
  const day = date.getDate();
  const month = thaiMonths[date.getMonth()];
  const year = date.getFullYear() + 543; // Convert to Buddhist Era
  return `${day} ${month} ${year}`;
}

function getCategoryDetail(type, key) {
  return CATEGORIES[type]?.[key] || { name: 'ทั่วไป', icon: 'fa-question', color: '#94a3b8', bg: '#f1f5f9' };
}

// Load and Save Database
function loadDatabase() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    transactions = JSON.parse(stored);
  } else {
    // Seed sample data
    transactions = [...SAMPLE_TRANSACTIONS];
    saveDatabase();
    showToast('ยินดีต้อนรับ! โหลดข้อมูลตัวอย่างให้เรียบร้อยแล้ว', 'success');
  }
}

function saveDatabase() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// App Logic
function calculateSummaries() {
  let totalIncome = 0;
  let totalExpense = 0;

  transactions.forEach(t => {
    const amt = Number(t.amount) || 0;
    if (t.type === 'income') {
      totalIncome += amt;
    } else if (t.type === 'expense') {
      totalExpense += amt;
    }
  });

  const balance = totalIncome - totalExpense;

  // Update DOM
  document.getElementById('total-income').innerText = formatMoney(totalIncome);
  document.getElementById('total-expense').innerText = formatMoney(totalExpense);
  
  const balanceEl = document.getElementById('total-balance');
  balanceEl.innerText = formatMoney(balance);
  
  // Style balance card based on value
  const balanceCard = document.querySelector('.balance-card');
  if (balance < 0) {
    balanceCard.style.borderTop = '5px solid var(--expense)';
  } else {
    balanceCard.style.borderTop = '5px solid var(--balance)';
  }
}

// Render dynamic options in the category select element based on type
function updateFormCategories(type) {
  const categorySelect = document.getElementById('item-category');
  categorySelect.innerHTML = '';

  const options = CATEGORIES[type];
  for (const [key, details] of Object.entries(options)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.innerText = details.name;
    categorySelect.appendChild(opt);
  }
}

// Render Table List
function renderTable(filteredTransactions = transactions) {
  const tbody = document.getElementById('transaction-tbody');
  tbody.innerHTML = '';

  if (filteredTransactions.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5">
          <div class="empty-table-state">
            <i class="fas fa-receipt"></i>
            <p>ไม่พบรายการเดินบัญชี</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  // Sort by date descending, then ID descending
  const sorted = [...filteredTransactions].sort((a, b) => {
    return new Date(b.date) - new Date(a.date) || b.id.localeCompare(a.id);
  });

  sorted.forEach(t => {
    const catDetail = getCategoryDetail(t.type, t.category);
    const tr = document.createElement('tr');
    tr.className = 'animate-fade-in';

    tr.innerHTML = `
      <td class="date-cell">${formatThaiDate(t.date)}</td>
      <td>
        <span class="category-badge" style="background-color: ${catDetail.bg}; color: ${catDetail.color}">
          <div class="category-icon" style="background-color: ${catDetail.color}; color: white">
            <i class="fas ${catDetail.icon}"></i>
          </div>
          ${catDetail.name}
        </span>
      </td>
      <td>${escapeHtml(t.note || '-')}</td>
      <td class="amount-cell ${t.type === 'income' ? 'amount-income' : 'amount-expense'}">
        ${t.type === 'income' ? '+' : '-'} ${formatMoney(t.amount).replace('฿', '')}
      </td>
      <td class="action-cell">
        <button class="btn-delete" data-id="${t.id}" title="ลบรายการ">
          <i class="fas fa-trash-alt"></i>
        </button>
      </td>
    `;

    tbody.appendChild(tr);
  });

  // Attach delete handlers
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', function() {
      const id = this.getAttribute('data-id');
      deleteTransaction(id);
    });
  });
}

// Render / Update Chart.js Donut Chart
function updateChart() {
  const ctx = document.getElementById('expenseChart').getContext('2d');
  
  // Calculate expenses by category
  const expenseData = {};
  
  // Initialize all expense categories with 0 to ensure they are defined or we can dynamically build them
  // Let's dynamically construct to only show categories that have actual expenses (keeps chart clean)
  transactions.forEach(t => {
    if (t.type === 'expense') {
      expenseData[t.category] = (expenseData[t.category] || 0) + Number(t.amount);
    }
  });

  const categoriesKeys = Object.keys(expenseData);

  // If there are no expenses, show an empty state on the chart container
  const chartWrapper = document.getElementById('chart-container-wrapper');
  if (categoriesKeys.length === 0) {
    chartWrapper.innerHTML = `
      <div class="chart-empty-state">
        <i class="fas fa-chart-pie"></i>
        <p>ยังไม่มีข้อมูลรายจ่ายสำหรับวิเคราะห์</p>
      </div>
    `;
    if (expenseChartInstance) {
      expenseChartInstance.destroy();
      expenseChartInstance = null;
    }
    return;
  }

  // Restore chart canvas if it was replaced by empty state
  if (!document.getElementById('expenseChart')) {
    chartWrapper.innerHTML = `<canvas id="expenseChart"></canvas>`;
  }

  const labels = categoriesKeys.map(k => CATEGORIES.expense[k]?.name || 'อื่นๆ');
  const data = categoriesKeys.map(k => expenseData[k]);
  const colors = categoriesKeys.map(k => CATEGORIES.expense[k]?.color || '#64748b');

  if (expenseChartInstance) {
    // Update existing chart
    expenseChartInstance.data.labels = labels;
    expenseChartInstance.data.datasets[0].data = data;
    expenseChartInstance.data.datasets[0].backgroundColor = colors;
    expenseChartInstance.update();
  } else {
    // Create new chart
    const canvas = document.getElementById('expenseChart');
    expenseChartInstance = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: '#ffffff',
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              font: {
                family: 'Prompt',
                size: 11
              },
              boxWidth: 12,
              padding: 10
            }
          },
          tooltip: {
            titleFont: { family: 'Prompt', size: 12 },
            bodyFont: { family: 'Prompt', size: 12 },
            callbacks: {
              label: function(context) {
                let label = context.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed !== null) {
                  label += formatMoney(context.parsed);
                }
                return label;
              }
            }
          }
        },
        cutout: '65%'
      }
    });
  }
}

// Add Transaction
function addTransaction(e) {
  e.preventDefault();

  const amountInput = document.getElementById('item-amount');
  const categorySelect = document.getElementById('item-category');
  const dateInput = document.getElementById('item-date');
  const noteInput = document.getElementById('item-note');

  const amount = parseFloat(amountInput.value);
  const category = categorySelect.value;
  const date = dateInput.value;
  const note = noteInput.value.trim();

  // Validate inputs
  if (isNaN(amount) || amount <= 0) {
    showToast('กรุณากรอกจำนวนเงินให้ถูกต้อง (มากกว่า 0)', 'danger');
    return;
  }
  if (!category) {
    showToast('กรุณาเลือกหมวดหมู่', 'danger');
    return;
  }
  if (!date) {
    showToast('กรุณาเลือกวันที่', 'danger');
    return;
  }

  const newTx = {
    id: 'tx-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
    type: currentFormType,
    amount: amount,
    category: category,
    date: date,
    note: note
  };

  transactions.push(newTx);
  saveDatabase();
  
  // Update view
  calculateSummaries();
  applySearchAndFilter();
  updateChart();

  // Reset form (except date which can keep today's or chosen date for consecutive entry)
  amountInput.value = '';
  noteInput.value = '';
  
  showToast('บันทึกรายการเรียบร้อยแล้ว', 'success');
}

// Delete Transaction
function deleteTransaction(id) {
  const index = transactions.findIndex(t => t.id === id);
  if (index !== -1) {
    const tx = transactions[index];
    const catName = getCategoryDetail(tx.type, tx.category).name;
    transactions.splice(index, 1);
    saveDatabase();

    calculateSummaries();
    applySearchAndFilter();
    updateChart();

    showToast(`ลบรายการ "${catName} ${formatMoney(tx.amount)}" แล้ว`, 'success');
  }
}

// Clear All Data
function clearAllData() {
  if (confirm('คุณแน่ใจหรือไม่ว่าต้องการล้างข้อมูลประวัติทั้งหมด? การกระทำนี้ไม่สามารถย้อนกลับได้')) {
    transactions = [];
    saveDatabase();
    
    calculateSummaries();
    applySearchAndFilter();
    updateChart();
    
    showToast('ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว', 'success');
  }
}

// Apply Filters & Search
function applySearchAndFilter() {
  const searchQuery = document.getElementById('table-search').value.toLowerCase();
  const filterType = document.getElementById('table-filter').value; // 'all', 'income', 'expense'

  const filtered = transactions.filter(t => {
    const matchesSearch = (t.note || '').toLowerCase().includes(searchQuery) ||
                          getCategoryDetail(t.type, t.category).name.toLowerCase().includes(searchQuery);
    
    const matchesType = filterType === 'all' || t.type === filterType;

    return matchesSearch && matchesType;
  });

  renderTable(filtered);
}

// Export CSV Function
function exportToCSV() {
  if (transactions.length === 0) {
    showToast('ไม่มีข้อมูลสำหรับส่งออก', 'danger');
    return;
  }

  // Filter transactions based on current filter options or export everything
  // Standard expectation is to export current filtered list, or everything. Let's export current filtered list to be helpful!
  const searchQuery = document.getElementById('table-search').value.toLowerCase();
  const filterType = document.getElementById('table-filter').value;

  const filtered = transactions.filter(t => {
    const matchesSearch = (t.note || '').toLowerCase().includes(searchQuery) ||
                          getCategoryDetail(t.type, t.category).name.toLowerCase().includes(searchQuery);
    const matchesType = filterType === 'all' || t.type === filterType;
    return matchesSearch && matchesType;
  });

  if (filtered.length === 0) {
    showToast('ไม่มีข้อมูลที่ตรงกับตัวกรองเพื่อส่งออก', 'danger');
    return;
  }

  // Sort by date descending
  const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));

  // UTF-8 BOM to ensure Excel reads Thai font properly
  const BOM = '\uFEFF';
  const csvHeaders = ['วันที่', 'ประเภท', 'หมวดหมู่', 'จำนวนเงิน (บาท)', 'บันทึกย่อ'];
  
  const csvRows = sorted.map(t => {
    const date = t.date;
    const type = t.type === 'income' ? 'รายรับ' : 'รายจ่าย';
    const catName = getCategoryDetail(t.type, t.category).name;
    const amount = t.amount;
    const note = t.note ? `"${t.note.replace(/"/g, '""')}"` : '""'; // Escape quotes for CSV format

    return [date, type, catName, amount, note].join(',');
  });

  const csvContent = BOM + [csvHeaders.join(','), ...csvRows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `khun_fah_income_expense_${dateStr}.csv`;

  // Create download link
  if (navigator.msSaveBlob) { // IE 10+
    navigator.msSaveBlob(blob, fileName);
  } else {
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }

  showToast('ส่งออกไฟล์ CSV สำเร็จ', 'success');
}

// Toast notification handler
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const toastText = document.getElementById('toast-text');
  const toastIcon = document.getElementById('toast-icon');

  toastText.innerText = message;
  toast.className = `toast toast-${type} show`;

  if (type === 'success') {
    toastIcon.className = 'fas fa-check-circle';
  } else if (type === 'danger') {
    toastIcon.className = 'fas fa-exclamation-circle';
  }

  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Helper to escape HTML to prevent XSS
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  // Set default date to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('item-date').value = today;

  // Setup Form Toggle Type buttons
  const incomeToggle = document.getElementById('type-income-btn');
  const expenseToggle = document.getElementById('type-expense-btn');

  incomeToggle.addEventListener('click', () => {
    currentFormType = 'income';
    incomeToggle.classList.add('active');
    expenseToggle.classList.remove('active');
    updateFormCategories('income');
  });

  expenseToggle.addEventListener('click', () => {
    currentFormType = 'expense';
    expenseToggle.classList.add('active');
    incomeToggle.classList.remove('active');
    updateFormCategories('expense');
  });

  // Load state and display initial screen
  loadDatabase();
  updateFormCategories('expense'); // Init categories select as expense
  calculateSummaries();
  renderTable();
  updateChart();

  // Attach submit handler
  document.getElementById('tracker-form').addEventListener('submit', addTransaction);

  // Attach search and filter handlers
  document.getElementById('table-search').addEventListener('input', applySearchAndFilter);
  document.getElementById('table-filter').addEventListener('change', applySearchAndFilter);

  // Attach action button handlers
  document.getElementById('btn-export-csv').addEventListener('click', exportToCSV);
  document.getElementById('btn-clear-db').addEventListener('click', clearAllData);
  
  // Dynamic header date
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('current-date-display').innerText = new Date().toLocaleDateString('th-TH', options);
});
