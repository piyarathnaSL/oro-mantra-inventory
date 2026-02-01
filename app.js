// ORO MANTRA - Simplified Inventory System
class OroMantra {
    constructor() {
        this.inventory = [];
        this.chart = null;
        this.movementChart = null;

        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadData();
        this.initUI();

        // Hide loading screen
        setTimeout(() => {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('app').style.display = 'flex';
        }, 1000);
    }

    setupEventListeners() {
        // Theme toggle
        document.getElementById('themeSwitch').addEventListener('change', (e) => {
            document.documentElement.setAttribute('data-theme', e.target.checked ? 'dark' : 'light');
            localStorage.setItem('oro-theme', e.target.checked ? 'dark' : 'light');
        });

        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const page = btn.getAttribute('data-page');
                this.showPage(page);

                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                // Close sidebar on mobile
                if (window.innerWidth <= 768) {
                    document.querySelector('.sidebar').classList.remove('open');
                }
            });
        });

        // Menu button
        document.getElementById('menuBtn').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('open');
        });

        // Add item
        document.getElementById('addBtn').addEventListener('click', () => {
            this.showItemModal();
        });

        // Save item
        document.getElementById('saveItemBtn').addEventListener('click', () => {
            this.saveItem();
        });

        // Generate SKU
        document.getElementById('generateSkuBtn').addEventListener('click', () => {
            this.generateSKU();
        });

        // Search
        document.getElementById('searchBox').addEventListener('input', (e) => {
            this.searchItems(e.target.value);
        });

        // Sync
        document.getElementById('syncBtn').addEventListener('click', () => {
            this.syncData();
        });

        // Filter
        document.getElementById('stockFilter').addEventListener('change', () => {
            this.filterInventory();
        });

        // Export buttons
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportExcel();
        });

        document.getElementById('exportCSVBtn')?.addEventListener('click', () => {
            this.exportCSV();
        });

        document.getElementById('exportExcelBtn')?.addEventListener('click', () => {
            this.exportExcel();
        });

        // Generate report
        document.getElementById('generateReportBtn')?.addEventListener('click', () => {
            this.generateReport();
        });

        // Settings
        document.getElementById('saveSheetBtn').addEventListener('click', () => {
            this.saveSettings();
        });

        // Modal close
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('itemModal').classList.remove('show');
            });
        });

        // Notifications
        document.getElementById('notifyBtn').addEventListener('click', () => {
            document.getElementById('notificationsPanel').classList.toggle('show');
        });

        document.getElementById('clearNotifBtn').addEventListener('click', () => {
            this.clearNotifications();
        });

        // Backup/Import/Clear
        document.getElementById('backupBtn')?.addEventListener('click', () => {
            this.backupData();
        });

        document.getElementById('importBtn')?.addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        document.getElementById('importFile')?.addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
        });

        document.getElementById('clearBtn')?.addEventListener('click', () => {
            this.clearData();
        });
    }

    async loadData() {
        try {
            // Load from localStorage
            const saved = localStorage.getItem('oro-inventory');
            if (saved) {
                const data = JSON.parse(saved);
                this.inventory = data.inventory || [];
            } else {
                // Load sample data if empty
                this.loadSampleData();
            }
        } catch (error) {
            console.error('Error loading data:', error);
            this.loadSampleData();
        }
    }

    loadSampleData() {
        // Add some sample data for testing
        this.inventory = [
            {
                id: Date.now() - 1000,
                sku: 'SKU-001',
                name: 'Sample Item 1',
                quantity: 50,
                minStock: 10,
                price: 29.99,
                location: 'Shelf A1',
                description: 'Sample item for testing',
                date: new Date().toISOString()
            },
            {
                id: Date.now() - 2000,
                sku: 'SKU-002',
                name: 'Sample Item 2',
                quantity: 5,
                minStock: 10,
                price: 49.99,
                location: 'Shelf B2',
                description: 'Another sample item',
                date: new Date().toISOString()
            }
        ];
        this.saveToStorage();
    }

    initUI() {
        // Load theme
        const theme = localStorage.getItem('oro-theme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        document.getElementById('themeSwitch').checked = theme === 'dark';

        // Update UI
        this.updateDashboard();
        this.updateInventoryTable();
        this.updateNotifications();

        // Initialize charts
        this.initChart();
    }

    showPage(page) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(p => {
            p.classList.remove('active');
        });

        // Show selected page
        const pageEl = document.getElementById(`${page}Page`);
        if (pageEl) {
            pageEl.classList.add('active');
            document.getElementById('pageTitle').textContent =
                document.querySelector(`[data-page="${page}"]`).textContent.trim();

            // Load page-specific content
            if (page === 'reports') {
                this.loadReports();
            }
        }
    }

    updateDashboard() {
        const total = this.inventory.length;
        const inStock = this.inventory.filter(item => item.quantity > 0).length;
        const lowStock = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 5)
        ).length;
        const outOfStock = this.inventory.filter(item => item.quantity <= 5).length;

        document.getElementById('totalItems').textContent = total;
        document.getElementById('inStock').textContent = inStock;
        document.getElementById('lowStock').textContent = lowStock;
        document.getElementById('outOfStock').textContent = outOfStock;

        // Update alerts
        this.updateAlerts();

        // Update top items
        this.updateTopItems();

        // Update chart
        this.updateChart();
    }

    updateAlerts() {
        const container = document.getElementById('alertsList');
        const lowStockItems = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 10)
        ).slice(0, 5);

        container.innerHTML = '';

        if (lowStockItems.length === 0) {
            container.innerHTML = '<p class="no-alerts">✅ No low stock alerts</p>';
            return;
        }

        lowStockItems.forEach(item => {
            const alert = document.createElement('div');
            alert.className = 'alert-item';
            alert.innerHTML = `
                <div class="alert-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="alert-content">
                    <strong>${item.name}</strong>
                    <p>Stock: ${item.quantity} (Min: ${item.minStock || 10})</p>
                    <small>Location: ${item.location || 'Not set'}</small>
                </div>
            `;
            container.appendChild(alert);
        });
    }

    updateTopItems() {
        const container = document.getElementById('topItemsList');
        if (!container) return;

        // Sort by value (price * quantity)
        const sortedItems = [...this.inventory]
            .sort((a, b) => (b.price || 0) * b.quantity - (a.price || 0) * a.quantity)
            .slice(0, 5);

        container.innerHTML = '';

        if (sortedItems.length === 0) {
            container.innerHTML = '<p class="no-data">No items in inventory</p>';
            return;
        }

        sortedItems.forEach((item, index) => {
            const value = (item.price || 0) * item.quantity;
            const div = document.createElement('div');
            div.className = 'top-item';
            div.innerHTML = `
                <div class="top-item-rank">${index + 1}</div>
                <div class="top-item-info">
                    <strong>${item.name}</strong>
                    <p>Stock: ${item.quantity} | Value: $${value.toFixed(2)}</p>
                </div>
            `;
            container.appendChild(div);
        });
    }

    initChart() {
        try {
            const canvas = document.getElementById('stockChart');
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            this.chart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['In Stock', 'Low Stock', 'Out of Stock'],
                    datasets: [{
                        data: [0, 0, 0],
                        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Chart init error:', error);
        }
    }

    updateChart() {
        if (!this.chart) return;

        const inStock = this.inventory.filter(item => item.quantity > 0).length;
        const lowStock = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 10)
        ).length;
        const outOfStock = this.inventory.filter(item => item.quantity <= 0).length;

        this.chart.data.datasets[0].data = [inStock, lowStock, outOfStock];
        this.chart.update();
    }

    loadReports() {
        this.updateReportSummary();
        this.updateValueAnalysis();
        this.initMovementChart();
    }

    updateReportSummary() {
        const container = document.getElementById('reportSummary');
        if (!container) return;

        const totalItems = this.inventory.length;
        const totalValue = this.inventory.reduce((sum, item) => {
            return sum + (item.price || 0) * item.quantity;
        }, 0);

        const lowStockCount = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 10)
        ).length;

        const outOfStockCount = this.inventory.filter(item => item.quantity <= 0).length;

        container.innerHTML = `
            <div class="summary-item">
                <div class="summary-icon" style="background: #4f46e5;">
                    <i class="fas fa-boxes"></i>
                </div>
                <div class="summary-details">
                    <h4>${totalItems}</h4>
                    <p>Total Items</p>
                </div>
            </div>
            <div class="summary-item">
                <div class="summary-icon" style="background: #10b981;">
                    <i class="fas fa-dollar-sign"></i>
                </div>
                <div class="summary-details">
                    <h4>$${totalValue.toFixed(2)}</h4>
                    <p>Total Value</p>
                </div>
            </div>
            <div class="summary-item">
                <div class="summary-icon" style="background: #f59e0b;">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="summary-details">
                    <h4>${lowStockCount}</h4>
                    <p>Low Stock Items</p>
                </div>
            </div>
            <div class="summary-item">
                <div class="summary-icon" style="background: #ef4444;">
                    <i class="fas fa-times-circle"></i>
                </div>
                <div class="summary-details">
                    <h4>${outOfStockCount}</h4>
                    <p>Out of Stock</p>
                </div>
            </div>
        `;
    }

    updateValueAnalysis() {
        const container = document.getElementById('valueAnalysis');
        if (!container) return;

        // Calculate value distribution
        const highValue = this.inventory.filter(item =>
            (item.price || 0) * item.quantity >= 1000
        ).length;

        const mediumValue = this.inventory.filter(item =>
            (item.price || 0) * item.quantity >= 100 &&
            (item.price || 0) * item.quantity < 1000
        ).length;

        const lowValue = this.inventory.filter(item =>
            (item.price || 0) * item.quantity < 100
        ).length;

        container.innerHTML = `
            <div class="value-item">
                <div class="value-bar" style="width: ${(highValue / this.inventory.length) * 100 || 0}%; background: #ef4444;"></div>
                <div class="value-label">
                    <span>High Value (≥ $1000)</span>
                    <span>${highValue} items</span>
                </div>
            </div>
            <div class="value-item">
                <div class="value-bar" style="width: ${(mediumValue / this.inventory.length) * 100 || 0}%; background: #f59e0b;"></div>
                <div class="value-label">
                    <span>Medium Value ($100-$999)</span>
                    <span>${mediumValue} items</span>
                </div>
            </div>
            <div class="value-item">
                <div class="value-bar" style="width: ${(lowValue / this.inventory.length) * 100 || 0}%; background: #10b981;"></div>
                <div class="value-label">
                    <span>Low Value (< $100)</span>
                    <span>${lowValue} items</span>
                </div>
            </div>
        `;
    }

    initMovementChart() {
        try {
            const canvas = document.getElementById('movementChart');
            if (!canvas) return;

            // Create sample movement data (in real app, you'd track actual movements)
            const ctx = canvas.getContext('2d');
            this.movementChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                    datasets: [{
                        label: 'Stock In',
                        data: [65, 59, 80, 81, 56, 55],
                        borderColor: '#10b981',
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        fill: true
                    }, {
                        label: 'Stock Out',
                        data: [28, 48, 40, 19, 86, 27],
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'top'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Quantity'
                            }
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Movement chart error:', error);
        }
    }

    showItemModal() {
        const modal = document.getElementById('itemModal');
        const form = document.getElementById('itemForm');

        form.reset();

        // Generate SKU
        this.generateSKU();

        modal.classList.add('show');
    }

    generateSKU() {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        document.getElementById('itemSku').value = `SKU-${timestamp}-${random}`;
    }

    async saveItem() {
        const form = document.getElementById('itemForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const item = {
            id: Date.now(),
            name: document.getElementById('itemName').value,
            sku: document.getElementById('itemSku').value,
            quantity: parseInt(document.getElementById('itemQty').value),
            minStock: parseInt(document.getElementById('itemMin').value) || 10,
            price: parseFloat(document.getElementById('itemPrice').value) || 0,
            location: document.getElementById('itemLocation').value || '',
            description: document.getElementById('itemDesc').value,
            date: new Date().toISOString()
        };

        this.inventory.push(item);

        // Save
        this.saveToStorage();

        // Update UI
        this.updateDashboard();
        this.updateInventoryTable();
        this.updateNotifications();

        // Close modal
        document.getElementById('itemModal').classList.remove('show');

        // Show success
        this.showToast(`"${item.name}" added successfully`, 'success');
    }

    updateInventoryTable() {
        const tbody = document.getElementById('inventoryTable');
        tbody.innerHTML = '';

        this.inventory.forEach(item => {
            const status = this.getStockStatus(item);
            const value = (item.price || 0) * item.quantity;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.sku || '-'}</td>
                <td>
                    <strong>${item.name}</strong>
                    ${item.description ? `<br><small>${item.description}</small>` : ''}
                    ${item.location ? `<br><small><i class="fas fa-map-marker-alt"></i> ${item.location}</small>` : ''}
                </td>
                <td>${item.quantity}</td>
                <td>${item.minStock || 10}</td>
                <td>$${(item.price || 0).toFixed(2)}</td>
                <td>$${value.toFixed(2)}</td>
                <td><span class="badge ${status.class}">${status.text}</span></td>
                <td>
                    <button class="btn-action edit" onclick="oro.editItem(${item.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action delete" onclick="oro.deleteItem(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    getStockStatus(item) {
        if (item.quantity <= 0) {
            return { class: 'danger', text: 'Out' };
        } else if (item.quantity <= (item.minStock || 10)) {
            return { class: 'warning', text: 'Low' };
        } else {
            return { class: 'success', text: 'OK' };
        }
    }

    filterInventory() {
        const stockFilter = document.getElementById('stockFilter').value;

        const rows = document.querySelectorAll('#inventoryTable tr');
        rows.forEach(row => {
            const status = row.cells[6].querySelector('.badge').textContent.toLowerCase();

            let show = true;

            if (stockFilter === 'in' && status !== 'ok') show = false;
            if (stockFilter === 'low' && status !== 'low') show = false;
            if (stockFilter === 'out' && status !== 'out') show = false;

            row.style.display = show ? '' : 'none';
        });
    }

    searchItems(query) {
        const search = query.toLowerCase();
        const rows = document.querySelectorAll('#inventoryTable tr');

        rows.forEach(row => {
            const name = row.cells[1].textContent.toLowerCase();
            const sku = row.cells[0].textContent.toLowerCase();

            const match = name.includes(search) || sku.includes(search);
            row.style.display = match ? '' : 'none';
        });
    }

    editItem(id) {
        const item = this.inventory.find(i => i.id === id);
        if (!item) return;

        this.showItemModal();

        // Fill form
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemSku').value = item.sku;
        document.getElementById('itemQty').value = item.quantity;
        document.getElementById('itemMin').value = item.minStock;
        document.getElementById('itemPrice').value = item.price;
        document.getElementById('itemLocation').value = item.location || '';
        document.getElementById('itemDesc').value = item.description || '';

        // Change modal title
        document.querySelector('#itemModal h3').textContent = 'Edit Item';
        document.getElementById('saveItemBtn').textContent = 'Update Item';

        // Store ID
        document.getElementById('itemModal').dataset.editId = id;

        // Override save function for this edit
        const saveBtn = document.getElementById('saveItemBtn');
        saveBtn.onclick = () => this.updateItem(id);
    }

    updateItem(id) {
        const itemIndex = this.inventory.findIndex(i => i.id === id);
        if (itemIndex === -1) return;

        const oldItem = this.inventory[itemIndex];

        const updatedItem = {
            ...oldItem,
            name: document.getElementById('itemName').value,
            sku: document.getElementById('itemSku').value,
            quantity: parseInt(document.getElementById('itemQty').value),
            minStock: parseInt(document.getElementById('itemMin').value) || 10,
            price: parseFloat(document.getElementById('itemPrice').value) || 0,
            location: document.getElementById('itemLocation').value || '',
            description: document.getElementById('itemDesc').value,
            date: new Date().toISOString()
        };

        this.inventory[itemIndex] = updatedItem;

        this.saveToStorage();
        this.updateDashboard();
        this.updateInventoryTable();

        document.getElementById('itemModal').classList.remove('show');
        this.showToast('Item updated successfully', 'success');

        // Reset save button
        document.getElementById('saveItemBtn').onclick = () => this.saveItem();
    }

    deleteItem(id) {
        if (!confirm('Delete this item?')) return;

        const itemIndex = this.inventory.findIndex(i => i.id === id);
        if (itemIndex === -1) return;

        const item = this.inventory[itemIndex];
        this.inventory.splice(itemIndex, 1);

        this.saveToStorage();
        this.updateDashboard();
        this.updateInventoryTable();

        this.showToast('Item deleted', 'warning');
    }

    updateNotifications() {
        const count = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 10)
        ).length;

        document.getElementById('notifyBtn').setAttribute('data-count', count);

        const list = document.getElementById('notificationsList');
        const lowStockItems = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 10)
        ).slice(0, 5);

        list.innerHTML = '';

        lowStockItems.forEach(item => {
            const notif = document.createElement('div');
            notif.className = 'notification';
            notif.innerHTML = `
                <div class="notification-icon warning">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <div class="notification-content">
                    <p><strong>${item.name}</strong> is low on stock</p>
                    <small>${item.quantity} remaining (Min: ${item.minStock || 10})</small>
                </div>
            `;
            list.appendChild(notif);
        });

        if (lowStockItems.length === 0) {
            list.innerHTML = '<p class="no-notifications">No notifications</p>';
        }
    }

    clearNotifications() {
        document.getElementById('notifyBtn').removeAttribute('data-count');
        document.getElementById('notificationsList').innerHTML =
            '<p class="no-notifications">No notifications</p>';
    }

    async syncData() {
        const btn = document.getElementById('syncBtn');
        const original = btn.innerHTML;

        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;

        try {
            // Check Google Sheets connection
            const webAppUrl = localStorage.getItem('oro-webapp-url');

            if (!webAppUrl) {
                this.showToast('Please configure Google Sheets Web App URL in Settings first', 'warning');
                return;
            }

            // Configure if needed
            if (!window.googleSheets.isConfigured) {
                console.log('Configuring Google Sheets...');
                const configResult = await window.googleSheets.configure(webAppUrl);
                if (!configResult.success) {
                    throw new Error(configResult.error);
                }
            }

            console.log('Current inventory:', this.inventory);
            console.log('Inventory type:', typeof this.inventory);
            console.log('Is array?', Array.isArray(this.inventory));

            // Ensure inventory is an array
            const inventoryToSync = Array.isArray(this.inventory) ? this.inventory : [];

            if (inventoryToSync.length === 0) {
                this.showToast('No items to sync', 'warning');
                return;
            }

            // Sync TO Google Sheets
            console.log('Syncing', inventoryToSync.length, 'items...');
            const syncResult = await window.googleSheets.syncToSheets(inventoryToSync);

            this.showToast(syncResult.message, 'success');

            // Optional: Load from Google Sheets to verify
            setTimeout(async () => {
                try {
                    const loadResult = await window.googleSheets.loadFromSheets();
                    if (loadResult.success) {
                        console.log('Verified:', loadResult.count, 'items in Google Sheets');
                    }
                } catch (loadError) {
                    console.log('Could not verify load:', loadError);
                }
            }, 2000);

        } catch (error) {
            console.error('Sync error:', error);
            this.showToast('Sync failed: ' + error.message, 'error');
        } finally {
            btn.innerHTML = original;
            btn.disabled = false;
        }
    }
    exportExcel() {
        let csv = 'SKU,Name,Quantity,Min Stock,Price,Value,Status,Location,Description\n';

        this.inventory.forEach(item => {
            const status = this.getStockStatus(item);
            const value = (item.price || 0) * item.quantity;

            csv += `"${item.sku || ''}","${item.name}",${item.quantity},${item.minStock || 10},${item.price || 0},${value},"${status.text}","${item.location || ''}","${item.description || ''}"\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `oro-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        this.showToast('Export completed', 'success');
    }

    exportCSV() {
        this.exportExcel(); // Same function
    }

    generateReport() {
        const totalValue = this.inventory.reduce((sum, item) => {
            return sum + (item.price || 0) * item.quantity;
        }, 0);

        const lowStockCount = this.inventory.filter(item =>
            item.quantity > 0 && item.quantity <= (item.minStock || 10)
        ).length;

        const report = `
            =================================
            ORO MANTRA INVENTORY REPORT
            Generated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
            =================================
            
            TOTAL ITEMS: ${this.inventory.length}
            TOTAL VALUE: $${totalValue.toFixed(2)}
            LOW STOCK ITEMS: ${lowStockCount}
            OUT OF STOCK ITEMS: ${this.inventory.filter(i => i.quantity <= 0).length}
            
            TOP 5 ITEMS BY VALUE:
            ${this.inventory
                .sort((a, b) => (b.price || 0) * b.quantity - (a.price || 0) * a.quantity)
                .slice(0, 5)
                .map((item, i) => `${i + 1}. ${item.name} - $${((item.price || 0) * item.quantity).toFixed(2)} (Qty: ${item.quantity})`)
                .join('\n')}
            
            LOW STOCK ALERTS:
            ${this.inventory
                .filter(item => item.quantity > 0 && item.quantity <= (item.minStock || 10))
                .map(item => `⚠️ ${item.name} - ${item.quantity} left (Min: ${item.minStock || 10})`)
                .join('\n') || '✅ No low stock alerts'}
        `;

        alert(report);
        this.showToast('Report generated', 'success');
    }

    async saveSettings() {
        const sheetId = document.getElementById('sheetId').value;
        const webAppUrl = document.getElementById('webAppUrl').value;
        const lowStock = document.getElementById('lowStockAlert').value;
        const currency = document.getElementById('currency').value;

        // Save basic settings
        localStorage.setItem('oro-sheet-id', sheetId);
        localStorage.setItem('oro-low-stock', lowStock);
        localStorage.setItem('oro-currency', currency);

        // Show connection result
        const resultDiv = document.getElementById('connectionResult');

        // Configure Google Sheets if Web App URL provided
        if (webAppUrl) {
            try {
                resultDiv.innerHTML = '<p style="color: #f59e0b;"><i class="fas fa-spinner fa-spin"></i> Testing connection...</p>';
                resultDiv.style.display = 'block';

                const result = await window.googleSheets.configure(webAppUrl);

                if (result.success) {
                    resultDiv.innerHTML = `<p style="color: #10b981;"><i class="fas fa-check-circle"></i> ${result.message}</p>`;
                    this.showToast(result.message, 'success');
                } else {
                    resultDiv.innerHTML = `<p style="color: #ef4444;"><i class="fas fa-times-circle"></i> ${result.error}</p>`;
                    this.showToast('Connection failed: ' + result.error, 'error');
                }
            } catch (error) {
                resultDiv.innerHTML = `<p style="color: #ef4444;"><i class="fas fa-times-circle"></i> ${error.message}</p>`;
                this.showToast('Google Sheets setup failed: ' + error.message, 'error');
            }
        } else {
            resultDiv.innerHTML = '<p style="color: #f59e0b;"><i class="fas fa-info-circle"></i> Google Sheets not configured. Data will save locally only.</p>';
            resultDiv.style.display = 'block';
            this.showToast('Settings saved (Google Sheets not configured)', 'info');
        }
    }

    backupData() {
        const data = {
            inventory: this.inventory,
            backupDate: new Date().toISOString(),
            totalItems: this.inventory.length,
            totalValue: this.inventory.reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0)
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `oro-mantra-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showToast('Backup created successfully', 'success');
    }

    importData(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);

                if (confirm('This will replace all current data. Continue?')) {
                    if (data.inventory) {
                        this.inventory = data.inventory;
                        this.saveToStorage();
                        this.updateDashboard();
                        this.updateInventoryTable();
                        this.showToast('Data imported successfully', 'success');
                    } else {
                        this.showToast('Invalid backup file', 'error');
                    }
                }
            } catch (error) {
                console.error('Import failed:', error);
                this.showToast('Invalid backup file', 'error');
            }
        };

        reader.readAsText(file);
    }

    clearData() {
        if (confirm('This will delete ALL inventory data. This action cannot be undone. Continue?')) {
            this.inventory = [];
            this.saveToStorage();
            this.updateDashboard();
            this.updateInventoryTable();
            this.showToast('All data cleared', 'warning');
        }
    }

    saveToStorage() {
        const data = {
            inventory: this.inventory,
            updated: new Date().toISOString()
        };

        localStorage.setItem('oro-inventory', JSON.stringify(data));
    }

    showToast(message, type = 'info') {
        Toastify({
            text: message,
            duration: 3000,
            gravity: "top",
            position: "right",
            style: {
                background: type === 'success' ? '#10b981' :
                    type === 'error' ? '#ef4444' :
                        type === 'warning' ? '#f59e0b' : '#3b82f6',
                borderRadius: '8px',
                padding: '12px 20px',
                fontSize: '14px'
            }
        }).showToast();
    }
}

// Initialize app
let oro;
document.addEventListener('DOMContentLoaded', () => {
    oro = new OroMantra();
    window.oro = oro;
});