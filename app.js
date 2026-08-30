const STORAGE_KEY = 'health-checkin-v1';

const defaultState = {
  settings: {
    age: 39,
    height: 160,
    weight: 120,
    bodyFat: 30
  },
  fitness: [
    { id: 'tue-climb', label: '周二 爬坡健身', tag: '有氧', checked: false, skip: false },
    { id: 'wed-anaerobic', label: '周三 无氧健身', tag: '力量', checked: false, skip: false },
    { id: 'thu-climb', label: '周四 爬坡健身', tag: '有氧', checked: false, skip: false },
    { id: 'fri-anaerobic', label: '周五 无氧健身', tag: '力量', checked: false, skip: false }
  ],
  supplements: [
    { id: 'multivitamin', label: '复合维生素', tag: '07:30', checked: false, skip: false },
    { id: 'calcium', label: '钙片', tag: '08:30', checked: false, skip: false },
    { id: 'fish-oil', label: '鱼油', tag: '12:30', checked: false, skip: false },
    { id: 'iron', label: '补铁', tag: '20:30', checked: false, skip: false }
  ],
  meta: {
    supplementsLastReset: '',
    fitnessLastReset: ''
  }
};

const elements = {
  ageChip: document.querySelector('#ageChip'),
  ageInput: document.querySelector('#ageInput'),
  heightInput: document.querySelector('#heightInput'),
  weightInput: document.querySelector('#weightInput'),
  bodyFatInput: document.querySelector('#bodyFatInput'),
  fitnessList: document.querySelector('#fitnessList'),
  supplementList: document.querySelector('#supplementList'),
  progressBadge: document.querySelector('#progressBadge'),
  progressBar: document.querySelector('#progressBar'),
  progressText: document.querySelector('#progressText'),
  todayTip: document.querySelector('#todayTip'),
  weekChart: document.querySelector('#weekChart'),
  chartPercent: document.querySelector('#chartPercent'),
  resetWeekBtn: document.querySelector('#resetWeekBtn'),
  tabs: document.querySelectorAll('.tab-btn'),
  panels: document.querySelectorAll('.tab-panel')
};

