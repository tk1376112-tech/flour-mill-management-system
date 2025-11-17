// Flour Mill Management System - Fixed Version

console.log('Script loading...');

// FIX OLD CREDIT DATA IMMEDIATELY
(function() {
    console.log('Checking for credit data issues...');
    let salesData = JSON.parse(localStorage.getItem('salesData')) || [];
    let fixed = 0;
    
    salesData.forEach(sale => {
        if (sale.paymentMethod === 'Credit' && sale.items && sale.items.length > 0) {
            // Calculate correct total from items
            const correctTotal = sale.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
            
            // Check if stored values are wrong
            if (sale.total !== correctTotal || sale.creditGiven !== correctTotal) {
                console.log(`Fixing ${sale.billNumber}: stored=${sale.total}, correct=${correctTotal}`);
                
                // Fix all total values
                sale.total = correctTotal;
                sale.creditGiven = correctTotal;
                
                // Recalculate remaining
                const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
                sale.creditRemaining = correctTotal - received;
                
                // Fix creditInfo if exists
                if (sale.creditInfo) {
                    sale.creditInfo.totalAmount = correctTotal;
                    sale.creditInfo.remainingAmount = correctTotal - received;
                }
                
                // Add ID if missing
                if (!sale.id) {
                    sale.id = Date.now() + Math.random();
                }
                
                // Update status
                if (received >= correctTotal) {
                    sale.creditPaymentStatus = 'Paid';
                    sale.creditSettled = true;
                    if (sale.creditInfo) sale.creditInfo.settled = true;
                } else if (received > 0) {
                    sale.creditPaymentStatus = 'Partially Paid';
                } else {
                    sale.creditPaymentStatus = 'Pending';
                }
                
                fixed++;
            }
        }
    });
    
    if (fixed > 0) {
        localStorage.setItem('salesData', JSON.stringify(salesData));
        console.log(`✓ Auto-fixed ${fixed} credit sales on page load`);
    }
})();

// Menu items data
// Load menu items from localStorage or use defaults
let menuItems = JSON.parse(localStorage.getItem('menuItems')) || [
    { id: 1, name: 'Chilli Powder', weight: '100g', price: 45, category: 'Spices' },
    { id: 2, name: 'Coriander Powder', weight: '100g', price: 35, category: 'Spices' },
    { id: 3, name: 'Turmeric Powder', weight: '100g', price: 40, category: 'Spices' },
    { id: 4, name: 'DOSA Flour', weight: '1kg', price: 90, category: 'Grinding' },
    { id: 7, name: 'GREEN RICE Flour', weight: '1kg', price: 85, category: 'Grinding' },
    { id: 8, name: 'Wheat Dry Grinding', weight: 'per kg', price: 10, category: 'Dry Grinding' },
    { id: 9, name: 'Rice Dry Grinding', weight: 'per kg', price: 10, category: 'Dry Grinding' },
    { id: 10, name: 'Dosa/Idli Batter', weight: 'per kg', price: 15, category: 'Wet Grinding' },
    { id: 11, name: 'Coconut Paste', weight: 'per kg', price: 20, category: 'Wet Grinding' },
    { id: 12, name: 'Masala Grinding', weight: 'per kg', price: 15, category: 'Dry Grinding' }
];

// Save menu items to localStorage
function saveMenuItems() {
    localStorage.setItem('menuItems', JSON.stringify(menuItems));
}

let billItems = [];
let currentGrindingResult = 0;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('Loading Flour Mill System...');
    
    try {
        loadMenuGrid();
        loadMenuTable();
        loadGrindFlourServices();
        loadGrindServices();
        
        // Add event listeners for dry grinding calculator
        const grainTypeSelect = document.getElementById('grainType');
        const totalWeightInput = document.getElementById('totalWeight');
        const bucketWeightInput = document.getElementById('bucketWeight');
        
        if (grainTypeSelect) {
            grainTypeSelect.addEventListener('change', calculateGrindingRealTime);
        }
        if (totalWeightInput) {
            totalWeightInput.addEventListener('input', calculateGrindingRealTime);
        }
        if (bucketWeightInput) {
            bucketWeightInput.addEventListener('input', calculateGrindingRealTime);
        }
        
        // Add event listeners for wet grinding calculator
        const wetGrainTypeSelect = document.getElementById('wetGrainType');
        const wetTotalWeightInput = document.getElementById('wetTotalWeight');
        const wetBucketWeightInput = document.getElementById('wetBucketWeight');
        
        if (wetGrainTypeSelect) {
            wetGrainTypeSelect.addEventListener('change', calculateWetGrindingRealTime);
        }
        if (wetTotalWeightInput) {
            wetTotalWeightInput.addEventListener('input', calculateWetGrindingRealTime);
        }
        if (wetBucketWeightInput) {
            wetBucketWeightInput.addEventListener('input', calculateWetGrindingRealTime);
        }
        
        // Add event listeners for masala grinder calculator
        const masalaWeightInput = document.getElementById('masalaWeight');
        const masalaBucketWeightInput = document.getElementById('masalaBucketWeight');
        
        if (masalaWeightInput) {
            masalaWeightInput.addEventListener('input', calculateMasalaGrindingRealTime);
        }
        if (masalaBucketWeightInput) {
            masalaBucketWeightInput.addEventListener('input', calculateMasalaGrindingRealTime);
        }
        
        // Check and auto-generate monthly PDFs
        checkAndAutoGenerateMonthlyPDF();
        checkAndAutoGenerateMonthlyExpensePDF();
        
        console.log('System loaded successfully!');
    } catch (error) {
        console.error('Initialization error:', error);
        alert('Error loading system. Please refresh the page.');
    }
});

// Navigation function
function showSection(sectionName) {
    console.log('Switching to:', sectionName);
    
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active from nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show target section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Add active to clicked button
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Load section-specific data
    if (sectionName === 'billing') {
        loadMenuGrid();
    } else if (sectionName === 'menu') {
        loadMenuTable();
    } else if (sectionName === 'grind') {
        loadGrindFlourServices();
    } else if (sectionName === 'manage-grind') {
        loadGrindServices();
    } else if (sectionName === 'expenses') {
        loadExpenses();
    } else if (sectionName === 'accounts') {
        initializeAccountsSection();
    } else if (sectionName === 'storage') {
        switchStorageTab('sales'); // Default to sales tab
    } else if (sectionName === 'reports') {
        // Show default message
        const display = document.getElementById('salesReportDisplay');
        if (display) {
            display.innerHTML = '<p style="text-align: center; color: #7f8c8d; padding: 40px;">Select a report type to view sales data</p>';
        }
    }
}

// Load menu grid for billing - Enhanced version
function loadMenuGrid() {
    console.log('Loading menu grid...');
    
    // Wait a bit for DOM to be ready
    setTimeout(() => {
        const menuGrid = document.getElementById('menuGrid');
        if (!menuGrid) {
            console.error('Menu grid element not found! Retrying...');
            setTimeout(loadMenuGrid, 1000);
            return;
        }
        
        console.log('Menu grid element found, proceeding...');
        menuGrid.innerHTML = '';
        
        // Check if menuItems array exists and has items
        if (!menuItems || menuItems.length === 0) {
            console.error('No menu items available!');
            menuGrid.innerHTML = '<p style="color: red; padding: 20px; text-align: center;">No menu items available. Please refresh the page.</p>';
            return;
        }
        
        // Filter out Spices, Grinding, Dry Grinding and Wet Grinding categories from menu display
        const filteredItems = menuItems.filter(item => 
            item.category !== 'Spices' && 
            item.category !== 'Grinding' && 
            item.category !== 'Dry Grinding' && 
            item.category !== 'Wet Grinding'
        );
        
        console.log('Filtered items for display:', filteredItems);
        
        if (filteredItems.length === 0) {
            menuGrid.innerHTML = '<p style="color: orange; padding: 20px; text-align: center;">All items are in grinding categories. Use calculators to add grinding services.</p>';
            return;
        }
        
        // Single heading for all items
        const heading = document.createElement('div');
        heading.className = 'category-heading';
        heading.innerHTML = '<h4>Selling Items</h4>';
        heading.style.cssText = 'grid-column: 1 / -1; margin: 20px 0 10px 0; padding: 10px; background: #34495e; color: white; border-radius: 5px; text-align: center;';
        menuGrid.appendChild(heading);
        
        // Display all items under one heading
        filteredItems.forEach(item => {
                const menuItem = document.createElement('div');
                menuItem.className = 'menu-item';
                menuItem.style.cssText = 'background: #f8f9fa; border: 2px solid #e9ecef; border-radius: 8px; padding: 15px; text-align: center; cursor: pointer; transition: all 0.3s ease; margin: 10px;';
                menuItem.onclick = function() { 
                    addToBill(item);
                    console.log('Added to bill:', item.name);
                };
                
                // Add hover effect
                menuItem.onmouseover = function() {
                    this.style.borderColor = '#3498db';
                    this.style.transform = 'translateY(-2px)';
                    this.style.boxShadow = '0 4px 15px rgba(52, 152, 219, 0.2)';
                };
                menuItem.onmouseout = function() {
                    this.style.borderColor = '#e9ecef';
                    this.style.transform = 'translateY(0)';
                    this.style.boxShadow = 'none';
                };
                
                // Debug: Log if item has image
                if (item.image) {
                    console.log('Item has image:', item.name, 'Image length:', item.image.length);
                }
                
                const imageHtml = item.image 
                    ? '<img src="' + item.image + '" alt="' + item.name + '" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; margin-bottom: 10px;" onerror="console.error(\'Image load error for: ' + item.name + '\'); this.style.display=\'none\'">'
                    : '';
                
                menuItem.innerHTML = 
                    imageHtml +
                    '<div style="font-weight: 600; color: #2c3e50; margin-bottom: 5px;">' + item.name + '</div>' +
                    '<div style="color: #7f8c8d; font-size: 14px; margin-bottom: 8px;">' + item.weight + '</div>' +
                    '<div style="color: #27ae60; font-weight: 700; font-size: 16px;">₹' + item.price + '</div>';
                
                menuGrid.appendChild(menuItem);
        });
        
        console.log('Menu grid loaded successfully with', filteredItems.length, 'items');
    }, 100);
}

// Load menu table for management
function loadMenuTable() {
    console.log('Loading menu table...');
    const tableBody = document.getElementById('menuTableBody');
    if (!tableBody) {
        console.error('Menu table body not found');
        return;
    }
    
    tableBody.innerHTML = '';
    
    menuItems.forEach(item => {
        const row = document.createElement('div');
        row.className = 'table-row';
        
        const imageHtml = item.image 
            ? '<div style="position: relative;"><img src="' + item.image + '" alt="' + item.name + '" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;" onerror="this.src=\'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect fill=%22%23ddd%22 width=%2240%22 height=%2240%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%23999%22 font-size=%2212%22%3ENo Img%3C/text%3E%3C/svg%3E\'"><button onclick="uploadImageForItem(' + item.id + ')" style="position: absolute; top: -5px; right: -5px; width: 20px; height: 20px; border-radius: 50%; background: #3498db; color: white; border: none; cursor: pointer; font-size: 12px; display: flex; align-items: center; justify-content: center; padding: 0;">+</button></div>'
            : '<div style="position: relative;"><div style="width: 40px; height: 40px; background: #f0f0f0; border-radius: 4px; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #999;">No Image</div><button onclick="uploadImageForItem(' + item.id + ')" style="position: absolute; top: -5px; right: -5px; width: 20px; height: 20px; border-radius: 50%; background: #3498db; color: white; border: none; cursor: pointer; font-size: 12px; display: flex; align-items: center; justify-content: center; padding: 0;">+</button></div>';
        
        row.innerHTML = 
            '<span>' + imageHtml + '</span>' +
            '<span>' + item.name + '</span>' +
            '<span>' + (item.category || 'Other') + '</span>' +
            '<span>' + item.weight + '</span>' +
            '<span>₹' + item.price + '</span>' +
            '<div class="item-actions">' +
                '<button class="edit-btn" onclick="editMenuItem(' + item.id + ')">Edit</button>' +
                '<button class="delete-btn" onclick="deleteMenuItem(' + item.id + ')">Delete</button>' +
            '</div>';
        tableBody.appendChild(row);
    });
    
    console.log('Menu table loaded');
}

// Add item to bill
function addToBill(item) {
    const existing = billItems.find(billItem => billItem.id === item.id);
    
    if (existing) {
        existing.quantity += 1;
    } else {
        billItems.push({
            id: item.id,
            name: item.name,
            weight: item.weight,
            price: item.price,
            quantity: 1
        });
    }
    
    updateBillDisplay();
    console.log('Added to bill:', item.name);
}

// Update bill display
function updateBillDisplay() {
    const billList = document.getElementById('billList');
    const totalElement = document.getElementById('total');
    
    if (!billList || !totalElement) return;
    
    let html = '';
    let total = 0;
    
    billItems.forEach((item, index) => {
        html += '<div class="bill-item" style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: #f8f9fa; margin: 8px 0; border-radius: 5px; border: 1px solid #e0e0e0;">' +
            '<span style="flex: 2; font-weight: 500; color: #2c3e50;">' + item.name + ' (' + item.weight + ')</span>' +
            '<div style="display: flex; align-items: center; gap: 8px;">' +
                '<button onclick="changeQuantity(' + index + ', -1)" style="background: #e74c3c; color: white; border: none; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; font-weight: bold; font-size: 16px;">-</button>' +
                '<span style="min-width: 40px; text-align: center; font-weight: 600; background: white; padding: 5px 10px; border: 1px solid #ddd; border-radius: 3px;">' + item.quantity + '</span>' +
                '<button onclick="changeQuantity(' + index + ', 1)" style="background: #27ae60; color: white; border: none; width: 30px; height: 30px; border-radius: 50%; cursor: pointer; font-weight: bold; font-size: 16px;">+</button>' +
            '</div>' +
            '<div style="display: flex; align-items: center; gap: 5px;">' +
                '<span onclick="editPrice(' + index + ')" style="min-width: 80px; text-align: right; font-weight: 600; color: #27ae60; cursor: pointer; text-decoration: underline;" title="Click to edit price">₹' + (item.quantity * item.price).toFixed(2) + '</span>' +
                '<button onclick="editPrice(' + index + ')" style="background: #f39c12; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 12px;">Edit</button>' +
            '</div>' +
            '<button onclick="removeFromBill(' + index + ')" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 3px; cursor: pointer; font-size: 18px; font-weight: bold;">×</button>' +
        '</div>';
        total += item.quantity * item.price;
    });
    
    billList.innerHTML = html;
    totalElement.textContent = total.toFixed(2);
    
    // Update credit fields if visible
    updateCreditTotalAmount(total);
}

// Edit price function
function editPrice(index) {
    if (!billItems[index]) return;
    
    const item = billItems[index];
    const newPrice = prompt('Enter new price for ' + item.name + ':', item.price);
    
    if (newPrice === null) return; // User cancelled
    
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) {
        alert('Please enter a valid price (0 or greater)');
        return;
    }
    
    item.price = price;
    updateBillDisplay();
    
    console.log('Price updated for', item.name, 'to ₹' + price);
}

// Change quantity
function changeQuantity(index, change) {
    if (billItems[index]) {
        billItems[index].quantity += change;
        
        // Remove item if quantity becomes 0 or negative
        if (billItems[index].quantity <= 0) {
            billItems.splice(index, 1);
        }
        
        updateBillDisplay();
    }
}

// Remove from bill
function removeFromBill(index) {
    billItems.splice(index, 1);
    updateBillDisplay();
}

// Add new menu item
function addMenuItem() {
    const name = document.getElementById('itemName').value.trim();
    const category = document.getElementById('itemCategory').value;
    const weight = document.getElementById('itemWeight').value.trim();
    const price = parseFloat(document.getElementById('itemPrice').value);
    const image = document.getElementById('itemImage').value.trim();
    
    if (!name || !category || !weight || !price || price <= 0) {
        alert('Please fill all fields with valid data');
        return;
    }
    
    const newItem = {
        id: Date.now(),
        name: name,
        category: category,
        weight: weight,
        price: price,
        image: image || ''
    };
    
    menuItems.push(newItem);
    saveMenuItems(); // Save to localStorage
    loadMenuGrid();
    loadMenuTable();
    loadGrindFlourServices();
    
    // Clear form
    document.getElementById('itemName').value = '';
    document.getElementById('itemCategory').value = 'Selling Items';
    document.getElementById('itemWeight').value = '';
    document.getElementById('itemPrice').value = '';
    document.getElementById('itemImage').value = '';
    
    alert('Item added successfully!');
}

// Edit menu item
function editMenuItem(id) {
    try {
        const item = menuItems.find(item => item.id === id);
        if (!item) {
            alert('Item not found');
            return;
        }
        
        const newName = prompt('Enter new name:', item.name);
        if (!newName) return;
        
        const newWeight = prompt('Enter new weight:', item.weight);
        if (!newWeight) return;
        
        const newPrice = prompt('Enter new price:', item.price);
        if (!newPrice) return;
        
        const newImage = prompt('Enter image URL (leave blank for no image):', item.image || '');
        
        const price = parseFloat(newPrice);
        if (isNaN(price) || price <= 0) {
            alert('Please enter a valid price');
            return;
        }
        
        item.name = newName.trim();
        item.weight = newWeight.trim();
        item.price = price;
        item.image = newImage ? newImage.trim() : '';
        
        saveMenuItems(); // Save to localStorage
        loadMenuGrid();
        loadMenuTable();
        loadGrindFlourServices();
        loadGrindServices();
        
        alert('Item updated successfully!');
    } catch (error) {
        console.error('Error editing item:', error);
        alert('Error editing item. Please try again.');
    }
}

// Delete menu item
function deleteMenuItem(id) {
    try {
        const item = menuItems.find(item => item.id === id);
        if (!item) {
            alert('Item not found');
            return;
        }
        
        menuItems = menuItems.filter(item => item.id !== id);
        saveMenuItems(); // Save to localStorage
        loadMenuGrid();
        loadMenuTable();
        loadGrindFlourServices();
        loadGrindServices();
        
        alert('Item deleted successfully!');
    } catch (error) {
        console.error('Error deleting item:', error);
        alert('Error deleting item. Please try again.');
    }
}

// Reset menu to defaults
function resetMenuToDefaults() {
    if (confirm('Reset menu to defaults?')) {
        menuItems = [
            { id: 1, name: 'Chilli Powder', weight: '100g', price: 45, category: 'Spices' },
            { id: 2, name: 'Coriander Powder', weight: '100g', price: 35, category: 'Spices' },
            { id: 3, name: 'Turmeric Powder', weight: '100g', price: 40, category: 'Spices' },
            { id: 4, name: 'DOSA Flour', weight: '1kg', price: 80, category: 'Grinding' },
            { id: 5, name: 'WHEAT Flour', weight: '1kg', price: 60, category: 'Grinding' },
            { id: 6, name: 'RAGI Flour', weight: '1kg', price: 90, category: 'Grinding' },
            { id: 7, name: 'GREEN RICE Flour', weight: '1kg', price: 85, category: 'Grinding' },
            { id: 8, name: 'Wheat Dry Grinding', weight: 'per kg', price: 10, category: 'Dry Grinding' },
            { id: 9, name: 'Rice Dry Grinding', weight: 'per kg', price: 10, category: 'Dry Grinding' },
            { id: 10, name: 'Dosa/Idli Batter', weight: 'per kg', price: 15, category: 'Wet Grinding' },
            { id: 11, name: 'Coconut Paste', weight: 'per kg', price: 20, category: 'Wet Grinding' },
            { id: 12, name: 'Masala Grinding', weight: 'per kg', price: 15, category: 'Dry Grinding' }
        ];
        saveMenuItems(); // Save to localStorage
        loadMenuGrid();
        loadMenuTable();
        loadGrindFlourServices();
        alert('Menu reset to defaults!');
    }
}

// Load grind flour services
function loadGrindFlourServices() {
    loadWetGrindingOptions();
    loadGrainTypeOptions();
}

function loadWetGrindingOptions() {
    const container = document.getElementById('wetGrindingOptions');
    if (!container) return;
    
    // Hide the wet grinding services section - only show calculator
    container.innerHTML = '';
    container.style.display = 'none';
    
    // Also hide the parent card if it exists
    const parentCard = container.closest('.grind-card');
    if (parentCard && parentCard.querySelector('.card-header.wet-grinding')) {
        // Only hide if this is the services card, not the calculator card
        const headerText = parentCard.querySelector('.card-header h4');
        if (headerText && headerText.textContent.includes('Wet Grinding Services')) {
            parentCard.style.display = 'none';
        }
    }
}



function addServiceToBill(service) {
    addToBill(service);
    showSection('billing');
    alert(service.name + ' added to bill: ₹' + service.price);
}

// Load manage grind services
function loadGrindServices() {
    loadDryGrindingServices();
    loadWetGrindingServices();
    loadMasalaGrindingInfo();
}

function loadDryGrindingServices() {
    const container = document.getElementById('dryGrindingServices');
    if (!container) return;
    
    container.innerHTML = '';
    const dryServices = menuItems.filter(item => item.category === 'Dry Grinding');
    
    dryServices.forEach(service => {
        const row = document.createElement('div');
        row.className = 'grind-service-row';
        row.innerHTML = 
            '<span>' + service.name + '</span>' +
            '<span>' + service.weight + '</span>' +
            '<span>₹' + service.price + '</span>' +
            '<div>' +
                '<button onclick="editMenuItem(' + service.id + ')" style="background: #f39c12; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; margin: 2px;">Edit</button>' +
                '<button onclick="deleteMenuItem(' + service.id + ')" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; margin: 2px;">Delete</button>' +
            '</div>';
        container.appendChild(row);
    });
    
    if (dryServices.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: #7f8c8d; font-style: italic; padding: 20px;">No dry grinding services found</div>';
    }
}

function loadWetGrindingServices() {
    const container = document.getElementById('wetGrindingServices');
    if (!container) return;
    
    container.innerHTML = '';
    const wetServices = menuItems.filter(item => item.category === 'Wet Grinding');
    
    wetServices.forEach(service => {
        const row = document.createElement('div');
        row.className = 'grind-service-row';
        row.innerHTML = 
            '<span>' + service.name + '</span>' +
            '<span>' + service.weight + '</span>' +
            '<span>₹' + service.price + '</span>' +
            '<div>' +
                '<button onclick="editMenuItem(' + service.id + ')" style="background: #f39c12; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; margin: 2px;">Edit</button>' +
                '<button onclick="deleteMenuItem(' + service.id + ')" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; margin: 2px;">Delete</button>' +
            '</div>';
        container.appendChild(row);
    });
    
    if (wetServices.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: #7f8c8d; font-style: italic; padding: 20px;">No wet grinding services found</div>';
    }
}

// Add grind service
function addGrindService() {
    const serviceType = document.getElementById('grindServiceType').value;
    const serviceName = document.getElementById('grindServiceName').value.trim();
    const serviceWeight = document.getElementById('grindServiceWeight').value.trim();
    const servicePrice = parseFloat(document.getElementById('grindServicePrice').value);
    
    if (!serviceType || !serviceName || !serviceWeight || !servicePrice || servicePrice <= 0) {
        alert('Please fill all fields with valid data');
        return;
    }
    
    const newService = {
        id: Date.now(),
        name: serviceName,
        weight: serviceWeight,
        price: servicePrice,
        category: serviceType
    };
    
    menuItems.push(newService);
    loadGrindServices();
    loadMenuGrid();
    loadGrindFlourServices(); // This will refresh grain type options
    
    // Clear form
    document.getElementById('grindServiceType').value = '';
    document.getElementById('grindServiceName').value = '';
    document.getElementById('grindServiceWeight').value = 'per kg';
    document.getElementById('grindServicePrice').value = '';
    
    if (serviceType === 'Dry Grinding') {
        alert('Dry grinding service added successfully! It will now appear in the calculator grain type options.');
    } else {
        alert('Wet grinding service added successfully!');
    }
}

// Grinding calculator with real-time updates
function calculateGrindingRealTime() {
    try {
        const grainType = document.getElementById('grainType').value;
        const totalWeight = parseFloat(document.getElementById('totalWeight').value) || 0;
        const bucketWeight = parseFloat(document.getElementById('bucketWeight').value) || 0;
        
        // Calculate net weight and final result
        const netWeight = totalWeight - bucketWeight;
        const finalResult = netWeight > 0 ? netWeight * 10 : 0;
        
        // Update result display
        const resultElement = document.getElementById('finalResult');
        if (resultElement) {
            if (totalWeight > 0 && bucketWeight >= 0 && netWeight > 0) {
                resultElement.textContent = '₹' + finalResult.toFixed(2);
                resultElement.style.color = '#27ae60'; // Green for valid result
            } else if (totalWeight > 0 || bucketWeight > 0) {
                resultElement.textContent = '₹0.00';
                resultElement.style.color = '#e74c3c'; // Red for invalid
            } else {
                resultElement.textContent = '₹0';
                resultElement.style.color = '#7f8c8d'; // Gray for empty
            }
        }
        
        // Store result
        currentGrindingResult = finalResult > 0 ? finalResult : 0;
        
        // Enable/disable add to bill button - find the correct button in dry grinding section
        const dryGrindingSection = document.getElementById('grind');
        if (dryGrindingSection) {
            const addBtns = dryGrindingSection.querySelectorAll('.add-to-bill-btn');
            // The dry grinding button is the second one (index 1), wet grinding is first (index 0)
            const addBtn = addBtns[1];
            if (addBtn) {
                const isValid = grainType && totalWeight > 0 && bucketWeight >= 0 && netWeight > 0 && finalResult > 0;
                addBtn.disabled = !isValid;
                
                if (isValid) {
                    addBtn.style.background = '#27ae60';
                    addBtn.style.cursor = 'pointer';
                    addBtn.style.opacity = '1';
                } else {
                    addBtn.style.background = '#bdc3c7';
                    addBtn.style.cursor = 'not-allowed';
                    addBtn.style.opacity = '0.6';
                }
            }
        }
        
        // Show calculation steps if inputs are valid
        console.log('Calculation:', {
            grainType: grainType,
            totalWeight: totalWeight,
            bucketWeight: bucketWeight,
            netWeight: netWeight,
            result: finalResult
        });
        
    } catch (error) {
        console.error('Error in real-time calculation:', error);
    }
}

function calculateGrinding() {
    const grainType = document.getElementById('grainType').value;
    const totalWeight = parseFloat(document.getElementById('totalWeight').value);
    const bucketWeight = parseFloat(document.getElementById('bucketWeight').value);
    
    // Validation
    if (!grainType) {
        alert('Please select a grain type');
        document.getElementById('grainType').focus();
        return;
    }
    
    if (isNaN(totalWeight) || totalWeight <= 0) {
        alert('Please enter a valid total weight (greater than 0)');
        document.getElementById('totalWeight').focus();
        return;
    }
    
    if (isNaN(bucketWeight) || bucketWeight < 0) {
        alert('Please enter a valid bucket weight (0 or greater)');
        document.getElementById('bucketWeight').focus();
        return;
    }
    
    if (bucketWeight >= totalWeight) {
        alert('Bucket weight must be less than total weight');
        document.getElementById('bucketWeight').focus();
        return;
    }
    
    // Calculate
    calculateGrindingRealTime();
    
    if (currentGrindingResult > 0) {
        const netWeight = totalWeight - bucketWeight;
        alert('Grinding charges calculated!\n\n' +
              'Grain Type: ' + grainType + '\n' +
              'Net Weight: ' + netWeight.toFixed(2) + ' kg\n' +
              'Charges: ₹' + currentGrindingResult.toFixed(2));
    } else {
        alert('Unable to calculate. Please check your inputs.');
    }
}

function addGrindingToBill() {
    if (currentGrindingResult <= 0) {
        alert('Please calculate grinding charges first');
        return;
    }
    
    const grainType = document.getElementById('grainType').value;
    const totalWeight = parseFloat(document.getElementById('totalWeight').value);
    const bucketWeight = parseFloat(document.getElementById('bucketWeight').value);
    const netWeight = totalWeight - bucketWeight;
    
    const grindingItem = {
        id: Date.now(),
        name: 'Dry Grinding - ' + grainType + ' (' + netWeight.toFixed(2) + 'kg)',
        weight: netWeight.toFixed(2) + 'kg',
        price: currentGrindingResult,
        quantity: 1
    };
    
    addToBill(grindingItem);
    showSection('billing');
    
    // Clear form
    document.getElementById('grainType').value = '';
    document.getElementById('totalWeight').value = '';
    document.getElementById('bucketWeight').value = '';
    calculateGrindingRealTime();
    
    alert('Grinding service added to bill: ₹' + currentGrindingResult.toFixed(2));
}

// Bill functions
let salesData = JSON.parse(localStorage.getItem('salesData')) || [];

// Initialize billCounter from localStorage or calculate from existing sales
let billCounter = parseInt(localStorage.getItem('billCounter')) || 1;

// If there are existing sales, make sure billCounter is higher than the highest bill number
if (salesData.length > 0) {
    const maxBillNumber = Math.max(...salesData.map(sale => {
        const match = sale.billNumber.match(/BILL-(\d+)/);
        return match ? parseInt(match[1]) : 0;
    }));
    if (maxBillNumber >= billCounter) {
        billCounter = maxBillNumber + 1;
    }
}

