const STORAGE_KEY = 'office_loans';

function getLoans() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveLoans(loans) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loans));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getEquipmentIcon(type) {
    const icons = {
        mouse: '🖱️',
        teclado: '⌨️',
        cargador: '🔌'
    };
    return icons[type] || '📦';
}

function getEquipmentName(type) {
    const names = {
        mouse: 'Mouse',
        teclado: 'Teclado',
        cargador: 'Cargador'
    };
    return names[type] || type;
}

function getConditionName(condition) {
    const names = {
        bueno: 'Bueno',
        regular: 'Regular',
        dannado: 'Dañado'
    };
    return names[condition] || condition;
}

function getConditionClass(condition) {
    const classes = {
        bueno: 'condition-good',
        regular: 'condition-warning',
        dannado: 'condition-damaged'
    };
    return classes[condition] || '';
}

function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString + 'T00:00:00').toLocaleDateString('es-ES', options);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

function getReturnStatus(loan) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const returnDate = new Date(loan.returnDate + 'T00:00:00');
    
    if (loan.delivered) {
        return { status: 'delivered', label: 'Entregado', class: 'status-delivered' };
    } else if (loan.returned) {
        return { status: 'returned', label: 'Devuelto', class: 'status-returned' };
    } else if (returnDate < today) {
        return { status: 'overdue', label: 'Vencido', class: 'status-overdue' };
    } else {
        return { status: 'active', label: 'Activo', class: 'status-active' };
    }
}

function showToast(message, type = 'success') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function updateStats() {
    const loans = getLoans();
    
    const mouseCount = loans.filter(l => l.equipment === 'mouse' && !l.delivered).length;
    const keyboardCount = loans.filter(l => l.equipment === 'teclado' && !l.delivered).length;
    const chargerCount = loans.filter(l => l.equipment === 'cargador' && !l.delivered).length;
    const totalValue = loans.filter(l => !l.delivered).reduce((sum, l) => sum + (parseFloat(l.cost) || 0), 0);

    document.getElementById('mouseCount').textContent = mouseCount;
    document.getElementById('keyboardCount').textContent = keyboardCount;
    document.getElementById('chargerCount').textContent = chargerCount;
    document.getElementById('totalValue').textContent = formatCurrency(totalValue);

    document.getElementById('mouseCategoryCount').textContent = mouseCount;
    document.getElementById('keyboardCategoryCount').textContent = keyboardCount;
    document.getElementById('chargerCategoryCount').textContent = chargerCount;
}

function renderLoans() {
    const loans = getLoans();
    
    renderCategoryLoans('mouse', 'mouseList', loans);
    renderCategoryLoans('teclado', 'keyboardList', loans);
    renderCategoryLoans('cargador', 'chargerList', loans);

    renderAllLoans(loans);
    updateStats();
}

function renderCategoryLoans(equipmentType, containerId, loans) {
    const container = document.getElementById(containerId);
    const filteredLoans = loans.filter(l => l.equipment === equipmentType && !l.delivered);

    if (filteredLoans.length === 0) {
        const equipmentNames = {
            mouse: 'mouses',
            teclado: 'teclados',
            cargador: 'cargadores'
        };
        container.innerHTML = `<p class="empty-message">No hay ${equipmentNames[equipmentType]} prestados</p>`;
        return;
    }

    container.innerHTML = filteredLoans.map(loan => createLoanItemHTML(loan)).join('');
    attachEventListeners();
}

function renderAllLoans(loans) {
    const container = document.getElementById('loansList');

    if (loans.length === 0) {
        container.innerHTML = '<p class="empty-message">No hay préstamos registrados</p>';
        return;
    }

    container.innerHTML = loans.map(loan => createLoanItemHTML(loan)).join('');
    attachEventListeners();
}

