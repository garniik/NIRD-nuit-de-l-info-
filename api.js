// ==========================================
// API Integration for NIRD Quest
// ==========================================

const API_BASE_URL = window.location.origin + '/api';

// Get auth token from localStorage
function getToken() {
    return localStorage.getItem('auth_token');
}

// Set auth token
function setToken(token) {
    localStorage.setItem('auth_token', token);
}

// Remove auth token
function removeToken() {
    localStorage.removeItem('auth_token');
}

// Generic API request helper
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        // Check if response has content
        const contentType = response.headers.get('content-type');
        let data;

        if (contentType && contentType.includes('application/json')) {
            const text = await response.text();
            if (text && text.length > 0) {
                try {
                    data = JSON.parse(text);
                } catch (parseError) {
                    console.error('JSON Parse Error:', parseError, 'Response:', text);
                    throw new Error('Réponse invalide du serveur');
                }
            } else {
                data = {};
            }
        } else {
            data = {};
        }

        if (!response.ok) {
            throw new Error(data.error || `Erreur ${response.status}: ${response.statusText}`);
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// ==========================================
// AUTH API
// ==========================================

const AuthAPI = {
    async register(username, email, password) {
        const data = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password })
        });
        setToken(data.token);
        return data;
    },

    async login(username, password) {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        setToken(data.token);
        return data;
    },

    logout() {
        removeToken();
        window.location.reload();
    },

    isAuthenticated() {
        return !!getToken();
    }
};

// ==========================================
// USER API
// ==========================================

const UserAPI = {
    async getProfile() {
        return await apiRequest('/user/profile');
    },

    async updateProfile(data) {
        return await apiRequest('/user/profile', {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    },

    async getBadges() {
        return await apiRequest('/user/badges');
    },

    async getActivity(limit = 20) {
        return await apiRequest(`/user/activity?limit=${limit}`);
    }
};

// ==========================================
// QUESTS API
// ==========================================

const QuestsAPI = {
    async getAll() {
        return await apiRequest('/quests');
    },

    async start(questId) {
        return await apiRequest(`/quests/${questId}/start`, {
            method: 'POST'
        });
    },

    async complete(questId) {
        return await apiRequest(`/quests/${questId}/complete`, {
            method: 'POST'
        });
    },

    async getCompleted() {
        return await apiRequest('/quests/completed');
    }
};

// ==========================================
// COMMUNITY API
// ==========================================

const CommunityAPI = {
    async getFeed(limit = 20, offset = 0) {
        return await apiRequest(`/community/feed?limit=${limit}&offset=${offset}`);
    },

    async createPost(content, isSolution = false) {
        return await apiRequest('/community/post', {
            method: 'POST',
            body: JSON.stringify({ content, is_solution: isSolution })
        });
    },

    async likePost(postId) {
        return await apiRequest(`/community/post/${postId}/like`, {
            method: 'POST'
        });
    },

    async getLeaderboard(limit = 10) {
        return await apiRequest(`/community/leaderboard?limit=${limit}`);
    },

    async getUserProfile(userId) {
        return await apiRequest(`/community/user/${userId}`);
    }
};

// ==========================================
// FORGE API
// ==========================================

const ForgeAPI = {
    async getResources(category = null, limit = 50, offset = 0) {
        let url = `/forge/resources?limit=${limit}&offset=${offset}`;
        if (category) url += `&category=${category}`;
        return await apiRequest(url);
    },

    async createResource(title, category, description, fileUrl = null) {
        return await apiRequest('/forge/resource', {
            method: 'POST',
            body: JSON.stringify({ title, category, description, file_url: fileUrl })
        });
    },

    async likeResource(resourceId) {
        return await apiRequest(`/forge/resource/${resourceId}/like`, {
            method: 'POST'
        });
    },

    async downloadResource(resourceId) {
        return await apiRequest(`/forge/resource/${resourceId}/download`, {
            method: 'POST'
        });
    },

    async getResource(resourceId) {
        return await apiRequest(`/forge/resource/${resourceId}`);
    }
};

// ==========================================
// SIMULATOR API
// ==========================================

const SimulatorAPI = {
    async calculate(computers, age, usage, actionsEnabled) {
        return await apiRequest('/simulator/calculate', {
            method: 'POST',
            body: JSON.stringify({
                computers,
                age,
                usage,
                actions_enabled: actionsEnabled
            })
        });
    },

    async getHistory() {
        return await apiRequest('/simulator/history');
    },

    async getStats() {
        return await apiRequest('/simulator/stats');
    }
};

// ==========================================
// Export APIs
// ==========================================

window.API = {
    Auth: AuthAPI,
    User: UserAPI,
    Quests: QuestsAPI,
    Community: CommunityAPI,
    Forge: ForgeAPI,
    Simulator: SimulatorAPI
};