function saveBill() {
    if (billItems.length === 0) {
        alert('Please add items to the bill first');
        return;
    }
    
    const customerName = document.getElementById('customerName') ? 
        document.getElementById('customerName').value.trim() || 'Walk-in Customer' : 
        'Walk-in Customer';
    const customerPhone = document.getElementById('customerPhone') ? 
        document.getElementById('customerPhone').value.trim() || 'N/A' : 
        'N/A';
    const paymentMethod = document.getElementById('paymentMethod') ? 
        document.getElementById('paymentMethod').value || 'Cash' : 
        'Cash';
    
    const total = billItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    
    const saleData = {
        id: Date.now(), // Unique ID for each sale
        billNumber: 'BILL-' + String(billCounter).padStart(4, '0'),
        date: new Date().toISOString(),
        customerName: customerName,
        customerPhone: customerPhone,
        paymentMethod: paymentMethod,
        items: billItems.map(item => ({
            name: item.name,
            weight: item.weight,
            price: item.price,
            quantity: item.quantity
        })),
        total: total
    };
    
    // Add credit information if payment method is Credit
    if (paymentMethod === 'Credit') {
        const receivedInput = document.getElementById('creditReceivedAmount');
        const receivedAmount = receivedInput ? (parseFloat(receivedInput.value) || 0) : 0;
        const remainingAmount = total - receivedAmount;
        
        // Validate credit payment
        if (receivedAmount < 0) {
            alert('Received amount cannot be negative!');
            return;
        }
        
        if (receivedAmount > total) {
            if (!confirm('Received amount (₹' + receivedAmount.toFixed(2) + ') is greater than total (₹' + total.toFixed(2) + '). Continue?')) {
                return;
            }
        }
        
        // Create both credit structures for compatibility
        saleData.creditInfo = {
            totalAmount: total,
            receivedAmount: receivedAmount,
            remainingAmount: remainingAmount,
            settled: (receivedAmount >= total)
        };
        
        // Also add direct properties
        saleData.creditGiven = total;
        saleData.creditReceived = receivedAmount;
        saleData.creditRemaining = remainingAmount;
        saleData.creditSettled = (receivedAmount >= total);
        saleData.creditPaymentStatus = (receivedAmount >= total) ? 'Paid' : (receivedAmount > 0 ? 'Partially Paid' : 'Pending');
    }
    
    salesData.push(saleData);
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    let alertMessage = 'Bill ' + saleData.billNumber + ' saved successfully!\n\n' +
                       'Total: ₹' + total.toFixed(2) + '\n' +
                       'Payment: ' + paymentMethod;
    
    if (paymentMethod === 'Credit' && saleData.creditInfo) {
        alertMessage += '\n\n💳 Credit Details:\n' +
                       'Received: ₹' + saleData.creditInfo.receivedAmount.toFixed(2) + '\n' +
                       'Remaining: ₹' + saleData.creditInfo.remainingAmount.toFixed(2);
    }
    
    alert(alertMessage);
    
    // Clear bill after saving
    billItems = [];
    if (document.getElementById('customerName')) document.getElementById('customerName').value = '';
    if (document.getElementById('customerPhone')) document.getElementById('customerPhone').value = '';
    if (document.getElementById('paymentMethod')) document.getElementById('paymentMethod').value = 'Cash';
    if (document.getElementById('creditReceivedAmount')) document.getElementById('creditReceivedAmount').value = '';
    if (document.getElementById('creditRemainingAmount')) document.getElementById('creditRemainingAmount').value = '';
    toggleCreditFields(); // Hide credit fields
    updateBillDisplay();
    
    billCounter++;
    localStorage.setItem('billCounter', billCounter);
}

function printBill() {
    if (billItems.length === 0) {
        alert('Please add items to the bill first');
        return;
    }
    alert('Print functionality - Bill would be printed');
}

function clearBill() {
    if (confirm('Clear all items from bill?')) {
        billItems = [];
        
        // Reset credit fields
        const receivedInput = document.getElementById('creditReceivedAmount');
        const remainingInput = document.getElementById('creditRemainingAmount');
        if (receivedInput) receivedInput.value = '0';
        if (remainingInput) remainingInput.value = '';
        
        // Reset payment method to Cash
        const paymentMethod = document.getElementById('paymentMethod');
        if (paymentMethod) paymentMethod.value = 'Cash';
        
        // Hide credit fields
        toggleCreditFields();
        
        updateBillDisplay();
    }
}

console.log('Flour Mill Management System loaded!');

// Load grain type options for dry grinding calculator
function loadGrainTypeOptions() {
    const grainTypeSelect = document.getElementById('grainType');
    if (!grainTypeSelect) return;
    
    // Clear existing options except the first one
    grainTypeSelect.innerHTML = '<option value="">Choose grain type...</option>';
    
    // Get dry grinding services from menu items
    const dryGrindingServices = menuItems.filter(item => item.category === 'Dry Grinding');
    
    if (dryGrindingServices.length === 0) {
        const noOption = document.createElement('option');
        noOption.value = '';
        noOption.textContent = 'No grain types available - Add in Manage Grind Flour';
        noOption.disabled = true;
        grainTypeSelect.appendChild(noOption);
        return;
    }
    
    // Add each dry grinding service as an option
    dryGrindingServices.forEach((service, index) => {
        const option = document.createElement('option');
        option.value = service.name.toLowerCase().replace(/\s+/g, '-');
        option.textContent = (index + 1) + '. ' + service.name;
        option.dataset.serviceId = service.id;
        option.dataset.serviceName = service.name;
        grainTypeSelect.appendChild(option);
    });
    
    console.log('Loaded', dryGrindingServices.length, 'grain type options');
}

// Update the addGrindingToBill function to use the selected service name
function addGrindingToBill() {
    if (currentGrindingResult <= 0) {
        alert('Please calculate grinding charges first');
        return;
    }
    
    const grainTypeSelect = document.getElementById('grainType');
    const selectedOption = grainTypeSelect.options[grainTypeSelect.selectedIndex];
    const grainTypeName = selectedOption.dataset.serviceName || selectedOption.textContent || 'Unknown Grain';
    
    const totalWeight = parseFloat(document.getElementById('totalWeight').value);
    const bucketWeight = parseFloat(document.getElementById('bucketWeight').value);
    const netWeight = totalWeight - bucketWeight;
    
    const grindingItem = {
        id: Date.now(),
        name: 'Dry Grinding - ' + grainTypeName + ' (' + netWeight.toFixed(2) + 'kg)',
        weight: netWeight.toFixed(2) + 'kg',
        price: currentGrindingResult,
        quantity: 1
    };
    
    addToBill(grindingItem);
    showSection('billing');
    
    // Clear form
    document.getElementById('grainType').value = '';
    document.getElementById('totalWeight').value = '';
    document.getElementById('bucketWeight').value = '';
    calculateGrindingRealTime();
    
    alert('Grinding service added to bill: ₹' + currentGrindingResult.toFixed(2));
}

// Sales Report Functions
function showDailySales() {
    const today = new Date().toDateString();
    const todaySales = salesData.filter(sale => new Date(sale.date).toDateString() === today);
    displaySalesReport(todaySales, 'Today\'s Sales');
}

function showMonthlySales() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlySales = salesData.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate.getMonth() === currentMonth && saleDate.getFullYear() === currentYear;
    });
    
    displaySalesReport(monthlySales, 'Monthly Sales');
}

function showDateSales() {
    const selectedDate = document.getElementById('reportDate').value;
    if (!selectedDate) return;
    
    const dateSales = salesData.filter(sale => {
        return new Date(sale.date).toDateString() === new Date(selectedDate).toDateString();
    });
    
    displaySalesReport(dateSales, 'Sales for ' + new Date(selectedDate).toLocaleDateString());
}

function displaySalesReport(sales, title) {
    const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalBills = sales.length;
    
    // Calculate credit totals
    const creditSales = sales.filter(sale => sale.paymentMethod === 'Credit' && sale.creditInfo);
    const totalCreditReceived = creditSales.reduce((sum, sale) => sum + (sale.creditInfo.receivedAmount || 0), 0);
    
    // Calculate remaining - exclude settled bills
    const totalCreditRemaining = creditSales.reduce((sum, sale) => {
        if (sale.creditInfo.settled) {
            return sum; // Don't add if settled
        }
        return sum + (sale.creditInfo.remainingAmount || 0);
    }, 0);
    
    // Update summary cards
    const totalSalesElement = document.getElementById('totalSales');
    const totalBillsElement = document.getElementById('totalBills');
    const avgBillElement = document.getElementById('avgBill');
    
    if (totalSalesElement) {
        totalSalesElement.textContent = '₹' + totalSales.toFixed(2);
        
        // Add credit summary below if there are credit sales
        if (creditSales.length > 0) {
            const summaryCard = totalSalesElement.closest('.summary-card');
            if (summaryCard) {
                // Remove existing credit info if any
                const existingCreditInfo = summaryCard.querySelector('.credit-summary-info');
                if (existingCreditInfo) existingCreditInfo.remove();
                
                // Add credit summary
                const creditInfo = document.createElement('div');
                creditInfo.className = 'credit-summary-info';
                creditInfo.style.cssText = 'margin-top: 10px; padding-top: 10px; border-top: 1px solid #e0e0e0; font-size: 12px;';
                creditInfo.innerHTML = 
                    '<div style="color: #3498db; margin-bottom: 3px;">💳 Credit: ' + creditSales.length + ' bills</div>' +
                    '<div style="color: #27ae60;">Received: ₹' + totalCreditReceived.toFixed(2) + '</div>' +
                    '<div style="color: #e74c3c;">Remaining: ₹' + totalCreditRemaining.toFixed(2) + '</div>';
                summaryCard.appendChild(creditInfo);
            }
        }
    }
    
    if (totalBillsElement) totalBillsElement.textContent = totalBills;
    
    // Hide average bill card
    if (avgBillElement) {
        const avgBillCard = avgBillElement.closest('.summary-card');
        if (avgBillCard) avgBillCard.style.display = 'none';
    }
    
    // Update sales table with delete button
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    salesTable.innerHTML = 
        '<div class="table-header" style="display: grid; grid-template-columns: 1fr 1.5fr 1fr 0.8fr 1fr 0.8fr 1fr 1fr 140px; gap: 8px; padding: 15px; background: #34495e; color: white; font-weight: 600; border-radius: 5px 5px 0 0; font-size: 13px;">' +
            '<span>Bill No</span>' +
            '<span>Date</span>' +
            '<span>Customer</span>' +
            '<span>Items</span>' +
            '<span>Total</span>' +
            '<span>Payment</span>' +
            '<span>Received</span>' +
            '<span>Remaining</span>' +
            '<span>Actions</span>' +
        '</div>';
    
    if (sales.length === 0) {
        salesTable.innerHTML += '<div style="text-align: center; padding: 30px; color: #7f8c8d; font-style: italic;">No sales data found for this period</div>';
        return;
    }
    
    sales.forEach(sale => {
        const row = document.createElement('div');
        row.className = 'table-row';
        row.style.cssText = 'display: grid; grid-template-columns: 1fr 1.5fr 1fr 0.8fr 1fr 0.8fr 1fr 1fr 140px; gap: 8px; padding: 15px; border-bottom: 1px solid #e0e0e0; align-items: center; font-size: 13px;';
        
        const itemsCount = sale.items.reduce((sum, item) => sum + item.quantity, 0);
        const saleDate = new Date(sale.date);
        const paymentMethod = sale.paymentMethod || 'Cash';
        
        // Prepare credit information
        let receivedAmount = '-';
        let remainingAmount = '-';
        let remainingColor = '#7f8c8d';
        
        if (paymentMethod === 'Credit' && sale.creditInfo) {
            receivedAmount = '₹' + sale.creditInfo.receivedAmount.toFixed(2);
            
            // Check if settled or remaining is 0
            if (sale.creditInfo.settled || sale.creditInfo.remainingAmount <= 0) {
                remainingAmount = '₹0.00';
                remainingColor = '#27ae60'; // Green - fully paid/settled
            } else {
                remainingAmount = '₹' + sale.creditInfo.remainingAmount.toFixed(2);
                
                // Color code remaining amount
                if (sale.creditInfo.receivedAmount > 0) {
                    remainingColor = '#f39c12'; // Orange - partial payment
                } else {
                    remainingColor = '#e74c3c'; // Red - no payment
                }
            }
        }
        
        row.innerHTML = 
            '<span>' + sale.billNumber + '</span>' +
            '<span>' + saleDate.toLocaleDateString() + ' ' + saleDate.toLocaleTimeString() + '</span>' +
            '<span>' + sale.customerName + '</span>' +
            '<span>' + itemsCount + ' items</span>' +
            '<span style="font-weight: 600; color: #27ae60;">₹' + sale.total.toFixed(2) + '</span>' +
            '<span onclick="changePaymentMethod(\'' + sale.billNumber + '\', \'' + paymentMethod + '\')" style="font-size: 12px; background: #ecf0f1; padding: 4px 8px; border-radius: 3px; cursor: pointer; text-decoration: underline;" title="Click to change payment method">' + paymentMethod + '</span>' +
            '<span style="font-weight: 600; color: #3498db;">' + receivedAmount + '</span>' +
            '<span style="font-weight: 600; color: ' + remainingColor + ';">' + remainingAmount + '</span>' +
            '<div style="display: flex; gap: 5px;">' +
                '<button onclick="editBill(\'' + sale.billNumber + '\')" style="background: #f39c12; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">Edit</button>' +
                '<button onclick="deleteSingleBill(\'' + sale.billNumber + '\')" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">Delete</button>' +
            '</div>';
        
        salesTable.appendChild(row);
    });
    
    console.log('Displayed', sales.length, 'sales records');
}

function deleteSingleBill(billNumber) {
    const bill = salesData.find(sale => sale.billNumber === billNumber);
    
    if (!bill) {
        alert('Bill not found');
        return;
    }
    
    const confirmMessage = 'Are you sure you want to delete this bill?\n\n' +
        'Bill No: ' + bill.billNumber + '\n' +
        'Customer: ' + bill.customerName + '\n' +
        'Total: ₹' + bill.total.toFixed(2) + '\n\n' +
        'This action cannot be undone!';
    
    if (confirm(confirmMessage)) {
        salesData = salesData.filter(sale => sale.billNumber !== billNumber);
        localStorage.setItem('salesData', JSON.stringify(salesData));
        
        // Refresh the current view - check if credit sales view is active
        const creditSummaryBox = document.getElementById('creditSummaryBox');
        const isCreditViewActive = creditSummaryBox && creditSummaryBox.style.display === 'block';
        
        if (isCreditViewActive) {
            // Refresh credit sales view
            showCreditSales();
        } else {
            // Refresh regular view
            const reportDate = document.getElementById('reportDate');
            if (reportDate && reportDate.value) {
                showDateSales();
            } else {
                showDailySales();
            }
        }
        
        alert('Bill ' + billNumber + ' has been deleted successfully!');
    }
}

function changePaymentMethod(billNumber, currentPayment) {
    const bill = salesData.find(sale => sale.billNumber === billNumber);
    
    if (!bill) {
        alert('Bill not found');
        return;
    }
    
    // Create modal dialog with dropdown selection
    createPaymentMethodModal(billNumber, currentPayment, bill);
}

