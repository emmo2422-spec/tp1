// Application State
let expenses = JSON.parse(localStorage.getItem('minibudget_expenses')) || [];
let budgetLimit = parseFloat(localStorage.getItem('minibudget_limit')) || 1000;

// DOM Elements
const expenseForm = document.getElementById('expense-form');
const descInput = document.getElementById('expense-desc');
const categoryInput = document.getElementById('expense-category');
const amountInput = document.getElementById('expense-amount');

const budgetInput = document.getElementById('budget-limit-input');
const saveBudgetBtn = document.getElementById('save-budget-btn');

const displayBudget = document.getElementById('display-budget');
const displayTotal = document.getElementById('display-total');
const displayBalance = document.getElementById('display-balance');

const budgetProgress = document.getElementById('budget-progress');
const budgetPercentage = document.getElementById('budget-percentage');
const budgetCard = document.getElementById('budget-card');

const expenseList = document.getElementById('expense-list');
const clearAllBtn = document.getElementById('clear-all-btn');
const categoryBreakdown = document.getElementById('category-breakdown');
const toastContainer = document.getElementById('toast-container');

// Category Metadata
const categoryMeta = {
    'alimentation': { icon: 'fa-burger', color: 'var(--cat-alimentation)', label: 'Alimentation' },
    'transport': { icon: 'fa-car', color: 'var(--cat-transport)', label: 'Transport' },
    'logement': { icon: 'fa-house', color: 'var(--cat-logement)', label: 'Logement' },
    'loisirs': { icon: 'fa-gamepad', color: 'var(--cat-loisirs)', label: 'Loisirs' },
    'sante': { icon: 'fa-pills', color: 'var(--cat-sante)', label: 'Santé' },
    'autre': { icon: 'fa-box', color: 'var(--cat-autre)', label: 'Autre' }
};

// Initialize App
function init() {
    budgetInput.value = budgetLimit;
    updateUI();
}

// Event Listeners
expenseForm.addEventListener('submit', addExpense);
saveBudgetBtn.addEventListener('click', saveBudget);
clearAllBtn.addEventListener('click', clearAllExpenses);

// Add New Expense
function addExpense(e) {
    e.preventDefault();
    
    const desc = descInput.value.trim();
    const category = categoryInput.value;
    const amount = parseFloat(amountInput.value);
    
    if (desc === '' || category === '' || isNaN(amount) || amount <= 0) {
        showToast("Veuillez remplir tous les champs correctement.", "fa-circle-exclamation");
        return;
    }
    
    const newExpense = {
        id: generateID(),
        desc,
        category,
        amount,
        date: new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
    };
    
    expenses.push(newExpense);
    saveData();
    updateUI();
    
    // Reset form
    descInput.value = '';
    categoryInput.value = '';
    amountInput.value = '';
    descInput.focus();
}

// Delete Expense
function deleteExpense(id) {
    expenses = expenses.filter(expense => expense.id !== id);
    saveData();
    updateUI();
}

// Clear All
function clearAllExpenses() {
    if (expenses.length > 0 && confirm("Êtes-vous sûr de vouloir supprimer toutes les dépenses ?")) {
        expenses = [];
        saveData();
        updateUI();
    }
}

// Save Budget
function saveBudget() {
    const newBudget = parseFloat(budgetInput.value);
    if (!isNaN(newBudget) && newBudget >= 0) {
        budgetLimit = newBudget;
        localStorage.setItem('minibudget_limit', budgetLimit);
        updateUI();
        
        // Show success effect on button
        const originalHtml = saveBudgetBtn.innerHTML;
        saveBudgetBtn.innerHTML = '<i class="fa-solid fa-check-double"></i>';
        saveBudgetBtn.style.background = 'var(--success-color)';
        setTimeout(() => {
            saveBudgetBtn.innerHTML = originalHtml;
            saveBudgetBtn.style.background = '';
        }, 1500);
    }
}

