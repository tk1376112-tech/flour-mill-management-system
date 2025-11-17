// Update calculation sheet when data is imported
let currentAccountsData = {
    revenueSource: '',
    revenueBills: 0,
    revenue: 0,
    expensesSource: '',
    expensesEntries: 0,
    expenses: 0
};

function updateCalculationSheet() {
    const sheet = document.getElementById('calculationSheet');
    if (!sheet) return;
    
    const revenue = currentAccountsData.revenue;
    const expenses = currentAccountsData.expenses;
    
    if (revenue > 0 || expenses > 0) {
        sheet.style.display = 'block';
        
        // Update revenue details
        document.getElementById('revenueSource').textContent = currentAccountsData.revenueSource || '-';
        document.getElementById('revenueBills').textContent = currentAccountsData.revenueBills || '-';
        document.getElementById('sheetRevenue').textContent = '₹' + revenue.toFixed(2);
        
        // Update expenses details
        document.getElementById('expensesSource').textContent = currentAccountsData.expensesSource || '-';
        document.getElementById('expensesEntries').textContent = currentAccountsData.expensesEntries || '-';
        document.getElementById('sheetExpenses').textContent = '₹' + expenses.toFixed(2);
        
        // Update calculation
        document.getElementById('calcRevenue').textContent = '₹' + revenue.toFixed(2);
        document.getElementById('calcExpenses').textContent = '₹' + expenses.toFixed(2);
        
        const profitLoss = revenue - expenses;
        const margin = revenue > 0 ? ((profitLoss / revenue) * 100).toFixed(1) : 0;
        
        document.getElementById('calcProfitLoss').textContent = '₹' + profitLoss.toFixed(2);
        document.getElementById('calcProfitLoss').style.color = profitLoss >= 0 ? '#27ae60' : '#e74c3c';
        document.getElementById('calcMargin').textContent = margin + '%';
    } else {
        sheet.style.display = 'none';
    }
}

// Save accounts to storage
function saveAccountsToStorage() {
    if (currentAccountsData.revenue === 0 && currentAccountsData.expenses === 0) {
        alert('No data to save. Please import revenue and expenses first.');
        return;
    }
    
    const accounts = getStoredAccounts();
    const profitLoss = currentAccountsData.revenue - currentAccountsData.expenses;
    
    const accountData = {
        id: `account_${Date.now()}`,
        date: new Date().toISOString(),
        revenue: currentAccountsData.revenue,
        expenses: currentAccountsData.expenses,
        profitLoss: profitLoss,
        revenueSource: currentAccountsData.revenueSource,
        expensesSource: currentAccountsData.expensesSource,
        revenueBills: currentAccountsData.revenueBills,
        expensesEntries: currentAccountsData.expensesEntries
    };
    
    accounts.push(accountData);
    localStorage.setItem('storedAccounts', JSON.stringify(accounts));
    
    alert(`✓ Accounts data saved to storage!\n\nRevenue: ₹${currentAccountsData.revenue.toFixed(2)}\nExpenses: ₹${currentAccountsData.expenses.toFixed(2)}\nProfit/Loss: ₹${profitLoss.toFixed(2)}`);
}

// Get stored accounts
function getStoredAccounts() {
    const stored = localStorage.getItem('storedAccounts');
    return stored ? JSON.parse(stored) : [];
}

