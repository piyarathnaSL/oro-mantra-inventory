// google-sheets.js - FIXED VERSION
console.log('✅ Google Sheets module loaded!');

class GoogleSheetsManager {
    constructor() {
        console.log('📊 Google Sheets Manager initialized');
        this.webAppUrl = '';
        this.isConfigured = false;

        // Load saved settings
        const savedUrl = localStorage.getItem('oro-webapp-url');
        if (savedUrl) {
            this.webAppUrl = savedUrl;
            this.isConfigured = true;
            console.log('Loaded saved Web App URL:', savedUrl);
        }
    }

    async configure(webAppUrl) {
        console.log('Configuring with:', webAppUrl);

        if (!webAppUrl || !webAppUrl.includes('script.google.com')) {
            throw new Error('Please enter a valid Google Apps Script Web App URL');
        }

        this.webAppUrl = webAppUrl;

        try {
            // Test the connection
            const result = await this.testConnection();

            if (result && result.success) {
                this.isConfigured = true;
                localStorage.setItem('oro-webapp-url', webAppUrl);
                return {
                    success: true,
                    message: '✅ Connected to Google Sheets successfully!'
                };
            } else {
                throw new Error(result?.error || 'Connection test failed');
            }
        } catch (error) {
            console.error('Configuration error:', error);
            throw error;
        }
    }

    async testConnection() {
        try {
            if (!this.webAppUrl) {
                return { success: false, error: 'Web App URL not set' };
            }

            // Clean the URL
            let url = this.webAppUrl.trim();
            if (url.endsWith('/')) {
                url = url.slice(0, -1);
            }

            const testUrl = `${url}?action=test&timestamp=${Date.now()}`;
            console.log('Testing URL:', testUrl);

            const response = await fetch(testUrl);

            if (!response.ok) {
                return {
                    success: false,
                    error: `Server error: ${response.status} ${response.statusText}`
                };
            }

            const data = await response.json();
            return data;

        } catch (error) {
            console.error('Connection test failed:', error);
            return {
                success: false,
                error: 'Cannot connect to Google Apps Script.'
            };
        }
    }

    async syncToSheets(inventory) {
        if (!this.isConfigured) {
            throw new Error('Google Sheets not configured. Please set up in Settings.');
        }

        try {
            // Prepare data - Send as SIMPLE array (not nested object)
            const items = Array.isArray(inventory) ? inventory : [];

            console.log('Preparing to sync:', items.length, 'items');
            console.log('First item:', items[0]);

            if (items.length === 0) {
                return {
                    success: true,
                    message: 'No items to sync'
                };
            }

            const url = `${this.webAppUrl}?action=updateInventory`;

            console.log('Syncing to:', url);

            // Send as SIMPLE array (not wrapped in inventory object)
            const params = new URLSearchParams();
            params.append('data', JSON.stringify(items)); // Send array directly

            console.log('Sending data as array');

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: params.toString()
            });

            console.log('Response status:', response.status, response.statusText);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            console.log('Sync response:', result);

            if (result.success) {
                return {
                    success: true,
                    message: `✅ Synced ${items.length} items to Google Sheets`
                };
            } else {
                throw new Error(result.error || 'Sync failed');
            }

        } catch (error) {
            console.error('Sync error:', error);
            throw new Error('Failed to sync: ' + error.message);
        }
    }

    // Optional: Load from sheets function
    async loadFromSheets() {
        if (!this.isConfigured) {
            throw new Error('Google Sheets not configured');
        }

        try {
            const url = `${this.webAppUrl}?action=getInventory&timestamp=${Date.now()}`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`Load failed: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();

            if (result.success && result.data) {
                return {
                    success: true,
                    data: result.data,
                    count: result.data.length
                };
            } else {
                throw new Error(result.error || 'No data received');
            }
        } catch (error) {
            console.error('Load error:', error);
            throw error;
        }
    }
}

// Create global instance
console.log('Creating global googleSheets instance...');
window.googleSheets = new GoogleSheetsManager();
console.log('✅ window.googleSheets is now available');

// Helper for debugging
window.testGoogleSheets = async function () {
    const savedUrl = localStorage.getItem('oro-webapp-url');
    if (savedUrl) {
        try {
            const result = await window.googleSheets.configure(savedUrl);
            console.log('Test result:', result);
            alert(result.message);
        } catch (error) {
            console.error('Test failed:', error);
            alert('Test failed: ' + error.message);
        }
    } else {
        alert('Please save Web App URL in Settings first');
    }
};

// Quick sync test function
window.quickSyncTest = async function () {
    console.log('=== QUICK SYNC TEST ===');

    if (!window.googleSheets.isConfigured) {
        console.log('Not configured');
        return;
    }

    // Create test data
    const testData = [
        {
            id: Date.now(),
            sku: 'TEST-' + Date.now().toString().slice(-6),
            name: 'Sync Test Item',
            quantity: 100,
            minStock: 10,
            price: 29.99,
            location: 'Test Shelf',
            description: 'Testing sync functionality',
            date: new Date().toISOString()
        }
    ];

    console.log('Test data:', testData);

    try {
        const result = await window.googleSheets.syncToSheets(testData);
        console.log('Sync test result:', result);
        alert(result.message);
    } catch (error) {
        console.error('Sync test failed:', error);
        alert('Sync test failed: ' + error.message);
    }
};

console.log('✅ Google Sheets module ready!');