function createLoanItemHTML(loan) {
    const icon = getEquipmentIcon(loan.equipment);
    const equipmentName = getEquipmentName(loan.equipment);
    const returnStatus = getReturnStatus(loan);
    const conditionName = getConditionName(loan.toolCondition);
    const conditionClass = getConditionClass(loan.toolCondition);
    
    return `
        <div class="loan-item" data-id="${loan.id}">
            <div class="loan-info">
                <h4>${icon} ${equipmentName}</h4>
                <p><strong>Serial:</strong> ${loan.serialNumber}</p>
                <p><strong>Empleado:</strong> ${loan.employeeName}</p>
                <p><strong>Fecha Préstamo:</strong> ${formatDate(loan.loanDate)}</p>
                <p><strong>Fecha Reintegro:</strong> ${formatDate(loan.returnDate)}</p>
                <p><strong>Costo:</strong> ${formatCurrency(loan.cost)}</p>
                <p><strong>Estado:</strong> <span class="condition-badge ${conditionClass}">${conditionName}</span></p>
            </div>
            <div class="loan-status">
                <span class="status-badge ${returnStatus.class}">${returnStatus.label}</span>
            </div>
            <div class="loan-actions">
                ${!loan.delivered ? 
                    `<button class="btn btn-primary btn-sm deliver-btn" data-id="${loan.id}">
                        Confirmar Entrega
                    </button>` : 
                    `<button class="btn btn-success btn-sm return-btn" data-id="${loan.id}" ${loan.returned ? 'disabled' : ''}>
                        ${loan.returned ? 'Devuelto' : 'Marcar como Devuelto'}
                    </button>`
                }
            </div>
        </div>
    `;
}

function attachEventListeners() {
    document.querySelectorAll('.deliver-btn').forEach(btn => {
        btn.onclick = function() {
            const loanId = this.getAttribute('data-id');
            confirmDelivery(loanId);
        };
    });

    document.querySelectorAll('.return-btn').forEach(btn => {
        btn.onclick = function() {
            const loanId = this.getAttribute('data-id');
            returnEquipment(loanId);
        };
    });
}

function confirmDelivery(loanId) {
    const loans = getLoans();
    const loanIndex = loans.findIndex(l => l.id === loanId);
    
    if (loanIndex === -1) {
        showToast('Préstamo no encontrado', 'error');
        return;
    }

    const loan = loans[loanIndex];
    const equipmentName = getEquipmentName(loan.equipment);
    
    loans[loanIndex].delivered = true;
    loans[loanIndex].deliveredAt = new Date().toISOString();
    saveLoans(loans);
    
    showToast(`Entrega confirmada: ${equipmentName} a ${loan.employeeName}`, 'success');
    renderLoans();
}

function returnEquipment(loanId) {
    const loans = getLoans();
    const loanIndex = loans.findIndex(l => l.id === loanId);
    
    if (loanIndex === -1) {
        showToast('Préstamo no encontrado', 'error');
        return;
    }

    const loan = loans[loanIndex];
    const equipmentName = getEquipmentName(loan.equipment);
    
    loans[loanIndex].returned = true;
    loans[loanIndex].returnedAt = new Date().toISOString();
    saveLoans(loans);
    
    showToast(`${equipmentName} devuelto por ${loan.employeeName}`, 'success');
    renderLoans();
}

function addLoan(employeeName, equipment, serialNumber, toolCondition, loanDate, returnDate, cost) {
    const loans = getLoans();
    
    const newLoan = {
        id: generateId(),
        employeeName: employeeName.trim(),
        equipment: equipment,
        serialNumber: serialNumber.trim(),
        toolCondition: toolCondition,
        loanDate: loanDate,
        returnDate: returnDate,
        cost: parseFloat(cost),
        delivered: false,
        deliveredAt: null,
        returned: false,
        returnedAt: null,
        createdAt: new Date().toISOString()
    };

    loans.push(newLoan);
    saveLoans(loans);
    
    const equipmentName = getEquipmentName(equipment);
    showToast(`${equipmentName} registrado a ${employeeName}`, 'success');
    renderLoans();
}

function initializeApp() {
    const form = document.getElementById('loanForm');
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('loanDate').value = today;

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    document.getElementById('returnDate').value = nextWeek.toISOString().split('T')[0];

    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const employeeName = document.getElementById('employeeName').value;
        const equipment = document.getElementById('equipment').value;
        const serialNumber = document.getElementById('serialNumber').value;
        const toolCondition = document.getElementById('toolCondition').value;
        const loanDate = document.getElementById('loanDate').value;
        const returnDate = document.getElementById('returnDate').value;
        const cost = document.getElementById('cost').value;

        if (!employeeName || !equipment || !serialNumber || !toolCondition || !loanDate || !returnDate || !cost) {
            showToast('Por favor complete todos los campos', 'error');
            return;
        }

        if (new Date(returnDate) < new Date(loanDate)) {
            showToast('La fecha de reintegro no puede ser anterior a la fecha de préstamo', 'warning');
            return;
        }

        addLoan(employeeName, equipment, serialNumber, toolCondition, loanDate, returnDate, cost);
        
        form.reset();
        document.getElementById('loanDate').value = new Date().toISOString().split('T')[0];
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        document.getElementById('returnDate').value = nextWeek.toISOString().split('T')[0];
    });

    renderLoans();
}

document.addEventListener('DOMContentLoaded', initializeApp);
