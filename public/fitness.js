const WORKOUT_TEMPLATES = [
    { icon: '🏃', name: 'Morning Run',    type: 'cardio',    duration: 30, caloriesBurned: 300, intensity: 'moderate', exercises: [] },
    { icon: '💪', name: 'Upper Body',     type: 'strength',  duration: 45, caloriesBurned: 250, intensity: 'high',     exercises: [{name:'Bench Press',sets:3,reps:10,weight:60},{name:'Pull Ups',sets:3,reps:8,weight:0}] },
    { icon: '🦵', name: 'Leg Day',        type: 'strength',  duration: 50, caloriesBurned: 320, intensity: 'high',     exercises: [{name:'Squats',sets:4,reps:10,weight:80},{name:'Lunges',sets:3,reps:12,weight:20}] },
    { icon: '🧘', name: 'Yoga Flow',      type: 'flexibility',duration:30, caloriesBurned: 120, intensity: 'low',      exercises: [] },
    { icon: '⚡', name: 'HIIT Blast',     type: 'hiit',      duration: 20, caloriesBurned: 280, intensity: 'high',     exercises: [] },
    { icon: '🏊', name: 'Full Body',      type: 'strength',  duration: 60, caloriesBurned: 400, intensity: 'moderate', exercises: [] },
];

let workoutItems = [];

function renderTemplates() {
    const el = document.getElementById('template-grid');
    if (!el) return;
    el.innerHTML = WORKOUT_TEMPLATES.map((t, i) => `
        <div class="template-card" onclick="applyTemplate(${i})">
            <div class="template-icon">${t.icon}</div>
            <div class="template-name">${t.name}</div>
            <div class="template-desc">${t.duration} min • ${t.caloriesBurned} cal</div>
        </div>
    `).join('');
}

function applyTemplate(i) {
    const t = WORKOUT_TEMPLATES[i];
    document.getElementById('workout-name').value      = t.name;
    document.getElementById('workout-type').value      = t.type;
    document.getElementById('workout-duration').value  = t.duration;
    document.getElementById('workout-intensity').value = t.intensity;
    document.getElementById('calories-burned').value   = t.caloriesBurned;

    const container = document.getElementById('exercises-container');
    container.innerHTML = '';
    const exercisesToRender = t.exercises.length ? t.exercises : [{ name:'', sets:'', reps:'', weight:'' }];
    exercisesToRender.forEach(ex => addExerciseRow(container, ex));
    UserManager.showToast(`Template "${t.name}" applied!`, 'info');
}

function addExerciseRow(container, ex = {}) {
    const row = document.createElement('div');
    row.className = 'exercise-row';
    row.innerHTML = `
        <input type="text"   placeholder="Exercise name" class="exercise-name"   value="${ex.name||''}" required>
        <input type="number" placeholder="Sets"          class="exercise-sets"   value="${ex.sets||''}" min="1">
        <input type="number" placeholder="Reps"          class="exercise-reps"   value="${ex.reps||''}" min="1">
        <input type="number" placeholder="Weight (kg)"   class="exercise-weight" value="${ex.weight||''}" min="0" step="0.5">
        <button type="button" class="btn btn-outline btn-sm remove-exercise"><i class="fas fa-minus"></i></button>
    `;
    container.appendChild(row);
}

async function fetchWorkouts() {
    try {
        const result = await UserManager.apiGet('/api/workouts');
        if (result.success) {
            workoutItems = result.data;
            updateWorkoutDisplay();
            updatePersonalRecords();
            updateActivityChart();
        }
    } catch (e) {
        workoutItems = JSON.parse(localStorage.getItem('workoutItems') || '[]');
        updateWorkoutDisplay();
    }
}