// Load stored accounts
function loadStoredAccounts() {
    const accounts = getStoredAccounts();
    const container = document.getElementById('storedAccountsList');
    const countElement = document.getElementById('totalStoredAccounts');
    
    if (!container) return;
    
    if (countElement) {
        countElement.textContent = accounts.length;
    }
    
    if (accounts.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: #999; background: #f8f9fa; border-radius: 8px;">No accounts data stored yet. Save from the Accounts section.</div>';
        return;
    }
    
    accounts.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    container.innerHTML = accounts.map(acc => {
        const profitColor = acc.profitLoss >= 0 ? '#27ae60' : '#e74c3c';
        const profitLabel = acc.profitLoss >= 0 ? 'Profit' : 'Loss';
        
        return `
            <div style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">
                    <div>
                        <div style="font-size: 16px; font-weight: 600; color: #2c3e50;">
                            ${new Date(acc.date).toLocaleDateString()} - ${new Date(acc.date).toLocaleTimeString()}
                        </div>
                        <div style="font-size: 14px; color: #7f8c8d; margin-top: 5px;">
                            ${acc.revenueSource} | ${acc.expensesSource}
                        </div>
                    </div>
                    <button onclick="deleteStoredAccount('${acc.id}')" style="background: #e74c3c; color: white; border: none; padding: 8px 16px; border-radius: 5px; cursor: pointer; font-size: 13px;">
                        🗑️ Delete
                    </button>
                </div>
                
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px;">
                    <div style="background: #f0f8ff; padding: 15px; border-radius: 8px;">
                        <div style="font-size: 12px; color: #667eea; margin-bottom: 5px;">Revenue</div>
                        <div style="font-size: 18px; font-weight: 700; color: #667eea;">₹${acc.revenue.toFixed(2)}</div>
                        <div style="font-size: 11px; color: #999; margin-top: 3px;">${acc.revenueBills} bills</div>
                    </div>
                    
                    <div style="background: #fff5f5; padding: 15px; border-radius: 8px;">
                        <div style="font-size: 12px; color: #f093fb; margin-bottom: 5px;">Expenses</div>
                        <div style="font-size: 18px; font-weight: 700; color: #f093fb;">₹${acc.expenses.toFixed(2)}</div>
                        <div style="font-size: 11px; color: #999; margin-top: 3px;">${acc.expensesEntries} entries</div>
                    </div>
                    
                    <div style="background: ${acc.profitLoss >= 0 ? '#f0fff4' : '#fff5f5'}; padding: 15px; border-radius: 8px;">
                        <div style="font-size: 12px; color: ${profitColor}; margin-bottom: 5px;">${profitLabel}</div>
                        <div style="font-size: 18px; font-weight: 700; color: ${profitColor};">₹${Math.abs(acc.profitLoss).toFixed(2)}</div>
                        <div style="font-size: 11px; color: #999; margin-top: 3px;">${acc.revenue > 0 ? ((acc.profitLoss / acc.revenue) * 100).toFixed(1) : 0}% margin</div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function deleteStoredAccount(accountId) {
    if (!confirm('Delete this accounts record?')) return;
    
    let accounts = getStoredAccounts();
    accounts = accounts.filter(a => a.id !== accountId);
    localStorage.setItem('storedAccounts', JSON.stringify(accounts));
    loadStoredAccounts();
    alert('Account record deleted');
}

// Update storage tab switching
const originalSwitchStorageTab = window.switchStorageTab;
window.switchStorageTab = function(tab) {
    currentStorageTab = tab;
    
    document.getElementById('salesPDFTab').style.background = tab === 'sales' ? '#3498db' : '#95a5a6';
    document.getElementById('expensesPDFTab').style.background = tab === 'expenses' ? '#e67e22' : '#95a5a6';
    document.getElementById('accountsPDFTab').style.background = tab === 'accounts' ? '#27ae60' : '#95a5a6';
    
    document.getElementById('salesPDFSection').style.display = tab === 'sales' ? 'block' : 'none';
    document.getElementById('expensesPDFSection').style.display = tab === 'expenses' ? 'block' : 'none';
    document.getElementById('accountsPDFSection').style.display = tab === 'accounts' ? 'block' : 'none';
    
    if (tab === 'sales') {
        loadStoredPDFs();
    } else if (tab === 'expenses') {
        loadStoredExpensePDFs();
    } else if (tab === 'accounts') {
        loadStoredAccounts();
    }
};

// Update selectRevenuePDF to update calculation sheet
const originalSelectRevenuePDF = window.selectRevenuePDF;
window.selectRevenuePDF = function(pdfId) {
    originalSelectRevenuePDF(pdfId);
    
    const salesPDFs = getStoredPDFs();
    const pdf = salesPDFs.find(p => p.id === pdfId);
    
    if (pdf) {
        currentAccountsData.revenue = pdf.totalSales;
        currentAccountsData.revenueSource = pdf.title;
        currentAccountsData.revenueBills = pdf.totalBills;
        updateCalculationSheet();
    }
};

// Update selectExpensePDF to update calculation sheet
const originalSelectExpensePDF = window.selectExpensePDF;
window.selectExpensePDF = function(pdfId) {
    originalSelectExpensePDF(pdfId);
    
    const expensePDFs = getStoredExpensePDFs();
    const pdf = expensePDFs.find(p => p.id === pdfId);
    
    if (pdf) {
        currentAccountsData.expenses = pdf.totalExpenses;
        currentAccountsData.expensesSource = pdf.title;
        currentAccountsData.expensesEntries = pdf.totalEntries;
        updateCalculationSheet();
    }
};

// Update clearAccountsData to clear calculation sheet
const originalClearAccountsData = window.clearAccountsData;
window.clearAccountsData = function() {
    originalClearAccountsData();
    
    currentAccountsData = {
        revenueSource: '',
        revenueBills: 0,
        revenue: 0,
        expensesSource: '',
        expensesEntries: 0,
        expenses: 0
    };
    
    const sheet = document.getElementById('calculationSheet');
    if (sheet) sheet.style.display = 'none';
};
