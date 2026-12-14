let healthChart = null;

async function fetchDashboardData() {
    try {
        const [dashRes, workoutRes] = await Promise.all([
            UserManager.apiGet('/api/users/dashboard'),
            UserManager.apiGet('/api/workouts')
        ]);

        const user = dashRes.success ? dashRes.data.user : UserManager.getUserData();
        const weeklyStats = dashRes.success ? dashRes.data.weeklyStats : {};
        const workouts = workoutRes.success ? workoutRes.data : [];

        // Update header
        const nameEl   = document.getElementById('user-name');
        const emailEl  = document.getElementById('user-email');
        const avatarEl = document.getElementById('user-avatar');
        if (user) {
            if (nameEl)   nameEl.textContent   = user.name || 'User';
            if (emailEl)  emailEl.textContent  = user.email || '';
            if (avatarEl) avatarEl.textContent = (user.name||'U').split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
        }

        // Streak
        const streak = UserManager.updateStreak();
        const streakEl = document.getElementById('streak-count');
        if (streakEl) streakEl.textContent = streak;

        // BMI
        if (user && user.weight && user.height) {
            const h = user.height / 100;
            const bmi = (user.weight / (h * h)).toFixed(1);
            const bmiEl = document.getElementById('bmi-value');
            if (bmiEl) {
                bmiEl.textContent = bmi;
                const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
                const catEl = document.getElementById('bmi-category');
                if (catEl) catEl.textContent = cat;
            }
        }

        // Calories consumed (from localStorage)
        const totalCalories = parseInt(localStorage.getItem('totalCalories')) || 0;
        const dailyTarget   = user?.dailyCalorieTarget || 2000;
        const calEl = document.getElementById('dashboard-calories');
        if (calEl) calEl.textContent = totalCalories.toLocaleString();
        const targetEl = document.getElementById('calorie-target');
        if (targetEl) targetEl.textContent = `Target: ${dailyTarget.toLocaleString()}`;

        // Calories burned
        const totalBurned = workouts.reduce((s, w) => s + (w.caloriesBurned || 0), 0);
        const burnEl = document.getElementById('dashboard-burned');
        if (burnEl) burnEl.textContent = totalBurned.toLocaleString();

        // Water
        const waterCount = parseInt(localStorage.getItem('waterCount')) || 0;
        const waterEl = document.getElementById('dashboard-water');
        if (waterEl) waterEl.textContent = `${waterCount}/8`;
        const waterPct = document.getElementById('water-pct');
        if (waterPct) waterPct.textContent = `${Math.round((waterCount/8)*100)}% of daily goal`;

        // Health score
        const workoutsThisWeek = weeklyStats?.workoutsCompleted || workouts.filter(w => {
            const d = new Date(w.date || w.createdAt);
            return (Date.now() - d) < 7 * 86400000;
        }).length;
        const nutritionScore = Math.min((totalCalories / dailyTarget) * 30, 30);
        const hydrationScore = Math.min((waterCount / 8) * 20, 20);
        const workoutScore   = Math.min(workoutsThisWeek * 10, 50);
        const healthScore    = Math.round(nutritionScore + hydrationScore + workoutScore);
        const scoreEl = document.getElementById('health-score');
        if (scoreEl) scoreEl.textContent = healthScore;

        // Achievements
        const badges = UserManager.checkAchievements();
        renderAchievements(badges);

        // Chart with real data
        updateHealthChart(workouts);

        // Recent workouts
        renderRecentWorkouts(workouts.slice(0, 5));

    } catch (err) {
        console.error('Dashboard error:', err);
    }
}

function renderRecentWorkouts(workouts) {
    const el = document.getElementById('recent-workouts');
    if (!el) return;
    if (!workouts.length) { el.innerHTML = '<p style="color:var(--gray);text-align:center;padding:1rem;">No workouts yet. <a href="fitness.html">Log your first!</a></p>'; return; }
    el.innerHTML = workouts.map(w => `
        <li>
            <div>
                <div style="font-weight:600;">${w.name || 'Workout'}</div>
                <div style="font-size:0.8rem;color:var(--gray);">${w.type} • ${w.duration} min • ${new Date(w.date||w.createdAt).toLocaleDateString()}</div>
            </div>
            <span style="font-weight:600;color:var(--success);">${w.caloriesBurned} cal</span>
        </li>
    `).join('');
}

function renderAchievements(badges) {
    const el = document.getElementById('achievements-grid');
    if (!el) return;
    el.innerHTML = badges.map(b => `
        <div class="achievement-badge ${b.earned ? 'earned' : 'locked'}" title="${b.desc}">
            <div class="badge-icon">${b.icon}</div>
            <div class="badge-title">${b.title}</div>
            <div class="badge-desc">${b.desc}</div>
        </div>
    `).join('');
}

function updateHealthChart(workouts) {
    const ctx = document.getElementById('health-chart');
    if (!ctx) return;

    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const today = new Date().getDay();
    const labels = days.map((_, i) => days[(today - 6 + i + 7) % 7]);

    // Build burned calories per day from real workouts
    const burnedByDay = new Array(7).fill(0);
    workouts.forEach(w => {
        const d = new Date(w.date || w.createdAt);
        const diff = Math.floor((Date.now() - d) / 86400000);
        if (diff >= 0 && diff < 7) burnedByDay[6 - diff] += (w.caloriesBurned || 0);
    });

    const caloriesConsumed = [1800,1950,2100,1900,2200,1700, parseInt(localStorage.getItem('totalCalories'))||0];

    if (healthChart) healthChart.destroy();
    healthChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Calories Consumed',
                    data: caloriesConsumed,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99,102,241,0.1)',
                    tension: 0.4, fill: true, pointRadius: 4
                },
                {
                    label: 'Calories Burned',
                    data: burnedByDay,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16,185,129,0.1)',
                    tension: 0.4, fill: true, pointRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#f8fafc', font: { size: 12 } } },
                tooltip: { mode: 'index', intersect: false }
            },
            scales: {
                y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.06)' } },
                x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.06)' } }
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    await UserManager.initPage();
    await fetchDashboardData();
    setInterval(fetchDashboardData, 60000);
});