function createPaymentMethodModal(billNumber, currentPayment, bill) {
    // Remove existing modal if any
    const existingModal = document.getElementById('paymentMethodModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Create modal overlay
    const modal = document.createElement('div');
    modal.id = 'paymentMethodModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
    `;
    
    // Create modal content
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 10px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        min-width: 350px;
        text-align: center;
    `;
    
    modalContent.innerHTML = `
        <h3 style="margin-top: 0; color: #2c3e50;">Change Payment Method</h3>
        <p style="color: #7f8c8d; margin-bottom: 20px;">Bill: ${billNumber}</p>
        <p style="color: #7f8c8d; margin-bottom: 20px;">Current: <strong>${currentPayment}</strong></p>
        
        <div style="margin-bottom: 25px;">
            <label style="display: block; margin-bottom: 10px; font-weight: 600; color: #2c3e50;">Select New Payment Method:</label>
            <select id="newPaymentMethod" style="
                width: 100%;
                padding: 12px;
                border: 2px solid #bdc3c7;
                border-radius: 5px;
                font-size: 16px;
                background: white;
                color: #2c3e50;
            ">
                <option value="Cash" ${currentPayment === 'Cash' ? 'selected' : ''}>💵 Cash</option>
                <option value="GPay" ${currentPayment === 'GPay' ? 'selected' : ''}>📱 GPay</option>
                <option value="Credit" ${currentPayment === 'Credit' ? 'selected' : ''}>💳 Credit</option>
            </select>
        </div>
        
        <div style="display: flex; gap: 10px; justify-content: center;">
            <button id="updatePaymentBtn" style="
                background: #27ae60;
                color: white;
                border: none;
                padding: 12px 25px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
                font-weight: 600;
            ">Update</button>
            <button id="cancelPaymentBtn" style="
                background: #e74c3c;
                color: white;
                border: none;
                padding: 12px 25px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
                font-weight: 600;
            ">Cancel</button>
        </div>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // Add event listeners
    document.getElementById('updatePaymentBtn').onclick = function() {
        const newPaymentMethod = document.getElementById('newPaymentMethod').value;
        
        if (newPaymentMethod === currentPayment) {
            alert('Payment method unchanged');
            modal.remove();
            return;
        }
        
        // Update the payment method
        bill.paymentMethod = newPaymentMethod;
        localStorage.setItem('salesData', JSON.stringify(salesData));
        
        // Refresh the current view
        const reportDate = document.getElementById('reportDate');
        if (reportDate && reportDate.value) {
            showDateSales();
        } else {
            showDailySales();
        }
        
        modal.remove();
        alert('Payment method updated successfully!\n' +
              'Bill: ' + billNumber + '\n' +
              'Changed from: ' + currentPayment + '\n' +
              'Changed to: ' + newPaymentMethod);
    };
    
    document.getElementById('cancelPaymentBtn').onclick = function() {
        modal.remove();
    };
    
    // Close modal when clicking outside
    modal.onclick = function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    };
    
    // Focus on the select dropdown
    setTimeout(() => {
        document.getElementById('newPaymentMethod').focus();
    }, 100);
}

function clearSalesData() {
    if (salesData.length === 0) {
        alert('No sales data to clear');
        return;
    }
    
    const totalAmount = salesData.reduce((sum, sale) => sum + sale.total, 0);
    const confirmMessage = 'Are you sure you want to clear ALL sales data?\n\n' +
        'This will permanently delete:\n' +
        '- ' + salesData.length + ' bills\n' +
        '- Total sales worth ₹' + totalAmount.toFixed(2) + '\n\n' +
        'This action cannot be undone!';
    
    if (confirm(confirmMessage)) {
        salesData = [];
        localStorage.removeItem('salesData');
        billCounter = 1;
        localStorage.setItem('billCounter', billCounter);
        showDailySales();
        alert('All sales data has been cleared successfully!');
    }
}

// Load sales data when reports section is shown
function loadReports() {
    showDailySales();
    initializeFilterYears();
}

// Manual Sales Entry Functions
function initializeManualSaleForm() {
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('manualSaleDate');
    if (dateInput) {
        dateInput.value = today;
    }
    
    // Add event listeners for auto-calculation
    const quantityInput = document.getElementById('manualQuantity');
    const priceInput = document.getElementById('manualPricePerUnit');
    const creditPaidInput = document.getElementById('creditPaidNow');
    
    if (quantityInput) {
        quantityInput.addEventListener('input', calculateManualSaleTotal);
    }
    if (priceInput) {
        priceInput.addEventListener('input', calculateManualSaleTotal);
    }
    if (creditPaidInput) {
        creditPaidInput.addEventListener('input', calculateCreditBalance);
    }
}

function calculateManualSaleTotal() {
    const quantity = parseFloat(document.getElementById('manualQuantity').value) || 0;
    const pricePerUnit = parseFloat(document.getElementById('manualPricePerUnit').value) || 0;
    const totalAmount = quantity * pricePerUnit;
    
    const totalInput = document.getElementById('manualTotalAmount');
    if (totalInput) {
        totalInput.value = totalAmount.toFixed(2);
    }
    
    // Update credit given amount if credit mode is selected
    const creditGivenInput = document.getElementById('creditGivenAmount');
    if (creditGivenInput) {
        creditGivenInput.value = totalAmount.toFixed(2);
    }
    
    // Recalculate credit balance
    calculateCreditBalance();
}

function toggleCreditFields() {
    const paymentMode = document.getElementById('manualPaymentMode').value;
    const creditSection = document.getElementById('creditFieldsSection');
    
    if (paymentMode === 'Credit') {
        creditSection.style.display = 'block';
        // Auto-fill credit given amount
        const totalAmount = parseFloat(document.getElementById('manualTotalAmount').value) || 0;
        document.getElementById('creditGivenAmount').value = totalAmount.toFixed(2);
        calculateCreditBalance();
    } else {
        creditSection.style.display = 'none';
    }
}

function calculateCreditBalance() {
    const creditGiven = parseFloat(document.getElementById('creditGivenAmount').value) || 0;
    const paidNow = parseFloat(document.getElementById('creditPaidNow').value) || 0;
    const pendingBalance = creditGiven - paidNow;
    
    const pendingInput = document.getElementById('creditPendingBalance');
    if (pendingInput) {
        pendingInput.value = pendingBalance.toFixed(2);
    }
    
    // Auto-update payment status
    const statusSelect = document.getElementById('creditPaymentStatus');
    if (statusSelect) {
        if (paidNow >= creditGiven) {
            statusSelect.value = 'Paid';
        } else if (paidNow > 0) {
            statusSelect.value = 'Partially Paid';
        } else {
            statusSelect.value = 'Pending';
        }
    }
}

function addManualSale() {
    const date = document.getElementById('manualSaleDate').value;
    const productName = document.getElementById('manualProductName').value.trim();
    const quantity = parseFloat(document.getElementById('manualQuantity').value);
    const pricePerUnit = parseFloat(document.getElementById('manualPricePerUnit').value);
    const totalAmount = parseFloat(document.getElementById('manualTotalAmount').value);
    const paymentMode = document.getElementById('manualPaymentMode').value;
    const remarks = document.getElementById('manualRemarks').value.trim();
    
    // Validation
    if (!date) {
        alert('Please select a date');
        document.getElementById('manualSaleDate').focus();
        return;
    }
    
    if (!productName) {
        alert('Please enter product name');
        document.getElementById('manualProductName').focus();
        return;
    }
    
    if (isNaN(quantity) || quantity <= 0) {
        alert('Please enter a valid quantity (greater than 0)');
        document.getElementById('manualQuantity').focus();
        return;
    }
    
    if (isNaN(pricePerUnit) || pricePerUnit <= 0) {
        alert('Please enter a valid price per unit (greater than 0)');
        document.getElementById('manualPricePerUnit').focus();
        return;
    }
    
    // Create manual sale record
    const sale = {
        id: Date.now(),
        billNumber: 'M-' + billCounter++,
        date: new Date(date).toISOString(),
        customerName: 'Manual Entry',
        customerPhone: 'N/A',
        items: [{
            name: productName,
            quantity: quantity,
            price: pricePerUnit,
            weight: quantity + ' units'
        }],
        total: totalAmount,
        paymentMethod: paymentMode,
        remarks: remarks || '-',
        isManualEntry: true,
        timestamp: new Date().toISOString()
    };
    
    // Handle credit payment with detailed fields
    if (paymentMode === 'Credit') {
        const creditCustomerName = document.getElementById('creditCustomerName').value.trim();
        const creditCustomerMobile = document.getElementById('creditCustomerMobile').value.trim();
        const creditGiven = parseFloat(document.getElementById('creditGivenAmount').value) || totalAmount;
        const paidNow = parseFloat(document.getElementById('creditPaidNow').value) || 0;
        const pendingBalance = parseFloat(document.getElementById('creditPendingBalance').value) || creditGiven;
        const dueDate = document.getElementById('creditDueDate').value;
        const paymentStatus = document.getElementById('creditPaymentStatus').value;
        
        // Validate credit fields
        if (!creditCustomerName) {
            alert('Please enter customer name for credit sale');
            document.getElementById('creditCustomerName').focus();
            return;
        }
        
        if (!creditCustomerMobile) {
            alert('Please enter customer mobile number for credit sale');
            document.getElementById('creditCustomerMobile').focus();
            return;
        }
        
        // Update sale with credit details
        sale.customerName = creditCustomerName;
        sale.customerPhone = creditCustomerMobile;
        sale.creditGiven = creditGiven;
        sale.creditReceived = paidNow;
        sale.creditRemaining = pendingBalance;
        sale.creditDueDate = dueDate;
        sale.creditPaymentStatus = paymentStatus;
        sale.creditSettled = (paymentStatus === 'Paid');
    }
    
    salesData.push(sale);
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    // Clear form
    document.getElementById('manualProductName').value = '';
    document.getElementById('manualQuantity').value = '';
    document.getElementById('manualPricePerUnit').value = '';
    document.getElementById('manualTotalAmount').value = '';
    document.getElementById('manualPaymentMode').value = 'Cash';
    document.getElementById('manualRemarks').value = '';
    
    // Clear credit fields
    if (paymentMode === 'Credit') {
        document.getElementById('creditCustomerName').value = '';
        document.getElementById('creditCustomerMobile').value = '';
        document.getElementById('creditPaidNow').value = '';
        document.getElementById('creditDueDate').value = '';
        document.getElementById('creditFieldsSection').style.display = 'none';
    }
    
    // Refresh display
    showDailySales();
    
    alert('Manual sale added successfully!\n\n' +
          'Product: ' + productName + '\n' +
          'Quantity: ' + quantity + '\n' +
          'Total: ₹' + totalAmount.toFixed(2) + '\n' +
          'Payment: ' + paymentMode);
}

// Wet Grinding Calculator Functions
let currentWetGrindingResult = 0;

function loadWetGrainTypeOptions() {
    const wetGrainTypeSelect = document.getElementById('wetGrainType');
    if (!wetGrainTypeSelect) return;
    
    wetGrainTypeSelect.innerHTML = '<option value="">Choose service type...</option>';
    
    const wetGrindingServices = menuItems.filter(item => item.category === 'Wet Grinding');
    
    if (wetGrindingServices.length === 0) {
        const noOption = document.createElement('option');
        noOption.value = '';
        noOption.textContent = 'No service types available - Add in Manage Grind Flour';
        noOption.disabled = true;
        wetGrainTypeSelect.appendChild(noOption);
        return;
    }
    
    wetGrindingServices.forEach((service, index) => {
        const option = document.createElement('option');
        option.value = service.name.toLowerCase().replace(/\s+/g, '-');
        option.textContent = (index + 1) + '. ' + service.name;
        option.dataset.serviceId = service.id;
        option.dataset.serviceName = service.name;
        wetGrainTypeSelect.appendChild(option);
    });
    
    console.log('Loaded', wetGrindingServices.length, 'wet grain type options');
}

function calculateWetGrindingRealTime() {
    try {
        const wetGrainType = document.getElementById('wetGrainType').value;
        const wetTotalWeight = parseFloat(document.getElementById('wetTotalWeight').value) || 0;
        const wetBucketWeight = parseFloat(document.getElementById('wetBucketWeight').value) || 0;
        
        // Calculate: ((Total Weight - Bucket Weight) ÷ 2) × 20
        const netWeight = wetTotalWeight - wetBucketWeight;
        const halfWeight = netWeight / 2;
        const finalResult = halfWeight * 20;
        
        // Update displays
        const halfWeightElement = document.getElementById('wetHalfWeight');
        const resultElement = document.getElementById('wetFinalResult');
        
        if (halfWeightElement) {
            halfWeightElement.textContent = halfWeight.toFixed(2);
        }
        
        if (resultElement) {
            if (wetTotalWeight > 0 && wetBucketWeight >= 0 && netWeight > 0) {
                resultElement.textContent = '₹' + finalResult.toFixed(2);
                resultElement.style.color = '#27ae60';
            } else if (wetTotalWeight > 0 || wetBucketWeight > 0) {
                resultElement.textContent = '₹0.00';
                resultElement.style.color = '#e74c3c';
            } else {
                resultElement.textContent = '₹0';
                resultElement.style.color = '#7f8c8d';
            }
        }
        
        currentWetGrindingResult = finalResult > 0 ? finalResult : 0;
        
        // Enable/disable add to bill button
        const addBtn = document.getElementById('wetAddToBillBtn');
        if (addBtn) {
            const isValid = wetGrainType && wetTotalWeight > 0 && wetBucketWeight >= 0 && netWeight > 0 && finalResult > 0;
            addBtn.disabled = !isValid;
            
            if (isValid) {
                addBtn.style.background = '#27ae60';
                addBtn.style.cursor = 'pointer';
            } else {
                addBtn.style.background = '#bdc3c7';
                addBtn.style.cursor = 'not-allowed';
            }
        }
        
        console.log('Wet grinding calculation:', {
            serviceType: wetGrainType,
            totalWeight: wetTotalWeight,
            bucketWeight: wetBucketWeight,
            netWeight: netWeight,
            halfWeight: halfWeight,
            result: finalResult
        });
        
    } catch (error) {
        console.error('Error in wet grinding real-time calculation:', error);
    }
}

function calculateWetGrinding() {
    const wetGrainType = document.getElementById('wetGrainType').value;
    const wetTotalWeight = parseFloat(document.getElementById('wetTotalWeight').value);
    const wetBucketWeight = parseFloat(document.getElementById('wetBucketWeight').value);
    
    if (!wetGrainType) {
        alert('Please select a service type');
        document.getElementById('wetGrainType').focus();
        return;
    }
    
    if (isNaN(wetTotalWeight) || wetTotalWeight <= 0) {
        alert('Please enter a valid total weight (greater than 0)');
        document.getElementById('wetTotalWeight').focus();
        return;
    }
    
    if (isNaN(wetBucketWeight) || wetBucketWeight < 0) {
        alert('Please enter a valid bucket weight (0 or greater)');
        document.getElementById('wetBucketWeight').focus();
        return;
    }
    
    if (wetBucketWeight >= wetTotalWeight) {
        alert('Bucket weight must be less than total weight');
        document.getElementById('wetBucketWeight').focus();
        return;
    }
    
    calculateWetGrindingRealTime();
    
    if (currentWetGrindingResult > 0) {
        const netWeight = wetTotalWeight - wetBucketWeight;
        alert('Wet grinding charges calculated!\n\n' +
              'Service Type: ' + wetGrainType + '\n' +
              'Net Weight: ' + netWeight.toFixed(2) + ' kg\n' +
              'Charges: ₹' + currentWetGrindingResult.toFixed(2));
    } else {
        alert('Unable to calculate. Please check your inputs.');
    }
}

function addWetGrindingCalculatedToBill() {
    if (currentWetGrindingResult <= 0) {
        alert('Please calculate wet grinding charges first');
        return;
    }
    
    const wetGrainTypeSelect = document.getElementById('wetGrainType');
    const selectedOption = wetGrainTypeSelect.options[wetGrainTypeSelect.selectedIndex];
    const serviceName = selectedOption.dataset.serviceName || selectedOption.textContent || 'Unknown Service';
    
    const wetTotalWeight = parseFloat(document.getElementById('wetTotalWeight').value);
    const wetBucketWeight = parseFloat(document.getElementById('wetBucketWeight').value);
    const netWeight = wetTotalWeight - wetBucketWeight;
    
    const wetGrindingItem = {
        id: Date.now(),
        name: 'Wet Grinding - ' + serviceName + ' (' + netWeight.toFixed(2) + 'kg)',
        weight: netWeight.toFixed(2) + 'kg',
        price: currentWetGrindingResult,
        quantity: 1
    };
    
    addToBill(wetGrindingItem);
    showSection('billing');
    
    // Clear form
    document.getElementById('wetGrainType').value = '';
    document.getElementById('wetTotalWeight').value = '';
    document.getElementById('wetBucketWeight').value = '';
    calculateWetGrindingRealTime();
    
    alert('Wet grinding service added to bill: ₹' + currentWetGrindingResult.toFixed(2));
}

// Update loadGrindFlourServices to include wet grain type options
function loadGrindFlourServices() {
    loadWetGrindingOptions();
    loadGrainTypeOptions();
    loadWetGrainTypeOptions();
}

// Masala Grinder Calculator Functions
let currentMasalaGrindingResult = 0;

function calculateMasalaGrindingRealTime() {
    try {
        const masalaWeight = parseFloat(document.getElementById('masalaWeight').value) || 0;
        const masalaBucketWeight = parseFloat(document.getElementById('masalaBucketWeight').value) || 0;
        
        // Get current masala grinding price from menu items
        const masalaItem = menuItems.find(item => item.name === 'Masala Grinding');
        const masalaRate = masalaItem ? masalaItem.price : 15; // Default to 15 if not found
        
        // Calculate net weight and final result using dynamic rate
        const netWeight = masalaWeight - masalaBucketWeight;
        const finalResult = netWeight > 0 ? netWeight * masalaRate : 0;
        
        // Update result display
        const resultElement = document.getElementById('masalaFinalResult');
        if (resultElement) {
            if (masalaWeight > 0 && masalaBucketWeight >= 0 && netWeight > 0) {
                resultElement.textContent = '₹' + finalResult.toFixed(2);
                resultElement.style.color = '#27ae60'; // Green for valid result
            } else if (masalaWeight > 0 || masalaBucketWeight > 0) {
                resultElement.textContent = '₹0.00';
                resultElement.style.color = '#e74c3c'; // Red for invalid
            } else {
                resultElement.textContent = '₹0';
                resultElement.style.color = '#7f8c8d'; // Gray for empty
            }
        }
        
        // Store result
        currentMasalaGrindingResult = finalResult > 0 ? finalResult : 0;
        
        // Enable/disable add to bill button
        const addBtn = document.getElementById('masalaAddToBillBtn');
        if (addBtn) {
            const isValid = masalaWeight > 0 && masalaBucketWeight >= 0 && netWeight > 0 && finalResult > 0;
            addBtn.disabled = !isValid;
            
            if (isValid) {
                addBtn.style.background = '#27ae60';
                addBtn.style.cursor = 'pointer';
                addBtn.style.opacity = '1';
            } else {
                addBtn.style.background = '#bdc3c7';
                addBtn.style.cursor = 'not-allowed';
                addBtn.style.opacity = '0.6';
            }
        }
        
        console.log('Masala grinding calculation:', {
            totalWeight: masalaWeight,
            bucketWeight: masalaBucketWeight,
            netWeight: netWeight,
            result: finalResult
        });
        
    } catch (error) {
        console.error('Error in masala grinding real-time calculation:', error);
    }
}

function calculateMasalaGrinding() {
    const masalaWeight = parseFloat(document.getElementById('masalaWeight').value);
    const masalaBucketWeight = parseFloat(document.getElementById('masalaBucketWeight').value);
    
    // Validation
    if (isNaN(masalaWeight) || masalaWeight <= 0) {
        alert('Please enter a valid total weight (greater than 0)');
        document.getElementById('masalaWeight').focus();
        return;
    }
    
    if (isNaN(masalaBucketWeight) || masalaBucketWeight < 0) {
        alert('Please enter a valid bucket weight (0 or greater)');
        document.getElementById('masalaBucketWeight').focus();
        return;
    }
    
    if (masalaBucketWeight >= masalaWeight) {
        alert('Bucket weight must be less than total weight');
        document.getElementById('masalaBucketWeight').focus();
        return;
    }
    
    // Calculate
    calculateMasalaGrindingRealTime();
    
    if (currentMasalaGrindingResult > 0) {
        const netWeight = masalaWeight - masalaBucketWeight;
        alert('Masala grinding charges calculated!\n\n' +
              'Net Weight: ' + netWeight.toFixed(2) + ' kg\n' +
              'Charges: ₹' + currentMasalaGrindingResult.toFixed(2));
    } else {
        alert('Unable to calculate. Please check your inputs.');
    }
}

function addMasalaGrindingToBill() {
    if (currentMasalaGrindingResult <= 0) {
        alert('Please calculate masala grinding charges first');
        return;
    }
    
    const masalaWeight = parseFloat(document.getElementById('masalaWeight').value);
    const masalaBucketWeight = parseFloat(document.getElementById('masalaBucketWeight').value);
    const netWeight = masalaWeight - masalaBucketWeight;
    
    const masalaGrindingItem = {
        id: Date.now(),
        name: 'Masala Grinding (' + netWeight.toFixed(2) + 'kg)',
        weight: netWeight.toFixed(2) + 'kg',
        price: currentMasalaGrindingResult,
        quantity: 1
    };
    
    addToBill(masalaGrindingItem);
    showSection('billing');
    
    // Clear form
    document.getElementById('masalaWeight').value = '';
    document.getElementById('masalaBucketWeight').value = '';
    calculateMasalaGrindingRealTime();
    
    alert('Masala grinding service added to bill: ₹' + currentMasalaGrindingResult.toFixed(2));
}

// Masala Grinding Management Functions
function loadMasalaGrindingInfo() {
    const container = document.getElementById('masalaGrindingInfo');
    if (!container) return;
    
    const masalaItem = menuItems.find(item => item.name === 'Masala Grinding');
    
    if (!masalaItem) {
        container.innerHTML = '<p style="color: #e74c3c; font-style: italic;">Masala Grinding service not found. <button onclick="addMasalaGrindingService()" style="background: #3498db; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; margin-left: 10px;">Add Masala Grinding</button></p>';
        return;
    }
    
    container.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr auto; gap: 15px; align-items: center;">
            <div>
                <strong style="color: #2c3e50;">Service Name:</strong><br>
                <span style="color: #7f8c8d;">${masalaItem.name}</span>
            </div>
            <div>
                <strong style="color: #2c3e50;">Weight Unit:</strong><br>
                <span style="color: #7f8c8d;">${masalaItem.weight}</span>
            </div>
            <div>
                <strong style="color: #2c3e50;">Price:</strong><br>
                <span style="color: #27ae60; font-weight: 600;">₹${masalaItem.price}</span>
            </div>
            <div>
                <button onclick="editMasalaGrinding()" style="background: #f39c12; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: 600;">
                    🌶️ Edit Masala Grinding
                </button>
            </div>
        </div>
    `;
}

function editMasalaGrinding() {
    const masalaItem = menuItems.find(item => item.name === 'Masala Grinding');
    if (!masalaItem) {
        alert('Masala Grinding service not found');
        return;
    }
    
    // Show edit form
    document.getElementById('masalaEditForm').style.display = 'block';
    
    // Populate form with current values
    document.getElementById('masalaEditName').value = masalaItem.name;
    document.getElementById('masalaEditWeight').value = masalaItem.weight;
    document.getElementById('masalaEditPrice').value = masalaItem.price;
    
    // Focus on name field
    document.getElementById('masalaEditName').focus();
}

function saveMasalaGrindingChanges() {
    const masalaItem = menuItems.find(item => item.name === 'Masala Grinding');
    if (!masalaItem) {
        alert('Masala Grinding service not found');
        return;
    }
    
    const newName = document.getElementById('masalaEditName').value.trim();
    const newWeight = document.getElementById('masalaEditWeight').value.trim();
    const newPrice = parseFloat(document.getElementById('masalaEditPrice').value);
    
    // Validation
    if (!newName) {
        alert('Please enter a service name');
        document.getElementById('masalaEditName').focus();
        return;
    }
    
    if (!newWeight) {
        alert('Please enter a weight unit');
        document.getElementById('masalaEditWeight').focus();
        return;
    }
    
    if (isNaN(newPrice) || newPrice < 0) {
        alert('Please enter a valid price (0 or greater)');
        document.getElementById('masalaEditPrice').focus();
        return;
    }
    
    // Update the item
    masalaItem.name = newName;
    masalaItem.weight = newWeight;
    masalaItem.price = newPrice;
    
    // Refresh all relevant sections
    loadMasalaGrindingInfo();
    loadGrindServices();
    loadMenuGrid();
    loadMenuTable();
    loadGrindFlourServices();
    
    // Hide edit form
    document.getElementById('masalaEditForm').style.display = 'none';
    
    alert('Masala Grinding updated successfully!\n\n' +
          'Name: ' + newName + '\n' +
          'Weight: ' + newWeight + '\n' +
          'Price: ₹' + newPrice);
}

function cancelMasalaGrindingEdit() {
    document.getElementById('masalaEditForm').style.display = 'none';
}

function addMasalaGrindingService() {
    const newMasalaItem = {
        id: Date.now(),
        name: 'Masala Grinding',
        weight: 'per kg',
        price: 15,
        category: 'Dry Grinding'
    };
    
    menuItems.push(newMasalaItem);
    
    // Refresh all sections
    loadMasalaGrindingInfo();
    loadGrindServices();
    loadMenuGrid();
    loadMenuTable();
    loadGrindFlourServices();
    
    alert('Masala Grinding service added successfully!');
}

// Update Masala Grinder Display
function updateMasalaGrinderDisplay() {
    const masalaItem = menuItems.find(item => item.name === 'Masala Grinding');
    const masalaRate = masalaItem ? masalaItem.price : 15;
    
    // Update the step label
    const stepLabel = document.querySelector('.calc-step .step-label');
    if (stepLabel && stepLabel.textContent.includes('×')) {
        stepLabel.textContent = '× ' + masalaRate + ':';
    }
    
    // Update the formula text
    const formulaText = document.querySelector('.formula-text');
    if (formulaText && formulaText.textContent.includes('Formula:')) {
        formulaText.textContent = 'Formula: (Total Weight - Bucket Weight) × ' + masalaRate;
    }
    
    // Recalculate if there are values
    calculateMasalaGrindingRealTime();
}

// Force menu items to load - Enhanced version
function forceLoadMenuItems() {
    console.log('=== FORCING MENU LOAD ===');
    
    // Check if menuGrid exists
    const menuGrid = document.getElementById('menuGrid');
    if (!menuGrid) {
        console.error('menuGrid element not found!');
        return;
    }
    
    console.log('Menu grid found, loading items...');
    
    // Clear any existing content
    menuGrid.innerHTML = '';
    
    // Filter items (exclude spices and grinding services)
    const filteredItems = menuItems.filter(item => 
        item.category !== 'Spices' && 
        item.category !== 'Grinding' && 
        item.category !== 'Dry Grinding' && 
        item.category !== 'Wet Grinding'
    );
    
    console.log('Items to display:', filteredItems);
    
    if (filteredItems.length === 0) {
        menuGrid.innerHTML = '<p style="color: red; padding: 20px;">No menu items found!</p>';
        return;
    }
    
    // Group by category
    const categories = {};
    filteredItems.forEach(item => {
        const cat = item.category || 'Other';
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(item);
    });
    
    // Display items
    Object.keys(categories).forEach(categoryName => {
        // Add category heading
        const heading = document.createElement('div');
        heading.className = 'category-heading';
        heading.innerHTML = '<h4>' + categoryName + '</h4>';
        heading.style.cssText = 'background: #34495e; color: white; padding: 10px; margin: 10px 0; border-radius: 5px; text-align: center;';
        menuGrid.appendChild(heading);
        
        // Add items in category
        categories[categoryName].forEach(item => {
            const menuItem = document.createElement('div');
            menuItem.className = 'menu-item';
            menuItem.style.cssText = 'display: inline-block; margin: 10px; padding: 15px; border: 2px solid #3498db; border-radius: 8px; cursor: pointer; background: #f8f9fa; text-align: center; min-width: 150px;';
            menuItem.onclick = function() { 
                addToBill(item);
                alert('Added ' + item.name + ' to bill!');
            };
            
            menuItem.innerHTML = 
                '<div style="font-weight: 600; color: #2c3e50; margin-bottom: 5px;">' + item.name + '</div>' +
                '<div style="color: #7f8c8d; font-size: 14px; margin-bottom: 8px;">' + item.weight + '</div>' +
                '<div style="color: #27ae60; font-weight: 700; font-size: 16px;">₹' + item.price + '</div>';
            
            menuGrid.appendChild(menuItem);
        });
    });
    
    console.log('Menu items loaded successfully!');
}

// Call force load function multiple times to ensure it works
setTimeout(forceLoadMenuItems, 500);
setTimeout(forceLoadMenuItems, 1500);
setTimeout(forceLoadMenuItems, 3000);

// Credit Payment Management Functions
function toggleCreditFields() {
    const paymentMethod = document.getElementById('paymentMethod').value;
    const creditFields = document.getElementById('creditFields');
    
    if (paymentMethod === 'Credit') {
        creditFields.style.display = 'block';
        
        // Update total amount
        const total = document.getElementById('total').textContent;
        updateCreditTotalAmount(parseFloat(total) || 0);
        
        // Initialize received amount to 0 if empty
        const receivedInput = document.getElementById('creditReceivedAmount');
        if (receivedInput && !receivedInput.value) {
            receivedInput.value = '0';
            calculateCreditRemaining();
        }
    } else {
        creditFields.style.display = 'none';
    }
}

function updateCreditTotalAmount(total) {
    const creditBillTotalAmount = document.getElementById('creditBillTotalAmount');
    if (creditBillTotalAmount) {
        creditBillTotalAmount.value = '₹' + total.toFixed(2);
    }
    
    // Recalculate remaining if there's a received amount
    calculateCreditRemaining();
}

function calculateCreditRemaining() {
    const totalElement = document.getElementById('total');
    const receivedInput = document.getElementById('creditReceivedAmount');
    const remainingInput = document.getElementById('creditRemainingAmount');
    
    if (!totalElement || !receivedInput || !remainingInput) return;
    
    const total = parseFloat(totalElement.textContent) || 0;
    const received = parseFloat(receivedInput.value) || 0;
    const remaining = total - received;
    
    // Update remaining amount display
    if (received > 0) {
        remainingInput.value = '₹' + remaining.toFixed(2);
        
        // Change color based on remaining amount
        if (remaining <= 0) {
            remainingInput.style.color = '#27ae60'; // Green - fully paid
            remainingInput.style.fontWeight = '600';
        } else if (remaining < total) {
            remainingInput.style.color = '#f39c12'; // Orange - partial payment
            remainingInput.style.fontWeight = '600';
        } else {
            remainingInput.style.color = '#e74c3c'; // Red - no payment
            remainingInput.style.fontWeight = '600';
        }
    } else {
        remainingInput.value = '₹' + total.toFixed(2);
        remainingInput.style.color = '#e74c3c';
    }
}

// Expenses Management
let expensesData = JSON.parse(localStorage.getItem('expensesData')) || [];

function addExpense() {
    const category = document.getElementById('expenseCategory').value;
    const description = document.getElementById('expenseDescription').value.trim();
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    const kg = parseFloat(document.getElementById('expenseKg').value) || null;
    const date = document.getElementById('expenseDate').value;
    
    // Validation
    if (!category) {
        alert('Please select an expense category');
        return;
    }
    
    if (isNaN(amount) || amount <= 0) {
        alert('Please enter a valid amount (greater than 0)');
        document.getElementById('expenseAmount').focus();
        return;
    }
    
    if (!date) {
        alert('Please select a date');
        document.getElementById('expenseDate').focus();
        return;
    }
    
    // Create expense record
    const expense = {
        id: Date.now(),
        category: category,
        description: description || '-',
        amount: amount,
        kg: kg,
        date: date,
        timestamp: new Date().toISOString()
    };
    
    expensesData.push(expense);
    localStorage.setItem('expensesData', JSON.stringify(expensesData));
    
    // Clear form
    document.getElementById('expenseCategory').value = 'Raw Materials';
    document.getElementById('expenseDescription').value = '';
    document.getElementById('expenseAmount').value = '';
    document.getElementById('expenseKg').value = '';
    document.getElementById('expenseDate').value = '';
    
    // Refresh display
    updateExpenseSummary();
    showAllExpenses();
    
    let alertMsg = 'Expense added successfully!\n\n' +
          'Category: ' + category + '\n' +
          'Amount: ₹' + amount.toFixed(2);
    
    if (kg) {
        alertMsg += '\nKg: ' + kg.toFixed(2) + ' kg';
    }
    
    alert(alertMsg);
}

function updateExpenseSummary() {
    const today = new Date().toDateString();
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // Calculate today's expenses
    const todayExpenses = expensesData
        .filter(exp => new Date(exp.date).toDateString() === today)
        .reduce((sum, exp) => sum + exp.amount, 0);
    
    // Calculate monthly expenses
    const monthlyExpenses = expensesData
        .filter(exp => {
            const expDate = new Date(exp.date);
            return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
        })
        .reduce((sum, exp) => sum + exp.amount, 0);
    
    // Calculate total expenses
    const totalExpenses = expensesData.reduce((sum, exp) => sum + exp.amount, 0);
    
    // Update display
    const todayElement = document.getElementById('todayExpenses');
    const monthlyElement = document.getElementById('monthlyExpenses');
    const totalElement = document.getElementById('totalExpenses');
    
    if (todayElement) todayElement.textContent = '₹' + todayExpenses.toFixed(2);
    if (monthlyElement) monthlyElement.textContent = '₹' + monthlyExpenses.toFixed(2);
    if (totalElement) totalElement.textContent = '₹' + totalExpenses.toFixed(2);
}

function displayExpenses(expenses, title) {
    const expensesTable = document.getElementById('expensesTable');
    if (!expensesTable) return;
    
    expensesTable.innerHTML = 
        '<div class="table-header" style="display: grid; grid-template-columns: 1fr 1.5fr 2fr 0.8fr 1fr 1fr 80px; gap: 10px; padding: 15px; background: #34495e; color: white; font-weight: 600; border-radius: 5px 5px 0 0;">' +
            '<span>Date</span>' +
            '<span>Category</span>' +
            '<span>Description</span>' +
            '<span>Kg</span>' +
            '<span>Amount</span>' +
            '<span>Added On</span>' +
            '<span>Action</span>' +
        '</div>';
    
    if (expenses.length === 0) {
        expensesTable.innerHTML += '<div style="text-align: center; padding: 30px; color: #7f8c8d; font-style: italic;">No expenses found for this period</div>';
        return;
    }
    
    // Sort by date (newest first)
    expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    expenses.forEach(expense => {
        const row = document.createElement('div');
        row.className = 'table-row';
        row.style.cssText = 'display: grid; grid-template-columns: 1fr 1.5fr 2fr 0.8fr 1fr 1fr 80px; gap: 10px; padding: 15px; border-bottom: 1px solid #e0e0e0; align-items: center;';
        
        const expenseDate = new Date(expense.date);
        const addedDate = new Date(expense.timestamp);
        const kgDisplay = expense.kg ? expense.kg.toFixed(2) + ' kg' : '-';
        
        row.innerHTML = 
            '<span>' + expenseDate.toLocaleDateString() + '</span>' +
            '<span style="background: #ecf0f1; padding: 4px 8px; border-radius: 3px; font-size: 12px;">' + expense.category + '</span>' +
            '<span>' + expense.description + '</span>' +
            '<span style="font-size: 13px; color: #7f8c8d;">' + kgDisplay + '</span>' +
            '<span style="font-weight: 600; color: #e74c3c;">₹' + expense.amount.toFixed(2) + '</span>' +
            '<span style="font-size: 12px; color: #7f8c8d;">' + addedDate.toLocaleDateString() + '</span>' +
            '<button onclick="deleteExpense(' + expense.id + ')" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">Delete</button>';
        
        expensesTable.appendChild(row);
    });
    
    console.log('Displayed', expenses.length, 'expense records');
}

function showTodayExpenses() {
    const today = new Date().toDateString();
    const todayExpenses = expensesData.filter(exp => new Date(exp.date).toDateString() === today);
    displayExpenses(todayExpenses, "Today's Expenses");
}

function showMonthlyExpenses() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlyExpenses = expensesData.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
    });
    
    displayExpenses(monthlyExpenses, 'Monthly Expenses');
}

function showDateExpenses() {
    const selectedDate = document.getElementById('expenseFilterDate').value;
    if (!selectedDate) return;
    
    const dateExpenses = expensesData.filter(exp => exp.date === selectedDate);
    displayExpenses(dateExpenses, 'Expenses for ' + new Date(selectedDate).toLocaleDateString());
}

function showAllExpenses() {
    displayExpenses(expensesData, 'All Expenses');
}

function deleteExpense(id) {
    const expense = expensesData.find(exp => exp.id === id);
    
    if (!expense) {
        alert('Expense not found');
        return;
    }
    
    const confirmMessage = 'Are you sure you want to delete this expense?\n\n' +
        'Category: ' + expense.category + '\n' +
        'Description: ' + expense.description + '\n' +
        'Amount: ₹' + expense.amount.toFixed(2) + '\n\n' +
        'This action cannot be undone!';
    
    if (confirm(confirmMessage)) {
        expensesData = expensesData.filter(exp => exp.id !== id);
        localStorage.setItem('expensesData', JSON.stringify(expensesData));
        
        updateExpenseSummary();
        showAllExpenses();
        
        alert('Expense deleted successfully!');
    }
}

function clearAllExpenses() {
    if (expensesData.length === 0) {
        alert('No expenses data to clear');
        return;
    }
    
    const totalAmount = expensesData.reduce((sum, exp) => sum + exp.amount, 0);
    const confirmMessage = 'Are you sure you want to clear ALL expenses data?\n\n' +
        'This will permanently delete:\n' +
        '- ' + expensesData.length + ' expense records\n' +
        '- Total expenses worth ₹' + totalAmount.toFixed(2) + '\n\n' +
        'This action cannot be undone!';
    
    if (confirm(confirmMessage)) {
        expensesData = [];
        localStorage.removeItem('expensesData');
        updateExpenseSummary();
        showAllExpenses();
        alert('All expenses data has been cleared successfully!');
    }
}

// Load expenses when section is shown
function loadExpenses() {
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('expenseDate').value = today;
    
    updateExpenseSummary();
    showAllExpenses();
}

// Edit Bill Function
function editBill(billNumber) {
    const bill = salesData.find(sale => sale.billNumber === billNumber);
    
    if (!bill) {
        alert('Bill not found');
        return;
    }
    
    // Create edit modal
    createBillEditModal(bill);
}

