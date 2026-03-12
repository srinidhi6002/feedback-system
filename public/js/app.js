document.addEventListener('DOMContentLoaded', () => {
    // --- Authentication State ---
    let currentUser = JSON.parse(localStorage.getItem('sf_user'));
    let token = localStorage.getItem('sf_token');

    // API Configuration: Target port 3001 if served from Live Server (5500)
    const API_BASE = window.location.port === '5500' ? 'http://127.0.0.1:3001' : '';

    // UI Elements
    const authScreen = document.getElementById('auth-screen');
    const mainApp = document.getElementById('main-app');
    
    // Auth Forms
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const showLoginBtn = document.getElementById('show-login');
    const showSignupBtn = document.getElementById('show-signup');
    const loginError = document.getElementById('login-error');
    const signupError = document.getElementById('signup-error');

    // Navigation Logic
    const navStudent = document.getElementById('nav-student');
    const navTeacher = document.getElementById('nav-teacher');
    const navAdmin = document.getElementById('nav-admin');
    const logoutBtn = document.getElementById('logout-btn');
    const viewSections = document.querySelectorAll('.view-section');
    const viewTitle = document.getElementById('view-title');

    // Display appropriate screen based on auth state
    const checkAuthStatus = () => {
        if (token && currentUser) {
            authScreen.classList.add('hidden');
            mainApp.classList.remove('hidden');
            setupDashboard(currentUser.role);
        } else {
            authScreen.classList.remove('hidden');
            mainApp.classList.add('hidden');
        }
    };

    const setupDashboard = (role) => {
        // Hide both navigation items initially
        navStudent.style.display = 'none';
        navTeacher.style.display = 'none';
        
        document.querySelector('.user-avatar').textContent = currentUser.name.charAt(0).toUpperCase();

        if (role === 'student') {
            navStudent.style.display = 'flex';
            activateView('student-view', navStudent, 'Student Feedback Interface');
            loadTeachersForSelect(); // Population dropdown
        } else if (role === 'teacher') {
            navTeacher.style.display = 'flex';
            activateView('teacher-view', navTeacher, 'Teacher Dashboard');
            loadFeedbacks(); // Load data
        } else if (role === 'admin') {
            navAdmin.style.display = 'flex';
            activateView('admin-view', navAdmin, 'Admin Management Console');
            loadPendingTeachers();
            loadApprovedTeachers();
        }
    };

    const activateView = (targetId, navBtn, title) => {
        // Reset Nav
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        if(navBtn) navBtn.classList.add('active');

        // Show appropriate view
        viewSections.forEach(section => {
            section.classList.add('hidden');
            section.classList.remove('active');
        });
        
        const targetView = document.getElementById(targetId);
        if(targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('active');
        }
        viewTitle.textContent = title;
    };

    // Listeners for Navigation Buttons
    navStudent.addEventListener('click', () => activateView('student-view', navStudent, 'Student Feedback Interface'));
    navTeacher.addEventListener('click', () => {
        activateView('teacher-view', navTeacher, 'Teacher Dashboard');
        loadFeedbacks();
    });
    navAdmin.addEventListener('click', () => {
        activateView('admin-view', navAdmin, 'Admin Management Console');
        loadPendingTeachers();
        loadApprovedTeachers();
    });

    // Logout
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('sf_user');
        localStorage.removeItem('sf_token');
        currentUser = null;
        token = null;
        checkAuthStatus();
    });

    // --- Authentication Toggles ---
    showLoginBtn.addEventListener('click', () => {
        showLoginBtn.classList.add('active');
        showSignupBtn.classList.remove('active');
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
        loginError.classList.add('hidden');
    });

    showSignupBtn.addEventListener('click', () => {
        showSignupBtn.classList.add('active');
        showLoginBtn.classList.remove('active');
        signupForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
        signupError.classList.add('hidden');
    });

    // --- API Handlers ---

    // Login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');
        
        try {
            const res = await fetch(`${API_BASE}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: document.getElementById('login-email').value,
                    password: document.getElementById('login-password').value
                })
            });
            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.group('Server Response Error Details');
                console.error('URL:', res.url);
                console.error('Status Code:', res.status);
                console.error('Raw Response:', text);
                console.groupEnd();
                throw new Error(`Server returned an invalid response (Status: ${res.status}). Check console for details.`);
            }
            
            if (!res.ok) throw new Error(data.error || data.msg || 'Login failed');
            
            localStorage.setItem('sf_token', data.token);
            localStorage.setItem('sf_user', JSON.stringify(data.user));
            
            // Force reload to completely reset UI state
            window.location.reload();
            
        } catch (error) {
            loginError.textContent = error.message;
            loginError.classList.remove('hidden');
        }
    });

    // Signup
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        signupError.classList.add('hidden');
        
        try {
            const res = await fetch(`${API_BASE}/api/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: document.getElementById('signup-name').value,
                    email: document.getElementById('signup-email').value,
                    password: document.getElementById('signup-password').value,
                    role: document.querySelector('input[name="role"]:checked').value
                })
            });
            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                console.group('Server Response Error Details');
                console.error('URL:', res.url);
                console.error('Status Code:', res.status);
                console.error('Raw Response:', text);
                console.groupEnd();
                throw new Error(`Server returned an invalid response (Status: ${res.status}). Check console for details.`);
            }
            
            if (!res.ok) throw new Error(data.error || 'Signup failed');
            
            localStorage.setItem('sf_token', data.token);
            localStorage.setItem('sf_user', JSON.stringify(data.user));
            
            // Force reload to completely reset UI state
            window.location.reload();
            
        } catch (error) {
            signupError.textContent = error.message;
            signupError.classList.remove('hidden');
        }
    });

    // Submit Feedback Handling (Student)
    const feedbackForm = document.getElementById('feedback-form');
    feedbackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = feedbackForm.querySelector('button');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Submitting...';
        submitBtn.disabled = true;

        const payload = {
            course: document.getElementById('course').value,
            teacherId: document.getElementById('teacher-select').value,
            teacherName: document.getElementById('teacher-select').options[document.getElementById('teacher-select').selectedIndex].text,
            content: document.getElementById('content').value
        };

        try {
            const response = await fetch(`${API_BASE}/api/feedback`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}` 
                },
                body: JSON.stringify(payload)
            });

            if(response.ok) {
                const msgBox = document.getElementById('submit-message');
                msgBox.textContent = "Feedback submitted successfully!";
                msgBox.classList.remove('hidden');
                feedbackForm.reset();
                setTimeout(() => msgBox.classList.add('hidden'), 3000);
            } else {
                const data = await response.json();
                alert(data.error || "Failed to submit feedback");
            }
        } catch (error) {
            console.error('Error submitting feedback:', error);
            alert('Failed to submit feedback. Ensure server is running.');
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });

    // Load Feedbacks for Teacher View
    const loadFeedbacks = async () => {
        const container = document.getElementById('feedbacks-list');
        container.innerHTML = '<div class="loading-spinner">Loading feedbacks...</div>';

        try {
            const response = await fetch(`${API_BASE}/api/feedback`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();

            if(!response.ok) throw new Error(data.error || data.msg);

            // Update stats
            document.getElementById('total-feedback').textContent = data.length;
            const needsAttention = data.filter(f => f.aiAnalysis && f.aiAnalysis.includes('Alert')).length;
            document.getElementById('needs-attention').textContent = needsAttention;

            container.innerHTML = '';
            
            if(data.length === 0) {
                container.innerHTML = '<p class="subtitle">No feedback received yet.</p>';
                return;
            }

            data.forEach(item => {
                const date = new Date(item.createdAt).toLocaleDateString();
                
                const card = document.createElement('div');
                card.className = 'feedback-item';
                
                let responseHTML = '';
                if(item.teacherResponse) {
                    responseHTML = `
                        <div class="teacher-response" style="margin-top: 1rem; padding: 1rem; background: rgba(16, 185, 129, 0.1); border-left: 4px solid var(--success); border-radius: 0 8px 8px 0;">
                            <strong style="color: var(--success); display:block; margin-bottom: 5px;">Your Response:</strong>
                            <p>${item.teacherResponse}</p>
                        </div>
                    `;
                } else {
                    responseHTML = `<button class="action-btn respond-btn" data-id="${item._id}" data-name="${item.studentName}" data-content="${item.content}" data-ai="${item.aiAnalysis}">Provide Response</button>`;
                }

                card.innerHTML = `
                    <div class="feedback-header">
                        <div class="feedback-meta">
                            <h4>${item.course}</h4>
                            <span>From: <strong>${item.studentName}</strong> • ${date}</span>
                        </div>
                    </div>
                    <p class="feedback-content">"${item.content}"</p>
                    
                    ${item.aiAnalysis ? `
                    <div class="ai-insight">
                        <strong>AI Insight:</strong>
                        <p>${item.aiAnalysis}</p>
                    </div>` : ''}
                    
                    ${responseHTML}
                `;
                
                container.appendChild(card);
            });

            // Re-attach listeners
            attachRespondListeners();

        } catch (error) {
            console.error('Error loading feedbacks:', error);
            container.innerHTML = `<p class="subtitle" style="color: var(--danger);">${error.message || 'Failed to load data.'}</p>`;
        }
    };

    // Modal Logic
    const modal = document.getElementById('response-modal');
    const closeBtn = document.querySelector('.close-btn');

    closeBtn.addEventListener('click', () => modal.classList.add('hidden'));

    function attachRespondListeners() {
        document.querySelectorAll('.respond-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const data = e.target.dataset;
                
                document.getElementById('modal-feedback-id').value = data.id;
                document.getElementById('modal-student-name').textContent = data.name;
                document.getElementById('modal-feedback-content').textContent = `"${data.content}"`;
                document.getElementById('modal-ai-analysis').textContent = data.ai || "No AI insight available.";
                
                document.getElementById('teacherResponse').value = '';
                modal.classList.remove('hidden');
            });
        });
    }

    // Submit Teacher Response
    const responseForm = document.getElementById('response-form');
    responseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = document.getElementById('modal-feedback-id').value;
        const responseText = document.getElementById('teacherResponse').value;
        
        try {
            const res = await fetch(`${API_BASE}/api/feedback/${id}/response`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ teacherResponse: responseText })
            });

            if(res.ok) {
                modal.classList.add('hidden');
                loadFeedbacks(); // Reload to show the response
            } else {
                const err = await res.json();
                alert(err.error || 'Failed to save response.');
            }
        } catch (error) {
            console.error('Error saving response:', error);
            alert('Failed to save response.');
        }
    });

    // --- Admin & Teacher Population Logic ---

    const loadTeachersForSelect = async () => {
        const select = document.getElementById('teacher-select');
        try {
            const res = await fetch(`${API_BASE}/api/admin/teachers`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const teachers = await res.json();
            
            select.innerHTML = '<option value="" disabled selected>Choose teacher...</option>';
            teachers.forEach(t => {
                const opt = document.createElement('option');
                opt.value = t._id;
                opt.textContent = t.name;
                select.appendChild(opt);
            });
        } catch (error) {
            console.error('Error loading teachers:', error);
        }
    };

    const loadPendingTeachers = async () => {
        const list = document.getElementById('pending-teachers-list');
        list.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:1rem;">Loading...</td></tr>';
        
        try {
            const res = await fetch(`${API_BASE}/api/admin/pending-teachers`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const teachers = await res.json();
            
            list.innerHTML = '';
            if(teachers.length === 0) {
                list.innerHTML = '<tr><td colspan="3" style="text-align:center; padding:1rem;">No pending approvals.</td></tr>';
                return;
            }

            teachers.forEach(t => {
                const row = document.createElement('tr');
                row.style.borderBottom = '1px solid rgba(255,255,255,0.05)';
                row.innerHTML = `
                    <td style="padding: 1rem;">${t.name}</td>
                    <td style="padding: 1rem;">${t.email}</td>
                    <td style="padding: 1rem; display: flex; gap: 0.5rem;">
                        <button class="action-btn approve-btn" data-id="${t._id}">Approve</button>
                        <button class="action-btn delete-teacher-btn" data-id="${t._id}" style="background: var(--danger); border-color: var(--danger);">Delete</button>
                    </td>
                `;
                list.appendChild(row);
            });

            document.querySelectorAll('.approve-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.target.dataset.id;
                    const res = await fetch(`${API_BASE}/api/admin/approve-teacher/${id}`, {
                        method: 'PUT',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if(res.ok) {
                        loadPendingTeachers();
                        loadApprovedTeachers();
                    } else {
                        alert('Failed to approve teacher');
                    }
                });
            });
        } catch (error) {
            console.error('Error loading pending teachers:', error);
        }
    };

    const loadApprovedTeachers = async () => {
        const list = document.getElementById('approved-teachers-list');
        try {
            const res = await fetch(`${API_BASE}/api/admin/teachers`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const teachers = await res.json();
            
            list.innerHTML = '';
            if(teachers.length === 0) {
                list.innerHTML = '<p class="subtitle">No approved teachers yet.</p>';
                return;
            }

            teachers.forEach(t => {
                const card = document.createElement('div');
                card.className = 'glass-card';
                card.style.marginBottom = '0.5rem';
                card.style.display = 'flex';
                card.style.justifyContent = 'space-between';
                card.style.alignItems = 'center';
                card.innerHTML = `
                    <strong>${t.name}</strong>
                    <button class="action-btn delete-teacher-btn" data-id="${t._id}" style="background: var(--danger); border-color: var(--danger); margin-top: 0; padding: 0.4rem 0.8rem;">Delete</button>
                `;
                list.appendChild(card);
            });

            // Attach delete listeners
            document.querySelectorAll('.delete-teacher-btn').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    if(!confirm('Are you sure you want to delete this teacher?')) return;
                    
                    const id = e.target.dataset.id;
                    const res = await fetch(`${API_BASE}/api/admin/teacher/${id}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    
                    if(res.ok) {
                        loadPendingTeachers();
                        loadApprovedTeachers();
                    } else {
                        const err = await res.json();
                        alert(err.error || 'Failed to delete teacher');
                    }
                });
            });
        } catch (error) {
            console.error('Error loading approved teachers:', error);
        }
    };

    // Run Initial Check on Load
    checkAuthStatus();
});

