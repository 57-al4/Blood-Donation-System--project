// Blood Donation Management System - Main JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Initialize tooltips
    var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });

    // Initialize popovers
    var popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    var popoverList = popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });

    // Auto-hide alerts after 5 seconds
    setTimeout(function() {
        var alerts = document.querySelectorAll('.alert');
        alerts.forEach(function(alert) {
            var bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        });
    }, 5000);

    // Form validation
    const forms = document.querySelectorAll('.needs-validation');
    Array.from(forms).forEach(form => {
        form.addEventListener('submit', event => {
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });

    // Password confirmation validation
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirm_password');
    
    if (password && confirmPassword) {
        function validatePassword() {
            if (password.value !== confirmPassword.value) {
                confirmPassword.setCustomValidity('Passwords do not match');
            } else {
                confirmPassword.setCustomValidity('');
            }
        }
        
        password.addEventListener('change', validatePassword);
        confirmPassword.addEventListener('keyup', validatePassword);
    }

    // Role selection functionality
    const roleCards = document.querySelectorAll('.role-card');
    const roleFields = document.querySelectorAll('.role-fields');
    const selectedRoleInput = document.getElementById('selectedRole');
    
    if (roleCards.length > 0) {
        roleCards.forEach(card => {
            card.addEventListener('click', function() {
                // Remove selected class from all cards
                roleCards.forEach(c => c.classList.remove('selected'));
                
                // Add selected class to clicked card
                this.classList.add('selected');
                
                // Get selected role
                const role = this.dataset.role;
                if (selectedRoleInput) {
                    selectedRoleInput.value = role;
                }
                
                // Hide all role fields
                roleFields.forEach(field => field.style.display = 'none');
                
                // Show relevant role fields
                const targetField = document.getElementById(role + 'Fields');
                if (targetField) {
                    targetField.style.display = 'block';
                }
            });
        });
    }

    // Availability toggle
    const availabilityToggle = document.getElementById('availabilityToggle');
    if (availabilityToggle) {
        availabilityToggle.addEventListener('change', function() {
            const isAvailable = this.checked;
            const statusText = document.getElementById('statusText');
            const statusIcon = document.getElementById('statusIcon');
            
            if (statusText) {
                statusText.textContent = isAvailable ? 'Available' : 'Unavailable';
            }
            
            if (statusIcon) {
                statusIcon.className = isAvailable ? 'fas fa-check-circle text-success' : 'fas fa-times-circle text-danger';
            }
            
            // Update availability via API
            updateAvailability(isAvailable);
        });
    }

    // Search functionality
    const searchInputs = document.querySelectorAll('.search-input');
    searchInputs.forEach(input => {
        input.addEventListener('input', debounce(function() {
            const searchTerm = this.value.toLowerCase();
            const targetTable = this.dataset.target;
            const rows = document.querySelectorAll(`#${targetTable} tbody tr`);
            
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                if (text.includes(searchTerm)) {
                    row.style.display = '';
                } else {
                    row.style.display = 'none';
                }
            });
        }, 300));
    });

    // Notification management
    const markAsReadButtons = document.querySelectorAll('.mark-as-read');
    markAsReadButtons.forEach(button => {
        button.addEventListener('click', function() {
            const notificationId = this.dataset.notificationId;
            markNotificationAsRead(notificationId);
        });
    });

    const markAllAsReadButton = document.getElementById('markAllAsRead');
    if (markAllAsReadButton) {
        markAllAsReadButton.addEventListener('click', function() {
            markAllNotificationsAsRead();
        });
    }

    // Emergency request response
    const respondButtons = document.querySelectorAll('.respond-emergency');
    respondButtons.forEach(button => {
        button.addEventListener('click', function() {
            const requestId = this.dataset.requestId;
            respondToEmergency(requestId);
        });
    });

    // Blood stock management
    const stockUpdateForms = document.querySelectorAll('.stock-update-form');
    stockUpdateForms.forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            updateBloodStock(this);
        });
    });

    // Request processing
    const processButtons = document.querySelectorAll('.process-request');
    processButtons.forEach(button => {
        button.addEventListener('click', function() {
            const requestId = this.dataset.requestId;
            const action = this.dataset.action;
            processBloodRequest(requestId, action);
        });
    });

    // Initialize charts if Chart.js is available
    if (typeof Chart !== 'undefined') {
        initializeCharts();
    }
});