function createBillEditModal(bill) {
    // Remove existing modal if any
    const existingModal = document.getElementById('billEditModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Create modal overlay
    const modal = document.createElement('div');
    modal.id = 'billEditModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        overflow-y: auto;
    `;
    
    // Create modal content
    const modalContent = document.createElement('div');
    modalContent.style.cssText = `
        background: white;
        padding: 30px;
        border-radius: 10px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        min-width: 500px;
        max-width: 700px;
        max-height: 90vh;
        overflow-y: auto;
    `;
    
    // Build credit info section if applicable
    let creditSection = '';
    if (bill.paymentMethod === 'Credit' && bill.creditInfo) {
        const isSettled = bill.creditInfo.settled || false;
        creditSection = `
            <div style="margin-top: 20px; padding: 15px; background: #fff3cd; border-radius: 5px;">
                <h4 style="margin-top: 0; color: #856404;">💳 Credit Information</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Received Amount:</label>
                        <input type="number" id="editReceivedAmount" value="${bill.creditInfo.receivedAmount}" step="0.01" min="0" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Remaining:</label>
                        <input type="text" id="editRemainingAmount" value="₹${bill.creditInfo.remainingAmount.toFixed(2)}" readonly style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; background: #f8f9fa;">
                    </div>
                </div>
                <div style="padding: 10px; background: ${isSettled ? '#d4edda' : '#fff'}; border: 2px solid ${isSettled ? '#28a745' : '#ddd'}; border-radius: 5px;">
                    <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600; color: ${isSettled ? '#155724' : '#2c3e50'};">
                        <input type="checkbox" id="editCreditSettled" ${isSettled ? 'checked' : ''} style="width: 20px; height: 20px; margin-right: 10px; cursor: pointer;">
                        <span>✓ Mark as Credit Settled (Fully Paid)</span>
                    </label>
                    <p style="margin: 5px 0 0 30px; font-size: 12px; color: #7f8c8d;">Check this box when the customer has paid the full amount</p>
                </div>
            </div>
        `;
    }
    
    modalContent.innerHTML = `
        <h3 style="margin-top: 0; color: #2c3e50;">Edit Bill: ${bill.billNumber}</h3>
        
        <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Customer Name:</label>
            <input type="text" id="editCustomerName" value="${bill.customerName}" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
        </div>
        
        <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Customer Phone:</label>
            <input type="text" id="editCustomerPhone" value="${bill.customerPhone}" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
        </div>
        
        <div style="margin-bottom: 20px;">
            <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Payment Method:</label>
            <select id="editPaymentMethod" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
                <option value="Cash" ${bill.paymentMethod === 'Cash' ? 'selected' : ''}>Cash</option>
                <option value="GPay" ${bill.paymentMethod === 'GPay' ? 'selected' : ''}>GPay</option>
                <option value="Credit" ${bill.paymentMethod === 'Credit' ? 'selected' : ''}>Credit</option>
            </select>
        </div>
        
        ${creditSection}
        
        <div style="margin-top: 20px; padding: 15px; background: #f8f9fa; border-radius: 5px;">
            <h4 style="margin-top: 0;">Bill Summary</h4>
            <p><strong>Total Amount:</strong> ₹${bill.total.toFixed(2)}</p>
            <p><strong>Items:</strong> ${bill.items.length} items</p>
            <p style="font-size: 12px; color: #7f8c8d;">Note: Item details cannot be edited. Delete and create new bill if needed.</p>
        </div>
        
        <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 20px;">
            <button id="saveBillEditBtn" style="
                background: #27ae60;
                color: white;
                border: none;
                padding: 12px 25px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
                font-weight: 600;
            ">Save Changes</button>
            <button id="cancelBillEditBtn" style="
                background: #e74c3c;
                color: white;
                border: none;
                padding: 12px 25px;
                border-radius: 5px;
                cursor: pointer;
                font-size: 16px;
                font-weight: 600;
            ">Cancel</button>
        </div>
    `;
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // Add event listeners
    document.getElementById('saveBillEditBtn').onclick = function() {
        saveBillEdits(bill);
    };
    
    document.getElementById('cancelBillEditBtn').onclick = function() {
        modal.remove();
    };
    
    // Update remaining amount when received amount changes
    const receivedInput = document.getElementById('editReceivedAmount');
    const settledCheckbox = document.getElementById('editCreditSettled');
    
    if (receivedInput) {
        receivedInput.oninput = function() {
            const received = parseFloat(this.value) || 0;
            const remaining = bill.total - received;
            const remainingInput = document.getElementById('editRemainingAmount');
            
            if (remainingInput) {
                remainingInput.value = '₹' + remaining.toFixed(2);
            }
            
            // Auto-check settled if received equals or exceeds total
            if (settledCheckbox && received >= bill.total) {
                settledCheckbox.checked = true;
                // Update checkbox container styling
                const checkboxContainer = settledCheckbox.closest('div[style*="padding: 10px"]');
                if (checkboxContainer) {
                    checkboxContainer.style.background = '#d4edda';
                    checkboxContainer.style.borderColor = '#28a745';
                }
            } else if (settledCheckbox) {
                settledCheckbox.checked = false;
                const checkboxContainer = settledCheckbox.closest('div[style*="padding: 10px"]');
                if (checkboxContainer) {
                    checkboxContainer.style.background = '#fff';
                    checkboxContainer.style.borderColor = '#ddd';
                }
            }
        };
    }
    
    // Update styling when checkbox is manually toggled
    if (settledCheckbox) {
        settledCheckbox.onchange = function() {
            const checkboxContainer = this.closest('div[style*="padding: 10px"]');
            if (checkboxContainer) {
                if (this.checked) {
                    checkboxContainer.style.background = '#d4edda';
                    checkboxContainer.style.borderColor = '#28a745';
                } else {
                    checkboxContainer.style.background = '#fff';
                    checkboxContainer.style.borderColor = '#ddd';
                }
            }
        };
    }
    
    // Close modal when clicking outside
    modal.onclick = function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    };
}

function saveBillEdits(bill) {
    const newCustomerName = document.getElementById('editCustomerName').value.trim();
    const newCustomerPhone = document.getElementById('editCustomerPhone').value.trim();
    const newPaymentMethod = document.getElementById('editPaymentMethod').value;
    
    // Validation
    if (!newCustomerName) {
        alert('Please enter customer name');
        return;
    }
    
    // Update bill
    bill.customerName = newCustomerName;
    bill.customerPhone = newCustomerPhone || 'N/A';
    bill.paymentMethod = newPaymentMethod;
    
    // Update credit info if payment method is Credit
    if (newPaymentMethod === 'Credit') {
        const receivedInput = document.getElementById('editReceivedAmount');
        const settledCheckbox = document.getElementById('editCreditSettled');
        
        if (receivedInput) {
            const receivedAmount = parseFloat(receivedInput.value) || 0;
            const remainingAmount = bill.total - receivedAmount;
            const isSettled = settledCheckbox ? settledCheckbox.checked : false;
            
            bill.creditInfo = {
                totalAmount: bill.total,
                receivedAmount: receivedAmount,
                remainingAmount: remainingAmount,
                settled: isSettled
            };
        }
    } else {
        // Remove credit info if payment method changed from Credit
        delete bill.creditInfo;
    }
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    // Close modal
    document.getElementById('billEditModal').remove();
    
    // Refresh the current view - check if credit sales view is active
    const creditSummaryBox = document.getElementById('creditSummaryBox');
    const isCreditViewActive = creditSummaryBox && creditSummaryBox.style.display === 'block';
    
    if (isCreditViewActive) {
        // Refresh credit sales view
        showCreditSales();
    } else {
        // Refresh regular view
        const reportDate = document.getElementById('reportDate');
        if (reportDate && reportDate.value) {
            showDateSales();
        } else {
            showDailySales();
        }
    }
    
    alert('Bill updated successfully!\n\n' +
          'Bill: ' + bill.billNumber + '\n' +
          'Customer: ' + newCustomerName + '\n' +
          'Payment: ' + newPaymentMethod);
}

// Credit Sales Functions
function showCreditSales() {
    // Filter only credit sales
    const creditSales = salesData.filter(sale => sale.paymentMethod === 'Credit');
    
    if (creditSales.length === 0) {
        alert('No credit sales found');
        return;
    }
    
    // Hide credit summary box if visible
    const creditSummaryBox = document.getElementById('creditSummaryBox');
    if (creditSummaryBox) {
        creditSummaryBox.style.display = 'none';
    }
    
    // Display credit purchaser boxes
    displayCreditDetailsReport(creditSales);
}

function updateCreditSummary(creditSales) {
    let totalCreditGiven = 0; // Total credit amount given (remaining/unpaid)
    let totalReceived = 0;
    let totalRemaining = 0;
    let settledCount = 0;
    let pendingCount = 0;
    
    console.log('=== Updating Credit Summary ===');
    console.log('Total credit sales:', creditSales.length);
    
    creditSales.forEach((sale, index) => {
        console.log(`\nBill ${index + 1}: ${sale.billNumber}`);
        console.log('  Total:', sale.total);
        
        if (sale.creditInfo) {
            const received = sale.creditInfo.receivedAmount || 0;
            const remaining = sale.creditInfo.remainingAmount || 0;
            const settled = sale.creditInfo.settled || false;
            
            console.log('  Received:', received);
            console.log('  Remaining:', remaining);
            console.log('  Settled:', settled);
            
            // Add to total received
            totalReceived += received;
            
            // If settled, don't add to credit given or remaining
            if (settled) {
                settledCount++;
                console.log('  -> Counted as SETTLED, no credit given');
            } else {
                // Not settled, add remaining to credit given
                totalCreditGiven += remaining;
                totalRemaining += remaining;
                pendingCount++;
                console.log('  -> Credit Given:', remaining);
            }
        } else {
            // No credit info - treat as fully pending (full amount is credit)
            console.log('  NO CREDIT INFO - full amount is credit');
            totalCreditGiven += sale.total;
            totalRemaining += sale.total;
            pendingCount++;
        }
    });
    
    console.log('\n=== Summary Totals ===');
    console.log('Total Credit Given:', totalCreditGiven);
    console.log('Total Received:', totalReceived);
    console.log('Total Remaining:', totalRemaining);
    console.log('Settled Count:', settledCount);
    console.log('Pending Count:', pendingCount);
    console.log('======================\n');
    
    // Update summary cards with error handling
    const elements = {
        creditBillsCount: creditSales.length,
        creditReceivedTotal: '₹' + totalReceived.toFixed(2), // Total credit collected
        creditRemainingTotal: '₹' + totalRemaining.toFixed(2),
        creditSettledCount: settledCount,
        creditPendingCount: pendingCount
    };
    
    Object.keys(elements).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = elements[id];
        } else {
            console.error('Element not found:', id);
        }
    });
    
    console.log('Credit Summary Updated:', {
        totalBills: creditSales.length,
        totalAmount: totalAmount,
        totalReceived: totalReceived,
        totalRemaining: totalRemaining,
        settled: settledCount,
        pending: pendingCount
    });
}

function closeCreditSummary() {
    const creditSummaryBox = document.getElementById('creditSummaryBox');
    if (creditSummaryBox) {
        creditSummaryBox.style.display = 'none';
    }
    // Show all sales again
    showDailySales();
}

// Debug function for credit sales
function debugCreditSales() {
    console.log('=== CREDIT SALES DEBUG ===');
    const creditSales = salesData.filter(sale => sale.paymentMethod === 'Credit');
    console.log('Total credit sales:', creditSales.length);
    
    creditSales.forEach((sale, index) => {
        console.log(`\nBill ${index + 1}: ${sale.billNumber}`);
        console.log('  Total:', sale.total);
        console.log('  Payment Method:', sale.paymentMethod);
        console.log('  Credit Info:', sale.creditInfo);
        
        if (sale.creditInfo) {
            console.log('    - Received:', sale.creditInfo.receivedAmount);
            console.log('    - Remaining:', sale.creditInfo.remainingAmount);
            console.log('    - Settled:', sale.creditInfo.settled);
        } else {
            console.log('    - NO CREDIT INFO!');
        }
    });
    
    console.log('\n=== END DEBUG ===');
}

// Enhanced Daily Sales Report with comprehensive statistics
function showDailySalesEnhanced() {
    const today = new Date().toDateString();
    const todaySales = salesData.filter(sale => new Date(sale.date).toDateString() === today);
    
    // Calculate normal sales summary
    const cashSales = todaySales.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + s.total, 0);
    const upiSales = todaySales.filter(s => s.paymentMethod === 'UPI' || s.paymentMethod === 'GPay').reduce((sum, s) => sum + s.total, 0);
    const cardSales = todaySales.filter(s => s.paymentMethod === 'Card').reduce((sum, s) => sum + s.total, 0);
    const creditSalesTotal = todaySales.filter(s => s.paymentMethod === 'Credit').reduce((sum, s) => sum + s.total, 0);
    const totalOrders = todaySales.length;
    const totalSales = todaySales.reduce((sum, s) => sum + s.total, 0);
    
    // Calculate total quantity sold
    let totalQuantity = 0;
    const productSales = {};
    todaySales.forEach(sale => {
        sale.items.forEach(item => {
            totalQuantity += item.quantity;
            if (!productSales[item.name]) {
                productSales[item.name] = { quantity: 0, revenue: 0 };
            }
            productSales[item.name].quantity += item.quantity;
            productSales[item.name].revenue += item.quantity * item.price;
        });
    });
    
    // Find best product
    let bestProduct = 'N/A';
    let maxRevenue = 0;
    for (const [product, data] of Object.entries(productSales)) {
        if (data.revenue > maxRevenue) {
            maxRevenue = data.revenue;
            bestProduct = product;
        }
    }
    
    // Calculate credit sales summary
    const creditSales = todaySales.filter(s => s.paymentMethod === 'Credit');
    const totalCreditGiven = creditSales.reduce((sum, s) => sum + (s.creditGiven || s.total), 0);
    const totalCreditCollected = creditSales.reduce((sum, s) => sum + (s.creditReceived || 0), 0);
    
    displayEnhancedDailyReport(todaySales, {
        totalSales, totalOrders, cashSales, upiSales, cardSales, creditSalesTotal,
        bestProduct, totalQuantity, totalCreditGiven, totalCreditCollected
    });
}

function displayEnhancedDailyReport(sales, stats) {
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    salesTable.innerHTML = `
        <div style="background: #fff; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #2c3e50;">📅 Daily Sales Report - ${new Date().toLocaleDateString()}</h3>
            
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
                <div style="background: #3498db; color: white; padding: 15px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Sales</div>
                    <div style="font-size: 24px; font-weight: 600; margin-top: 5px;">₹${stats.totalSales.toFixed(2)}</div>
                </div>
                <div style="background: #27ae60; color: white; padding: 15px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Orders</div>
                    <div style="font-size: 24px; font-weight: 600; margin-top: 5px;">${stats.totalOrders}</div>
                </div>
                <div style="background: #f39c12; color: white; padding: 15px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Best Product</div>
                    <div style="font-size: 16px; font-weight: 600; margin-top: 5px;">${stats.bestProduct}</div>
                </div>
                <div style="background: #9b59b6; color: white; padding: 15px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Quantity</div>
                    <div style="font-size: 24px; font-weight: 600; margin-top: 5px;">${stats.totalQuantity.toFixed(2)}</div>
                </div>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
                <div style="background: #ecf0f1; padding: 15px; border-radius: 8px;">
                    <div style="font-size: 14px; color: #7f8c8d;">💵 Cash Sales</div>
                    <div style="font-size: 20px; font-weight: 600; color: #2c3e50; margin-top: 5px;">₹${stats.cashSales.toFixed(2)}</div>
                </div>
                <div style="background: #ecf0f1; padding: 15px; border-radius: 8px;">
                    <div style="font-size: 14px; color: #7f8c8d;">📱 UPI Sales</div>
                    <div style="font-size: 20px; font-weight: 600; color: #2c3e50; margin-top: 5px;">₹${stats.upiSales.toFixed(2)}</div>
                </div>
                <div style="background: #ecf0f1; padding: 15px; border-radius: 8px;">
                    <div style="font-size: 14px; color: #7f8c8d;">💳 Card Sales</div>
                    <div style="font-size: 20px; font-weight: 600; color: #2c3e50; margin-top: 5px;">₹${stats.cardSales.toFixed(2)}</div>
                </div>
                <div style="background: #ecf0f1; padding: 15px; border-radius: 8px;">
                    <div style="font-size: 14px; color: #7f8c8d;">💰 Credit Sales</div>
                    <div style="font-size: 20px; font-weight: 600; color: #2c3e50; margin-top: 5px;">₹${stats.creditSalesTotal.toFixed(2)}</div>
                </div>
            </div>
            
            <div style="background: #fff3cd; border: 2px solid #ffc107; border-radius: 8px; padding: 15px; margin-bottom: 20px;">
                <h4 style="margin-top: 0; color: #856404;">💳 Credit Sales Summary</h4>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
                    <div>
                        <div style="font-size: 14px; color: #856404;">Total Credit Given</div>
                        <div style="font-size: 20px; font-weight: 600; color: #e74c3c;">₹${stats.totalCreditGiven.toFixed(2)}</div>
                    </div>
                    <div>
                        <div style="font-size: 14px; color: #856404;">Total Amount Collected</div>
                        <div style="font-size: 20px; font-weight: 600; color: #27ae60;">₹${stats.totalCreditCollected.toFixed(2)}</div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Display sales table
    displaySalesTable(sales);
}

// Show all sales in a comprehensive table
function showAllSalesTable() {
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    salesTable.innerHTML = `
        <div style="background: #fff; border-radius: 8px; padding: 20px;">
            <h3 style="margin-top: 0; color: #2c3e50;">📋 All Sales Records</h3>
            <div style="margin-bottom: 15px;">
                <input type="text" id="searchSales" placeholder="Search by product, customer, bill number..." 
                    onkeyup="filterSalesTable()" 
                    style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px;">
            </div>
        </div>
    `;
    
    displaySalesTable(salesData);
}

function displaySalesTable(sales) {
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    const tableHTML = `
        <div style="overflow-x: auto; margin-top: 20px;">
            <table style="width: 100%; border-collapse: collapse; background: white;">
                <thead>
                    <tr style="background: #34495e; color: white;">
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Date</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Bill No</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Product</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Qty</th>
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Amount</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Payment</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Customer</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Status</th>
                    </tr>
                </thead>
                <tbody id="salesTableBody">
                </tbody>
            </table>
        </div>
    `;
    
    salesTable.innerHTML += tableHTML;
    
    const tbody = document.getElementById('salesTableBody');
    if (!tbody) return;
    
    // Sort by date (newest first)
    const sortedSales = [...sales].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedSales.forEach(sale => {
        const productNames = sale.items.map(item => item.name).join(', ');
        const totalQty = sale.items.reduce((sum, item) => sum + item.quantity, 0);
        const saleDate = new Date(sale.date).toLocaleDateString();
        
        let statusBadge = '';
        if (sale.paymentMethod === 'Credit') {
            const status = sale.creditPaymentStatus || (sale.creditSettled ? 'Paid' : 'Pending');
            const statusColor = status === 'Paid' ? '#27ae60' : 
                               status === 'Partially Paid' ? '#f39c12' : 
                               status === 'Overdue' ? '#e74c3c' : '#95a5a6';
            statusBadge = `<span style="background: ${statusColor}; color: white; padding: 4px 8px; border-radius: 3px; font-size: 11px;">${status}</span>`;
        } else {
            statusBadge = '<span style="color: #27ae60;">✓ Paid</span>';
        }
        
        const row = document.createElement('tr');
        row.style.borderBottom = '1px solid #e0e0e0';
        row.innerHTML = `
            <td style="padding: 10px; border: 1px solid #e0e0e0;">${saleDate}</td>
            <td style="padding: 10px; border: 1px solid #e0e0e0; font-weight: 600;">${sale.billNumber}</td>
            <td style="padding: 10px; border: 1px solid #e0e0e0;">${productNames}</td>
            <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: center;">${totalQty.toFixed(2)}</td>
            <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: right; font-weight: 600;">
                <input type="number" value="${sale.total.toFixed(2)}" 
                    onchange="updateSalePrice(${sale.id}, this.value)" 
                    style="width: 100px; padding: 5px; border: 1px solid #ddd; border-radius: 3px; text-align: right; font-weight: 600;"
                    step="0.01" min="0">
            </td>
            <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: center;">
                <span style="background: #ecf0f1; padding: 4px 8px; border-radius: 3px; font-size: 12px;">${sale.paymentMethod}</span>
            </td>
            <td style="padding: 10px; border: 1px solid #e0e0e0;">${sale.customerName}<br><small style="color: #7f8c8d;">${sale.customerPhone}</small></td>
            <td style="padding: 10px; border: 1px solid #e0e0e0;">${statusBadge}</td>
        `;
        tbody.appendChild(row);
    });
}

function filterSalesTable() {
    const searchInput = document.getElementById('searchSales');
    if (!searchInput) return;
    
    const searchTerm = searchInput.value.toLowerCase();
    const filteredSales = salesData.filter(sale => {
        const productNames = sale.items.map(item => item.name.toLowerCase()).join(' ');
        const customerName = sale.customerName.toLowerCase();
        const billNumber = sale.billNumber.toLowerCase();
        
        return productNames.includes(searchTerm) || 
               customerName.includes(searchTerm) || 
               billNumber.includes(searchTerm);
    });
    
    displaySalesTable(filteredSales);
}

// Yearly Sales Report
function showYearlySales() {
    const currentYear = new Date().getFullYear();
    const yearlySales = salesData.filter(sale => new Date(sale.date).getFullYear() === currentYear);
    
    // Calculate monthly breakdown
    const monthlyData = {};
    for (let i = 0; i < 12; i++) {
        monthlyData[i] = { sales: 0, orders: 0 };
    }
    
    yearlySales.forEach(sale => {
        const month = new Date(sale.date).getMonth();
        monthlyData[month].sales += sale.total;
        monthlyData[month].orders += 1;
    });
    
    // Find best product of the year
    const productSales = {};
    yearlySales.forEach(sale => {
        sale.items.forEach(item => {
            if (!productSales[item.name]) {
                productSales[item.name] = 0;
            }
            productSales[item.name] += item.quantity * item.price;
        });
    });
    
    let bestProduct = 'N/A';
    let maxRevenue = 0;
    for (const [product, revenue] of Object.entries(productSales)) {
        if (revenue > maxRevenue) {
            maxRevenue = revenue;
            bestProduct = product;
        }
    }
    
    const totalYearlySales = yearlySales.reduce((sum, s) => sum + s.total, 0);
    
    displayYearlyReport(monthlyData, totalYearlySales, bestProduct, currentYear);
}

function displayYearlyReport(monthlyData, totalSales, bestProduct, year) {
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    let monthlyRows = '';
    for (let i = 0; i < 12; i++) {
        monthlyRows += `
            <tr style="border-bottom: 1px solid #e0e0e0;">
                <td style="padding: 10px; border: 1px solid #e0e0e0;">${monthNames[i]} ${year}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: center;">${monthlyData[i].orders}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: right; font-weight: 600;">₹${monthlyData[i].sales.toFixed(2)}</td>
            </tr>
        `;
    }
    
    salesTable.innerHTML = `
        <div style="background: #fff; border-radius: 8px; padding: 20px;">
            <h3 style="margin-top: 0; color: #2c3e50;">📈 Yearly Sales Report - ${year}</h3>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
                <div style="background: #3498db; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 16px; opacity: 0.9;">Total Yearly Sales</div>
                    <div style="font-size: 32px; font-weight: 600; margin-top: 10px;">₹${totalSales.toFixed(2)}</div>
                </div>
                <div style="background: #f39c12; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 16px; opacity: 0.9;">Best Product of the Year</div>
                    <div style="font-size: 24px; font-weight: 600; margin-top: 10px;">${bestProduct}</div>
                </div>
            </div>
            
            <h4 style="color: #2c3e50;">Month-by-Month Comparison</h4>
            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; background: white;">
                    <thead>
                        <tr style="background: #34495e; color: white;">
                            <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Month</th>
                            <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Orders</th>
                            <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Sales</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${monthlyRows}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// Override showDailySales to use enhanced version
const originalShowDailySales = showDailySales;
showDailySales = function() {
    showDailySalesEnhanced();
};

// Initialize filter year dropdown
function initializeFilterYears() {
    const yearSelect = document.getElementById('filterYear');
    if (!yearSelect) return;
    
    const currentYear = new Date().getFullYear();
    const years = new Set();
    
    salesData.forEach(sale => {
        years.add(new Date(sale.date).getFullYear());
    });
    
    // Add current year if not in data
    years.add(currentYear);
    
    // Sort years descending
    const sortedYears = Array.from(years).sort((a, b) => b - a);
    
    yearSelect.innerHTML = '<option value="">All Years</option>';
    sortedYears.forEach(year => {
        yearSelect.innerHTML += `<option value="${year}">${year}</option>`;
    });
}

// Apply filters to sales data
let currentFilteredSales = [];

function applyFilters() {
    const month = document.getElementById('filterMonth').value;
    const product = document.getElementById('filterProduct').value.toLowerCase();
    const paymentMode = document.getElementById('filterPaymentMode').value;
    
    let filtered = [...salesData];
    
    // Month filter
    if (month !== '') {
        filtered = filtered.filter(sale => new Date(sale.date).getMonth() === parseInt(month));
    }
    
    // Product filter
    if (product) {
        filtered = filtered.filter(sale => {
            return sale.items.some(item => item.name.toLowerCase().includes(product));
        });
    }
    
    // Payment mode filter
    if (paymentMode) {
        filtered = filtered.filter(sale => sale.paymentMethod === paymentMode);
    }
    
    currentFilteredSales = filtered;
    
    // If Credit payment is selected, show detailed credit report
    if (paymentMode === 'Credit') {
        displayCreditDetailsReport(filtered);
    } else {
        displaySalesTable(filtered);
    }
    
    alert(`Found ${filtered.length} sales records.`);
}

// Display detailed credit report with individual boxes
function displayCreditDetailsReport(creditSales) {
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    // Calculate totals - FIXED
    const totalCreditGiven = creditSales.reduce((sum, s) => {
        const total = s.total || s.creditGiven || s.creditInfo?.totalAmount || 0;
        return sum + total;
    }, 0);
    
    const totalReceived = creditSales.reduce((sum, s) => {
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        return sum + received;
    }, 0);
    
    const totalPending = creditSales.reduce((sum, s) => {
        const total = s.total || s.creditGiven || s.creditInfo?.totalAmount || 0;
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        const remaining = total - received;
        return sum + (remaining > 0 ? remaining : 0);
    }, 0);
    
    salesTable.innerHTML = `
        <div style="background: #fff; border-radius: 8px; padding: 20px;">
            <h3 style="margin-top: 0; color: #2c3e50;">💳 Credit Purchasers</h3>
            
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px;">
                <div style="background: #e74c3c; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Credit Given</div>
                    <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalCreditGiven.toFixed(2)}</div>
                </div>
                <div style="background: #27ae60; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Received</div>
                    <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalReceived.toFixed(2)}</div>
                </div>
                <div style="background: #f39c12; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Pending</div>
                    <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalPending.toFixed(2)}</div>
                </div>
            </div>
            
            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    <thead>
                        <tr style="background: #34495e; color: white;">
                            <th style="padding: 15px; text-align: left; border: 1px solid #ddd; font-weight: 600;">Customer Name</th>
                            <th style="padding: 15px; text-align: left; border: 1px solid #ddd; font-weight: 600;">Phone</th>
                            <th style="padding: 15px; text-align: left; border: 1px solid #ddd; font-weight: 600;">Bill No</th>
                            <th style="padding: 15px; text-align: left; border: 1px solid #ddd; font-weight: 600;">Date</th>
                            <th style="padding: 15px; text-align: right; border: 1px solid #ddd; font-weight: 600;">Total Amount</th>
                            <th style="padding: 15px; text-align: right; border: 1px solid #ddd; font-weight: 600;">Received</th>
                            <th style="padding: 15px; text-align: right; border: 1px solid #ddd; font-weight: 600;">Pending</th>
                            <th style="padding: 15px; text-align: left; border: 1px solid #ddd; font-weight: 600;">Products</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd; font-weight: 600;">Status</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd; font-weight: 600;">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="creditTableBody">
                    </tbody>
                </table>
            </div>
        </div>
    `;
    
    const tbody = document.getElementById('creditTableBody');
    if (!tbody) return;
    
    // Sort by date (newest first)
    const sortedSales = [...creditSales].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedSales.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const creditGiven = (sale.items && sale.items.length > 0) ? sale.items.reduce((sum, item) => sum + (item.quantity * item.price), 0) : (sale.total || 0);
        const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
        const settled = sale.creditSettled || sale.creditInfo?.settled || sale.creditPaymentStatus === 'Paid';
        const pending = settled ? 0 : (sale.creditRemaining || sale.creditInfo?.remainingAmount || (creditGiven - received));
        
        let status = sale.creditPaymentStatus || (settled ? 'Paid' : 'Pending');
        if (!settled && received > 0 && received < creditGiven) {
            status = 'Partially Paid';
        }
        
        const statusColor = status === 'Paid' ? '#27ae60' : 
                           status === 'Partially Paid' ? '#f39c12' : 
                           status === 'Overdue' ? '#e74c3c' : '#95a5a6';
        
        // Get product list
        const productList = sale.items.map(item => 
            `${item.name} (${item.quantity}×₹${item.price.toFixed(2)})`
        ).join(', ');
        
        const row = document.createElement('tr');
        row.style.borderBottom = '1px solid #e0e0e0';
        row.style.transition = 'background 0.2s';
        row.onmouseover = function() { this.style.background = '#f8f9fa'; };
        row.onmouseout = function() { this.style.background = 'white'; };
        
        row.innerHTML = `
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-weight: 600; color: #2c3e50;">${sale.customerName}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; color: #7f8c8d;">${sale.customerPhone}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-weight: 600; color: #3498db;">${sale.billNumber}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0;">${saleDate}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right;">
                <input type="number" value="${creditGiven.toFixed(2)}" 
                    onchange="updateCreditPrice(${sale.id}, this.value)" 
                    style="width: 100px; padding: 5px; border: 1px solid #ddd; border-radius: 3px; text-align: right; font-weight: 700; color: #e74c3c;"
                    step="0.01" min="0">
            </td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right; font-weight: 700; color: #27ae60;">₹${received.toFixed(2)}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right; font-weight: 700; color: #f39c12;">₹${pending.toFixed(2)}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-size: 13px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${productList}">${productList}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: center;">
                <span style="background: ${statusColor}; color: white; padding: 5px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; display: inline-block;">${status}</span>
            </td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: center;">
                <button onclick="editCreditPurchaser(${sale.id})" style="background: #3498db; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; margin: 2px;">✏️ Edit</button>
                <button onclick="deleteCreditPurchaser(${sale.id})" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; margin: 2px;">🗑️ Delete</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
    
    // Add total row
    const totalRow = document.createElement('tr');
    totalRow.style.background = '#f8f9fa';
    totalRow.style.fontWeight = '700';
    totalRow.innerHTML = `
        <td colspan="4" style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px;">TOTAL:</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; color: #e74c3c; font-size: 16px;">₹${totalCreditGiven.toFixed(2)}</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; color: #27ae60; font-size: 16px;">₹${totalReceived.toFixed(2)}</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; color: #f39c12; font-size: 16px;">₹${totalPending.toFixed(2)}</td>
        <td colspan="3" style="padding: 15px; border: 1px solid #ddd;"></td>
    `;
    tbody.appendChild(totalRow);
}

// Edit credit purchaser
function editCreditPurchaser(saleId) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const creditGiven = (sale.items && sale.items.length > 0) ? sale.items.reduce((sum, item) => sum + (item.quantity * item.price), 0) : (sale.total || 0);
    const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
    
    // Create modal for editing
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 10px; padding: 30px; max-width: 600px; width: 90%; max-height: 90vh; overflow-y: auto;">
            <h3 style="margin-top: 0; color: #2c3e50;">✏️ Edit Credit Purchaser</h3>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Customer Name:</label>
                <input type="text" id="editCustomerName" value="${sale.customerName}" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Customer Phone:</label>
                <input type="tel" id="editCustomerPhone" value="${sale.customerPhone}" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Total Amount (₹):</label>
                <input type="number" id="editTotalAmount" value="${creditGiven}" readonly style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; background: #f8f9fa;">
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Received Amount (₹):</label>
                <input type="number" id="editReceivedAmount" value="${received}" step="0.01" min="0" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Pending Amount (₹):</label>
                <input type="number" id="editPendingAmount" value="${creditGiven - received}" readonly style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; background: #f8f9fa; color: #f39c12; font-weight: 600;">
            </div>
            
            <div style="margin-bottom: 20px;">
                <label style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
                    <input type="checkbox" id="editCreditSettled" ${(sale.creditSettled || sale.creditInfo?.settled || sale.creditPaymentStatus === 'Paid') ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;">
                    <span style="font-weight: 600; color: #2c3e50;">Mark as Fully Settled</span>
                </label>
            </div>
            
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button onclick="closeCreditEditModal()" style="background: #95a5a6; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: 600;">
                    Cancel
                </button>
                <button onclick="saveCreditPurchaserEdit(${saleId})" style="background: #27ae60; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: 600;">
                    Save Changes
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add event listener to update pending amount when received amount changes
    const receivedInput = document.getElementById('editReceivedAmount');
    const pendingInput = document.getElementById('editPendingAmount');
    const settledCheckbox = document.getElementById('editCreditSettled');
    
    receivedInput.addEventListener('input', function() {
        const total = parseFloat(document.getElementById('editTotalAmount').value) || 0;
        const received = parseFloat(this.value) || 0;
        const pending = total - received;
        pendingInput.value = pending.toFixed(2);
        
        // Auto-check settled if received >= total
        if (received >= total) {
            settledCheckbox.checked = true;
        }
    });
}

// Save credit purchaser edit
function saveCreditPurchaserEdit(saleId) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const customerName = document.getElementById('editCustomerName').value.trim();
    const customerPhone = document.getElementById('editCustomerPhone').value.trim();
    const receivedAmount = parseFloat(document.getElementById('editReceivedAmount').value) || 0;
    const settled = document.getElementById('editCreditSettled').checked;
    
    if (!customerName) {
        alert('Please enter customer name');
        return;
    }
    
    // Update sale data
    sale.customerName = customerName;
    sale.customerPhone = customerPhone;
    
    const totalAmount = sale.creditGiven || sale.creditInfo?.totalAmount || sale.total;
    const pendingAmount = totalAmount - receivedAmount;
    
    // Update credit info
    if (sale.creditInfo) {
        sale.creditInfo.receivedAmount = receivedAmount;
        sale.creditInfo.remainingAmount = pendingAmount;
        sale.creditInfo.settled = settled;
    } else {
        sale.creditReceived = receivedAmount;
        sale.creditRemaining = pendingAmount;
        sale.creditSettled = settled;
    }
    
    // Update payment status
    if (settled || receivedAmount >= totalAmount) {
        sale.creditPaymentStatus = 'Paid';
        if (sale.creditInfo) sale.creditInfo.settled = true;
        else sale.creditSettled = true;
    } else if (receivedAmount > 0) {
        sale.creditPaymentStatus = 'Partially Paid';
    } else {
        sale.creditPaymentStatus = 'Pending';
    }
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    // Close modal
    document.querySelectorAll('body > div').forEach(div => {
        if (div.style.position === 'fixed' && div.style.zIndex === '10000') {
            div.remove();
        }
    });
    
    // Refresh display
    showCreditSales();
    
    alert('Credit purchaser updated successfully!');
}

// Close credit edit modal
function closeCreditEditModal() {
    document.querySelectorAll('body > div').forEach(div => {
        if (div.style.position === 'fixed' && div.style.zIndex === '10000') {
            div.remove();
        }
    });
}

// Delete credit purchaser
function deleteCreditPurchaser(saleId) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    if (confirm(`Delete credit record for ${sale.customerName}?\n\nBill: ${sale.billNumber}\nAmount: ₹${(sale.creditGiven || sale.total).toFixed(2)}`)) {
        salesData = salesData.filter(s => s.id !== saleId);
        localStorage.setItem('salesData', JSON.stringify(salesData));
        
        // Refresh display
        showCreditSales();
        
        alert('Credit purchaser deleted successfully!');
    }
}

function clearFilters() {
    document.getElementById('filterMonth').value = '';
    document.getElementById('filterProduct').value = '';
    document.getElementById('filterPaymentMode').value = '';
    
    currentFilteredSales = [];
    showAllSalesTable();
}

// Enhanced Yearly Report with Credit Details
function showYearlySalesEnhanced() {
    const currentYear = new Date().getFullYear();
    const yearlySales = salesData.filter(sale => new Date(sale.date).getFullYear() === currentYear);
    
    // Calculate monthly breakdown
    const monthlyData = {};
    const monthlyCreditData = {};
    for (let i = 0; i < 12; i++) {
        monthlyData[i] = { sales: 0, orders: 0 };
        monthlyCreditData[i] = { given: 0, recovered: 0, pending: 0 };
    }
    
    yearlySales.forEach(sale => {
        const month = new Date(sale.date).getMonth();
        monthlyData[month].sales += sale.total;
        monthlyData[month].orders += 1;
        
        if (sale.paymentMethod === 'Credit') {
            monthlyCreditData[month].given += (sale.creditGiven || sale.total);
            monthlyCreditData[month].recovered += (sale.creditReceived || 0);
            if (!sale.creditSettled && sale.creditPaymentStatus !== 'Paid') {
                monthlyCreditData[month].pending += (sale.creditRemaining || 0);
            }
        }
    });
    
    // Find best product of the year
    const productSales = {};
    yearlySales.forEach(sale => {
        sale.items.forEach(item => {
            if (!productSales[item.name]) {
                productSales[item.name] = 0;
            }
            productSales[item.name] += item.quantity * item.price;
        });
    });
    
    let bestProduct = 'N/A';
    let maxRevenue = 0;
    for (const [product, revenue] of Object.entries(productSales)) {
        if (revenue > maxRevenue) {
            maxRevenue = revenue;
            bestProduct = product;
        }
    }
    
    // Calculate yearly credit totals - FIXED
    const creditSales = yearlySales.filter(s => s.paymentMethod === 'Credit');
    const totalCreditGiven = creditSales.reduce((sum, s) => {
        const total = s.total || s.creditGiven || 0;
        return sum + total;
    }, 0);
    
    const totalRecovered = creditSales.reduce((sum, s) => {
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        return sum + received;
    }, 0);
    
    const totalPending = creditSales.reduce((sum, s) => {
        const total = s.total || s.creditGiven || 0;
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        const remaining = total - received;
        return sum + (remaining > 0 ? remaining : 0);
    }, 0);
    
    // Find highest pending customer
    const customerPending = {};
    creditSales.forEach(sale => {
        if (!sale.creditSettled && sale.creditPaymentStatus !== 'Paid') {
            const customer = sale.customerName;
            if (!customerPending[customer]) {
                customerPending[customer] = { amount: 0, phone: sale.customerPhone };
            }
            customerPending[customer].amount += (sale.creditRemaining || 0);
        }
    });
    
    let highestPendingCustomer = 'N/A';
    let highestPendingAmount = 0;
    for (const [customer, data] of Object.entries(customerPending)) {
        if (data.amount > highestPendingAmount) {
            highestPendingAmount = data.amount;
            highestPendingCustomer = `${customer} (₹${data.amount.toFixed(2)})`;
        }
    }
    
    const totalYearlySales = yearlySales.reduce((sum, s) => sum + s.total, 0);
    
    displayEnhancedYearlyReport(monthlyData, monthlyCreditData, totalYearlySales, bestProduct, currentYear, {
        totalCreditGiven, totalRecovered, totalPending, highestPendingCustomer
    });
}

