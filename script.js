// ==========================================
// NIRD QUEST - API-Integrated Version
// ==========================================

// Global state
let currentUser = null;
let currentView = 'dashboard';

// ==========================================
// AUTH FUNCTIONS
// ==========================================

function showAuthModal() {
    document.getElementById('auth-modal').classList.add('active');
}

function closeAuthModal() {
    document.getElementById('auth-modal').classList.remove('active');
}

function switchToLogin() {
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('auth-modal-title').textContent = 'Connexion';
}

function switchToRegister() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
    document.getElementById('auth-modal-title').textContent = 'Inscription';
}

async function handleLogin() {
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    if (!username || !password) {
        showToast('Veuillez remplir tous les champs', 'error');
        return;
    }

    try {
        const data = await API.Auth.login(username, password);
        currentUser = data.user;
        closeAuthModal();
        showToast(`Bienvenue ${data.user.username} !`, 'success');
        await initializeApp();
    } catch (error) {
        showToast(error.message || 'Erreur de connexion', 'error');
    }
}

async function handleRegister() {
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    if (!username || !email || !password) {
        showToast('Veuillez remplir tous les champs', 'error');
        return;
    }

    try {
        const data = await API.Auth.register(username, email, password);
        currentUser = data.user;
        closeAuthModal();
        showToast('Compte créé avec succès ! Bienvenue ! 🎉', 'success');
        triggerConfetti();
        await initializeApp();
    } catch (error) {
        showToast(error.message || 'Erreur lors de l\'inscription', 'error');
    }
}

// ==========================================
// INITIALIZATION
// ==========================================

async function initializeApp() {
    // Always wire events so basic navigation works even if not authenticated
    setupEventListeners();

    if (!API.Auth.isAuthenticated()) {
        showAuthModal();
        return;
    }

    try {
        // Load user profile
        const profileData = await API.User.getProfile();
        currentUser = profileData.user;

        // Update UI
        updateUserStats(currentUser);

        // Load current view
        await loadView(currentView);
    } catch (error) {
        console.error('Init error:', error);
        showToast('Erreur de chargement', 'error');
    }
}

function updateUserStats(user) {
    document.getElementById('user-xp').textContent = user.xp;
    document.getElementById('user-level').textContent = user.level;
    if (user.avatar) {
        document.getElementById('user-avatar').textContent = user.avatar;
    }
    const lvlDisp = document.getElementById('level-display');
    if (lvlDisp) lvlDisp.textContent = String(user.level);

    // Update auth button
    const authBtn = document.getElementById('auth-button');
    if (authBtn && user) {
        authBtn.textContent = 'Déconnexion';
        authBtn.onclick = () => API.Auth.logout();
    }

    // Load notifications when user is authenticated
    if (typeof loadNotifications === 'function') {
        loadNotifications();
    }
}

// ==========================================
// VIEW MANAGEMENT
// ==========================================

async function loadView(viewName) {
    currentView = viewName;

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.view === viewName) {
            btn.classList.add('active');
        }
    });

    // Show view
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });
    document.getElementById(`view-${viewName}`).classList.add('active');

    // Show loading for data-heavy views
    const dataViews = ['dashboard', 'quests', 'community', 'forge'];
    if (dataViews.includes(viewName)) {
        showLoading('Chargement...');
    }

    // Load view data
    try {
        switch (viewName) {
            case 'dashboard':
                await loadDashboard();
                break;
            case 'quests':
                await loadQuests();
                break;
            case 'simulator':
                // Simulator is static form
                break;
            case 'community':
                await loadCommunity();
                break;
            case 'forge':
                await loadForge();
                break;
        }
    } finally {
        hideLoading();
    }
}

// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
    try {
        const profileData = await API.User.getProfile();
        const badges = await API.User.getBadges();

        // Update progress bar (match HTML IDs)
        const xpForLevel = currentUser.level * 100;
        const xpInLevel = currentUser.xp % xpForLevel;
        const progressPct = Math.round((xpInLevel / xpForLevel) * 100);
        const xpFill = document.getElementById('xp-progress');
        if (xpFill) xpFill.style.width = `${progressPct}%`;
        const xpCur = document.getElementById('xp-current');
        if (xpCur) xpCur.textContent = String(xpInLevel);
        const xpNeed = document.getElementById('xp-needed');
        if (xpNeed) xpNeed.textContent = String(xpForLevel);

        // Update badges (match container id)
        renderBadges(badges);

        // Update impact stats (match HTML IDs)
        if (profileData.stats && profileData.stats.impact) {
            const impact = profileData.stats.impact;
            const co2El = document.getElementById('co2-saved');
            if (co2El) co2El.textContent = `${formatNumber(impact.total_co2_saved || 0)} kg`;
            const moneyEl = document.getElementById('money-saved');
            if (moneyEl) moneyEl.textContent = `${formatNumber(impact.total_money_saved || 0)} €`;
            const devEl = document.getElementById('devices-saved');
            if (devEl) devEl.textContent = `${formatNumber(impact.total_devices_saved || 0)}`;
        }

        // Load recent activities
        try {
            const activities = await API.User.getActivity(5);
            renderActivities(activities);
        } catch (err) {
            console.log('Could not load activities:', err);
        }

    } catch (error) {
        console.error('Dashboard error:', error);
        showToast('Erreur de chargement du tableau de bord', 'error');
    }
}

function renderActivities(activities) {
    const container = document.getElementById('activity-feed');
    if (!container || !activities || activities.length === 0) return;

    const activityIcons = {
        'quest_complete': '✅',
        'badge_earned': '🏆',
        'level_up': '⬆️',
        'post_created': '📝',
        'resource_shared': '📦'
    };

    container.innerHTML = activities.map(activity => `
        <div class="activity-item">
            <span class="activity-icon">${activityIcons[activity.type] || '🎉'}</span>
            <span class="activity-text">${activity.description}</span>
            <span class="activity-time">${formatDate(activity.created_at)}</span>
        </div>
    `).join('');
}

function renderBadges(badges) {
    const container = document.getElementById('recent-badges');
    if (!container) return;
    container.innerHTML = badges.slice(0, 3).map(badge => `
        <div class="badge-slot ${badge.earned ? 'earned' : 'empty'}" title="${badge.description}">
            ${badge.earned ? badge.emoji : '?'}
        </div>
    `).join('');
}

// ==========================================
// QUESTS
// ==========================================