function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekKey(date = new Date()) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  copy.setDate(copy.getDate() + diff);
  const year = copy.getFullYear();
  const month = String(copy.getMonth() + 1).padStart(2, '0');
  const dayNum = String(copy.getDate()).padStart(2, '0');
  return `${year}-${month}-${dayNum}`;
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved) return structuredClone(defaultState);

    const merged = {
      settings: { ...defaultState.settings, ...(saved.settings || {}) },
      fitness: defaultState.fitness.map((item) => ({
        ...item,
        ...(saved.fitness || []).find((entry) => entry.id === item.id) || {}
      })),
      supplements: defaultState.supplements.map((item) => ({
        ...item,
        ...(saved.supplements || []).find((entry) => entry.id === item.id) || {}
      })),
      meta: {
        supplementsLastReset: saved.meta?.supplementsLastReset || '',
        fitnessLastReset: saved.meta?.fitnessLastReset || ''
      }
    };

    return merged;
  } catch (error) {
    return structuredClone(defaultState);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetSupplementsIfNeeded() {
  const todayKey = getDateKey();
  if (state.meta.supplementsLastReset !== todayKey) {
    state.supplements = state.supplements.map((item) => ({ ...item, checked: false, skip: false }));
    state.meta.supplementsLastReset = todayKey;
    saveState();
  }
}

function resetFitnessIfNeeded() {
  const weekKey = getWeekKey();
  if (state.meta.fitnessLastReset !== weekKey) {
    state.fitness = state.fitness.map((item) => ({ ...item, checked: false, skip: false }));
    state.meta.fitnessLastReset = weekKey;
    saveState();
  }
}

function syncSettingsUI() {
  if (!elements.ageInput) return;
  elements.ageInput.value = state.settings.age;
  elements.heightInput.value = state.settings.height;
  elements.weightInput.value = state.settings.weight;
  elements.bodyFatInput.value = state.settings.bodyFat;
  elements.ageChip.textContent = `女 ${state.settings.age} 岁`;
}

function applySettings() {
  state.settings.age = Number(elements.ageInput.value) || 39;
  state.settings.height = Number(elements.heightInput.value) || 160;
  state.settings.weight = Number(elements.weightInput.value) || 120;
  state.settings.bodyFat = Number(elements.bodyFatInput.value) || 30;
  syncSettingsUI();
  saveState();
}

function autoResetCheck() {
  const now = new Date();
  const todayKey = getDateKey(now);
  const weekKey = getWeekKey(now);

  if (state.meta.supplementsLastReset !== todayKey) {
    state.supplements = state.supplements.map((item) => ({ ...item, checked: false, skip: false }));
    state.meta.supplementsLastReset = todayKey;
  }

  if (state.meta.fitnessLastReset !== weekKey) {
    state.fitness = state.fitness.map((item) => ({ ...item, checked: false, skip: false }));
    state.meta.fitnessLastReset = weekKey;
  }

  if (state.meta.supplementsLastReset !== todayKey || state.meta.fitnessLastReset !== weekKey) {
    saveState();
    render();
  }
}

function resetThisWeek() {
  state.fitness = state.fitness.map((item) => ({ ...item, checked: false, skip: false }));
  state.supplements = state.supplements.map((item) => ({ ...item, checked: false, skip: false }));
  state.meta.fitnessLastReset = getWeekKey();
  state.meta.supplementsLastReset = getDateKey();
  saveState();
  render();
}

function initialize() {
  resetSupplementsIfNeeded();
  resetFitnessIfNeeded();
  syncSettingsUI();
  render();
  setInterval(autoResetCheck, 60000);
}

function toggleTab(target) {
  elements.tabs.forEach((button) => {
    button.classList.toggle('active', button.dataset.tab === target);
  });

  elements.panels.forEach((panel) => {
    panel.classList.toggle('active', panel.id === `${target}Panel`);
  });
}

function renderItem(item, type) {
  const card = document.createElement('div');
  const finished = item.checked && !item.skip;
  card.className = `item-card ${finished ? 'complete' : ''} ${item.skip ? 'skip' : ''}`;

  card.innerHTML = `
    <div class="item-top">
      <div class="item-name">
        <span class="item-dot"></span>
        <span>${item.label}</span>
      </div>
      <span class="item-tag">${item.tag}</span>
    </div>
    <div class="item-actions">
      <label class="check-status">
        <input type="checkbox" data-type="${type}" data-id="${item.id}" ${item.checked && !item.skip ? 'checked' : ''} ${item.skip ? 'disabled' : ''} />
        <span>${item.skip ? '生理期不打卡' : '已完成'}</span>
      </label>
      <button class="skip-btn ${item.skip ? 'active' : ''}" type="button" data-type="${type}" data-id="${item.id}">
        ${item.skip ? '已跳过' : '生理期不打卡'}
      </button>
    </div>
  `;

  return card;
}

function getTodayMessage() {
  const now = new Date();
  const dayIndex = now.getDay();
  const todayLabel = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][dayIndex] || '今天';

  if (dayIndex === 2 || dayIndex === 4) {
    return `${todayLabel}是爬坡健身日：先热身 10 分钟，再完成建议有氧时长，保持低强度且呼吸稳定。`;
  }

  if (dayIndex === 3 || dayIndex === 5) {
    return `${todayLabel}是无氧健身日：优先做力量训练，注意动作控制，结束后补充水分。`;
  }

  if (dayIndex === 0 || dayIndex === 6) {
    return `${todayLabel}为恢复日：适度步行和拉伸，保健品按时间分配，不要急于补过量。`;
  }

  return `${todayLabel}的重点是保持节奏：按时吃保健品，避免同时服用补铁和钙片。`;
}

function renderWeekChart() {
  const labels = ['一', '二', '三', '四', '五', '六', '日'];
  const items = [...state.fitness, ...state.supplements];
  const done = items.filter((item) => item.checked && !item.skip).length;
  const total = items.length;
  const basePercent = total === 0 ? 0 : Math.round((done / total) * 100);

  elements.weekChart.innerHTML = labels.map((label) => {
    const value = Math.max(0, Math.min(100, basePercent));
    return `
      <div class="bar-group">
        <span class="bar-value">${value}%</span>
        <span class="bar" style="height:${value}%"></span>
        <small>${label}</small>
      </div>
    `;
  }).join('');

  elements.chartPercent.textContent = `${basePercent}%`;
}