function displayEnhancedYearlyReport(monthlyData, monthlyCreditData, totalSales, bestProduct, year, creditStats) {
    const salesTable = document.getElementById('salesTable');
    if (!salesTable) return;
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    
    let monthlyRows = '';
    for (let i = 0; i < 12; i++) {
        monthlyRows += `
            <tr style="border-bottom: 1px solid #e0e0e0;">
                <td style="padding: 10px; border: 1px solid #e0e0e0;">${monthNames[i]}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: center;">${monthlyData[i].orders}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: right; font-weight: 600;">₹${monthlyData[i].sales.toFixed(2)}</td>
            </tr>
        `;
    }
    
    let creditMonthlyRows = '';
    for (let i = 0; i < 12; i++) {
        creditMonthlyRows += `
            <tr style="border-bottom: 1px solid #e0e0e0;">
                <td style="padding: 10px; border: 1px solid #e0e0e0;">${monthNames[i]}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: right; color: #e74c3c;">₹${monthlyCreditData[i].given.toFixed(2)}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: right; color: #27ae60;">₹${monthlyCreditData[i].recovered.toFixed(2)}</td>
                <td style="padding: 10px; border: 1px solid #e0e0e0; text-align: right; color: #f39c12;">₹${monthlyCreditData[i].pending.toFixed(2)}</td>
            </tr>
        `;
    }
    
    salesTable.innerHTML = `
        <div style="background: #fff; border-radius: 8px; padding: 20px;">
            <h3 style="margin-top: 0; color: #2c3e50;">📈 Yearly Sales Report - ${year}</h3>
            
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
                <div style="background: #3498db; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 16px; opacity: 0.9;">Total Yearly Sales</div>
                    <div style="font-size: 32px; font-weight: 600; margin-top: 10px;">₹${totalSales.toFixed(2)}</div>
                </div>
                <div style="background: #f39c12; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                    <div style="font-size: 16px; opacity: 0.9;">Best Product of the Year</div>
                    <div style="font-size: 24px; font-weight: 600; margin-top: 10px;">${bestProduct}</div>
                </div>
            </div>
            
            <h4 style="color: #2c3e50; margin-top: 30px;">📊 Month-by-Month Sales Comparison</h4>
            <div style="overflow-x: auto; margin-bottom: 30px;">
                <table style="width: 100%; border-collapse: collapse; background: white;">
                    <thead>
                        <tr style="background: #34495e; color: white;">
                            <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Month</th>
                            <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Orders</th>
                            <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Sales</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${monthlyRows}
                    </tbody>
                </table>
            </div>
            
            <div style="background: #fff3cd; border: 2px solid #ffc107; border-radius: 8px; padding: 20px; margin-top: 30px;">
                <h4 style="margin-top: 0; color: #856404;">💳 Yearly Credit Summary</h4>
                
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 20px;">
                    <div style="background: white; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 13px; color: #7f8c8d; margin-bottom: 5px;">Total Credit Given</div>
                        <div style="font-size: 24px; font-weight: 600; color: #e74c3c;">₹${creditStats.totalCreditGiven.toFixed(2)}</div>
                    </div>
                    <div style="background: white; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 13px; color: #7f8c8d; margin-bottom: 5px;">Total Recovered</div>
                        <div style="font-size: 24px; font-weight: 600; color: #27ae60;">₹${creditStats.totalRecovered.toFixed(2)}</div>
                    </div>
                    <div style="background: white; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 13px; color: #7f8c8d; margin-bottom: 5px;">Total Pending</div>
                        <div style="font-size: 24px; font-weight: 600; color: #f39c12;">₹${creditStats.totalPending.toFixed(2)}</div>
                    </div>
                    <div style="background: white; padding: 15px; border-radius: 8px; text-align: center;">
                        <div style="font-size: 13px; color: #7f8c8d; margin-bottom: 5px;">Highest Pending</div>
                        <div style="font-size: 14px; font-weight: 600; color: #e74c3c; margin-top: 5px;">${creditStats.highestPendingCustomer}</div>
                    </div>
                </div>
                
                <h4 style="color: #856404; margin-top: 20px;">Monthly Credit Comparison</h4>
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; background: white;">
                        <thead>
                            <tr style="background: #856404; color: white;">
                                <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Month</th>
                                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Credit Given</th>
                                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Recovered</th>
                                <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Pending</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${creditMonthlyRows}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// Override showYearlySales to use enhanced version
showYearlySales = function() {
    showYearlySalesEnhanced();
};

// Export to PDF function
function exportToPDF() {
    alert('PDF Export Feature\n\nTo implement full PDF export, you would need to:\n1. Include a library like jsPDF or html2pdf.js\n2. Add the library via CDN in your HTML\n\nFor now, you can use Print (Ctrl+P) to save as PDF.');
    
    // Open print dialog as alternative
    window.print();
}

// Export to Excel function
function exportToExcel() {
    const dataToExport = currentFilteredSales.length > 0 ? currentFilteredSales : salesData;
    
    if (dataToExport.length === 0) {
        alert('No data to export!');
        return;
    }
    
    // Create CSV content
    let csv = 'Date,Bill Number,Customer Name,Customer Phone,Product,Quantity,Price,Total,Payment Method,Status,Remarks\n';
    
    dataToExport.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const status = sale.paymentMethod === 'Credit' ? 
            (sale.creditPaymentStatus || (sale.creditSettled ? 'Paid' : 'Pending')) : 'Paid';
        
        sale.items.forEach(item => {
            csv += `"${saleDate}","${sale.billNumber}","${sale.customerName}","${sale.customerPhone}","${item.name}",${item.quantity},${item.price},${sale.total},"${sale.paymentMethod}","${status}","${sale.remarks || '-'}"\n`;
        });
    });
    
    // Create download link
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `sales_report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert('Sales data exported to Excel (CSV format)!\nFile downloaded successfully.');
}

// Initialize filters when reports section loads
const originalLoadReports = loadReports;
loadReports = function() {
    originalLoadReports();
    initializeFilterYears();
};

// Update sale price inline
function updateSalePrice(saleId, newPrice) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) {
        alert('Please enter a valid price (0 or greater)');
        // Refresh to restore original value
        showAllSalesTable();
        return;
    }
    
    // Update sale total
    sale.total = price;
    
    // If credit sale, update credit amounts
    if (sale.paymentMethod === 'Credit') {
        if (sale.creditInfo) {
            sale.creditInfo.totalAmount = price;
            const received = sale.creditInfo.receivedAmount || 0;
            sale.creditInfo.remainingAmount = price - received;
        } else {
            sale.creditGiven = price;
            const received = sale.creditReceived || 0;
            sale.creditRemaining = price - received;
        }
    }
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    console.log(`Price updated for ${sale.billNumber}: ₹${price.toFixed(2)}`);
}

// Update credit price inline
function updateCreditPrice(saleId, newPrice) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const price = parseFloat(newPrice);
    if (isNaN(price) || price < 0) {
        alert('Please enter a valid price (0 or greater)');
        // Refresh to restore original value
        showCreditSales();
        return;
    }
    
    // Update sale total
    sale.total = price;
    
    // Update credit amounts
    if (sale.creditInfo) {
        sale.creditInfo.totalAmount = price;
        const received = sale.creditInfo.receivedAmount || 0;
        sale.creditInfo.remainingAmount = price - received;
    } else {
        sale.creditGiven = price;
        const received = sale.creditReceived || 0;
        sale.creditRemaining = price - received;
    }
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    // Refresh the credit sales view
    showCreditSales();
    
    console.log(`Credit price updated for ${sale.billNumber}: ₹${price.toFixed(2)}`);
}

// ==================== SALES REPORTS ====================

// Show Today's Sales
function showTodaySales() {
    const today = new Date().toDateString();
    const todaySales = salesData.filter(sale => new Date(sale.date).toDateString() === today);
    
    displaySalesReport(todaySales, "Today's Sales");
}

// Show Weekly Sales
function showWeeklySales() {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const weeklySales = salesData.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate >= weekAgo && saleDate <= today;
    });
    
    displaySalesReport(weeklySales, "Weekly Sales (Last 7 Days)");
}

// Show Monthly Sales
function showMonthlySales() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const monthlySales = salesData.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate.getMonth() === currentMonth && saleDate.getFullYear() === currentYear;
    });
    
    displaySalesReport(monthlySales, "Monthly Sales");
}

// Store current report data for download
let currentReportData = [];
let currentReportTitle = '';

// Display Sales Report in Table Format
function displaySalesReport(sales, title) {
    const display = document.getElementById('salesReportDisplay');
    if (!display) return;
    
    // Store for download
    currentReportData = sales;
    currentReportTitle = title;
    
    const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalBills = sales.length;
    
    // Calculate payment method breakdown
    const cashSales = sales.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + s.total, 0);
    const upiSales = sales.filter(s => s.paymentMethod === 'UPI').reduce((sum, s) => sum + s.total, 0);
    const cardSales = sales.filter(s => s.paymentMethod === 'Card').reduce((sum, s) => sum + s.total, 0);
    const creditSales = sales.filter(s => s.paymentMethod === 'Credit').reduce((sum, s) => sum + s.total, 0);
    
    // Calculate credit advance and pending
    const creditTransactions = sales.filter(s => s.paymentMethod === 'Credit');
    const creditAdvanceReceived = creditTransactions.reduce((sum, s) => {
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        return sum + received;
    }, 0);
    const creditPending = creditTransactions.reduce((sum, s) => {
        const total = s.total || s.creditGiven || s.creditInfo?.totalAmount || 0;
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        const remaining = total - received;
        return sum + (remaining > 0 ? remaining : 0);
    }, 0);
    
    display.innerHTML = `
        <div style="margin-bottom: 20px;">
            <h3 style="margin: 0; color: #2c3e50;">${title}</h3>
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px;">
            <div style="background: #3498db; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                <div style="font-size: 14px; opacity: 0.9;">Total Sales</div>
                <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalSales.toFixed(2)}</div>
            </div>
            <div style="background: #27ae60; color: white; padding: 20px; border-radius: 8px;">
                <div style="text-align: center; margin-bottom: 15px;">
                    <div style="font-size: 14px; opacity: 0.9;">Total Bills</div>
                    <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">${totalBills}</div>
                </div>
                
                <!-- Payment Method Circles -->
                <div style="display: flex; justify-content: center; gap: 12px; flex-wrap: wrap;">
                    <!-- Cash Circle -->
                    <div style="text-align: center;">
                        <div style="position: relative; width: 40px; height: 40px; margin: 0 auto;">
                            <svg width="40" height="40" style="transform: rotate(-90deg);">
                                <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3"></circle>
                                <circle class="cashCircleReport" cx="20" cy="20" r="16" fill="none" stroke="white" stroke-width="3" 
                                    stroke-dasharray="100" stroke-dashoffset="100" 
                                    style="transition: stroke-dashoffset 0.5s ease; stroke-linecap: round;"></circle>
                            </svg>
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px;">💵</div>
                        </div>
                        <div style="font-size: 10px; margin-top: 4px; opacity: 0.9;">Cash</div>
                        <div class="cashBillsReport" style="font-size: 12px; font-weight: 700;">0</div>
                    </div>
                    
                    <!-- UPI Circle -->
                    <div style="text-align: center;">
                        <div style="position: relative; width: 40px; height: 40px; margin: 0 auto;">
                            <svg width="40" height="40" style="transform: rotate(-90deg);">
                                <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3"></circle>
                                <circle class="upiCircleReport" cx="20" cy="20" r="16" fill="none" stroke="white" stroke-width="3" 
                                    stroke-dasharray="100" stroke-dashoffset="100" 
                                    style="transition: stroke-dashoffset 0.5s ease; stroke-linecap: round;"></circle>
                            </svg>
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px;">📱</div>
                        </div>
                        <div style="font-size: 10px; margin-top: 4px; opacity: 0.9;">UPI</div>
                        <div class="upiBillsReport" style="font-size: 12px; font-weight: 700;">0</div>
                    </div>
                    
                    <!-- Card Circle -->
                    <div style="text-align: center;">
                        <div style="position: relative; width: 40px; height: 40px; margin: 0 auto;">
                            <svg width="40" height="40" style="transform: rotate(-90deg);">
                                <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3"></circle>
                                <circle class="cardCircleReport" cx="20" cy="20" r="16" fill="none" stroke="white" stroke-width="3" 
                                    stroke-dasharray="100" stroke-dashoffset="100" 
                                    style="transition: stroke-dashoffset 0.5s ease; stroke-linecap: round;"></circle>
                            </svg>
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px;">💳</div>
                        </div>
                        <div style="font-size: 10px; margin-top: 4px; opacity: 0.9;">Card</div>
                        <div class="cardBillsReport" style="font-size: 12px; font-weight: 700;">0</div>
                    </div>
                    
                    <!-- Credit Circle -->
                    <div style="text-align: center;">
                        <div style="position: relative; width: 40px; height: 40px; margin: 0 auto;">
                            <svg width="40" height="40" style="transform: rotate(-90deg);">
                                <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3"></circle>
                                <circle class="creditCircleReport" cx="20" cy="20" r="16" fill="none" stroke="white" stroke-width="3" 
                                    stroke-dasharray="100" stroke-dashoffset="100" 
                                    style="transition: stroke-dashoffset 0.5s ease; stroke-linecap: round;"></circle>
                            </svg>
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-size: 12px;">🔖</div>
                        </div>
                        <div style="font-size: 10px; margin-top: 4px; opacity: 0.9;">Credit</div>
                        <div class="creditBillsReport" style="font-size: 12px; font-weight: 700;">0</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div style="background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 30px;">
            <h4 style="margin: 0 0 15px 0; color: #2c3e50;">💳 Payment Method Breakdown</h4>
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 15px;">
                <div style="background: #2ecc71; color: white; padding: 15px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 12px; opacity: 0.9;">💵 Cash Sales</div>
                    <div style="font-size: 20px; font-weight: 600; margin-top: 8px;">₹${cashSales.toFixed(2)}</div>
                </div>
                <div style="background: #9b59b6; color: white; padding: 15px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 12px; opacity: 0.9;">📱 UPI Sales</div>
                    <div style="font-size: 20px; font-weight: 600; margin-top: 8px;">₹${upiSales.toFixed(2)}</div>
                </div>
                <div style="background: #3498db; color: white; padding: 15px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 12px; opacity: 0.9;">💳 Card Sales</div>
                    <div style="font-size: 20px; font-weight: 600; margin-top: 8px;">₹${cardSales.toFixed(2)}</div>
                </div>
                <div style="background: #e67e22; color: white; padding: 15px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 12px; opacity: 0.9;">🔖 Credit Sales</div>
                    <div style="font-size: 20px; font-weight: 600; margin-top: 8px;">₹${creditSales.toFixed(2)}</div>
                </div>
            </div>
            
            <!-- Credit Sales Breakdown -->
            ${creditSales > 0 ? `
            <div style="background: #fff3cd; border: 2px solid #ffc107; border-radius: 8px; padding: 15px; margin-top: 15px;">
                <h5 style="margin: 0 0 12px 0; color: #856404; font-size: 14px;">🔖 Credit Sales Details:</h5>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
                    <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                        <div style="font-size: 11px; color: #856404; margin-bottom: 5px;">💳 Total Credit</div>
                        <div style="font-size: 18px; font-weight: 700; color: #e74c3c;">₹${creditSales.toFixed(2)}</div>
                    </div>
                    <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                        <div style="font-size: 11px; color: #856404; margin-bottom: 5px;">💰 Advance Received</div>
                        <div style="font-size: 18px; font-weight: 700; color: #27ae60;">₹${creditAdvanceReceived.toFixed(2)}</div>
                    </div>
                    <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                        <div style="font-size: 11px; color: #856404; margin-bottom: 5px;">⏳ Pending Amount</div>
                        <div style="font-size: 18px; font-weight: 700; color: #f39c12;">₹${creditPending.toFixed(2)}</div>
                    </div>
                </div>
                <div style="margin-top: 10px; padding: 8px; background: #e3f2fd; border-radius: 4px; text-align: center; font-size: 12px; color: #1565c0;">
                    <strong>Collection Rate:</strong> ${creditSales > 0 ? ((creditAdvanceReceived / creditSales) * 100).toFixed(1) : 0}% collected
                </div>
            </div>
            ` : ''}
        </div>
        
        <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <thead>
                    <tr style="background: #34495e; color: white;">
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Date</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Bill No</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Customer</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Phone</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Products</th>
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Amount</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Payment</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Action</th>
                    </tr>
                </thead>
                <tbody id="salesReportBody">
                </tbody>
            </table>
        </div>
    `;
    
    const tbody = document.getElementById('salesReportBody');
    if (!tbody) return;
    
    if (sales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="padding: 30px; text-align: center; color: #7f8c8d;">No sales found for this period</td></tr>';
        return;
    }
    
    // Sort by date (newest first)
    const sortedSales = [...sales].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedSales.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const productNames = sale.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        
        const row = document.createElement('tr');
        row.style.borderBottom = '1px solid #e0e0e0';
        row.onmouseover = function() { this.style.background = '#f8f9fa'; };
        row.onmouseout = function() { this.style.background = 'white'; };
        
        row.innerHTML = `
            <td style="padding: 12px; border: 1px solid #e0e0e0;">${saleDate}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-weight: 600; color: #3498db;">${sale.billNumber}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0;">${sale.customerName}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0;">${sale.customerPhone}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-size: 13px;">${productNames}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right; font-weight: 600;">₹${sale.total.toFixed(2)}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: center;">
                <span style="background: #ecf0f1; padding: 4px 8px; border-radius: 3px; font-size: 12px;">${sale.paymentMethod}</span>
            </td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: center;">
                <button onclick="deleteSale(${sale.id})" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">🗑️ Delete</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
    
    // Add total row
    const totalRow = document.createElement('tr');
    totalRow.style.background = '#f8f9fa';
    totalRow.style.fontWeight = '700';
    totalRow.innerHTML = `
        <td colspan="5" style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px;">TOTAL:</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px; color: #27ae60;">₹${totalSales.toFixed(2)}</td>
        <td colspan="2" style="padding: 15px; border: 1px solid #ddd;"></td>
    `;
    tbody.appendChild(totalRow);
    
    // Update payment method circles in Total Bills box
    const cashBillsCount = sales.filter(s => s.paymentMethod === 'Cash').length;
    const upiBillsCount = sales.filter(s => s.paymentMethod === 'UPI').length;
    const cardBillsCount = sales.filter(s => s.paymentMethod === 'Card').length;
    const creditBillsCount = sales.filter(s => s.paymentMethod === 'Credit').length;
    const totalBillsForCircles = sales.length || 1;
    
    updateReportCircle('cashCircleReport', 'cashBillsReport', cashBillsCount, totalBillsForCircles);
    updateReportCircle('upiCircleReport', 'upiBillsReport', upiBillsCount, totalBillsForCircles);
    updateReportCircle('cardCircleReport', 'cardBillsReport', cardBillsCount, totalBillsForCircles);
    updateReportCircle('creditCircleReport', 'creditBillsReport', creditBillsCount, totalBillsForCircles);
}

// Helper function to update report circles
function updateReportCircle(circleClass, countClass, count, total) {
    const circles = document.getElementsByClassName(circleClass);
    const counts = document.getElementsByClassName(countClass);
    
    const circumference = 2 * Math.PI * 16;
    const percentage = (count / total) * 100;
    const offset = circumference - (percentage / 100) * circumference;
    
    for (let circle of circles) {
        circle.style.strokeDashoffset = offset;
    }
    
    for (let countEl of counts) {
        countEl.textContent = count;
    }
}

// Send to Accounts Section
function sendToAccounts() {
    if (currentReportData.length === 0) {
        alert('No sales data to send!');
        return;
    }
    
    // Calculate the month from current report data
    const firstSale = currentReportData[0];
    const saleDate = new Date(firstSale.date);
    const month = saleDate.getMonth();
    const year = saleDate.getFullYear();
    
    // Switch to accounts section
    showSection('accounts');
    
    // Wait for section to load, then set the month/year and load data
    setTimeout(() => {
        const monthSelect = document.getElementById('accountsMonth');
        const yearSelect = document.getElementById('accountsYear');
        
        if (monthSelect && yearSelect) {
            monthSelect.value = month;
            yearSelect.value = year;
            loadAccountsData();
        }
        
        alert(`✓ Sales data sent to Accounts!\n\nMonth: ${new Date(year, month).toLocaleString('default', { month: 'long' })} ${year}\nTotal Bills: ${currentReportData.length}\n\nAccounts section will now calculate profit/loss.`);
    }, 500);
}

// Download Current Report as PDF
function downloadCurrentReport(title) {
    if (currentReportData.length === 0) {
        alert('No data to download!');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l', 'mm', 'a4');
    
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text(currentReportTitle, 14, 15);
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 22);
    
    const totalSales = currentReportData.reduce((sum, sale) => sum + sale.total, 0);
    const cashSales = currentReportData.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + s.total, 0);
    const upiSales = currentReportData.filter(s => s.paymentMethod === 'UPI').reduce((sum, s) => sum + s.total, 0);
    const cardSales = currentReportData.filter(s => s.paymentMethod === 'Card').reduce((sum, s) => sum + s.total, 0);
    const creditSales = currentReportData.filter(s => s.paymentMethod === 'Credit').reduce((sum, s) => sum + s.total, 0);
    
    doc.text(`Total Bills: ${currentReportData.length} | Total Sales: ₹${totalSales.toFixed(2)}`, 14, 28);
    doc.text(`Cash: ₹${cashSales.toFixed(2)} | UPI: ₹${upiSales.toFixed(2)} | Card: ₹${cardSales.toFixed(2)} | Credit: ₹${creditSales.toFixed(2)}`, 14, 34);
    
    const tableData = [];
    currentReportData.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const billNumber = sale.billNumber;
        const customerName = sale.customerName || 'Walk-in';
        const customerPhone = sale.customerPhone || 'N/A';
        const billTotal = '₹' + sale.total.toFixed(2);
        const paymentMethod = sale.paymentMethod;
        
        let itemsSummary = '';
        if (sale.items && sale.items.length > 0) {
            itemsSummary = sale.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        } else {
            itemsSummary = 'No items';
        }
        
        tableData.push([
            saleDate,
            billNumber,
            customerName,
            customerPhone,
            itemsSummary,
            billTotal,
            paymentMethod
        ]);
    });
    
    doc.autoTable({
        startY: 40,
        head: [['Date', 'Bill No', 'Customer', 'Phone', 'Items', 'Total', 'Payment']],
        body: tableData,
        theme: 'grid',
        styles: {
            fontSize: 8,
            cellPadding: 2
        },
        headStyles: {
            fillColor: [52, 73, 94],
            textColor: 255,
            fontStyle: 'bold',
            halign: 'center'
        },
        columnStyles: {
            0: { cellWidth: 22 },
            1: { cellWidth: 25 },
            2: { cellWidth: 35 },
            3: { cellWidth: 25 },
            4: { cellWidth: 80 },
            5: { cellWidth: 22, halign: 'right' },
            6: { cellWidth: 20, halign: 'center' }
        },
        alternateRowStyles: {
            fillColor: [245, 245, 245]
        }
    });
    
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.text(`Total Sales: ₹${totalSales.toFixed(2)}`, 14, finalY);
    
    const fileName = `${currentReportTitle.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    alert(`✓ Report downloaded!\n\nFile: ${fileName}\nTotal Bills: ${currentReportData.length}\nTotal Sales: ₹${totalSales.toFixed(2)}`);
}