// Utility Functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// API Functions
async function updateAvailability(isAvailable) {
    try {
        const response = await fetch('/donor/availability', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ is_available: isAvailable })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('success', data.message);
        } else {
            showAlert('danger', data.message);
        }
    } catch (error) {
        console.error('Error updating availability:', error);
        showAlert('danger', 'An error occurred while updating availability');
    }
}

async function markNotificationAsRead(notificationId) {
    try {
        const response = await fetch(`/dashboard/notifications/${notificationId}/read`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const notificationElement = document.querySelector(`[data-notification-id="${notificationId}"]`);
            if (notificationElement) {
                notificationElement.closest('.list-group-item').classList.add('opacity-50');
            }
        }
    } catch (error) {
        console.error('Error marking notification as read:', error);
    }
}

async function markAllNotificationsAsRead() {
    try {
        const response = await fetch('/dashboard/notifications/mark-all-read', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('success', data.message);
            location.reload();
        }
    } catch (error) {
        console.error('Error marking all notifications as read:', error);
    }
}

async function respondToEmergency(requestId) {
    if (confirm('Are you sure you want to respond to this emergency request?')) {
        try {
            const response = await fetch(`/donor/respond-emergency/${requestId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                showAlert('success', data.message);
            } else {
                showAlert('danger', data.message);
            }
        } catch (error) {
            console.error('Error responding to emergency:', error);
            showAlert('danger', 'An error occurred while responding to emergency request');
        }
    }
}

async function updateBloodStock(form) {
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    try {
        const response = await fetch('/hospital/blood-stock', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showAlert('success', 'Blood stock updated successfully');
            form.reset();
        } else {
            showAlert('danger', result.message);
        }
    } catch (error) {
        console.error('Error updating blood stock:', error);
        showAlert('danger', 'An error occurred while updating blood stock');
    }
}

async function processBloodRequest(requestId, action) {
    if (confirm(`Are you sure you want to ${action} this request?`)) {
        try {
            const response = await fetch(`/hospital/requests/${requestId}/process`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ action: action })
            });
            
            const data = await response.json();
            
            if (data.success) {
                showAlert('success', data.message);
                location.reload();
            } else {
                showAlert('danger', data.message);
            }
        } catch (error) {
            console.error('Error processing request:', error);
            showAlert('danger', 'An error occurred while processing the request');
        }
    }
}

// UI Functions
function showAlert(type, message) {
    const alertContainer = document.getElementById('alertContainer') || createAlertContainer();
    
    const alertId = 'alert-' + Date.now();
    const alertHTML = `
        <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show" role="alert">
            <i class="fas fa-${getAlertIcon(type)} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    alertContainer.insertAdjacentHTML('beforeend', alertHTML);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        const alert = document.getElementById(alertId);
        if (alert) {
            const bsAlert = new bootstrap.Alert(alert);
            bsAlert.close();
        }
    }, 5000);
}

function createAlertContainer() {
    const container = document.createElement('div');
    container.id = 'alertContainer';
    container.className = 'position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

function getAlertIcon(type) {
    const icons = {
        'success': 'check-circle',
        'danger': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function showLoading(element) {
    element.classList.add('loading');
    const originalText = element.textContent;
    element.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Loading...';
    return originalText;
}

function hideLoading(element, originalText) {
    element.classList.remove('loading');
    element.textContent = originalText;
}

// Chart Functions
function initializeCharts() {
    // Donation Statistics Chart
    const donationChartCtx = document.getElementById('donationChart');
    if (donationChartCtx) {
        new Chart(donationChartCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'Donations',
                    data: [12, 19, 3, 5, 2, 3],
                    borderColor: '#DC2626',
                    backgroundColor: 'rgba(220, 38, 38, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Blood Group Distribution Chart
    const bloodGroupChartCtx = document.getElementById('bloodGroupChart');
    if (bloodGroupChartCtx) {
        new Chart(bloodGroupChartCtx, {
            type: 'doughnut',
            data: {
                labels: ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'],
                datasets: [{
                    data: [35, 25, 15, 8, 7, 5, 3, 2],
                    backgroundColor: [
                        '#DC2626',
                        '#EF4444',
                        '#F97316',
                        '#F59E0B',
                        '#10B981',
                        '#3B82F6',
                        '#8B5CF6',
                        '#EC4899'
                    ]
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
    }
}

// Export functions for global use
window.BloodDonationSystem = {
    updateAvailability,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    respondToEmergency,
    updateBloodStock,
    processBloodRequest,
    showAlert,
    showLoading,
    hideLoading
};