function render() {
  elements.fitnessList.innerHTML = '';
  elements.supplementList.innerHTML = '';

  state.fitness.forEach((item) => elements.fitnessList.appendChild(renderItem(item, 'fitness')));
  state.supplements.forEach((item) => elements.supplementList.appendChild(renderItem(item, 'supplement')));

  const items = [...state.fitness, ...state.supplements];
  const done = items.filter((item) => item.checked && !item.skip).length;
  const skipped = items.filter((item) => item.skip).length;
  const percent = Math.round((done / items.length) * 100);

  if (elements.progressBadge) {
    elements.progressBadge.textContent = `${done}/${items.length}`;
  }
  if (elements.progressBar) {
    elements.progressBar.style.width = `${percent}%`;
  }
  if (elements.progressText) {
    elements.progressText.textContent = skipped > 0
      ? `已完成 ${done} 项，生理期未打卡 ${skipped} 项`
      : `已完成 ${done} 项，继续保持稳健节奏`;
  }
  if (elements.todayTip) {
    elements.todayTip.textContent = getTodayMessage();
  }
  if (elements.weekChart) {
    renderWeekChart();
  }
}

function updateCheckbox(type, id, checked) {
  const list = state[type];
  const item = list.find((entry) => entry.id === id);
  if (!item) return;

  item.checked = checked;
  if (checked) item.skip = false;
  saveState();
  render();
}

function updateSkip(type, id) {
  const list = state[type];
  const item = list.find((entry) => entry.id === id);
  if (!item) return;

  item.skip = !item.skip;
  if (item.skip) item.checked = false;
  saveState();
  render();
}

const pageState = {
  currentPage: 0,
  totalPages: 3
};

function initializePageNav() {
  const pages = Array.from(document.querySelectorAll('.page'));
  const dots = Array.from(document.querySelectorAll('.page-dot'));
  const prevBtn = document.querySelector('#prevPageBtn');
  const nextBtn = document.querySelector('#nextPageBtn');

  if (!pages.length || !prevBtn || !nextBtn) return;

  function syncPageUI() {
    pages.forEach((page, index) => page.classList.toggle('active', index === pageState.currentPage));
    dots.forEach((dot, index) => dot.classList.toggle('active', index === pageState.currentPage));
    prevBtn.disabled = pageState.currentPage === 0;
    nextBtn.textContent = pageState.currentPage === pageState.totalPages - 1 ? '完成' : '下一页';
  }

  prevBtn.addEventListener('click', () => {
    if (pageState.currentPage > 0) {
      pageState.currentPage -= 1;
      syncPageUI();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (pageState.currentPage < pageState.totalPages - 1) {
      pageState.currentPage += 1;
      syncPageUI();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      pageState.currentPage = Number(dot.dataset.page);
      syncPageUI();
    });
  });

  syncPageUI();
}

document.addEventListener('click', (event) => {
  const tabButton = event.target.closest('.tab-btn');
  if (tabButton) {
    toggleTab(tabButton.dataset.tab);
    return;
  }

  const skipButton = event.target.closest('.skip-btn');
  if (skipButton) {
    updateSkip(skipButton.dataset.type, skipButton.dataset.id);
    return;
  }

  if (event.target.closest('#resetWeekBtn')) {
    const confirmed = window.confirm('确定要重置本周所有打卡记录吗？');
    if (confirmed) {
      resetThisWeek();
    }
  }
});

document.addEventListener('change', (event) => {
  const checkbox = event.target.closest('input[type="checkbox"]');
  if (checkbox) {
    updateCheckbox(checkbox.dataset.type, checkbox.dataset.id, checkbox.checked);
    return;
  }

  if (event.target === elements.ageInput || event.target === elements.heightInput || event.target === elements.weightInput || event.target === elements.bodyFatInput) {
    applySettings();
  }
});

elements.tabs.forEach((button) => {
  button.addEventListener('click', () => toggleTab(button.dataset.tab));
});

if (elements.resetWeekBtn) {
  elements.resetWeekBtn.addEventListener('click', () => {
    const confirmed = window.confirm('确定要重置本周所有打卡记录吗？');
    if (confirmed) {
      resetThisWeek();
    }
  });
}

initializePageNav();
initialize();