// Show Credit Purchasers
function showCreditPurchasers() {
    const creditSales = salesData.filter(sale => sale.paymentMethod === 'Credit');
    
    const display = document.getElementById('salesReportDisplay');
    if (!display) return;
    
    // Calculate totals - FIXED
    const totalCreditGiven = creditSales.reduce((sum, s) => {
        const total = s.total || s.creditGiven || s.creditInfo?.totalAmount || 0;
        return sum + total;
    }, 0);
    
    const totalReceived = creditSales.reduce((sum, s) => {
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        return sum + received;
    }, 0);
    
    const totalPending = creditSales.reduce((sum, s) => {
        const total = s.total || s.creditGiven || s.creditInfo?.totalAmount || 0;
        const received = s.creditReceived || s.creditInfo?.receivedAmount || 0;
        const remaining = total - received;
        return sum + (remaining > 0 ? remaining : 0);
    }, 0);
    
    display.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
            <h3 style="margin: 0; color: #2c3e50;">💳 Credit Purchasers</h3>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="clearSalesReport()" style="background: #95a5a6; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px; display: flex; align-items: center; gap: 5px;">
                    🗑️ Clear Report
                </button>
                <button onclick="clearAllSalesData()" style="background: #e74c3c; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px; display: flex; align-items: center; gap: 5px; font-weight: 600;">
                    ⚠️ Clear All Data
                </button>
            </div>
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 30px;">
            <div style="background: #e74c3c; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                <div style="font-size: 14px; opacity: 0.9;">💳 Total Credit Amount</div>
                <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalCreditGiven.toFixed(2)}</div>
                <div style="font-size: 12px; opacity: 0.8; margin-top: 5px;">Total bills on credit</div>
            </div>
            <div style="background: #27ae60; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                <div style="font-size: 14px; opacity: 0.9;">💰 Advance/Received</div>
                <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalReceived.toFixed(2)}</div>
                <div style="font-size: 12px; opacity: 0.8; margin-top: 5px;">Amount collected</div>
            </div>
            <div style="background: #f39c12; color: white; padding: 20px; border-radius: 8px; text-align: center;">
                <div style="font-size: 14px; opacity: 0.9;">⏳ Pending Amount</div>
                <div style="font-size: 28px; font-weight: 600; margin-top: 10px;">₹${totalPending.toFixed(2)}</div>
                <div style="font-size: 12px; opacity: 0.8; margin-top: 5px;">Yet to collect</div>
            </div>
        </div>
        
        <div style="overflow-x: auto;">
            <table style="width: 100%; border-collapse: collapse; background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <thead>
                    <tr style="background: #34495e; color: white;">
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Date</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Bill No</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Customer</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Phone</th>
                        <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Products</th>
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">💳 Total Amount</th>
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">💰 Advance/Received</th>
                        <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">⏳ Pending</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Status</th>
                        <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Action</th>
                    </tr>
                </thead>
                <tbody id="creditPurchasersBody">
                </tbody>
            </table>
        </div>
    `;
    
    const tbody = document.getElementById('creditPurchasersBody');
    if (!tbody) return;
    
    if (creditSales.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="padding: 30px; text-align: center; color: #7f8c8d;">No credit sales found</td></tr>';
        return;
    }
    
    // Sort by date (newest first)
    const sortedSales = [...creditSales].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedSales.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const creditGiven = (sale.items && sale.items.length > 0) ? sale.items.reduce((sum, item) => sum + (item.quantity * item.price), 0) : (sale.total || 0);
        const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
        const settled = sale.creditSettled || sale.creditInfo?.settled || sale.creditPaymentStatus === 'Paid';
        const pending = settled ? 0 : (sale.creditRemaining || sale.creditInfo?.remainingAmount || (creditGiven - received));
        
        let status = sale.creditPaymentStatus || (settled ? 'Paid' : 'Pending');
        if (!settled && received > 0 && received < creditGiven) {
            status = 'Partially Paid';
        }
        
        const statusColor = status === 'Paid' ? '#27ae60' : 
                           status === 'Partially Paid' ? '#f39c12' : 
                           status === 'Overdue' ? '#e74c3c' : '#95a5a6';
        
        // Make Partially Paid text bold and larger
        const statusFontSize = status === 'Partially Paid' ? '13px' : '12px';
        const statusFontWeight = status === 'Partially Paid' ? '700' : '600';
        
        const productNames = sale.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        
        const row = document.createElement('tr');
        row.style.borderBottom = '1px solid #e0e0e0';
        row.onmouseover = function() { this.style.background = '#f8f9fa'; };
        row.onmouseout = function() { this.style.background = 'white'; };
        
        row.innerHTML = `
            <td style="padding: 12px; border: 1px solid #e0e0e0;">${saleDate}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-weight: 600; color: #3498db;">${sale.billNumber}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-weight: 600;">${sale.customerName}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0;">${sale.customerPhone}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; font-size: 13px;">${productNames}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right; font-weight: 700; color: #e74c3c;">₹${creditGiven.toFixed(2)}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right;">
                <input type="number" value="${received.toFixed(2)}" 
                    onchange="updateCreditReceived(${sale.id}, this.value)" 
                    style="width: 100px; padding: 6px; border: 1px solid #27ae60; border-radius: 4px; text-align: right; font-weight: 700; color: #27ae60; background: #f0fff4;"
                    step="0.01" min="0" max="${creditGiven}">
            </td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: right; font-weight: 700; color: #f39c12;">₹${pending.toFixed(2)}</td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: center;">
                <span style="background: ${statusColor}; color: white; padding: 6px 12px; border-radius: 4px; font-size: ${statusFontSize}; font-weight: ${statusFontWeight};">${status}</span>
            </td>
            <td style="padding: 12px; border: 1px solid #e0e0e0; text-align: center;">
                <button onclick="deleteSale(${sale.id})" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">🗑️ Delete</button>
            </td>
        `;
        
        tbody.appendChild(row);
    });
    
    // Add total row
    const totalRow = document.createElement('tr');
    totalRow.style.background = '#f8f9fa';
    totalRow.style.fontWeight = '700';
    totalRow.innerHTML = `
        <td colspan="5" style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px;">TOTAL:</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px; color: #e74c3c;">₹${totalCreditGiven.toFixed(2)}</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px; color: #27ae60;">₹${totalReceived.toFixed(2)}</td>
        <td style="padding: 15px; border: 1px solid #ddd; text-align: right; font-weight: 700; font-size: 16px; color: #f39c12;">₹${totalPending.toFixed(2)}</td>
        <td style="padding: 15px; border: 1px solid #ddd;"></td>
    `;
    tbody.appendChild(totalRow);
}

// Edit Credit Purchaser (Simple version for reports)
function editCreditPurchaserSimple(saleId) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const creditGiven = (sale.items && sale.items.length > 0) ? sale.items.reduce((sum, item) => sum + (item.quantity * item.price), 0) : (sale.total || 0);
    const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
    
    // Create modal
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 10px; padding: 30px; max-width: 500px; width: 90%;">
            <h3 style="margin-top: 0; color: #2c3e50;">✏️ Edit Credit Payment</h3>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Customer: ${sale.customerName}</label>
                <label style="display: block; margin-bottom: 5px; color: #7f8c8d;">Bill: ${sale.billNumber}</label>
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Total Amount (₹):</label>
                <input type="number" id="editCreditTotal" value="${creditGiven}" readonly style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; background: #f8f9fa; font-weight: 600;">
            </div>
            
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Received Amount (₹):</label>
                <input type="number" id="editCreditReceived" value="${received}" step="0.01" min="0" style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            
            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; color: #2c3e50;">Pending Amount (₹):</label>
                <input type="number" id="editCreditPending" value="${creditGiven - received}" readonly style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 4px; background: #f8f9fa; color: #f39c12; font-weight: 600;">
            </div>
            
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button onclick="closeCreditEditModalSimple()" style="background: #95a5a6; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: 600;">Cancel</button>
                <button onclick="saveCreditEditSimple(${saleId})" style="background: #27ae60; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-weight: 600;">Save</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Auto-calculate pending
    const receivedInput = document.getElementById('editCreditReceived');
    const pendingInput = document.getElementById('editCreditPending');
    
    receivedInput.addEventListener('input', function() {
        const total = parseFloat(document.getElementById('editCreditTotal').value) || 0;
        const received = parseFloat(this.value) || 0;
        pendingInput.value = (total - received).toFixed(2);
    });
}

// Save Credit Edit
function saveCreditEditSimple(saleId) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const receivedAmount = parseFloat(document.getElementById('editCreditReceived').value) || 0;
    const totalAmount = sale.creditGiven || sale.creditInfo?.totalAmount || sale.total;
    const pendingAmount = totalAmount - receivedAmount;
    
    // Update credit info
    if (sale.creditInfo) {
        sale.creditInfo.receivedAmount = receivedAmount;
        sale.creditInfo.remainingAmount = pendingAmount;
        sale.creditInfo.settled = (receivedAmount >= totalAmount);
    } else {
        sale.creditReceived = receivedAmount;
        sale.creditRemaining = pendingAmount;
        sale.creditSettled = (receivedAmount >= totalAmount);
    }
    
    // Update payment status
    if (receivedAmount >= totalAmount) {
        sale.creditPaymentStatus = 'Paid';
    } else if (receivedAmount > 0) {
        sale.creditPaymentStatus = 'Partially Paid';
    } else {
        sale.creditPaymentStatus = 'Pending';
    }
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    
    // Close modal
    closeCreditEditModalSimple();
    
    // Refresh display
    showCreditPurchasers();
    
    alert('Credit payment updated successfully!');
}

// Close modal
function closeCreditEditModalSimple() {
    document.querySelectorAll('body > div').forEach(div => {
        if (div.style.position === 'fixed' && div.style.zIndex === '10000') {
            div.remove();
        }
    });
}

// Update Credit Received Amount (Inline Editing)
function updateCreditReceived(saleId, newReceived) {
    console.log('updateCreditReceived called:', saleId, newReceived);
    
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        console.error('Sale not found with ID:', saleId);
        return;
    }
    
    console.log('Found sale:', sale);
    
    const receivedAmount = parseFloat(newReceived) || 0;
    
    // ALWAYS calculate total from items (ignore stored values)
    let totalAmount = 0;
    if (sale.items && sale.items.length > 0) {
        totalAmount = sale.items.reduce((sum, item) => {
            return sum + (item.quantity * item.price);
        }, 0);
        console.log(`✓ Calculated total from items: ₹${totalAmount}`);
        
        // Fix the stored values
        sale.total = totalAmount;
        sale.creditGiven = totalAmount;
        if (sale.creditInfo) {
            sale.creditInfo.totalAmount = totalAmount;
        }
    } else {
        // Fallback if no items
        totalAmount = sale.total || 0;
        console.log(`⚠ No items found, using stored total: ₹${totalAmount}`);
    }
    
    console.log('Amounts - Total:', totalAmount, 'Received:', receivedAmount);
    
    // Validate
    if (receivedAmount < 0) {
        alert('Received amount cannot be negative!');
        showCreditPurchasers();
        return;
    }
    
    if (receivedAmount > totalAmount) {
        if (!confirm(`Received amount (₹${receivedAmount.toFixed(2)}) is greater than total (₹${totalAmount.toFixed(2)}). Continue?`)) {
            showCreditPurchasers();
            return;
        }
    }
    
    const pendingAmount = totalAmount - receivedAmount;
    
    // Update both credit structures to ensure compatibility
    if (sale.creditInfo) {
        sale.creditInfo.receivedAmount = receivedAmount;
        sale.creditInfo.remainingAmount = pendingAmount;
        sale.creditInfo.settled = (receivedAmount >= totalAmount);
    }
    
    // Also update the direct properties
    sale.creditGiven = totalAmount;
    sale.creditReceived = receivedAmount;
    sale.creditRemaining = pendingAmount;
    sale.creditSettled = (receivedAmount >= totalAmount);
    
    // Update payment status
    if (receivedAmount >= totalAmount) {
        sale.creditPaymentStatus = 'Paid';
        if (sale.creditInfo) sale.creditInfo.settled = true;
        sale.creditSettled = true;
    } else if (receivedAmount > 0) {
        sale.creditPaymentStatus = 'Partially Paid';
    } else {
        sale.creditPaymentStatus = 'Pending';
    }
    
    console.log('Updated sale:', sale);
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    console.log('Saved to localStorage');
    
    // Refresh display
    showCreditPurchasers();
    
    console.log(`✓ Credit received updated for ${sale.billNumber}: ₹${receivedAmount.toFixed(2)}`);
}

// Fix old credit sales data - run this once to migrate old data
function fixOldCreditSalesData() {
    let fixed = 0;
    
    salesData.forEach(sale => {
        if (sale.paymentMethod === 'Credit') {
            // If creditGiven doesn't match total, fix it
            if (sale.creditGiven && sale.creditGiven !== sale.total) {
                console.log(`Fixing ${sale.billNumber}: creditGiven was ${sale.creditGiven}, should be ${sale.total}`);
                
                // Fix creditGiven to match total
                sale.creditGiven = sale.total;
                
                // Recalculate remaining
                const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
                sale.creditRemaining = sale.total - received;
                
                // Update creditInfo if it exists
                if (sale.creditInfo) {
                    sale.creditInfo.totalAmount = sale.total;
                    sale.creditInfo.remainingAmount = sale.total - received;
                }
                
                // Add ID if missing
                if (!sale.id) {
                    sale.id = Date.now() + Math.random(); // Unique ID
                }
                
                fixed++;
            }
        }
    });
    
    if (fixed > 0) {
        localStorage.setItem('salesData', JSON.stringify(salesData));
        console.log(`✓ Fixed ${fixed} credit sales`);
        alert(`Fixed ${fixed} credit sales! Please refresh the page.`);
    } else {
        alert('No credit sales needed fixing.');
    }
}

// Auto-fix on load
(function() {
    let needsFix = false;
    salesData.forEach(sale => {
        if (sale.paymentMethod === 'Credit' && sale.creditGiven && sale.creditGiven !== sale.total) {
            needsFix = true;
        }
    });
    
    if (needsFix) {
        console.log('⚠ Old credit data detected, fixing...');
        fixOldCreditSalesData();
    }
})();

// Download Sales Data in PDF format with table
function downloadSalesPDF() {
    if (salesData.length === 0) {
        alert('No sales data to download!');
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation
    
    // Add title
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('Sales Report', 14, 15);
    
    // Add date range info
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    const dateStr = `Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
    doc.text(dateStr, 14, 22);
    
    // Calculate totals
    const totalSales = salesData.reduce((sum, sale) => sum + sale.total, 0);
    const cashSales = salesData.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + s.total, 0);
    const upiSales = salesData.filter(s => s.paymentMethod === 'UPI').reduce((sum, s) => sum + s.total, 0);
    const cardSales = salesData.filter(s => s.paymentMethod === 'Card').reduce((sum, s) => sum + s.total, 0);
    const creditSales = salesData.filter(s => s.paymentMethod === 'Credit').reduce((sum, s) => sum + s.total, 0);
    
    // Add summary
    doc.text(`Total Bills: ${salesData.length} | Total Sales: ₹${totalSales.toFixed(2)}`, 14, 28);
    doc.text(`Cash: ₹${cashSales.toFixed(2)} | UPI: ₹${upiSales.toFixed(2)} | Card: ₹${cardSales.toFixed(2)} | Credit: ₹${creditSales.toFixed(2)}`, 14, 34);
    
    // Prepare table data
    const tableData = [];
    salesData.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const billNumber = sale.billNumber;
        const customerName = sale.customerName || 'Walk-in';
        const customerPhone = sale.customerPhone || 'N/A';
        const billTotal = '₹' + sale.total.toFixed(2);
        const paymentMethod = sale.paymentMethod;
        
        // Get items summary
        let itemsSummary = '';
        if (sale.items && sale.items.length > 0) {
            itemsSummary = sale.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        } else {
            itemsSummary = 'No items';
        }
        
        // Credit info
        let creditInfo = '-';
        if (paymentMethod === 'Credit') {
            const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
            const remaining = sale.creditRemaining || sale.creditInfo?.remainingAmount || 0;
            const settled = sale.creditSettled || sale.creditInfo?.settled || sale.creditPaymentStatus === 'Paid';
            const status = settled ? 'Paid' : (received > 0 ? 'Partial' : 'Pending');
            creditInfo = `R:₹${received.toFixed(0)} P:₹${remaining.toFixed(0)} (${status})`;
        }
        
        tableData.push([
            saleDate,
            billNumber,
            customerName,
            customerPhone,
            itemsSummary,
            billTotal,
            paymentMethod,
            creditInfo
        ]);
    });
    
    // Add table
    doc.autoTable({
        startY: 40,
        head: [['Date', 'Bill No', 'Customer', 'Phone', 'Items', 'Total', 'Payment', 'Credit Info']],
        body: tableData,
        theme: 'grid',
        styles: {
            fontSize: 8,
            cellPadding: 2
        },
        headStyles: {
            fillColor: [52, 73, 94],
            textColor: 255,
            fontStyle: 'bold',
            halign: 'center'
        },
        columnStyles: {
            0: { cellWidth: 22 },  // Date
            1: { cellWidth: 25 },  // Bill No
            2: { cellWidth: 30 },  // Customer
            3: { cellWidth: 25 },  // Phone
            4: { cellWidth: 70 },  // Items
            5: { cellWidth: 22, halign: 'right' },  // Total
            6: { cellWidth: 20, halign: 'center' },  // Payment
            7: { cellWidth: 45 }   // Credit Info
        },
        alternateRowStyles: {
            fillColor: [245, 245, 245]
        }
    });
    
    // Add footer with totals
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.text(`Total Sales: ₹${totalSales.toFixed(2)}`, 14, finalY);
    
    // Save PDF
    const fileName = `Sales_Report_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    
    alert(`✓ PDF downloaded!\n\nFile: ${fileName}\nTotal Bills: ${salesData.length}\nTotal Sales: ₹${totalSales.toFixed(2)}`);
}

// Download Sales Data in Excel/CSV format
function downloadSalesCSV() {
    if (salesData.length === 0) {
        alert('No sales data to download!');
        return;
    }
    
    // Create CSV header
    let csv = 'Date,Bill Number,Customer Name,Phone,Item Name,Quantity,Price,Item Total,Bill Total,Payment Method,Credit Received,Credit Remaining,Status\n';
    
    // Add each sale with items in separate rows
    salesData.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const billNumber = sale.billNumber;
        const customerName = sale.customerName || 'Walk-in';
        const customerPhone = sale.customerPhone || 'N/A';
        const billTotal = sale.total.toFixed(2);
        const paymentMethod = sale.paymentMethod;
        
        // Credit information
        const creditReceived = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
        const creditRemaining = sale.creditRemaining || sale.creditInfo?.remainingAmount || 0;
        const settled = sale.creditSettled || sale.creditInfo?.settled || sale.creditPaymentStatus === 'Paid';
        let status = paymentMethod === 'Credit' ? (settled ? 'Paid' : (creditReceived > 0 ? 'Partially Paid' : 'Pending')) : 'Completed';
        
        // Add each item as a separate row
        if (sale.items && sale.items.length > 0) {
            sale.items.forEach((item, index) => {
                const itemName = item.name || 'Unknown';
                const quantity = item.quantity || 0;
                const price = item.price || 0;
                const itemTotal = (quantity * price).toFixed(2);
                
                // Only show bill total, credit info, and status on first item row
                if (index === 0) {
                    csv += `"${saleDate}","${billNumber}","${customerName}","${customerPhone}","${itemName}",${quantity},${price},${itemTotal},${billTotal},"${paymentMethod}",${creditReceived.toFixed(2)},${creditRemaining.toFixed(2)},"${status}"\n`;
                } else {
                    csv += `"${saleDate}","${billNumber}","${customerName}","${customerPhone}","${itemName}",${quantity},${price},${itemTotal},,,,\n`;
                }
            });
        } else {
            // If no items, add a single row
            csv += `"${saleDate}","${billNumber}","${customerName}","${customerPhone}","No items",0,0,0,${billTotal},"${paymentMethod}",${creditReceived.toFixed(2)},${creditRemaining.toFixed(2)},"${status}"\n`;
        }
    });
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const fileName = `Sales_Data_${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    alert(`✓ Sales data downloaded!\n\nFile: ${fileName}\nTotal Bills: ${salesData.length}\n\n📱 Mobile: Check Downloads folder\n💻 Desktop: Open with Excel or Google Sheets`);
}

// Clear all sales data
function clearAllSalesData() {
    if (confirm('⚠️ WARNING: This will delete ALL sales data!\n\nThis includes:\n- All bills\n- All credit records\n- All sales history\n\nThis action CANNOT be undone!\n\nAre you sure you want to continue?')) {
        if (confirm('Final confirmation: Delete ALL sales data?')) {
            salesData = [];
            localStorage.setItem('salesData', JSON.stringify(salesData));
            billCounter = 1;
            localStorage.setItem('billCounter', billCounter);
            
            // Clear display
            const display = document.getElementById('salesReportDisplay');
            if (display) {
                display.innerHTML = '<p style="text-align: center; color: #27ae60; padding: 40px; font-size: 18px;">✓ All sales data cleared successfully!</p>';
            }
            
            alert('✓ All sales data has been cleared!');
            console.log('All sales data cleared');
        }
    }
}

// Clear current sales report view
function clearSalesReport() {
    const display = document.getElementById('salesReportDisplay');
    if (display) {
        display.innerHTML = '<p style="text-align: center; color: #7f8c8d;">Select a report type to view sales data</p>';
    }
}

// Delete individual sale
function deleteSale(saleId) {
    const sale = salesData.find(s => s.id === saleId);
    if (!sale) {
        alert('Sale not found!');
        return;
    }
    
    const confirmMsg = `Delete this sale?\n\nBill No: ${sale.billNumber}\nCustomer: ${sale.customerName}\nAmount: ₹${sale.total.toFixed(2)}\n\nThis action cannot be undone!`;
    
    if (confirm(confirmMsg)) {
        // Remove sale from array
        salesData = salesData.filter(s => s.id !== saleId);
        
        // Save to localStorage
        localStorage.setItem('salesData', JSON.stringify(salesData));
        
        // Refresh the current report view
        // Check which report is currently displayed and refresh it
        const display = document.getElementById('salesReportDisplay');
        if (display && display.innerHTML.includes('Today\'s Sales')) {
            showTodaySales();
        } else if (display && display.innerHTML.includes('Weekly Sales')) {
            showWeeklySales();
        } else if (display && display.innerHTML.includes('Monthly Sales')) {
            showMonthlySales();
        } else if (display && display.innerHTML.includes('Credit Purchasers')) {
            showCreditPurchasers();
        } else {
            // If no specific report, just show success message
            display.innerHTML = '<p style="text-align: center; color: #27ae60; padding: 40px; font-size: 18px;">✓ Sale deleted successfully!</p>';
        }
        
        console.log(`Sale ${saleId} deleted successfully`);
    }
}

// Export all data to JSON file (for backup to Google Drive)
function exportAllData() {
    const backupData = {
        exportDate: new Date().toISOString(),
        version: '1.0',
        salesData: salesData,
        billCounter: billCounter,
        menuItems: menuItems,
        grindingServices: grindingServices,
        expenses: expenses || []
    };
    
    const dataStr = JSON.stringify(backupData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const fileName = `FlourMill_Backup_${new Date().toISOString().split('T')[0]}.json`;
    
    // Check if Web Share API is available (for mobile)
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([dataBlob], fileName)] })) {
        const file = new File([dataBlob], fileName, { type: 'application/json' });
        
        navigator.share({
            title: 'Flour Mill Backup',
            text: 'Backup data from Flour Mill Management System',
            files: [file]
        }).then(() => {
            console.log('Shared successfully');
        }).catch((error) => {
            console.log('Share failed, downloading instead:', error);
            downloadFile(dataBlob, fileName);
        });
    } else {
        // Fallback to download
        downloadFile(dataBlob, fileName);
    }
    
    alert(`✓ Data exported successfully!\n\nFile: ${fileName}\n\n📱 On Mobile:\n- File saved to Downloads folder\n- Or use Share option to send to Google Drive\n\n💻 On Computer:\n- File downloaded to Downloads folder\n- Upload to Google Drive manually`);
}

// Helper function to download file
function downloadFile(blob, fileName) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
}

// Import data from JSON file
function importAllData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.name.endsWith('.json')) {
        alert('❌ Please select a valid JSON file!');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            
            // Validate data structure
            if (!importedData.salesData || !importedData.menuItems) {
                alert('❌ Invalid backup file format!');
                return;
            }
            
            const confirmMsg = `Import data from backup?\n\nExport Date: ${new Date(importedData.exportDate).toLocaleString()}\nSales Records: ${importedData.salesData.length}\nMenu Items: ${importedData.menuItems.length}\n\n⚠️ This will REPLACE your current data!\n\nContinue?`;
            
            if (confirm(confirmMsg)) {
                // Import all data
                salesData = importedData.salesData || [];
                billCounter = importedData.billCounter || 1;
                menuItems = importedData.menuItems || [];
                grindingServices = importedData.grindingServices || [];
                expenses = importedData.expenses || [];
                
                // Save to localStorage
                localStorage.setItem('salesData', JSON.stringify(salesData));
                localStorage.setItem('billCounter', billCounter);
                localStorage.setItem('menuItems', JSON.stringify(menuItems));
                localStorage.setItem('grindingServices', JSON.stringify(grindingServices));
                localStorage.setItem('expenses', JSON.stringify(expenses));
                
                alert('✓ Data imported successfully!\n\nPage will reload to apply changes.');
                location.reload();
            }
        } catch (error) {
            alert('❌ Error reading file!\n\n' + error.message);
            console.error('Import error:', error);
        }
    };
    
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
}

// Check Storage Usage
function checkStorageUsage() {
    try {
        // Calculate size of stored data
        let totalSize = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                totalSize += localStorage[key].length + key.length;
            }
        }
        
        // Convert to KB and MB
        const sizeKB = (totalSize / 1024).toFixed(2);
        const sizeMB = (totalSize / (1024 * 1024)).toFixed(2);
        
        // Estimate localStorage limit (5MB for most browsers)
        const limitMB = 5;
        const usagePercent = (sizeMB / limitMB * 100).toFixed(1);
        
        // Update display
        const storageUsageElement = document.getElementById('storageUsage');
        const storageCircleElement = document.getElementById('storageCircle');
        const storagePercentElement = document.getElementById('storagePercent');
        const totalBillsElement = document.getElementById('totalBillsCount');
        
        // Determine color based on usage
        let color = '#27ae60'; // Green
        if (usagePercent >= 80) {
            color = '#e74c3c'; // Red
        } else if (usagePercent >= 50) {
            color = '#f39c12'; // Orange
        }
        
        if (storageUsageElement) {
            storageUsageElement.textContent = `${sizeMB} MB / ${limitMB} MB`;
            storageUsageElement.style.color = color;
        }
        
        // Update circular progress
        if (storageCircleElement) {
            const circumference = 2 * Math.PI * 35; // 2πr where r=35
            const offset = circumference - (usagePercent / 100) * circumference;
            storageCircleElement.style.strokeDashoffset = offset;
            storageCircleElement.style.stroke = color;
        }
        
        if (storagePercentElement) {
            storagePercentElement.textContent = `${usagePercent}%`;
            storagePercentElement.style.color = color;
        }
        
        if (totalBillsElement) {
            totalBillsElement.textContent = salesData.length;
        }
        
        // Calculate payment method counts
        const cashBills = salesData.filter(s => s.paymentMethod === 'Cash').length;
        const upiBills = salesData.filter(s => s.paymentMethod === 'UPI').length;
        const cardBills = salesData.filter(s => s.paymentMethod === 'Card').length;
        const creditBills = salesData.filter(s => s.paymentMethod === 'Credit').length;
        
        const totalBills = salesData.length || 1; // Avoid division by zero
        
        // Update payment method circles
        updatePaymentCircle('cashCircle', 'cashBillsCount', cashBills, totalBills, '#2ecc71');
        updatePaymentCircle('upiCircle', 'upiBillsCount', upiBills, totalBills, '#9b59b6');
        updatePaymentCircle('cardCircle', 'cardBillsCount', cardBills, totalBills, '#3498db');
        updatePaymentCircle('creditCircle', 'creditBillsCount', creditBills, totalBills, '#e67e22');
        
        // Show warning if storage is high
        if (usagePercent > 80) {
            console.warn('Storage usage is high! Consider exporting and clearing old data.');
        }
        
        return {
            sizeMB: parseFloat(sizeMB),
            usagePercent: parseFloat(usagePercent),
            totalBills: salesData.length
        };
    } catch (error) {
        console.error('Error checking storage:', error);
        const storageUsageElement = document.getElementById('storageUsage');
        if (storageUsageElement) {
            storageUsageElement.textContent = 'Unable to calculate';
        }
        return null;
    }
}

// Helper function to update payment method circles
function updatePaymentCircle(circleId, countId, count, total, color) {
    const circleElement = document.getElementById(circleId);
    const countElement = document.getElementById(countId);
    
    if (circleElement) {
        const circumference = 2 * Math.PI * 16; // 2πr where r=16
        const percentage = (count / total) * 100;
        const offset = circumference - (percentage / 100) * circumference;
        circleElement.style.strokeDashoffset = offset;
    }
    
    if (countElement) {
        countElement.textContent = count;
    }
}

// Auto-check storage on page load and after saving bills
window.addEventListener('load', function() {
    setTimeout(checkStorageUsage, 1000);
});

// Add function to clear old data (optional - for user to manually trigger)
function clearOldSalesData() {
    const monthsToKeep = prompt('How many months of data do you want to keep?\n\nEnter number (e.g., 3 for last 3 months):', '6');
    
    if (!monthsToKeep) return;
    
    const months = parseInt(monthsToKeep);
    if (isNaN(months) || months < 1) {
        alert('Invalid number!');
        return;
    }
    
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - months);
    
    const oldSalesCount = salesData.length;
    const recentSales = salesData.filter(sale => new Date(sale.date) >= cutoffDate);
    const removedCount = oldSalesCount - recentSales.length;
    
    if (removedCount === 0) {
        alert('No old data to remove!');
        return;
    }
    
    if (confirm(`This will remove ${removedCount} bills older than ${months} months.\n\nMake sure you have exported this data first!\n\nContinue?`)) {
        salesData = recentSales;
        localStorage.setItem('salesData', JSON.stringify(salesData));
        
        alert(`✓ Removed ${removedCount} old bills!\n\nKept ${recentSales.length} recent bills (last ${months} months)`);
        
        checkStorageUsage();
        
        // Refresh current view if in reports section
        const display = document.getElementById('salesReportDisplay');
        if (display && display.innerHTML.includes('Sales')) {
            location.reload();
        }
    }
}

// Auto-save Monthly PDF Report
function checkAndAutoSaveMonthlyPDF() {
    const lastSaveDate = localStorage.getItem('lastMonthlyPDFSave');
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    // Check if we need to save this month's report
    let shouldSave = false;
    
    if (!lastSaveDate) {
        // First time - save if we have data
        shouldSave = true;
    } else {
        const lastSave = new Date(lastSaveDate);
        const lastMonth = lastSave.getMonth();
        const lastYear = lastSave.getFullYear();
        
        // Check if we're in a new month
        if (currentYear > lastYear || (currentYear === lastYear && currentMonth > lastMonth)) {
            shouldSave = true;
        }
    }
    
    if (shouldSave) {
        // Get previous month's data
        let targetMonth, targetYear;
        if (currentMonth === 0) {
            targetMonth = 11; // December
            targetYear = currentYear - 1;
        } else {
            targetMonth = currentMonth - 1;
            targetYear = currentYear;
        }
        
        // Filter sales for target month
        const monthlySales = salesData.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate.getMonth() === targetMonth && saleDate.getFullYear() === targetYear;
        });
        
        if (monthlySales.length > 0) {
            generateMonthlyPDF(monthlySales, targetMonth, targetYear);
            localStorage.setItem('lastMonthlyPDFSave', currentDate.toISOString());
            console.log('Monthly PDF auto-saved');
        }
    }
}

// Generate Monthly PDF Report
function generateMonthlyPDF(monthlySales, month, year) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l', 'mm', 'a4');
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[month];
    
    // Add title
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text(`Monthly Sales Report - ${monthName} ${year}`, 14, 15);
    
    // Add generation date
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 22);
    
    // Calculate totals
    const totalSales = monthlySales.reduce((sum, sale) => sum + sale.total, 0);
    const cashSales = monthlySales.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + s.total, 0);
    const upiSales = monthlySales.filter(s => s.paymentMethod === 'UPI').reduce((sum, s) => sum + s.total, 0);
    const cardSales = monthlySales.filter(s => s.paymentMethod === 'Card').reduce((sum, s) => sum + s.total, 0);
    const creditSales = monthlySales.filter(s => s.paymentMethod === 'Credit').reduce((sum, s) => sum + s.total, 0);
    
    // Add summary
    doc.text(`Total Bills: ${monthlySales.length} | Total Sales: ₹${totalSales.toFixed(2)}`, 14, 28);
    doc.text(`Cash: ₹${cashSales.toFixed(2)} | UPI: ₹${upiSales.toFixed(2)} | Card: ₹${cardSales.toFixed(2)} | Credit: ₹${creditSales.toFixed(2)}`, 14, 34);
    
    // Prepare table data
    const tableData = [];
    monthlySales.forEach(sale => {
        const saleDate = new Date(sale.date).toLocaleDateString();
        const billNumber = sale.billNumber;
        const customerName = sale.customerName || 'Walk-in';
        const customerPhone = sale.customerPhone || 'N/A';
        const billTotal = '₹' + sale.total.toFixed(2);
        const paymentMethod = sale.paymentMethod;
        
        let itemsSummary = '';
        if (sale.items && sale.items.length > 0) {
            itemsSummary = sale.items.map(item => `${item.name} (${item.quantity})`).join(', ');
        } else {
            itemsSummary = 'No items';
        }
        
        let creditInfo = '-';
        if (paymentMethod === 'Credit') {
            const received = sale.creditReceived || sale.creditInfo?.receivedAmount || 0;
            const remaining = sale.creditRemaining || sale.creditInfo?.remainingAmount || 0;
            const settled = sale.creditSettled || sale.creditInfo?.settled || sale.creditPaymentStatus === 'Paid';
            const status = settled ? 'Paid' : (received > 0 ? 'Partial' : 'Pending');
            creditInfo = `R:₹${received.toFixed(0)} P:₹${remaining.toFixed(0)} (${status})`;
        }
        
        tableData.push([
            saleDate,
            billNumber,
            customerName,
            customerPhone,
            itemsSummary,
            billTotal,
            paymentMethod,
            creditInfo
        ]);
    });
    
    // Add table
    doc.autoTable({
        startY: 40,
        head: [['Date', 'Bill No', 'Customer', 'Phone', 'Items', 'Total', 'Payment', 'Credit Info']],
        body: tableData,
        theme: 'grid',
        styles: {
            fontSize: 8,
            cellPadding: 2
        },
        headStyles: {
            fillColor: [52, 73, 94],
            textColor: 255,
            fontStyle: 'bold',
            halign: 'center'
        },
        columnStyles: {
            0: { cellWidth: 22 },
            1: { cellWidth: 25 },
            2: { cellWidth: 30 },
            3: { cellWidth: 25 },
            4: { cellWidth: 70 },
            5: { cellWidth: 22, halign: 'right' },
            6: { cellWidth: 20, halign: 'center' },
            7: { cellWidth: 45 }
        },
        alternateRowStyles: {
            fillColor: [245, 245, 245]
        }
    });
    
    // Add footer
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.text(`Total Sales: ₹${totalSales.toFixed(2)}`, 14, finalY);
    
    // Save PDF
    const fileName = `Monthly_Report_${monthName}_${year}.pdf`;
    doc.save(fileName);
    
    console.log(`Auto-saved monthly PDF: ${fileName}`);
}