// Update UI
function updateUI() {
    const totalExpenses = expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const balance = budgetLimit - totalExpenses;
    const percentage = budgetLimit > 0 ? (totalExpenses / budgetLimit) * 100 : 0;
    
    // Update Dashboard Cards
    displayBudget.innerText = formatMoney(budgetLimit);
    displayTotal.innerText = formatMoney(totalExpenses);
    displayBalance.innerText = formatMoney(balance);
    
    // Update Progress Bar
    let safePercentage = Math.min(percentage, 100);
    budgetProgress.style.width = `${safePercentage}%`;
    budgetPercentage.innerText = `${percentage.toFixed(1)}%`;
    
    // Handle Budget Exceeded Logic
    if (totalExpenses > budgetLimit) {
        budgetCard.classList.add('budget-exceeded');
        budgetProgress.classList.add('danger');
        budgetPercentage.style.color = 'var(--danger-color)';
        displayBalance.style.color = 'var(--danger-color)';
        if(expenses.length > 0) {
            showToast(`Alerte: Budget dépassé de ${formatMoney(Math.abs(balance))}!`, "fa-triangle-exclamation");
        }
    } else {
        budgetCard.classList.remove('budget-exceeded');
        budgetProgress.classList.remove('danger');
        budgetPercentage.style.color = 'var(--primary-color)';
        displayBalance.style.color = ''; // Reset
    }
    
    renderList();
    renderBreakdown(totalExpenses);
}

// Render Expense List
function renderList() {
    expenseList.innerHTML = '';
    
    if (expenses.length === 0) {
        expenseList.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-folder-open empty-icon"></i>
                <p>Aucune dépense enregistrée. Ajoutez-en une pour commencer !</p>
            </div>
        `;
        return;
    }
    
    // Sort by newest first
    const sortedExpenses = [...expenses].reverse();
    
    sortedExpenses.forEach(expense => {
        const meta = categoryMeta[expense.category] || categoryMeta['autre'];
        const li = document.createElement('li');
        li.className = 'expense-item';
        
        li.innerHTML = `
            <div class="expense-info">
                <div class="expense-icon" style="background-color: ${meta.color}">
                    <i class="fa-solid ${meta.icon}"></i>
                </div>
                <div class="expense-details">
                    <h4>${expense.desc}</h4>
                    <span>${meta.label} • ${expense.date}</span>
                </div>
            </div>
            <div class="expense-actions">
                <div class="expense-amount-display">${formatMoney(expense.amount)}</div>
                <button class="delete-btn" onclick="deleteExpense('${expense.id}')" title="Supprimer">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        `;
        
        expenseList.appendChild(li);
    });
}

// Render Category Breakdown
function renderBreakdown(totalExpenses) {
    categoryBreakdown.innerHTML = '';
    
    if (expenses.length === 0) {
        categoryBreakdown.innerHTML = '<p style="color: var(--text-muted); text-align: center; font-size: 0.9rem;">Pas de données pour le graphique</p>';
        return;
    }
    
    const catTotals = {};
    expenses.forEach(e => {
        catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
    });
    
    // Sort categories by amount
    const sortedCats = Object.keys(catTotals).sort((a, b) => catTotals[b] - catTotals[a]);
    
    sortedCats.forEach(cat => {
        const amount = catTotals[cat];
        const percentage = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
        const meta = categoryMeta[cat] || categoryMeta['autre'];
        
        const div = document.createElement('div');
        div.className = 'cat-item';
        div.innerHTML = `
            <div class="cat-header">
                <span class="cat-name"><i class="fa-solid ${meta.icon}" style="color: ${meta.color}; width: 20px;"></i> ${meta.label}</span>
                <span class="cat-amount">${formatMoney(amount)} (${percentage.toFixed(0)}%)</span>
            </div>
            <div class="cat-bar-bg">
                <div class="cat-bar-fill" style="width: ${percentage}%; background-color: ${meta.color};"></div>
            </div>
        `;
        categoryBreakdown.appendChild(div);
    });
}

// Utilities
function generateID() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

function formatMoney(amount) {
    return amount.toFixed(2) + ' DT';
}

function saveData() {
    localStorage.setItem('minibudget_expenses', JSON.stringify(expenses));
}

// Custom Toast Notification System
let activeToast = null;
function showToast(message, icon = "fa-bell") {
    // Remove existing toast if present
    if (activeToast) {
        activeToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <p>${message}</p>
    `;
    
    toastContainer.appendChild(toast);
    activeToast = toast;
    
    // Trigger animation
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Hide after 3.5 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if(toast.parentNode) {
                toast.remove();
                if(activeToast === toast) activeToast = null;
            }
        }, 300);
    }, 3500);
}

// Run init on load
init();
