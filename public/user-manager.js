const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:3000'
    : 'https://fitness-tracker-x15u.onrender.com';

class UserManager {
    static async loadUserData() {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) return null;
            const response = await fetch(`${API_BASE}/api/users/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                localStorage.setItem('userData', JSON.stringify(data.user));
                return data.user;
            }
        } catch (e) { console.error('Error loading user:', e); }
        return null;
    }

    static getUserData() {
        try {
            const d = localStorage.getItem('userData');
            if (d) return JSON.parse(d);
        } catch(e) {}
        const name = localStorage.getItem('userName');
        const email = localStorage.getItem('userEmail');
        return (name || email) ? { name: name || 'User', email: email || '' } : null;
    }

    static updateUserHeader() {
        const user = this.getUserData();
        const nameEl   = document.getElementById('user-name');
        const emailEl  = document.getElementById('user-email');
        const avatarEl = document.getElementById('user-avatar');
        if (user) {
            if (nameEl)   nameEl.textContent   = user.name  || 'User';
            if (emailEl)  emailEl.textContent  = user.email || '';
            if (avatarEl) avatarEl.textContent = (user.name || 'U').split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
        }
        this.addLogoutButton();
        this.addThemeToggle();
    }

    static async initPage() {
        if (!localStorage.getItem('authToken')) { window.location.href = 'signin.html'; return; }
        this.updateUserHeader();
        this.applyTheme();
        const user = await this.loadUserData();
        if (user) this.updateUserHeader();
    }

    static addLogoutButton() {
        const up = document.querySelector('.user-profile');
        if (up && !up.querySelector('.logout-btn')) {
            const btn = document.createElement('button');
            btn.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
            btn.className = 'btn btn-outline logout-btn';
            btn.style.cssText = 'padding:0.45rem 0.7rem;margin-left:0.5rem;';
            btn.title = 'Logout';
            btn.onclick = this.logout;
            up.appendChild(btn);
        }
    }

    static addThemeToggle() {
        const up = document.querySelector('.user-profile');
        if (up && !up.querySelector('.theme-toggle')) {
            const btn = document.createElement('button');
            const isDark = localStorage.getItem('theme') !== 'light';
            btn.innerHTML = `<i class="fas fa-${isDark ? 'sun' : 'moon'}"></i>`;
            btn.className = 'btn btn-outline theme-toggle';
            btn.style.cssText = 'padding:0.45rem 0.7rem;margin-left:0.5rem;';
            btn.title = 'Toggle Theme';
            btn.onclick = () => {
                const isLight = document.body.classList.toggle('light-mode');
                localStorage.setItem('theme', isLight ? 'light' : 'dark');
                btn.innerHTML = `<i class="fas fa-${isLight ? 'moon' : 'sun'}"></i>`;
            };
            up.insertBefore(btn, up.querySelector('.logout-btn'));
        }
    }

    static applyTheme() {
        if (localStorage.getItem('theme') === 'light') document.body.classList.add('light-mode');
    }

    static logout() {
        localStorage.clear();
        window.location.href = 'signin.html';
    }

    static showToast(msg, type = 'info') {
        let toast = document.getElementById('global-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'global-toast';
            document.body.appendChild(toast);
        }
        const icons = { error: 'fa-circle-xmark', success: 'fa-circle-check', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${msg}`;
        toast.classList.add('show');
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => toast.classList.remove('show'), 4000);
    }

    static async apiGet(endpoint) {
        const token = localStorage.getItem('authToken');
        const res = await fetch(`${API_BASE}${endpoint}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        return res.json();
    }

    static async apiPost(endpoint, body) {
        const token = localStorage.getItem('authToken');
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        return res.json();
    }

    static async apiDelete(endpoint) {
        const token = localStorage.getItem('authToken');
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        return res.json();
    }

    static async apiPut(endpoint, body) {
        const token = localStorage.getItem('authToken');
        const res = await fetch(`${API_BASE}${endpoint}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        return res.json();
    }

    // Streak tracking
    static updateStreak() {
        const today = new Date().toDateString();
        const lastActive = localStorage.getItem('lastActiveDate');
        let streak = parseInt(localStorage.getItem('streak')) || 0;
        if (lastActive === today) return streak;
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        streak = (lastActive === yesterday) ? streak + 1 : 1;
        localStorage.setItem('streak', streak);
        localStorage.setItem('lastActiveDate', today);
        return streak;
    }

    static getStreak() {
        return parseInt(localStorage.getItem('streak')) || 0;
    }

    // Achievements
    static checkAchievements() {
        const streak = this.getStreak();
        const workouts = JSON.parse(localStorage.getItem('workoutItems') || '[]').length;
        const achievements = JSON.parse(localStorage.getItem('achievements') || '[]');

        const badges = [
            { id: 'first_login',   icon: '🎉', title: 'Welcome!',        desc: 'Joined TrackBuddy',          condition: true },
            { id: 'streak_3',      icon: '🔥', title: '3-Day Streak',    desc: 'Active 3 days in a row',     condition: streak >= 3 },
            { id: 'streak_7',      icon: '⚡', title: 'Week Warrior',    desc: 'Active 7 days in a row',     condition: streak >= 7 },
            { id: 'streak_30',     icon: '👑', title: 'Monthly Master',  desc: 'Active 30 days in a row',    condition: streak >= 30 },
            { id: 'workout_1',     icon: '💪', title: 'First Workout',   desc: 'Logged your first workout',  condition: workouts >= 1 },
            { id: 'workout_10',    icon: '🏋️', title: 'Gym Rat',         desc: 'Logged 10 workouts',         condition: workouts >= 10 },
            { id: 'workout_50',    icon: '🏆', title: 'Fitness Legend',  desc: 'Logged 50 workouts',         condition: workouts >= 50 },
        ];

        const newAchievements = [];
        badges.forEach(b => {
            if (b.condition && !achievements.includes(b.id)) {
                achievements.push(b.id);
                newAchievements.push(b);
            }
        });

        localStorage.setItem('achievements', JSON.stringify(achievements));

        newAchievements.forEach(a => {
            setTimeout(() => this.showToast(`${a.icon} Achievement Unlocked: ${a.title}!`, 'success'), 500);
        });

        return badges.map(b => ({ ...b, earned: achievements.includes(b.id) }));
    }
}