// Check for auto-save on page load
window.addEventListener('load', function() {
    setTimeout(() => {
        checkAndAutoSaveMonthlyPDF();
    }, 3000); // Wait 3 seconds after page load
});

// Also check daily (every 24 hours)
setInterval(() => {
    checkAndAutoSaveMonthlyPDF();
}, 24 * 60 * 60 * 1000); // Check once per day

// Update last PDF save display
function updateLastPDFSaveDisplay() {
    const lastSaveDate = localStorage.getItem('lastMonthlyPDFSave');
    const displayElement = document.getElementById('lastPDFSave');
    
    if (displayElement) {
        if (lastSaveDate) {
            const date = new Date(lastSaveDate);
            displayElement.textContent = date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
        } else {
            displayElement.textContent = 'Never';
        }
    }
}

// Update display on page load
window.addEventListener('load', function() {
    setTimeout(updateLastPDFSaveDisplay, 1000);
});

// ==================== ACCOUNTS SECTION ====================

let accountsViewType = 'monthly'; // 'monthly' or 'daily'

// Switch between monthly and daily view
function switchAccountsView(viewType) {
    accountsViewType = viewType;
    
    const monthlySelectors = document.getElementById('monthlySelectors');
    const dailySelectors = document.getElementById('dailySelectors');
    const monthlyBtn = document.getElementById('monthlyViewBtn');
    const dailyBtn = document.getElementById('dailyViewBtn');
    
    if (viewType === 'monthly') {
        monthlySelectors.style.display = 'flex';
        dailySelectors.style.display = 'none';
        monthlyBtn.style.background = '#3498db';
        dailyBtn.style.background = '#95a5a6';
    } else {
        monthlySelectors.style.display = 'none';
        dailySelectors.style.display = 'flex';
        monthlyBtn.style.background = '#95a5a6';
        dailyBtn.style.background = '#3498db';
        
        // Set today's date if not set
        const dateInput = document.getElementById('accountsDate');
        if (!dateInput.value) {
            setTodayDate();
        }
    }
    
    loadAccountsData();
}

// Set today's date
function setTodayDate() {
    const dateInput = document.getElementById('accountsDate');
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    dateInput.value = dateStr;
    loadAccountsData();
}

// Initialize Accounts Section
function initializeAccountsSection() {
    const monthSelect = document.getElementById('accountsMonth');
    const yearSelect = document.getElementById('accountsYear');
    
    if (!monthSelect || !yearSelect) return;
    
    // Populate months
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    monthSelect.innerHTML = '';
    months.forEach((month, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = month;
        monthSelect.appendChild(option);
    });
    
    // Set current month
    const currentDate = new Date();
    monthSelect.value = currentDate.getMonth();
    
    // Populate years (last 3 years)
    yearSelect.innerHTML = '';
    const currentYear = currentDate.getFullYear();
    for (let i = 0; i < 3; i++) {
        const year = currentYear - i;
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        yearSelect.appendChild(option);
    }
    
    // Load data for current month
    loadAccountsData();
}

// Load Accounts Data
function loadAccountsData() {
    let filteredSales, filteredExpenses, periodLabel;
    
    if (accountsViewType === 'daily') {
        // Daily view
        const dateInput = document.getElementById('accountsDate');
        if (!dateInput || !dateInput.value) return;
        
        const selectedDate = new Date(dateInput.value);
        const selectedDateStr = selectedDate.toDateString();
        
        filteredSales = salesData.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate.toDateString() === selectedDateStr;
        });
        
        filteredExpenses = (expenses || []).filter(exp => {
            const expDate = new Date(exp.date);
            return expDate.toDateString() === selectedDateStr;
        });
        
        periodLabel = selectedDate.toLocaleDateString();
    } else {
        // Monthly view
        const monthSelect = document.getElementById('accountsMonth');
        const yearSelect = document.getElementById('accountsYear');
        
        if (!monthSelect || !yearSelect) return;
        
        const selectedMonth = parseInt(monthSelect.value);
        const selectedYear = parseInt(yearSelect.value);
        
        filteredSales = salesData.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate.getMonth() === selectedMonth && saleDate.getFullYear() === selectedYear;
        });
        
        filteredExpenses = (expenses || []).filter(exp => {
            const expDate = new Date(exp.date);
            return expDate.getMonth() === selectedMonth && expDate.getFullYear() === selectedYear;
        });
        
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
        periodLabel = `${months[selectedMonth]} ${selectedYear}`;
    }
    
    const monthlySales = filteredSales;
    const monthlyExpenses = filteredExpenses;
    
    // Calculate revenue
    const totalRevenue = monthlySales.reduce((sum, sale) => sum + sale.total, 0);
    const cashRevenue = monthlySales.filter(s => s.paymentMethod === 'Cash').reduce((sum, s) => sum + s.total, 0);
    const upiRevenue = monthlySales.filter(s => s.paymentMethod === 'UPI').reduce((sum, s) => sum + s.total, 0);
    const cardRevenue = monthlySales.filter(s => s.paymentMethod === 'Card').reduce((sum, s) => sum + s.total, 0);
    const creditRevenue = monthlySales.filter(s => s.paymentMethod === 'Credit').reduce((sum, s) => sum + s.total, 0);
    
    // Calculate expenses by category
    const expensesByCategory = {};
    let totalExpensesAmount = 0;
    monthlyExpenses.forEach(exp => {
        const category = exp.category || 'Other';
        const amount = exp.amount || 0;
        expensesByCategory[category] = (expensesByCategory[category] || 0) + amount;
        totalExpensesAmount += amount;
    });
    
    // Calculate profit/loss
    const netProfitLoss = totalRevenue - totalExpensesAmount;
    const profitMargin = totalRevenue > 0 ? ((netProfitLoss / totalRevenue) * 100).toFixed(1) : 0;
    
    // Update summary cards
    document.getElementById('totalRevenue').textContent = '₹' + totalRevenue.toFixed(2);
    document.getElementById('totalExpenses').textContent = '₹' + totalExpensesAmount.toFixed(2);
    document.getElementById('netProfitLoss').textContent = '₹' + netProfitLoss.toFixed(2);
    document.getElementById('profitMargin').textContent = `Margin: ${profitMargin}%`;
    
    // Update profit/loss card color
    const profitLossCard = document.getElementById('profitLossCard');
    if (netProfitLoss >= 0) {
        profitLossCard.style.background = 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
    } else {
        profitLossCard.style.background = 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)';
    }
    
    // Show/hide calculation breakdown for daily view
    const calculationBreakdown = document.getElementById('calculationBreakdown');
    if (accountsViewType === 'daily' && calculationBreakdown) {
        calculationBreakdown.style.display = 'block';
        
        // Build calculation steps
        let calcHTML = `
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; font-family: monospace;">
                <div style="font-size: 16px; font-weight: 700; color: #2c3e50; margin-bottom: 20px;">Step-by-Step Calculation:</div>
                
                <!-- Step 1: Revenue -->
                <div style="background: #e8f5e9; padding: 15px; border-radius: 6px; margin-bottom: 15px; border-left: 4px solid #27ae60;">
                    <div style="font-weight: 700; color: #27ae60; margin-bottom: 10px;">STEP 1: Calculate Total Revenue</div>
                    <div style="margin-left: 20px;">
                        <div style="margin-bottom: 5px;">💵 Cash Sales = ₹${cashRevenue.toFixed(2)}</div>
                        <div style="margin-bottom: 5px;">📱 UPI Sales = ₹${upiRevenue.toFixed(2)}</div>
                        <div style="margin-bottom: 5px;">💳 Card Sales = ₹${cardRevenue.toFixed(2)}</div>
                        <div style="margin-bottom: 5px;">🔖 Credit Sales = ₹${creditRevenue.toFixed(2)}</div>
                        <hr style="border: none; border-top: 2px solid #27ae60; margin: 10px 0;">
                        <div style="font-weight: 700; font-size: 16px; color: #27ae60;">
                            Total Revenue = ₹${cashRevenue.toFixed(2)} + ₹${upiRevenue.toFixed(2)} + ₹${cardRevenue.toFixed(2)} + ₹${creditRevenue.toFixed(2)} = ₹${totalRevenue.toFixed(2)}
                        </div>
                    </div>
                </div>
                
                <!-- Step 2: Expenses -->
                <div style="background: #ffebee; padding: 15px; border-radius: 6px; margin-bottom: 15px; border-left: 4px solid #e74c3c;">
                    <div style="font-weight: 700; color: #e74c3c; margin-bottom: 10px;">STEP 2: Calculate Total Expenses</div>
                    <div style="margin-left: 20px;">
        `;
        
        if (Object.keys(expensesByCategory).length > 0) {
            for (const [category, amount] of Object.entries(expensesByCategory)) {
                calcHTML += `<div style="margin-bottom: 5px;">${category} = ₹${amount.toFixed(2)}</div>`;
            }
            calcHTML += `
                        <hr style="border: none; border-top: 2px solid #e74c3c; margin: 10px 0;">
                        <div style="font-weight: 700; font-size: 16px; color: #e74c3c;">
                            Total Expenses = ${Object.values(expensesByCategory).map(v => '₹' + v.toFixed(2)).join(' + ')} = ₹${totalExpensesAmount.toFixed(2)}
                        </div>
            `;
        } else {
            calcHTML += `
                        <div style="color: #95a5a6;">No expenses recorded</div>
                        <hr style="border: none; border-top: 2px solid #e74c3c; margin: 10px 0;">
                        <div style="font-weight: 700; font-size: 16px; color: #e74c3c;">
                            Total Expenses = ₹0.00
                        </div>
            `;
        }
        
        calcHTML += `
                    </div>
                </div>
                
                <!-- Step 3: Profit/Loss -->
                <div style="background: ${netProfitLoss >= 0 ? '#e3f2fd' : '#fce4ec'}; padding: 15px; border-radius: 6px; border-left: 4px solid ${netProfitLoss >= 0 ? '#2196f3' : '#e91e63'};">
                    <div style="font-weight: 700; color: ${netProfitLoss >= 0 ? '#2196f3' : '#e91e63'}; margin-bottom: 10px;">STEP 3: Calculate Net Profit/Loss</div>
                    <div style="margin-left: 20px;">
                        <div style="margin-bottom: 10px;">Formula: Net Profit/Loss = Total Revenue - Total Expenses</div>
                        <div style="font-weight: 700; font-size: 18px; color: ${netProfitLoss >= 0 ? '#27ae60' : '#e74c3c'};">
                            Net ${netProfitLoss >= 0 ? 'Profit' : 'Loss'} = ₹${totalRevenue.toFixed(2)} - ₹${totalExpensesAmount.toFixed(2)} = ₹${netProfitLoss.toFixed(2)}
                        </div>
                        <div style="margin-top: 10px; font-size: 14px; color: #7f8c8d;">
                            Profit Margin = (₹${netProfitLoss.toFixed(2)} ÷ ₹${totalRevenue.toFixed(2)}) × 100 = ${profitMargin}%
                        </div>
                    </div>
                </div>
                
                <!-- Final Result -->
                <div style="background: ${netProfitLoss >= 0 ? '#d5f4e6' : '#fadbd8'}; padding: 20px; border-radius: 8px; margin-top: 20px; text-align: center; border: 3px solid ${netProfitLoss >= 0 ? '#27ae60' : '#e74c3c'};">
                    <div style="font-size: 14px; color: #7f8c8d; margin-bottom: 5px;">FINAL RESULT</div>
                    <div style="font-size: 28px; font-weight: 700; color: ${netProfitLoss >= 0 ? '#27ae60' : '#e74c3c'};">
                        ${netProfitLoss >= 0 ? '✓ PROFIT' : '✗ LOSS'}: ₹${Math.abs(netProfitLoss).toFixed(2)}
                    </div>
                    <div style="font-size: 16px; color: #7f8c8d; margin-top: 5px;">
                        (${profitMargin}% margin)
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('calculationSteps').innerHTML = calcHTML;
    } else if (calculationBreakdown) {
        calculationBreakdown.style.display = 'none';
    }
    
    // Update revenue breakdown
    const revenueBreakdown = document.getElementById('revenueBreakdown');
    revenueBreakdown.innerHTML = `
        <div style="margin-bottom: 15px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <span style="color: #7f8c8d;">💵 Cash Sales:</span>
                <span style="font-weight: 600; color: #27ae60;">₹${cashRevenue.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <span style="color: #7f8c8d;">📱 UPI Sales:</span>
                <span style="font-weight: 600; color: #9b59b6;">₹${upiRevenue.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <span style="color: #7f8c8d;">💳 Card Sales:</span>
                <span style="font-weight: 600; color: #3498db;">₹${cardRevenue.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                <span style="color: #7f8c8d;">🔖 Credit Sales:</span>
                <span style="font-weight: 600; color: #e67e22;">₹${creditRevenue.toFixed(2)}</span>
            </div>
            <hr style="border: none; border-top: 1px solid #ecf0f1; margin: 10px 0;">
            <div style="display: flex; justify-content: space-between;">
                <span style="font-weight: 700; color: #2c3e50;">Total Bills:</span>
                <span style="font-weight: 700; color: #2c3e50;">${monthlySales.length}</span>
            </div>
        </div>
    `;
    
    // Update expense breakdown
    const expenseBreakdown = document.getElementById('expenseBreakdown');
    let expenseHTML = '';
    
    if (Object.keys(expensesByCategory).length > 0) {
        for (const [category, amount] of Object.entries(expensesByCategory)) {
            const percentage = totalExpensesAmount > 0 ? ((amount / totalExpensesAmount) * 100).toFixed(1) : 0;
            expenseHTML += `
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <span style="color: #7f8c8d;">${category}:</span>
                    <div style="text-align: right;">
                        <span style="font-weight: 600; color: #e74c3c;">₹${amount.toFixed(2)}</span>
                        <span style="font-size: 11px; color: #95a5a6; margin-left: 5px;">(${percentage}%)</span>
                    </div>
                </div>
            `;
        }
        expenseHTML += `
            <hr style="border: none; border-top: 1px solid #ecf0f1; margin: 10px 0;">
            <div style="display: flex; justify-content: space-between;">
                <span style="font-weight: 700; color: #2c3e50;">Total Expenses:</span>
                <span style="font-weight: 700; color: #2c3e50;">${monthlyExpenses.length}</span>
            </div>
        `;
    } else {
        expenseHTML = '<p style="color: #95a5a6; text-align: center;">No expenses recorded for this month</p>';
    }
    
    expenseBreakdown.innerHTML = expenseHTML;
    
    // Update summary table
    const monthlySummary = document.getElementById('monthlySummary');
    monthlySummary.innerHTML = `
        <table style="width: 100%; border-collapse: collapse;">
            <thead>
                <tr style="background: #34495e; color: white;">
                    <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Metric</th>
                    <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Amount</th>
                    <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Status</th>
                </tr>
            </thead>
            <tbody>
                <tr style="background: #ecf0f1;">
                    <td style="padding: 12px; border: 1px solid #ddd; font-weight: 600;">Revenue (${periodLabel})</td>
                    <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #27ae60; font-weight: 600;">₹${totalRevenue.toFixed(2)}</td>
                    <td style="padding: 12px; border: 1px solid #ddd; text-align: center;">${monthlySales.length} bills</td>
                </tr>
                <tr>
                    <td style="padding: 12px; border: 1px solid #ddd; font-weight: 600;">Expenses (${periodLabel})</td>
                    <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: #e74c3c; font-weight: 600;">₹${totalExpensesAmount.toFixed(2)}</td>
                    <td style="padding: 12px; border: 1px solid #ddd; text-align: center;">${monthlyExpenses.length} entries</td>
                </tr>
                <tr style="background: ${netProfitLoss >= 0 ? '#d5f4e6' : '#fadbd8'};">
                    <td style="padding: 12px; border: 1px solid #ddd; font-weight: 700; font-size: 16px;">Net ${netProfitLoss >= 0 ? 'Profit' : 'Loss'}</td>
                    <td style="padding: 12px; border: 1px solid #ddd; text-align: right; color: ${netProfitLoss >= 0 ? '#27ae60' : '#e74c3c'}; font-weight: 700; font-size: 16px;">₹${Math.abs(netProfitLoss).toFixed(2)}</td>
                    <td style="padding: 12px; border: 1px solid #ddd; text-align: center; font-weight: 600;">${profitMargin}% margin</td>
                </tr>
            </tbody>
        </table>
    `;
}

// Initialize accounts when section is shown
document.addEventListener('DOMContentLoaded', function() {
    // Add event listener to initialize accounts when section is shown
    const originalShowSection = window.showSection;
    window.showSection = function(sectionId) {
        originalShowSection(sectionId);
        if (sectionId === 'accounts') {
            setTimeout(initializeAccountsSection, 100);
        }
    };
});

// Add Dummy Data for Testing
function addDummyData() {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    
    // Add dummy sales data
    const dummySales = [
        { id: Date.now() + 1, billNumber: 'BILL-0001', date: new Date(currentYear, currentMonth, 5).toISOString(), customerName: 'Rajesh Kumar', customerPhone: '9876543210', paymentMethod: 'Cash', items: [{name: 'Wheat Flour', quantity: 5, price: 40, weight: '1kg'}], total: 200 },
        { id: Date.now() + 2, billNumber: 'BILL-0002', date: new Date(currentYear, currentMonth, 8).toISOString(), customerName: 'Priya Sharma', customerPhone: '9876543211', paymentMethod: 'UPI', items: [{name: 'Rice Flour', quantity: 3, price: 50, weight: '1kg'}], total: 150 },
        { id: Date.now() + 3, billNumber: 'BILL-0003', date: new Date(currentYear, currentMonth, 10).toISOString(), customerName: 'Amit Patel', customerPhone: '9876543212', paymentMethod: 'Card', items: [{name: 'Corn Flour', quantity: 2, price: 60, weight: '1kg'}], total: 120 },
        { id: Date.now() + 4, billNumber: 'BILL-0004', date: new Date(currentYear, currentMonth, 12).toISOString(), customerName: 'Sunita Devi', customerPhone: '9876543213', paymentMethod: 'Credit', items: [{name: 'Wheat Flour', quantity: 10, price: 40, weight: '1kg'}], total: 400, creditReceived: 200, creditRemaining: 200, creditPaymentStatus: 'Partially Paid' },
        { id: Date.now() + 5, billNumber: 'BILL-0005', date: new Date(currentYear, currentMonth, 15).toISOString(), customerName: 'Vikram Singh', customerPhone: '9876543214', paymentMethod: 'Cash', items: [{name: 'Rice Flour', quantity: 4, price: 50, weight: '1kg'}], total: 200 },
        { id: Date.now() + 6, billNumber: 'BILL-0006', date: new Date(currentYear, currentMonth, 18).toISOString(), customerName: 'Meena Gupta', customerPhone: '9876543215', paymentMethod: 'UPI', items: [{name: 'Wheat Flour', quantity: 8, price: 40, weight: '1kg'}], total: 320 },
        { id: Date.now() + 7, billNumber: 'BILL-0007', date: new Date(currentYear, currentMonth, 20).toISOString(), customerName: 'Ramesh Yadav', customerPhone: '9876543216', paymentMethod: 'Credit', items: [{name: 'Corn Flour', quantity: 5, price: 60, weight: '1kg'}], total: 300, creditReceived: 100, creditRemaining: 200, creditPaymentStatus: 'Partially Paid' }
    ];
    
    // Add dummy expenses
    const dummyExpenses = [
        { id: Date.now() + 1, category: 'Raw Materials', description: 'Wheat purchase', amount: 5000, kg: 100, date: new Date(currentYear, currentMonth, 3).toISOString() },
        { id: Date.now() + 2, category: 'Electricity', description: 'Monthly bill', amount: 800, kg: 0, date: new Date(currentYear, currentMonth, 5).toISOString() },
        { id: Date.now() + 3, category: 'Rent', description: 'Shop rent', amount: 3000, kg: 0, date: new Date(currentYear, currentMonth, 1).toISOString() },
        { id: Date.now() + 4, category: 'Salaries', description: 'Worker salary', amount: 4000, kg: 0, date: new Date(currentYear, currentMonth, 10).toISOString() },
        { id: Date.now() + 5, category: 'Maintenance', description: 'Machine repair', amount: 1500, kg: 0, date: new Date(currentYear, currentMonth, 15).toISOString() },
        { id: Date.now() + 6, category: 'Transportation', description: 'Delivery charges', amount: 600, kg: 0, date: new Date(currentYear, currentMonth, 18).toISOString() }
    ];
    
    // Add to existing data
    salesData.push(...dummySales);
    if (!window.expenses) window.expenses = [];
    expenses.push(...dummyExpenses);
    
    // Save to localStorage
    localStorage.setItem('salesData', JSON.stringify(salesData));
    localStorage.setItem('expenses', JSON.stringify(expenses));
    
    alert(`✓ Dummy data added!\n\nSales: ${dummySales.length} bills (Total: ₹${dummySales.reduce((sum, s) => sum + s.total, 0)})\nExpenses: ${dummyExpenses.length} entries (Total: ₹${dummyExpenses.reduce((sum, e) => sum + e.amount, 0)})\n\nGo to Sales Reports or Accounts to view the data.`);
    
    // Refresh storage display
    checkStorageUsage();
}

// Add button to call dummy data (for testing) - Add this to console
console.log('To add dummy data for testing, run: addDummyData()');

// ==================== UNIFIED CALCULATOR ====================

// Update calculator options based on type
function updateCalcOptions() {
    const calcType = document.getElementById('calcType').value;
    const calcItem = document.getElementById('calcItem');
    
    // Clear existing options
    calcItem.innerHTML = '';
    
    // Get items from storage
    const items = getCalcItems(calcType);
    
    if (items.length === 0) {
        calcItem.innerHTML = '<option value="">No items available</option>';
    } else {
        items.forEach(item => {
            const option = document.createElement('option');
            option.value = item;
            option.textContent = item;
            calcItem.appendChild(option);
        });
    }
    
    // Recalculate
    calculateAmount();
}

// Calculate amount based on formula
function calculateAmount() {
    const calcType = document.getElementById('calcType').value;
    const totalWeight = parseFloat(document.getElementById('calcTotalWeight').value) || 0;
    const bucketWeight = parseFloat(document.getElementById('calcBucketWeight').value) || 0;
    const amountField = document.getElementById('calcAmount');
    
    // Get multipliers from localStorage or use defaults
    const wetMultiplier = parseFloat(localStorage.getItem('wetMultiplier')) || 20;
    const dryMultiplier = parseFloat(localStorage.getItem('dryMultiplier')) || 10;
    const masalaMultiplier = parseFloat(localStorage.getItem('masalaMultiplier')) || 50;
    
    let amount = 0;
    
    // Get formula types from localStorage or use defaults
    const wetFormula = localStorage.getItem('wetFormula') || 'divide';
    const dryFormula = localStorage.getItem('dryFormula') || 'direct';
    const masalaFormula = localStorage.getItem('masalaFormula') || 'direct';
    
    if (calcType === 'wet') {
        // Wet: ((Total Weight - Bucket Weight) ÷ 2) × multiplier
        const netWeight = totalWeight - bucketWeight;
        if (wetFormula === 'divide') {
            amount = (netWeight / 2) * wetMultiplier;
        } else {
            amount = netWeight * wetMultiplier;
        }
    } else if (calcType === 'dry') {
        // Dry: (Total Weight − Bucket Weight) × multiplier
        const netWeight = totalWeight - bucketWeight;
        if (dryFormula === 'divide') {
            amount = (netWeight / 2) * dryMultiplier;
        } else {
            amount = netWeight * dryMultiplier;
        }
    } else if (calcType === 'masala') {
        // Masala: (Total Weight − Bucket Weight) × multiplier
        const netWeight = totalWeight - bucketWeight;
        if (masalaFormula === 'divide') {
            amount = (netWeight / 2) * masalaMultiplier;
        } else {
            amount = netWeight * masalaMultiplier;
        }
    }
    
    amountField.value = amount >= 0 ? '₹' + amount.toFixed(2) : '₹0.00';
}

// Add calculated item to bill
function addCalculatedToBill() {
    const calcType = document.getElementById('calcType').value;
    const calcItem = document.getElementById('calcItem').value;
    const totalWeight = parseFloat(document.getElementById('calcTotalWeight').value) || 0;
    const bucketWeight = parseFloat(document.getElementById('calcBucketWeight').value) || 0;
    const amountText = document.getElementById('calcAmount').value;
    
    if (totalWeight === 0) {
        alert('Please enter total weight!');
        return;
    }
    
    // Extract amount from ₹X.XX format
    const amount = parseFloat(amountText.replace('₹', '')) || 0;
    
    if (amount <= 0) {
        alert('Amount must be greater than zero!');
        return;
    }
    
    // Create item name
    let itemName = '';
    if (calcType === 'wet') {
        itemName = `${calcItem} (Wet Grinding)`;
    } else if (calcType === 'dry') {
        itemName = `${calcItem} (Dry Grinding)`;
    } else if (calcType === 'masala') {
        itemName = `${calcItem} Grinding`;
    }
    
    // Add to bill
    const item = {
        name: itemName,
        weight: `${totalWeight}kg`,
        price: amount,
        quantity: 1
    };
    
    billItems.push(item);
    updateBillDisplay();
    
    // Clear calculator
    document.getElementById('calcTotalWeight').value = '';
    document.getElementById('calcBucketWeight').value = '';
    document.getElementById('calcAmount').value = '₹0.00';
    
    alert(`✓ ${itemName} added to bill!\nAmount: ₹${amount.toFixed(2)}`);
}


// Grinding Calculator Multiplier Management Functions
function updateWetMultiplier() {
    const multiplier = parseFloat(document.getElementById('wetMultiplier').value);
    const formula = document.getElementById('wetFormula').value;
    
    if (multiplier && multiplier > 0) {
        localStorage.setItem('wetMultiplier', multiplier);
        localStorage.setItem('wetFormula', formula);
        
        const display = document.getElementById('wetFormulaDisplay');
        if (formula === 'divide') {
            display.textContent = `Formula: ((Total - Bucket) ÷ 2) × ${multiplier}`;
        } else {
            display.textContent = `Formula: (Total - Bucket) × ${multiplier}`;
        }
        
        alert('Wet calculator settings updated!');
        calculateAmount(); // Recalculate if values are present
    } else {
        alert('Please enter a valid multiplier (greater than 0)');
    }
}

function updateDryMultiplier() {
    const multiplier = parseFloat(document.getElementById('dryMultiplier').value);
    const formula = document.getElementById('dryFormula').value;
    
    if (multiplier && multiplier > 0) {
        localStorage.setItem('dryMultiplier', multiplier);
        localStorage.setItem('dryFormula', formula);
        
        const display = document.getElementById('dryFormulaDisplay');
        if (formula === 'divide') {
            display.textContent = `Formula: ((Total - Bucket) ÷ 2) × ${multiplier}`;
        } else {
            display.textContent = `Formula: (Total - Bucket) × ${multiplier}`;
        }
        
        alert('Dry calculator settings updated!');
        calculateAmount(); // Recalculate if values are present
    } else {
        alert('Please enter a valid multiplier (greater than 0)');
    }
}

function updateMasalaMultiplier() {
    const multiplier = parseFloat(document.getElementById('masalaMultiplier').value);
    const formula = document.getElementById('masalaFormula').value;
    
    if (multiplier && multiplier > 0) {
        localStorage.setItem('masalaMultiplier', multiplier);
        localStorage.setItem('masalaFormula', formula);
        
        const display = document.getElementById('masalaFormulaDisplay');
        if (formula === 'divide') {
            display.textContent = `Formula: ((Total - Bucket) ÷ 2) × ${multiplier}`;
        } else {
            display.textContent = `Formula: (Total - Bucket) × ${multiplier}`;
        }
        
        alert('Masala calculator settings updated!');
        calculateAmount(); // Recalculate if values are present
    } else {
        alert('Please enter a valid multiplier (greater than 0)');
    }
}

// Load multipliers on page load
function loadMultipliers() {
    const wetMultiplier = parseFloat(localStorage.getItem('wetMultiplier')) || 20;
    const dryMultiplier = parseFloat(localStorage.getItem('dryMultiplier')) || 10;
    const masalaMultiplier = parseFloat(localStorage.getItem('masalaMultiplier')) || 50;
    
    const wetFormula = localStorage.getItem('wetFormula') || 'divide';
    const dryFormula = localStorage.getItem('dryFormula') || 'direct';
    const masalaFormula = localStorage.getItem('masalaFormula') || 'direct';
    
    // Load wet settings
    const wetInput = document.getElementById('wetMultiplier');
    const wetFormulaSelect = document.getElementById('wetFormula');
    if (wetInput) {
        wetInput.value = wetMultiplier;
        const display = document.getElementById('wetFormulaDisplay');
        if (display) {
            if (wetFormula === 'divide') {
                display.textContent = `Formula: ((Total - Bucket) ÷ 2) × ${wetMultiplier}`;
            } else {
                display.textContent = `Formula: (Total - Bucket) × ${wetMultiplier}`;
            }
        }
    }
    if (wetFormulaSelect) wetFormulaSelect.value = wetFormula;
    
    // Load dry settings
    const dryInput = document.getElementById('dryMultiplier');
    const dryFormulaSelect = document.getElementById('dryFormula');
    if (dryInput) {
        dryInput.value = dryMultiplier;
        const display = document.getElementById('dryFormulaDisplay');
        if (display) {
            if (dryFormula === 'divide') {
                display.textContent = `Formula: ((Total - Bucket) ÷ 2) × ${dryMultiplier}`;
            } else {
                display.textContent = `Formula: (Total - Bucket) × ${dryMultiplier}`;
            }
        }
    }
    if (dryFormulaSelect) dryFormulaSelect.value = dryFormula;
    
    // Load masala settings
    const masalaInput = document.getElementById('masalaMultiplier');
    const masalaFormulaSelect = document.getElementById('masalaFormula');
    if (masalaInput) {
        masalaInput.value = masalaMultiplier;
        const display = document.getElementById('masalaFormulaDisplay');
        if (display) {
            if (masalaFormula === 'divide') {
                display.textContent = `Formula: ((Total - Bucket) ÷ 2) × ${masalaMultiplier}`;
            } else {
                display.textContent = `Formula: (Total - Bucket) × ${masalaMultiplier}`;
            }
        }
    }
    if (masalaFormulaSelect) masalaFormulaSelect.value = masalaFormula;
}

// Call loadMultipliers when menu section is shown
const originalShowSection = showSection;
showSection = function(sectionName, event) {
    originalShowSection(sectionName, event);
    if (sectionName === 'menu') {
        setTimeout(() => {
            loadMultipliers();
            loadAllCalcItemsLists();
        }, 100);
    }
};


// Calculator Items Management
function getCalcItems(type) {
    const key = `calcItems_${type}`;
    const stored = localStorage.getItem(key);
    if (stored) {
        return JSON.parse(stored);
    }
    
    // Default items
    const defaults = {
        wet: ['Dosa Flour', 'Idli Batter', 'Coconut Paste'],
        dry: ['Ragi', 'Wheat', 'Peanut'],
        masala: ['Chilli', 'Turmeric', 'Coriander']
    };
    
    return defaults[type] || [];
}

function saveCalcItems(type, items) {
    const key = `calcItems_${type}`;
    localStorage.setItem(key, JSON.stringify(items));
}

function addCalcItem(type) {
    const inputId = `new${type.charAt(0).toUpperCase() + type.slice(1)}Item`;
    const input = document.getElementById(inputId);
    const itemName = input.value.trim();
    
    if (!itemName) {
        alert('Please enter an item name');
        return;
    }
    
    const items = getCalcItems(type);
    
    if (items.includes(itemName)) {
        alert('This item already exists');
        return;
    }
    
    items.push(itemName);
    saveCalcItems(type, items);
    input.value = '';
    
    loadCalcItemsList(type);
    updateCalcOptions(); // Update the calculator dropdown
    alert('Item added successfully!');
}

function removeCalcItem(type, itemName) {
    let items = getCalcItems(type);
    items = items.filter(item => item !== itemName);
    saveCalcItems(type, items);
    
    loadCalcItemsList(type);
    updateCalcOptions(); // Update the calculator dropdown
}

function loadCalcItemsList(type) {
    const listId = `${type}ItemsList`;
    const list = document.getElementById(listId);
    
    if (!list) return;
    
    const items = getCalcItems(type);
    
    if (items.length === 0) {
        list.innerHTML = '<p style="color: #999; font-size: 12px; text-align: center;">No items added</p>';
        return;
    }
    
    list.innerHTML = items.map(item => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px; background: #f5f5f5; border-radius: 4px; margin-bottom: 5px;">
            <span style="font-size: 13px;">${item}</span>
            <button onclick="removeCalcItem('${type}', '${item}')" style="background: #e74c3c; color: white; border: none; padding: 4px 8px; border-radius: 3px; cursor: pointer; font-size: 11px;">Remove</button>
        </div>
    `).join('');
}

function loadAllCalcItemsLists() {
    loadCalcItemsList('wet');
    loadCalcItemsList('dry');
    loadCalcItemsList('masala');
}


// Image Upload Handling
function handleImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    
    // Check if file is an image
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        input.value = '';
        return;
    }
    
    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        input.value = '';
        return;
    }
    
    // Read file and convert to base64
    const reader = new FileReader();
    reader.onload = function(e) {
        const base64Image = e.target.result;
        document.getElementById('itemImage').value = base64Image;
        
        // Show preview
        const preview = document.getElementById('imagePreview');
        const previewImg = document.getElementById('previewImg');
        previewImg.src = base64Image;
        preview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

function clearImagePreview() {
    document.getElementById('itemImage').value = '';
    document.getElementById('itemImageFile').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('previewImg').src = '';
}

// Clear image preview when adding item
const originalAddMenuItem = addMenuItem;
addMenuItem = function() {
    originalAddMenuItem();
    clearImagePreview();
};


// Upload image for specific item
function uploadImageForItem(itemId) {
    // Create a temporary file input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        // Check if file is an image
        if (!file.type.startsWith('image/')) {
            alert('Please select an image file');
            return;
        }
        
        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('Image size should be less than 5MB');
            return;
        }
        
        // Read file and convert to base64
        const reader = new FileReader();
        reader.onload = function(event) {
            const base64Image = event.target.result;
            
            // Find and update the item
            const item = menuItems.find(item => item.id === itemId);
            if (item) {
                item.image = base64Image;
                saveMenuItems(); // Save to localStorage
                
                // Reload displays
                loadMenuGrid();
                loadMenuTable();
                
                alert('Image uploaded successfully!');
            }
        };
        reader.readAsDataURL(file);
    };
    
    // Trigger file selection
    input.click();
}