function updateWorkoutDisplay() {
    const list = document.getElementById('workout-list');
    if (!list) return;
    if (!workoutItems.length) {
        list.innerHTML = '<li style="justify-content:center;color:var(--gray);">No workouts yet. Log your first one!</li>';
        document.getElementById('workout-total').textContent = 'Total Calories Burned: 0';
        return;
    }
    let totalBurned = 0;
    list.innerHTML = workoutItems.map((item, i) => {
        const cal = item.caloriesBurned || 0;
        totalBurned += cal;
        const date = new Date(item.date || item.createdAt).toLocaleDateString();
        const exSummary = item.exercises?.length ? item.exercises.map(e=>`${e.name} (${e.sets}×${e.reps})`).join(', ') : '';
        return `
        <li>
            <div style="flex:1;">
                <div style="font-weight:600;">${item.name || 'Workout'}</div>
                <div style="font-size:0.8rem;color:var(--gray);">${item.type} • ${item.duration} min • ${item.intensity||'moderate'} • ${date}</div>
                ${exSummary ? `<div style="font-size:0.75rem;color:var(--gray);margin-top:0.2rem;">${exSummary}</div>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;">
                <span style="font-weight:600;color:var(--success);">${cal} cal</span>
                <button class="list-btn delete delete-workout" data-id="${item._id||''}" data-index="${i}"><i class="fas fa-trash"></i></button>
            </div>
        </li>`;
    }).join('');
    document.getElementById('workout-total').textContent = `Total Calories Burned: ${totalBurned.toLocaleString()}`;
    localStorage.setItem('workoutItems', JSON.stringify(workoutItems));
    localStorage.setItem('totalBurned', totalBurned);
}

function updatePersonalRecords() {
    const el = document.getElementById('pr-grid');
    if (!el || !workoutItems.length) return;
    const maxCalories = Math.max(...workoutItems.map(w => w.caloriesBurned || 0));
    const maxDuration = Math.max(...workoutItems.map(w => w.duration || 0));
    const totalWorkouts = workoutItems.length;
    const longestStreak = UserManager.getStreak();
    el.innerHTML = `
        <div class="pr-card"><div class="pr-value">${maxCalories}</div><div class="pr-label">Best Calories Burned</div></div>
        <div class="pr-card"><div class="pr-value">${maxDuration} min</div><div class="pr-label">Longest Workout</div></div>
        <div class="pr-card"><div class="pr-value">${totalWorkouts}</div><div class="pr-label">Total Workouts</div></div>
        <div class="pr-card"><div class="pr-value">${longestStreak} 🔥</div><div class="pr-label">Current Streak</div></div>
    `;
}

let activityChart = null;
function updateActivityChart() {
    const ctx = document.getElementById('activity-chart');
    if (!ctx) return;
    const typeCounts = {};
    workoutItems.forEach(w => { typeCounts[w.type] = (typeCounts[w.type] || 0) + 1; });
    const labels = Object.keys(typeCounts);
    const data   = Object.values(typeCounts);
    const colors = ['#6366f1','#10b981','#f59e0b','#ef4444','#06b6d4'];
    if (activityChart) activityChart.destroy();
    activityChart = new Chart(ctx, {
        type: 'doughnut',
        data: { labels, datasets: [{ data, backgroundColor: colors.slice(0, labels.length), borderWidth: 0 }] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#f8fafc' } } }
        }
    });
}

document.getElementById('add-exercise')?.addEventListener('click', () => {
    addExerciseRow(document.getElementById('exercises-container'));
});

document.addEventListener('click', e => {
    if (e.target.closest('.remove-exercise')) {
        e.target.closest('.exercise-row').remove();
    }
});

document.getElementById('workout-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = this.querySelector('button[type="submit"]');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging...';
    btn.disabled = true;

    const exercises = [...document.querySelectorAll('.exercise-row')].map(row => ({
        name:   row.querySelector('.exercise-name').value,
        sets:   parseInt(row.querySelector('.exercise-sets').value) || 0,
        reps:   parseInt(row.querySelector('.exercise-reps').value) || 0,
        weight: parseFloat(row.querySelector('.exercise-weight').value) || 0,
    })).filter(ex => ex.name);

    const data = {
        name:          document.getElementById('workout-name').value,
        type:          document.getElementById('workout-type').value,
        duration:      parseInt(document.getElementById('workout-duration').value),
        caloriesBurned:parseInt(document.getElementById('calories-burned').value),
        intensity:     document.getElementById('workout-intensity').value,
        notes:         document.getElementById('workout-notes').value,
        exercises
    };

    try {
        const result = await UserManager.apiPost('/api/workouts', data);
        if (result.success) {
            UserManager.showToast('Workout logged! 💪', 'success');
            UserManager.checkAchievements();
            await fetchWorkouts();
            this.reset();
            document.getElementById('exercises-container').innerHTML = '';
            addExerciseRow(document.getElementById('exercises-container'));
        } else {
            UserManager.showToast(result.message || 'Failed to save', 'error');
        }
    } catch(err) {
        UserManager.showToast('Error saving workout', 'error');
    } finally {
        btn.innerHTML = '<i class="fas fa-dumbbell"></i> Log Workout';
        btn.disabled = false;
    }
});

document.addEventListener('click', async e => {
    if (e.target.closest('.delete-workout')) {
        const btn = e.target.closest('.delete-workout');
        const id  = btn.dataset.id;
        const idx = parseInt(btn.dataset.index);
        if (!confirm('Delete this workout?')) return;
        try {
            if (id) {
                const result = await UserManager.apiDelete(`/api/workouts/${id}`);
                if (result.success) { await fetchWorkouts(); UserManager.showToast('Workout deleted', 'info'); }
            } else {
                workoutItems.splice(idx, 1);
                updateWorkoutDisplay();
            }
        } catch(err) { UserManager.showToast('Error deleting workout', 'error'); }
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    await UserManager.initPage();
    renderTemplates();
    await fetchWorkouts();
});
