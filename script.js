// script.js
class InvoiceSystem {
    constructor() {
        this.fields = [
            'floor', 'area', 'doctor', 'room', 'm', 'apt', 'choice',
            'month', 'week',
            'day1', 'day2', 'day3', 'day4', 'day5', 'day6', 'day7',
            'extra',
            'daily_total', 'brought_forward', 'service', 'municipal_tax', 'value_added_tax'
        ];
        
        this.currentInvoiceId = null;
        this.init();
    }

    init() {
        this.loadNextInvoiceNumber();
        this.bindEvents();
        this.updateTotal();
        this.displaySavedInvoices();
    }

    generateInvoiceNumber() {
        const lastNumber = localStorage.getItem('lastInvoiceNumber') || '1';
        const nextNumber = parseInt(lastNumber) + 1;
        localStorage.setItem('lastInvoiceNumber', nextNumber.toString());
        return nextNumber;
    }

    loadNextInvoiceNumber() {
        const currentNumber = localStorage.getItem('lastInvoiceNumber') || '1';
        const displayElement = document.getElementById('invoiceNumberDisplay');
        if (displayElement) {
            displayElement.textContent = currentNumber;
        }
    }

    getCurrentInvoiceData() {
        const data = {};
        this.fields.forEach(id => {
            const element = document.getElementById(id);
            data[id] = element ? element.value : '';
        });
        
        data.invoiceNumber = document.getElementById('invoiceNumberDisplay')?.textContent || '1';
        data.total = document.getElementById('total_amount')?.textContent || '0.00';
        data.date = new Date().toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        data.timestamp = Date.now();
        
        return data;
    }

    saveInvoice() {
        const invoiceData = this.getCurrentInvoiceData();
        
        if (!this.currentInvoiceId) {
            invoiceData.invoiceNumber = this.generateInvoiceNumber();
        } else {
            invoiceData.invoiceNumber = this.currentInvoiceId;
        }

        let savedInvoices = JSON.parse(localStorage.getItem('allInvoices')) || [];
        
        const existingIndex = savedInvoices.findIndex(inv => inv.invoiceNumber === invoiceData.invoiceNumber);
        
        if (existingIndex !== -1) {
            savedInvoices[existingIndex] = invoiceData;
        } else {
            savedInvoices.push(invoiceData);
        }
        
        savedInvoices.sort((a, b) => b.timestamp - a.timestamp);
        
        localStorage.setItem('allInvoices', JSON.stringify(savedInvoices));
        
        const displayElement = document.getElementById('invoiceNumberDisplay');
        if (displayElement) {
            displayElement.textContent = invoiceData.invoiceNumber;
        }
        localStorage.setItem('lastInvoiceNumber', invoiceData.invoiceNumber);
        
        this.displaySavedInvoices();
        this.currentInvoiceId = null;
        
        this.showNotification(`✅ تم حفظ الفاتورة رقم ${invoiceData.invoiceNumber} بنجاح`, 'success');
    }

    loadInvoice(invoice) {
        this.fields.forEach(id => {
            const element = document.getElementById(id);
            if (element && invoice[id] !== undefined) {
                element.value = invoice[id];
            }
        });
        
        const displayElement = document.getElementById('invoiceNumberDisplay');
        if (displayElement) {
            displayElement.textContent = invoice.invoiceNumber;
        }
        this.updateTotal();
        
        this.currentInvoiceId = invoice.invoiceNumber;
        
        const invoiceElement = document.querySelector('.invoice');
        if (invoiceElement) {
            invoiceElement.scrollIntoView({ behavior: 'smooth' });
        }
        
        this.showNotification(`📄 تم تحميل الفاتورة رقم ${invoice.invoiceNumber}`, 'info');
    }

    newInvoice() {
        this.fields.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                if (element.type === 'number') {
                    element.value = '0';
                } else {
                    element.value = '';
                }
            }
        });
        
        const newNumber = this.generateInvoiceNumber();
        const displayElement = document.getElementById('invoiceNumberDisplay');
        if (displayElement) {
            displayElement.textContent = newNumber;
        }
        
        this.updateTotal();
        this.currentInvoiceId = null;
        
        this.showNotification(`🆕 فاتورة جديدة رقم ${newNumber}`, 'success');
    }

    deleteInvoice(invoiceNumber) {
        if (confirm(`⚠️ هل أنت متأكد من حذف الفاتورة رقم ${invoiceNumber}؟`)) {
            let savedInvoices = JSON.parse(localStorage.getItem('allInvoices')) || [];
            savedInvoices = savedInvoices.filter(inv => inv.invoiceNumber !== invoiceNumber);
            localStorage.setItem('allInvoices', JSON.stringify(savedInvoices));
            
            this.displaySavedInvoices();
            this.showNotification(`🗑️ تم حذف الفاتورة رقم ${invoiceNumber}`, 'error');
        }
    }

    displaySavedInvoices() {
        const savedInvoices = JSON.parse(localStorage.getItem('allInvoices')) || [];
        const listContainer = document.getElementById('savedInvoicesList');
        const countElement = document.getElementById('invoicesCount');
        
        if (countElement) {
            countElement.textContent = savedInvoices.length;
        }
        
        if (!listContainer) return;
        
        if (savedInvoices.length === 0) {
            listContainer.innerHTML = '<div class="empty-message">📭 لا توجد فواتير محفوظة</div>';
            return;
        }
        
        listContainer.innerHTML = savedInvoices.map(invoice => {
            const safeInvoice = JSON.stringify(invoice).replace(/"/g, '&quot;');
            
            return `
                <div class="invoice-card">
                    <div class="invoice-card-info">
                        <span class="invoice-card-number">#${invoice.invoiceNumber}</span>
                        <span class="invoice-card-doctor">👨‍⚕️ د. ${invoice.doctor || 'غير محدد'}</span>
                        <span class="invoice-card-total">💰 ${invoice.total} ج.م</span>
                        <span class="invoice-card-date">📅 ${invoice.date || ''}</span>
                    </div>
                    <div class="invoice-card-actions">
                        <button onclick="invoiceSystem.loadInvoice(${safeInvoice})" class="btn-load">📂 تحميل</button>
                        <button onclick="invoiceSystem.deleteInvoice('${invoice.invoiceNumber}')" class="btn-delete">🗑️ حذف</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateTotal() {
        const daily = parseFloat(document.getElementById('daily_total')?.value) || 0;
        const brought = parseFloat(document.getElementById('brought_forward')?.value) || 0;
        const service = parseFloat(document.getElementById('service')?.value) || 0;
        const municipal = parseFloat(document.getElementById('municipal_tax')?.value) || 0;
        const vat = parseFloat(document.getElementById('value_added_tax')?.value) || 0;
        
        const total = daily + brought + service + municipal + vat;
        const totalElement = document.getElementById('total_amount');
        if (totalElement) {
            totalElement.textContent = total.toFixed(2);
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
            color: white;
            padding: 15px 30px;
            border-radius: 50px;
            font-weight: bold;
            font-size: 18px;
            z-index: 9999;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
            animation: slideDown 0.3s ease;
            border: 2px solid white;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideDown 0.3s ease reverse';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    bindEvents() {
        ['daily_total', 'brought_forward', 'service', 'municipal_tax', 'value_added_tax'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('input', () => this.updateTotal());
            }
        });
        
        const saveBtn = document.getElementById('saveBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveInvoice());
        }
        
        const newBtn = document.getElementById('newInvoiceBtn');
        if (newBtn) {
            newBtn.addEventListener('click', () => this.newInvoice());
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.invoiceSystem = new InvoiceSystem();
});