// Storage Management Functions
function getStoredPDFs() {
    const stored = localStorage.getItem('storedPDFs');
    return stored ? JSON.parse(stored) : [];
}

function saveStoredPDFs(pdfs) {
    localStorage.setItem('storedPDFs', JSON.stringify(pdfs));
}

function loadStoredPDFs() {
    const pdfs = getStoredPDFs();
    const container = document.getElementById('storedPDFsList');
    const countElement = document.getElementById('totalStoredPDFs');
    
    if (!container) return;
    
    if (countElement) {
        countElement.textContent = pdfs.length;
    }
    
    if (pdfs.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: #999; background: #f8f9fa; border-radius: 8px;">No PDFs stored yet. Click "Generate Current Month PDF" to create one.</div>';
        return;
    }
    
    // Sort by date (newest first)
    pdfs.sort((a, b) => new Date(b.generatedDate) - new Date(a.generatedDate));
    
    container.innerHTML = pdfs.map(pdf => `
        <div style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;">
            <div style="flex: 1; min-width: 200px;">
                <div style="font-size: 18px; font-weight: 600; color: #2c3e50; margin-bottom: 5px;">
                    📄 ${pdf.title}
                </div>
                <div style="font-size: 14px; color: #7f8c8d;">
                    Generated: ${new Date(pdf.generatedDate).toLocaleString()}
                </div>
                <div style="font-size: 14px; color: #7f8c8d; margin-top: 5px;">
                    Total Sales: ₹${pdf.totalSales.toFixed(2)} | Bills: ${pdf.totalBills}
                </div>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="viewStoredPDF('${pdf.id}')" style="background: #3498db; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
                    👁️ View
                </button>
                <button onclick="downloadStoredPDF('${pdf.id}')" style="background: #27ae60; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
                    ⬇️ Download
                </button>
                <button onclick="deleteStoredPDF('${pdf.id}')" style="background: #e74c3c; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `).join('');
}

function generateCurrentMonthPDF() {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    
    generateAndStorePDF(month, year);
}

function generateAndStorePDF(month, year) {
    // Filter sales for the specific month
    const monthlySales = salesData.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate.getMonth() === month && saleDate.getFullYear() === year;
    });
    
    if (monthlySales.length === 0) {
        alert(`No sales data found for ${new Date(year, month).toLocaleString('default', { month: 'long' })} ${year}`);
        return;
    }
    
    const totalSales = monthlySales.reduce((sum, sale) => sum + sale.total, 0);
    const monthName = new Date(year, month).toLocaleString('default', { month: 'long' });
    
    // Generate PDF data (base64)
    const pdfData = generateMonthlyPDFData(monthlySales, month, year);
    
    // Store PDF info
    const pdfs = getStoredPDFs();
    const pdfId = `pdf_${year}_${month}_${Date.now()}`;
    
    // Check if PDF for this month already exists
    const existingIndex = pdfs.findIndex(p => p.month === month && p.year === year);
    
    const pdfInfo = {
        id: pdfId,
        title: `${monthName} ${year} Sales Report`,
        month: month,
        year: year,
        generatedDate: new Date().toISOString(),
        totalSales: totalSales,
        totalBills: monthlySales.length,
        pdfData: pdfData
    };
    
    if (existingIndex >= 0) {
        // Replace existing
        pdfs[existingIndex] = pdfInfo;
        alert(`✓ Updated PDF for ${monthName} ${year}`);
    } else {
        // Add new
        pdfs.push(pdfInfo);
        alert(`✓ Generated and stored PDF for ${monthName} ${year}`);
    }
    
    saveStoredPDFs(pdfs);
    loadStoredPDFs();
}

function generateMonthlyPDFData(sales, month, year) {
    // This generates the PDF and returns it as base64
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l', 'mm', 'a4');
    
    const monthName = new Date(year, month).toLocaleString('default', { month: 'long' });
    
    // Title
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text(`Monthly Sales Report - ${monthName} ${year}`, 14, 15);
    
    // Summary
    const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text(`Total Sales: ₹${totalSales.toFixed(2)}`, 14, 25);
    doc.text(`Total Bills: ${sales.length}`, 14, 32);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 39);
    
    // Table
    const tableData = sales.map(sale => [
        new Date(sale.date).toLocaleDateString(),
        sale.billNumber || 'N/A',
        sale.customerName || 'Walk-in',
        sale.paymentMethod || 'Cash',
        `₹${sale.total.toFixed(2)}`
    ]);
    
    doc.autoTable({
        startY: 45,
        head: [['Date', 'Bill No', 'Customer', 'Payment', 'Amount']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [52, 152, 219] }
    });
    
    return doc.output('datauristring');
}

function viewStoredPDF(pdfId) {
    const pdfs = getStoredPDFs();
    const pdf = pdfs.find(p => p.id === pdfId);
    
    if (!pdf) {
        alert('PDF not found');
        return;
    }
    
    // Open PDF in new window
    const win = window.open('', '_blank');
    win.document.write(`
        <html>
            <head><title>${pdf.title}</title></head>
            <body style="margin:0;">
                <iframe src="${pdf.pdfData}" style="width:100%; height:100vh; border:none;"></iframe>
            </body>
        </html>
    `);
}

function downloadStoredPDF(pdfId) {
    const pdfs = getStoredPDFs();
    const pdf = pdfs.find(p => p.id === pdfId);
    
    if (!pdf) {
        alert('PDF not found');
        return;
    }
    
    // Create download link
    const link = document.createElement('a');
    link.href = pdf.pdfData;
    link.download = `${pdf.title.replace(/\s+/g, '_')}.pdf`;
    link.click();
}

function deleteStoredPDF(pdfId) {
    if (!confirm('Are you sure you want to delete this PDF?')) return;
    
    let pdfs = getStoredPDFs();
    pdfs = pdfs.filter(p => p.id !== pdfId);
    saveStoredPDFs(pdfs);
    loadStoredPDFs();
    alert('PDF deleted successfully');
}

function autoGenerateAllMonthlyPDFs() {
    if (!confirm('This will generate PDFs for all months that have sales data. Continue?')) return;
    
    // Get unique months from sales data
    const monthsSet = new Set();
    salesData.forEach(sale => {
        const date = new Date(sale.date);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        monthsSet.add(key);
    });
    
    if (monthsSet.size === 0) {
        alert('No sales data available');
        return;
    }
    
    let generated = 0;
    monthsSet.forEach(key => {
        const [year, month] = key.split('-').map(Number);
        generateAndStorePDF(month, year);
        generated++;
    });
    
    alert(`✓ Generated ${generated} monthly PDFs`);
}

// Auto-generate PDF at the end of each month (check on page load)
function checkAndAutoGenerateMonthlyPDF() {
    const lastCheck = localStorage.getItem('lastPDFAutoGenCheck');
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Check if we're in a new month
    if (lastCheck) {
        const lastCheckDate = new Date(lastCheck);
        if (lastCheckDate.getMonth() === currentMonth && lastCheckDate.getFullYear() === currentYear) {
            return; // Already checked this month
        }
    }
    
    // Generate PDF for previous month if we have data
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    const prevMonthSales = salesData.filter(sale => {
        const saleDate = new Date(sale.date);
        return saleDate.getMonth() === prevMonth && saleDate.getFullYear() === prevYear;
    });
    
    if (prevMonthSales.length > 0) {
        generateAndStorePDF(prevMonth, prevYear);
        console.log('Auto-generated PDF for previous month');
    }
    
    localStorage.setItem('lastPDFAutoGenCheck', now.toISOString());
}


// Storage Tab Management
let currentStorageTab = 'sales';

function switchStorageTab(tab) {
    currentStorageTab = tab;
    
    // Update tab buttons
    document.getElementById('salesPDFTab').style.background = tab === 'sales' ? '#3498db' : '#95a5a6';
    document.getElementById('expensesPDFTab').style.background = tab === 'expenses' ? '#e67e22' : '#95a5a6';
    
    // Show/hide sections
    document.getElementById('salesPDFSection').style.display = tab === 'sales' ? 'block' : 'none';
    document.getElementById('expensesPDFSection').style.display = tab === 'expenses' ? 'block' : 'none';
    
    // Load appropriate data
    if (tab === 'sales') {
        loadStoredPDFs();
    } else {
        loadStoredExpensePDFs();
    }
}

// Expense PDF Storage Functions
function getStoredExpensePDFs() {
    const stored = localStorage.getItem('storedExpensePDFs');
    return stored ? JSON.parse(stored) : [];
}

function saveStoredExpensePDFs(pdfs) {
    localStorage.setItem('storedExpensePDFs', JSON.stringify(pdfs));
}

function loadStoredExpensePDFs() {
    const pdfs = getStoredExpensePDFs();
    const container = document.getElementById('storedExpensePDFsList');
    const countElement = document.getElementById('totalStoredExpensePDFs');
    
    if (!container) return;
    
    if (countElement) {
        countElement.textContent = pdfs.length;
    }
    
    if (pdfs.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 40px; color: #999; background: #f8f9fa; border-radius: 8px;">No expense PDFs stored yet. Click "Generate Current Month Expense PDF" to create one.</div>';
        return;
    }
    
    // Sort by date (newest first)
    pdfs.sort((a, b) => new Date(b.generatedDate) - new Date(a.generatedDate));
    
    container.innerHTML = pdfs.map(pdf => `
        <div style="background: white; border: 1px solid #ddd; border-radius: 8px; padding: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px;">
            <div style="flex: 1; min-width: 200px;">
                <div style="font-size: 18px; font-weight: 600; color: #2c3e50; margin-bottom: 5px;">
                    💰 ${pdf.title}
                </div>
                <div style="font-size: 14px; color: #7f8c8d;">
                    Generated: ${new Date(pdf.generatedDate).toLocaleString()}
                </div>
                <div style="font-size: 14px; color: #7f8c8d; margin-top: 5px;">
                    Total Expenses: ₹${pdf.totalExpenses.toFixed(2)} | Entries: ${pdf.totalEntries}
                </div>
            </div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="viewStoredExpensePDF('${pdf.id}')" style="background: #e67e22; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
                    👁️ View
                </button>
                <button onclick="downloadStoredExpensePDF('${pdf.id}')" style="background: #27ae60; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
                    ⬇️ Download
                </button>
                <button onclick="deleteStoredExpensePDF('${pdf.id}')" style="background: #e74c3c; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; font-size: 14px;">
                    🗑️ Delete
                </button>
            </div>
        </div>
    `).join('');
}

function generateCurrentMonthExpensePDF() {
    try {
        console.log('Generating current month expense PDF...');
        const now = new Date();
        const month = now.getMonth();
        const year = now.getFullYear();
        
        generateAndStoreExpensePDF(month, year);
    } catch (error) {
        console.error('Error generating expense PDF:', error);
        alert('Error generating expense PDF: ' + error.message);
    }
}

function generateAndStoreExpensePDF(month, year) {
    try {
        console.log('Generating expense PDF for month:', month, 'year:', year);
        
        // Get expenses from localStorage (try both keys for compatibility)
        let allExpenses = JSON.parse(localStorage.getItem('expensesData')) || [];
        if (allExpenses.length === 0) {
            allExpenses = JSON.parse(localStorage.getItem('expenses')) || [];
        }
        console.log('Total expenses in storage:', allExpenses.length);
        
        // Filter expenses for the specific month
        const monthlyExpenses = allExpenses.filter(exp => {
            const expDate = new Date(exp.date);
            return expDate.getMonth() === month && expDate.getFullYear() === year;
        });
        
        console.log('Expenses for selected month:', monthlyExpenses.length);
        
        if (monthlyExpenses.length === 0) {
            alert(`No expense data found for ${new Date(year, month).toLocaleString('default', { month: 'long' })} ${year}\n\nPlease add some expenses first in the Expenses section.`);
            return;
        }
        
        const totalExpenses = monthlyExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
        const monthName = new Date(year, month).toLocaleString('default', { month: 'long' });
        
        console.log('Generating PDF data...');
        // Generate PDF data (base64)
        const pdfData = generateMonthlyExpensePDFData(monthlyExpenses, month, year);
        console.log('PDF data generated successfully');
    
    // Store PDF info
    const pdfs = getStoredExpensePDFs();
    const pdfId = `expense_pdf_${year}_${month}_${Date.now()}`;
    
    // Check if PDF for this month already exists
    const existingIndex = pdfs.findIndex(p => p.month === month && p.year === year);
    
    const pdfInfo = {
        id: pdfId,
        title: `${monthName} ${year} Expense Report`,
        month: month,
        year: year,
        generatedDate: new Date().toISOString(),
        totalExpenses: totalExpenses,
        totalEntries: monthlyExpenses.length,
        pdfData: pdfData
    };
    
    if (existingIndex >= 0) {
        // Replace existing
        pdfs[existingIndex] = pdfInfo;
        alert(`✓ Updated expense PDF for ${monthName} ${year}`);
    } else {
        // Add new
        pdfs.push(pdfInfo);
        alert(`✓ Generated and stored expense PDF for ${monthName} ${year}`);
    }
    
    saveStoredExpensePDFs(pdfs);
    loadStoredExpensePDFs();
    } catch (error) {
        console.error('Error in generateAndStoreExpensePDF:', error);
        alert('Error generating expense PDF: ' + error.message);
    }
}

function generateMonthlyExpensePDFData(expenses, month, year) {
    try {
        // Check if jsPDF is available
        if (!window.jspdf || !window.jspdf.jsPDF) {
            throw new Error('jsPDF library not loaded. Please refresh the page.');
        }
        
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('l', 'mm', 'a4');
    
    const monthName = new Date(year, month).toLocaleString('default', { month: 'long' });
    
    // Title
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text(`Monthly Expense Report - ${monthName} ${year}`, 14, 15);
    
    // Summary
    const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    
    // Calculate by category
    const byCategory = {};
    expenses.forEach(exp => {
        const cat = exp.category || 'Other';
        byCategory[cat] = (byCategory[cat] || 0) + (exp.amount || 0);
    });
    
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text(`Total Expenses: ₹${totalExpenses.toFixed(2)}`, 14, 25);
    doc.text(`Total Entries: ${expenses.length}`, 14, 32);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 39);
    
    // Category breakdown
    let yPos = 46;
    doc.setFontSize(10);
    doc.text('Breakdown by Category:', 14, yPos);
    yPos += 5;
    Object.entries(byCategory).forEach(([cat, amount]) => {
        doc.text(`  ${cat}: ₹${amount.toFixed(2)}`, 14, yPos);
        yPos += 5;
    });
    
    // Table
    const tableData = expenses.map(exp => [
        new Date(exp.date).toLocaleDateString(),
        exp.category || 'Other',
        exp.description || '-',
        exp.kg ? `${exp.kg} kg` : '-',
        `₹${(exp.amount || 0).toFixed(2)}`
    ]);
    
    doc.autoTable({
        startY: yPos + 5,
        head: [['Date', 'Category', 'Description', 'Quantity', 'Amount']],
        body: tableData,
        theme: 'grid',
        headStyles: { fillColor: [230, 126, 34] }
    });
    
    return doc.output('datauristring');
    } catch (error) {
        console.error('Error generating expense PDF data:', error);
        throw error;
    }
}

function viewStoredExpensePDF(pdfId) {
    const pdfs = getStoredExpensePDFs();
    const pdf = pdfs.find(p => p.id === pdfId);
    
    if (!pdf) {
        alert('PDF not found');
        return;
    }
    
    // Open PDF in new window
    const win = window.open('', '_blank');
    win.document.write(`
        <html>
            <head><title>${pdf.title}</title></head>
            <body style="margin:0;">
                <iframe src="${pdf.pdfData}" style="width:100%; height:100vh; border:none;"></iframe>
            </body>
        </html>
    `);
}

function downloadStoredExpensePDF(pdfId) {
    const pdfs = getStoredExpensePDFs();
    const pdf = pdfs.find(p => p.id === pdfId);
    
    if (!pdf) {
        alert('PDF not found');
        return;
    }
    
    // Create download link
    const link = document.createElement('a');
    link.href = pdf.pdfData;
    link.download = `${pdf.title.replace(/\s+/g, '_')}.pdf`;
    link.click();
}

function deleteStoredExpensePDF(pdfId) {
    if (!confirm('Are you sure you want to delete this expense PDF?')) return;
    
    let pdfs = getStoredExpensePDFs();
    pdfs = pdfs.filter(p => p.id !== pdfId);
    saveStoredExpensePDFs(pdfs);
    loadStoredExpensePDFs();
    alert('Expense PDF deleted successfully');
}

function autoGenerateAllMonthlyExpensePDFs() {
    if (!confirm('This will generate expense PDFs for all months that have expense data. Continue?')) return;
    
    // Get expenses from localStorage (try both keys for compatibility)
    let allExpenses = JSON.parse(localStorage.getItem('expensesData')) || [];
    if (allExpenses.length === 0) {
        allExpenses = JSON.parse(localStorage.getItem('expenses')) || [];
    }
    
    // Get unique months from expense data
    const monthsSet = new Set();
    allExpenses.forEach(exp => {
        const date = new Date(exp.date);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        monthsSet.add(key);
    });
    
    if (monthsSet.size === 0) {
        alert('No expense data available');
        return;
    }
    
    let generated = 0;
    monthsSet.forEach(key => {
        const [year, month] = key.split('-').map(Number);
        generateAndStoreExpensePDF(month, year);
        generated++;
    });
    
    alert(`✓ Generated ${generated} monthly expense PDFs`);
}

// Auto-generate expense PDF at the end of each month
function checkAndAutoGenerateMonthlyExpensePDF() {
    const lastCheck = localStorage.getItem('lastExpensePDFAutoGenCheck');
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Check if we're in a new month
    if (lastCheck) {
        const lastCheckDate = new Date(lastCheck);
        if (lastCheckDate.getMonth() === currentMonth && lastCheckDate.getFullYear() === currentYear) {
            return; // Already checked this month
        }
    }
    
    // Generate PDF for previous month if we have data
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    
    // Get expenses from localStorage (try both keys for compatibility)
    let allExpenses = JSON.parse(localStorage.getItem('expensesData')) || [];
    if (allExpenses.length === 0) {
        allExpenses = JSON.parse(localStorage.getItem('expenses')) || [];
    }
    const prevMonthExpenses = allExpenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === prevMonth && expDate.getFullYear() === prevYear;
    });
    
    if (prevMonthExpenses.length > 0) {
        generateAndStoreExpensePDF(prevMonth, prevYear);
        console.log('Auto-generated expense PDF for previous month');
    }
    
    localStorage.setItem('lastExpensePDFAutoGenCheck', now.toISOString());
}


// Import Revenue from Storage
function importRevenueFromStorage() {
    const salesPDFs = getStoredPDFs();
    
    if (salesPDFs.length === 0) {
        alert('No sales PDFs found in storage.\n\nPlease generate sales PDFs first in the Storage section.');
        return;
    }
    
    // Create selection dialog
    let html = '<div style="max-height: 400px; overflow-y: auto;">';
    html += '<h3 style="margin-top: 0;">Select Sales PDF to Import</h3>';
    html += '<div style="display: grid; gap: 10px;">';
    
    salesPDFs.sort((a, b) => new Date(b.generatedDate) - new Date(a.generatedDate));
    
    salesPDFs.forEach(pdf => {
        html += `
            <div style="border: 1px solid #ddd; padding: 15px; border-radius: 8px; cursor: pointer; background: #f8f9fa;" 
                 onclick="selectRevenuePDF('${pdf.id}')" 
                 onmouseover="this.style.background='#e3f2fd'" 
                 onmouseout="this.style.background='#f8f9fa'">
                <div style="font-weight: 600; color: #2c3e50;">${pdf.title}</div>
                <div style="font-size: 14px; color: #7f8c8d; margin-top: 5px;">
                    Total Sales: ₹${pdf.totalSales.toFixed(2)} | Bills: ${pdf.totalBills}
                </div>
                <div style="font-size: 12px; color: #999; margin-top: 3px;">
                    Generated: ${new Date(pdf.generatedDate).toLocaleDateString()}
                </div>
            </div>
        `;
    });
    
    html += '</div></div>';
    
    // Create modal
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    modal.innerHTML = `
        <div style="background: white; padding: 30px; border-radius: 12px; max-width: 600px; width: 90%;">
            ${html}
            <button onclick="this.closest('div').parentElement.remove()" style="margin-top: 20px; padding: 10px 20px; background: #95a5a6; color: white; border: none; border-radius: 5px; cursor: pointer; width: 100%;">Cancel</button>
        </div>
    `;
    document.body.appendChild(modal);
}

function selectRevenuePDF(pdfId) {
    const salesPDFs = getStoredPDFs();
    const pdf = salesPDFs.find(p => p.id === pdfId);
    
    if (!pdf) {
        alert('PDF not found');
        return;
    }
    
    // Update the revenue display
    document.getElementById('accountsTotalRevenue').textContent = '₹' + pdf.totalSales.toFixed(2);
    
    // Get current expenses to calculate profit/loss
    const expensesText = document.getElementById('accountsTotalExpenses').textContent;
    const expenses = parseFloat(expensesText.replace('₹', '').replace(',', '')) || 0;
    
    // Calculate profit/loss
    const profitLoss = pdf.totalSales - expenses;
    const profitMargin = pdf.totalSales > 0 ? ((profitLoss / pdf.totalSales) * 100).toFixed(1) : 0;
    
    document.getElementById('netProfitLoss').textContent = '₹' + profitLoss.toFixed(2);
    document.getElementById('profitMargin').textContent = `Margin: ${profitMargin}%`;
    
    // Update card color
    const profitLossCard = document.getElementById('profitLossCard');
    if (profitLoss >= 0) {
        profitLossCard.style.background = 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
    } else {
        profitLossCard.style.background = 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)';
    }
    
    // Close modal
    document.querySelectorAll('body > div').forEach(div => {
        if (div.style.position === 'fixed' && div.style.zIndex === '10000') {
            div.remove();
        }
    });
    
    alert(`✓ Revenue imported from ${pdf.title}\n\nTotal Sales: ₹${pdf.totalSales.toFixed(2)}\nProfit/Loss: ₹${profitLoss.toFixed(2)}`);
}

// Import Expenses from Storage
function importExpensesFromStorage() {
    const expensePDFs = getStoredExpensePDFs();
    
    if (expensePDFs.length === 0) {
        alert('No expense PDFs found in storage.\n\nPlease generate expense PDFs first in the Storage section.');
        return;
    }
    
    // Create selection dialog
    let html = '<div style="max-height: 400px; overflow-y: auto;">';
    html += '<h3 style="margin-top: 0;">Select Expense PDF to Import</h3>';
    html += '<div style="display: grid; gap: 10px;">';
    
    expensePDFs.sort((a, b) => new Date(b.generatedDate) - new Date(a.generatedDate));
    
    expensePDFs.forEach(pdf => {
        html += `
            <div style="border: 1px solid #ddd; padding: 15px; border-radius: 8px; cursor: pointer; background: #f8f9fa;" 
                 onclick="selectExpensePDF('${pdf.id}')" 
                 onmouseover="this.style.background='#fff3e0'" 
                 onmouseout="this.style.background='#f8f9fa'">
                <div style="font-weight: 600; color: #2c3e50;">${pdf.title}</div>
                <div style="font-size: 14px; color: #7f8c8d; margin-top: 5px;">
                    Total Expenses: ₹${pdf.totalExpenses.toFixed(2)} | Entries: ${pdf.totalEntries}
                </div>
                <div style="font-size: 12px; color: #999; margin-top: 3px;">
                    Generated: ${new Date(pdf.generatedDate).toLocaleDateString()}
                </div>
            </div>
        `;
    });
    
    html += '</div></div>';
    
    // Create modal
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 10000;';
    modal.innerHTML = `
        <div style="background: white; padding: 30px; border-radius: 12px; max-width: 600px; width: 90%;">
            ${html}
            <button onclick="this.closest('div').parentElement.remove()" style="margin-top: 20px; padding: 10px 20px; background: #95a5a6; color: white; border: none; border-radius: 5px; cursor: pointer; width: 100%;">Cancel</button>
        </div>
    `;
    document.body.appendChild(modal);
}

function selectExpensePDF(pdfId) {
    const expensePDFs = getStoredExpensePDFs();
    const pdf = expensePDFs.find(p => p.id === pdfId);
    
    if (!pdf) {
        alert('PDF not found');
        return;
    }
    
    // Update the expenses display
    document.getElementById('accountsTotalExpenses').textContent = '₹' + pdf.totalExpenses.toFixed(2);
    
    // Get current revenue to calculate profit/loss
    const revenueText = document.getElementById('accountsTotalRevenue').textContent;
    const revenue = parseFloat(revenueText.replace('₹', '').replace(',', '')) || 0;
    
    // Calculate profit/loss
    const profitLoss = revenue - pdf.totalExpenses;
    const profitMargin = revenue > 0 ? ((profitLoss / revenue) * 100).toFixed(1) : 0;
    
    document.getElementById('netProfitLoss').textContent = '₹' + profitLoss.toFixed(2);
    document.getElementById('profitMargin').textContent = `Margin: ${profitMargin}%`;
    
    // Update card color
    const profitLossCard = document.getElementById('profitLossCard');
    if (profitLoss >= 0) {
        profitLossCard.style.background = 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)';
    } else {
        profitLossCard.style.background = 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)';
    }
    
    // Close modal
    document.querySelectorAll('body > div').forEach(div => {
        if (div.style.position === 'fixed' && div.style.zIndex === '10000') {
            div.remove();
        }
    });
    
    alert(`✓ Expenses imported from ${pdf.title}\n\nTotal Expenses: ₹${pdf.totalExpenses.toFixed(2)}\nProfit/Loss: ₹${profitLoss.toFixed(2)}`);
}


// Clear Accounts Imported Data
function clearAccountsData() {
    if (!confirm('Clear all imported data from Accounts section?')) return;
    
    // Reset all displays
    document.getElementById('accountsTotalRevenue').textContent = '₹0.00';
    document.getElementById('accountsTotalExpenses').textContent = '₹0.00';
    document.getElementById('netProfitLoss').textContent = '₹0.00';
    document.getElementById('profitMargin').textContent = 'Margin: 0%';
    
    // Reset card color
    const profitLossCard = document.getElementById('profitLossCard');
    profitLossCard.style.background = 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
    
    alert('✓ Imported data cleared successfully!');
} 