async function loadQuests(tab = 'main') {
    try {
        const quests = await API.Quests.getAll();
        const container = document.getElementById('quests-list');
        if (!container) return;

        const renderList = (qs) => qs.map(quest => {
            const isCompleted = quest.user_status === 'completed';
            const difficultyColor = {
                'facile': '#2ecc71',
                'moyen': '#f39c12',
                'difficile': '#e74c3c'
            }[quest.difficulty] || '#888';
            return `
                <div class="quest-card">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div>
                            <h4>${quest.title}</h4>
                            <p>${quest.description}</p>
                            <div style="margin-top: 10px;">
                                <span style="background: ${difficultyColor}; padding: 4px 8px; border-radius: 5px; font-size: 0.8rem;">
                                    ${quest.difficulty}
                                </span>
                                <span style="margin-left: 10px;">⭐ ${quest.reward_xp} XP</span>
                            </div>
                        </div>
                        <button
                            class="btn ${isCompleted ? 'btn-secondary' : 'btn-primary'}"
                            onclick="completeQuest('${quest.id}')"
                            ${isCompleted ? 'disabled' : ''}
                        >
                            ${isCompleted ? '✓ Complétée' : 'Compléter'}
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Filter quests based on tab
        let questsToDisplay = [];
        if (tab === 'all' || tab === 'main') {
            questsToDisplay = [...(quests.main || []), ...(quests.daily || []), ...(quests.community || [])];
        } else if (tab === 'daily') {
            questsToDisplay = quests.daily || [];
        } else if (tab === 'community') {
            questsToDisplay = quests.community || [];
        } else if (tab === 'completed') {
            questsToDisplay = [...(quests.main || []), ...(quests.daily || []), ...(quests.community || [])]
                .filter(q => q.user_status === 'completed');
        }

        container.innerHTML = questsToDisplay.length > 0
            ? renderList(questsToDisplay)
            : '<p style="text-align: center; color: var(--text-muted); padding: 40px;">Aucune quête dans cette catégorie</p>';
    } catch (error) {
        console.error('Quests error:', error);
    }
}

async function completeQuest(questId) {
    try {
        const result = await API.Quests.complete(questId);

        showToast(`Quête complétée ! +${result.xpGained} XP`, 'success');

        if (result.levelUp) {
            showToast(`🎉 LEVEL UP ! Niveau ${result.newLevel} !`, 'success');
            triggerConfetti();
        }

        if (result.badgeEarned) {
            showToast(`🏆 Badge débloqué : ${result.badgeEarned.name}`, 'success');
        }

        // Update user stats
        currentUser.xp = result.newXp;
        currentUser.level = result.newLevel;
        updateUserStats(currentUser);

        // Reload quests
        await loadQuests();
        await loadDashboard();
    } catch (error) {
        showToast(error.message || 'Erreur lors de la complétion', 'error');
    }
}

// ==========================================
// SIMULATOR
// ==========================================

async function calculateImpact() {
    const computers = parseInt(document.getElementById('sim-computers').value);
    const age = parseInt(document.getElementById('sim-age').value);
    const usage = parseInt(document.getElementById('sim-usage').value);

    const actionsEnabled = [];
    const getChecked = (id) => {
        const el = document.getElementById(id);
        return !!(el && el.checked);
    };
    if (getChecked('action-linux')) actionsEnabled.push('linux');
    if (getChecked('action-sobriete')) actionsEnabled.push('sobriete');
    if (getChecked('action-reemploi')) actionsEnabled.push('reemploi');
    if (getChecked('action-libre')) actionsEnabled.push('libre');

    try {
        const result = await API.Simulator.calculate(computers, age, usage, actionsEnabled);

        // Display results (match HTML IDs)
        const setText = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
        setText('cost-before', `${result.before.cost}€/an`);
        setText('co2-before', `${result.before.co2} kg`);
        setText('waste-before', String(result.before.waste));

        setText('cost-after', `${result.after.cost}€/an`);
        setText('co2-after', `${result.after.co2} kg`);
        setText('waste-after', String(result.after.waste));

        setText('savings-money', `${result.savings.money} €`);
        setText('savings-co2', `${result.savings.co2} kg`);
        setText('savings-devices', String(result.savings.devices));

        const empty = document.getElementById('results-empty');
        const content = document.getElementById('results-content');
        if (empty) empty.classList.add('hidden');
        if (content) content.classList.remove('hidden');

        showToast(`+${result.xpGained} XP pour avoir utilisé le simulateur !`, 'success');

        // Update user XP
        currentUser.xp += result.xpGained;
        updateUserStats(currentUser);

    } catch (error) {
        showToast(error.message || 'Erreur de calcul', 'error');
    }
}

// ==========================================
// COMMUNITY
// ==========================================

async function loadCommunity() {
    try {
        const [feed, leaderboard] = await Promise.all([
            API.Community.getFeed(),
            API.Community.getLeaderboard()
        ]);

        renderFeed(feed);
        renderLeaderboard(leaderboard);
    } catch (error) {
        console.error('Community error:', error);
    }
}

function renderFeed(posts) {
    const container = document.getElementById('community-feed');
    container.innerHTML = posts.map(post => `
        <div class="post-item">
            <div style="display: flex; justify-content: space-between;">
                <div>
                    <strong>${post.username}</strong>
                    <span style="color: var(--text-muted)"> • Niveau ${post.level}</span>
                    ${post.is_solution ? '<span style="color: var(--success)"> • 💡 Solution</span>' : ''}
                </div>
                <span style="color: var(--text-muted); font-size: 0.85rem;">
                    ${formatDate(post.created_at)}
                </span>
            </div>
            <p style="margin: 10px 0;">${post.content}</p>
            <div style="display: flex; gap: 15px;">
                <button
                    class="btn btn-sm ${post.user_liked ? 'btn-primary' : 'btn-secondary'}"
                    onclick="likePost(${post.id})"
                >
                    ❤️ ${post.likes}
                </button>
            </div>
        </div>
    `).join('');
}

function renderLeaderboard(leaderboard) {
    const container = document.getElementById('leaderboard');
    container.innerHTML = leaderboard.map((user, index) => {
        const medal = ['🥇', '🥈', '🥉'][index] || '';
        return `
            <div class="post-item" style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <span style="font-size: 1.5rem; margin-right: 10px;">${medal}</span>
                    <strong>${user.username}</strong>
                    <span style="color: var(--text-muted);"> • Niveau ${user.level}</span>
                </div>
                <div style="text-align: right;">
                    <div style="color: var(--accent); font-weight: bold;">${user.xp} XP</div>
                    <div style="font-size: 0.85rem; color: var(--text-muted);">
                        ${user.completed_quests} quêtes • ${user.badges_count} badges
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function likePost(postId) {
    try {
        await API.Community.likePost(postId);
        await loadCommunity();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function openNewPostModal() {
    const modal = document.getElementById('post-modal');
    if (modal) modal.classList.add('active');
}

function closeNewPostModal() {
    const modal = document.getElementById('post-modal');
    if (modal) modal.classList.remove('active');
    const ta = document.getElementById('post-content');
    if (ta) ta.value = '';
}

async function submitPost() {
    const content = document.getElementById('post-content').value;
    const isSolution = document.getElementById('post-solution').checked;

    if (!content.trim()) {
        showToast('Le contenu ne peut pas être vide', 'error');
        return;
    }

    try {
        const result = await API.Community.createPost(content, isSolution);
        showToast(`Publication créée ! +${result.xpGained} XP`, 'success');

        currentUser.xp += result.xpGained;
        updateUserStats(currentUser);

        closeNewPostModal();
        await loadCommunity();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ==========================================
// FORGE
// ==========================================

async function loadForge(category = null) {
    try {
        const resources = await API.Forge.getResources(category);
        renderForgeResources(resources);
    } catch (error) {
        console.error('Forge error:', error);
    }
}

function renderForgeResources(resources) {
    const container = document.getElementById('forge-resources');
    container.innerHTML = resources.map(resource => {
        const categoryIcons = {
            'guides': '📚',
            'tools': '🛠️',
            'configs': '⚙️',
            'scripts': '💻'
        };

        return `
            <div class="card">
                <div class="card-header">
                    <h3>${categoryIcons[resource.category]} ${resource.title}</h3>
                    <span style="color: var(--text-muted);">par ${resource.author_name}</span>
                </div>
                <div class="card-body">
                    <p>${resource.description}</p>
                    <div style="display: flex; gap: 10px; margin-top: 15px;">
                        <button
                            class="btn btn-sm ${resource.user_liked ? 'btn-primary' : 'btn-secondary'}"
                            onclick="likeResource(${resource.id})"
                        >
                            ❤️ ${resource.likes}
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="downloadResource(${resource.id})">
                            📥 Télécharger (${resource.downloads})
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

async function likeResource(resourceId) {
    try {
        await API.Forge.likeResource(resourceId);
        await loadForge();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function downloadResource(resourceId) {
    try {
        const result = await API.Forge.downloadResource(resourceId);
        showToast(`+${result.xpGained} XP`, 'success');
        currentUser.xp += result.xpGained;
        updateUserStats(currentUser);
        await loadForge();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    toast.style.background = type === 'error' ? 'var(--danger)' : 'var(--success)';

    const container = document.getElementById('toast-container');
    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
}

function triggerConfetti() {
    // Simple confetti effect
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.style.cssText = `
            position: fixed;
            top: -10px;
            left: ${Math.random() * 100}vw;
            width: 10px;
            height: 10px;
            background: ${['#9b59b6', '#3498db', '#2ecc71', '#f39c12'][Math.floor(Math.random() * 4)]};
            animation: fall ${2 + Math.random() * 2}s linear;
            z-index: 9999;
        `;
        document.body.appendChild(confetti);
        setTimeout(() => confetti.remove(), 4000);
    }
}

function formatNumber(num) {
    return new Intl.NumberFormat('fr-FR').format(num);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const hours = Math.floor(diff / 3600000);

    if (hours < 1) return 'À l\'instant';
    if (hours < 24) return `Il y a ${hours}h`;
    return date.toLocaleDateString('fr-FR');
}

// ==========================================
// EVENT LISTENERS
// ==========================================

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            loadView(btn.dataset.view);
        });
    });

    // Simulator
    const calcBtn = document.getElementById('sim-calculate');
    if (calcBtn) {
        calcBtn.addEventListener('click', calculateImpact);
    }
    const ageInput = document.getElementById('sim-age');
    const ageVal = document.getElementById('sim-age-value');
    if (ageInput && ageVal) {
        const syncAge = () => ageVal.textContent = `${ageInput.value} ans`;
        ageInput.addEventListener('input', syncAge);
        syncAge();
    }
    const usageInput = document.getElementById('sim-usage');
    const usageVal = document.getElementById('sim-usage-value');
    if (usageInput && usageVal) {
        const syncUsage = () => usageVal.textContent = `${usageInput.value}h`;
        usageInput.addEventListener('input', syncUsage);
        syncUsage();
    }

    // Community
    const newPostBtn = document.getElementById('new-post-btn');
    if (newPostBtn) {
        newPostBtn.addEventListener('click', openNewPostModal);
    }

    const submitBtn = document.getElementById('submit-post');
    if (submitBtn) {
        submitBtn.addEventListener('click', submitPost);
    }

    // Modal close buttons (generic)
    document.querySelectorAll('.modal .modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) modal.classList.remove('active');
        });
    });

    // Forge category filters
    const categoryBtns = document.querySelectorAll('.category-btn');
    if (categoryBtns.length) {
        categoryBtns.forEach(btn => {
            btn.addEventListener('click', async () => {
                categoryBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const category = btn.dataset.category === 'all' ? null : btn.dataset.category;
                await loadForge(category);
            });
        });
    }

    // Results actions
    const shareBtn = document.getElementById('share-results');
    if (shareBtn) {
        shareBtn.addEventListener('click', () => {
            showToast('Lien de partage copié dans le presse-papiers (démo)', 'success');
        });
    }
    const startBtn = document.getElementById('start-transition');
    if (startBtn) {
        startBtn.addEventListener('click', () => {
            showToast('Super ! On t\'accompagne pour la transition (démo)', 'success');
        });
    }

    // Daily quest quick start
    const dailyStart = document.getElementById('daily-start-btn');
    if (dailyStart) {
        dailyStart.addEventListener('click', () => loadView('quests'));
    }

    // Forge contribute button
    const contributeBtn = document.getElementById('contribute-btn');
    if (contributeBtn) {
        contributeBtn.addEventListener('click', () => {
            showToast('Formulaire de contribution à venir (démo)', 'success');
        });
    }

    // Quest tabs
    const questTabs = document.querySelectorAll('.quest-tab');
    if (questTabs.length) {
        questTabs.forEach(tab => {
            tab.addEventListener('click', async () => {
                questTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                await loadQuests(tab.dataset.tab);
            });
        });
    }

    // Avatar selection
    document.querySelectorAll('.avatar-option').forEach(option => {
        option.addEventListener('click', () => {
            selectedAvatar = option.dataset.avatar;
            updateAvatarSelection();
        });
    });

    // Save avatar button
    const saveAvatarBtn = document.getElementById('save-avatar-btn');
    if (saveAvatarBtn) {
        saveAvatarBtn.addEventListener('click', saveAvatar);
    }
}

// Add CSS for confetti animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fall {
        to {
            transform: translateY(100vh) rotate(360deg);
        }
    }
`;
document.head.appendChild(style);

// ==========================================
// PROFILE MODAL
// ==========================================

let selectedAvatar = null;

function showProfileModal() {
    if (!API.Auth.isAuthenticated()) {
        showAuthModal();
        return;
    }

    const modal = document.getElementById('profile-modal');
    if (modal) {
        modal.classList.add('active');
        loadProfileData();
    }
}

function closeProfileModal() {
    const modal = document.getElementById('profile-modal');
    if (modal) modal.classList.remove('active');
}

async function loadProfileData() {
    try {
        const profileData = await API.User.getProfile();
        const badges = await API.User.getBadges();

        const user = profileData.user;
        const stats = profileData.stats;

        // Update user info
        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };

        setText('profile-username', user.username);
        setText('profile-email', user.email);
        setText('profile-xp', user.xp);
        setText('profile-level', user.level);
        setText('profile-quests', stats?.quests?.total_completed || 0);
        setText('profile-badges', badges.filter(b => b.earned).length);

        // Format dates
        if (user.created_at) {
            const createdDate = new Date(user.created_at);
            setText('profile-member-since', createdDate.toLocaleDateString('fr-FR'));
        }

        if (user.last_login) {
            const lastLogin = new Date(user.last_login);
            setText('profile-last-login', lastLogin.toLocaleDateString('fr-FR') + ' ' + lastLogin.toLocaleTimeString('fr-FR'));
        }

        // Update impact stats
        if (stats?.impact) {
            setText('profile-co2', formatNumber(stats.impact.total_co2_saved || 0) + ' kg');
            setText('profile-money', formatNumber(stats.impact.total_money_saved || 0) + ' €');
            setText('profile-devices', formatNumber(stats.impact.total_devices_saved || 0));
        }

        // Set current avatar as selected
        selectedAvatar = user.avatar;
        updateAvatarSelection();

    } catch (error) {
        console.error('Load profile error:', error);
        showToast('Erreur de chargement du profil', 'error');
    }
}

function updateAvatarSelection() {
    document.querySelectorAll('.avatar-option').forEach(option => {
        option.classList.remove('selected');
        if (option.dataset.avatar === selectedAvatar) {
            option.classList.add('selected');
        }
    });
}

async function saveAvatar() {
    if (!selectedAvatar) {
        showToast('Veuillez sélectionner un avatar', 'error');
        return;
    }

    try {
        await API.User.updateProfile({ avatar: selectedAvatar });

        // Update avatar in header
        const headerAvatar = document.getElementById('user-avatar');
        if (headerAvatar) headerAvatar.textContent = selectedAvatar;

        // Update current user
        currentUser.avatar = selectedAvatar;

        showToast('Avatar mis à jour ! ✨', 'success');
    } catch (error) {
        console.error('Save avatar error:', error);
        showToast('Erreur lors de la sauvegarde', 'error');
    }
}

// ==========================================
// DAILY TIMER
// ==========================================

function updateDailyTimer() {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const diff = tomorrow - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const timerEl = document.getElementById('daily-timer');
    if (timerEl) {
        timerEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
}

// Update timer every second
setInterval(updateDailyTimer, 1000);

// ===================================
// Notifications System
// ===================================

let notificationsOpen = false;
let notifications = [];

// Toggle notifications panel
function toggleNotifications() {
    const panel = document.getElementById('notification-panel');
    notificationsOpen = !notificationsOpen;

    if (notificationsOpen) {
        panel.style.display = 'block';
        loadNotifications();
    } else {
        panel.style.display = 'none';
    }
}

// Close notifications when clicking outside
document.addEventListener('click', function(event) {
    const container = document.querySelector('.notification-container');
    const panel = document.getElementById('notification-panel');

    if (container && !container.contains(event.target) && notificationsOpen) {
        notificationsOpen = false;
        panel.style.display = 'none';
    }
});

// Load notifications from API
async function loadNotifications() {
    if (!isAuthenticated()) return;

    try {
        // For now, generate sample notifications based on user activity
        // In a real app, this would fetch from an API endpoint
        const activity = await API.User.getActivity();

        // Convert recent activity to notifications
        notifications = activity.slice(0, 10).map((item, index) => ({
            id: index,
            type: item.type,
            title: getNotificationTitle(item.type),
            message: item.description,
            time: formatTimeAgo(item.created_at),
            read: Math.random() > 0.5, // Random read status for demo
            icon: getNotificationIcon(item.type)
        }));

        displayNotifications();
        updateNotificationBadge();
    } catch (error) {
        console.error('Load notifications error:', error);
    }
}

// Get notification title based on type
function getNotificationTitle(type) {
    const titles = {
        'quest_complete': 'Quête complétée !',
        'post_created': 'Post publié',
        'resource_shared': 'Ressource partagée',
        'badge_earned': 'Badge obtenu !',
        'level_up': 'Niveau atteint !'
    };
    return titles[type] || 'Notification';
}

// Get notification icon based on type
function getNotificationIcon(type) {
    const icons = {
        'quest_complete': '✅',
        'post_created': '📝',
        'resource_shared': '📚',
        'badge_earned': '🏅',
        'level_up': '⬆️'
    };
    return icons[type] || '🔔';
}

// Format time ago
function formatTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'À l\'instant';
    if (seconds < 3600) return 'Il y a ' + Math.floor(seconds / 60) + ' min';
    if (seconds < 86400) return 'Il y a ' + Math.floor(seconds / 3600) + ' h';
    if (seconds < 604800) return 'Il y a ' + Math.floor(seconds / 86400) + ' j';
    return date.toLocaleDateString('fr-FR');
}

// Display notifications in panel
function displayNotifications() {
    const listEl = document.getElementById('notification-list');

    if (notifications.length === 0) {
        listEl.innerHTML = '<div class="notification-empty">Aucune notification</div>';
        return;
    }

    listEl.innerHTML = notifications.map(notif => {
        const unreadClass = !notif.read ? 'unread' : '';
        return `
        <div class="notification-item ${unreadClass}" onclick="markNotificationRead(${notif.id})">
            <span class="notification-icon">${notif.icon}</span>
            <div class="notification-content">
                <div class="notification-title">${notif.title}</div>
                <div class="notification-message">${notif.message}</div>
                <div class="notification-time">${notif.time}</div>
            </div>
        </div>
    `;
    }).join('');
}

// Update notification badge count
function updateNotificationBadge() {
    const badge = document.getElementById('notification-badge');
    const unreadCount = notifications.filter(n => !n.read).length;

    if (unreadCount > 0) {
        badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
        badge.style.display = 'block';
    } else {
        badge.style.display = 'none';
    }
}

// Mark a single notification as read
function markNotificationRead(id) {
    const notif = notifications.find(n => n.id === id);
    if (notif) {
        notif.read = true;
        displayNotifications();
        updateNotificationBadge();
    }
}

// Mark all notifications as read
function markAllNotificationsRead() {
    notifications.forEach(n => n.read = true);
    displayNotifications();
    updateNotificationBadge();
    showToast('Toutes les notifications ont été marquées comme lues', 'success');
}

// Auto-refresh notifications every 30 seconds
setInterval(() => {
    if (isAuthenticated() && notificationsOpen) {
        loadNotifications();
    }
}, 30000);

// ===================================
// Charts and Visualizations
// ===================================

let xpChart = null;
let impactChart = null;

// Initialize XP progression chart
function initXPChart() {
    const ctx = document.getElementById('xp-chart');
    if (!ctx) return;

    // Generate last 7 days labels
    const labels = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('fr-FR', { weekday: 'short' }));
    }

    // Generate sample data (in real app, fetch from API)
    const data = labels.map((_, i) => Math.floor(Math.random() * 50) + i * 10);

    if (xpChart) {
        xpChart.destroy();
    }

    xpChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'XP gagné',
                data: data,
                borderColor: '#3498db',
                backgroundColor: 'rgba(52, 152, 219, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#3498db'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 12,
                    displayColors: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#95a5a6'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#95a5a6'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

// Initialize impact chart
function initImpactChart() {
    const ctx = document.getElementById('impact-chart');
    if (!ctx) return;

    // Generate sample data for last 7 days
    const labels = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('fr-FR', { weekday: 'short' }));
    }

    const co2Data = labels.map((_, i) => Math.floor(Math.random() * 5) + i * 2);
    const moneyData = labels.map((_, i) => Math.floor(Math.random() * 10) + i * 5);

    if (impactChart) {
        impactChart.destroy();
    }

    impactChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'CO₂ économisé (kg)',
                    data: co2Data,
                    backgroundColor: 'rgba(46, 204, 113, 0.7)',
                    borderColor: '#2ecc71',
                    borderWidth: 2
                },
                {
                    label: 'Économies (€)',
                    data: moneyData,
                    backgroundColor: 'rgba(241, 196, 15, 0.7)',
                    borderColor: '#f1c40f',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        color: '#95a5a6',
                        padding: 15,
                        font: {
                            size: 11
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    padding: 12
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#95a5a6'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#95a5a6'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

// Initialize all charts
function initializeCharts() {
    if (typeof Chart !== 'undefined') {
        initXPChart();
        initImpactChart();
    }
}

// ===================================
// Theme Management
// ===================================

// Get current theme from localStorage or default to dark
function getCurrentTheme() {
    return localStorage.getItem('theme') || 'dark';
}

// Set theme
function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    updateThemeIcon(theme);
}

// Toggle between light and dark theme
function toggleTheme() {
    const currentTheme = getCurrentTheme();
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    showToast('Thème ' + (newTheme === 'dark' ? 'sombre' : 'clair') + ' activé', 'success');
}

// Update theme icon
function updateThemeIcon(theme) {
    const icon = document.getElementById('theme-icon');
    if (icon) {
        icon.textContent = theme === 'dark' ? '🌙' : '☀️';
    }
}

// Initialize theme on page load
function initializeTheme() {
    const savedTheme = getCurrentTheme();
    setTheme(savedTheme);
}

// ===================================
// Loading Spinner
// ===================================

// Show global loading spinner
function showLoading(text = 'Chargement...') {
    const overlay = document.getElementById('loading-overlay');
    const loadingText = overlay?.querySelector('.loading-text');
    if (overlay) {
        overlay.style.display = 'flex';
        if (loadingText) {
            loadingText.textContent = text;
        }
    }
}

// Hide global loading spinner
function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// Add loading state to a button
function setButtonLoading(buttonId, isLoading) {
    const button = typeof buttonId === 'string' ? document.getElementById(buttonId) : buttonId;
    if (!button) return;

    if (isLoading) {
        button.classList.add('loading');
        button.disabled = true;
        button.setAttribute('data-original-text', button.textContent);
    } else {
        button.classList.remove('loading');
        button.disabled = false;
        const originalText = button.getAttribute('data-original-text');
        if (originalText) {
            button.textContent = originalText;
            button.removeAttribute('data-original-text');
        }
    }
}

// ===================================
// Daily Streak System
// ===================================

// Get streak data from localStorage
function getStreakData() {
    const data = localStorage.getItem('streak_data');
    if (data) {
        return JSON.parse(data);
    }
    return {
        count: 0,
        lastVisit: null,
        startDate: null
    };
}

// Save streak data to localStorage
function saveStreakData(data) {
    localStorage.setItem('streak_data', JSON.stringify(data));
}

// Check if date is today
function isToday(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}

// Check if date is yesterday
function isYesterday(dateString) {
    if (!dateString) return false;
    const date = new Date(dateString);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return date.getDate() === yesterday.getDate() &&
           date.getMonth() === yesterday.getMonth() &&
           date.getFullYear() === yesterday.getFullYear();
}

// Update streak
function updateStreak() {
    const streakData = getStreakData();
    const now = new Date().toISOString();

    if (isToday(streakData.lastVisit)) {
        // Already visited today, don't update
        displayStreak(streakData);
        return;
    }

    if (isYesterday(streakData.lastVisit)) {
        // Visited yesterday, increment streak
        streakData.count += 1;
        streakData.lastVisit = now;
        showToast('Série maintenue ! ' + streakData.count + ' jours 🔥', 'success');
    } else {
        // Streak broken or new streak
        const wasStreak = streakData.count > 0;
        streakData.count = 1;
        streakData.lastVisit = now;
        streakData.startDate = now;

        if (wasStreak) {
            showToast('Série perdue ! Nouvelle série commencée 💪', 'warning');
        } else {
            showToast('Série quotidienne démarrée ! 🔥', 'success');
        }
    }

    saveStreakData(streakData);
    displayStreak(streakData);
}

// Display streak
function displayStreak(streakData) {
    const countEl = document.getElementById('streak-count');
    const messageEl = document.getElementById('streak-message');

    if (countEl) {
        countEl.textContent = streakData.count;
    }

    if (messageEl) {
        if (streakData.count === 0) {
            messageEl.textContent = 'Connecte-toi chaque jour pour démarrer une série!';
        } else if (streakData.count === 1) {
            messageEl.textContent = 'Première connexion ! Reviens demain pour continuer! 🚀';
        } else if (streakData.count < 7) {
            messageEl.textContent = 'Bien joué ! Continue comme ça! 💪';
        } else if (streakData.count < 30) {
            messageEl.textContent = 'Incroyable série ! Tu es sur le bon chemin! 🌟';
        } else {
            messageEl.textContent = 'Série légendaire ! Tu es un vrai champion! 👑';
        }
    }
}

// Initialize streak on login
function initializeStreak() {
    if (isAuthenticated()) {
        updateStreak();
    }
}

// ==========================================
// START APP
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    initializeTheme(); // Initialize theme first
    initializeApp();
    updateDailyTimer();
    initializeStreak(); // Initialize daily streak
    // Initialize charts after a short delay to ensure DOM is ready
    setTimeout(() => {
        initializeCharts();
    }, 500);
});
