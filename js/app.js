// MenuKIDS Mobile main controller application logic

// Constants
const POPULAR_INGREDIENTS = [
  { name: 'huevo', emoji: '🥚', category: 'dairy' },
  { name: 'plátano', emoji: '🍌', category: 'fruit' },
  { name: 'avena', emoji: '🌾', category: 'pantry' },
  { name: 'brócoli', emoji: '🥦', category: 'veggie' },
  { name: 'pollo', emoji: '🍗', category: 'meat' },
  { name: 'yogur', emoji: '🥛', category: 'dairy' },
  { name: 'queso', emoji: '🧀', category: 'dairy' },
  { name: 'manzana', emoji: '🍎', category: 'fruit' },
  { name: 'espinaca', emoji: '🥬', category: 'veggie' },
  { name: 'leche', emoji: '🥛', category: 'dairy' },
  { name: 'aguacate', emoji: '🥑', category: 'veggie' },
  { name: 'fresas', emoji: '🍓', category: 'fruit' },
  { name: 'pan', emoji: '🍞', category: 'pantry' },
  { name: 'dátil', emoji: '🌴', category: 'pantry' },
  { name: 'pavo', emoji: '🦃', category: 'meat' },
  { name: 'tomate', emoji: '🍅', category: 'veggie' },
  { name: 'zanahoria', emoji: '🥕', category: 'veggie' },
  { name: 'pescado', emoji: '🐟', category: 'meat' }
];

const DAYS = [
  { id: 'lunes', name: 'lunes', short: 'LUN' },
  { id: 'martes', name: 'martes', short: 'MAR' },
  { id: 'miercoles', name: 'miércoles', short: 'MIÉ' },
  { id: 'jueves', name: 'jueves', short: 'JUE' },
  { id: 'viernes', name: 'viernes', short: 'VIE' },
  { id: 'sabado', name: 'sábado', short: 'SÁB' },
  { id: 'domingo', name: 'domingo', short: 'DOM' }
];

const SLOTS = [
  { id: 'desayuno', name: 'Desayuno', emoji: '🍳' },
  { id: 'almuerzo', name: 'Almuerzo', emoji: '🍲' },
  { id: 'cena', name: 'Cena', emoji: '🍝' }
];

// Mobile State Management
let activePanel = 'recipes-panel';
let categoryFilter = 'all';
let searchQuery = '';

let pickyEatersFilter = false;
let airfryerFilter = false;
let zerocookFilter = false;

let selectedFridgeIngredients = [];
let customFridgeIngredients = [];

let expandedDays = ['lunes']; // Monday open by default

let plannerState = {
  'lunes-desayuno': null, 'lunes-almuerzo': null, 'lunes-cena': null,
  'martes-desayuno': null, 'martes-almuerzo': null, 'martes-cena': null,
  'miercoles-desayuno': null, 'miercoles-almuerzo': null, 'miercoles-cena': null,
  'jueves-desayuno': null, 'jueves-almuerzo': null, 'jueves-cena': null,
  'viernes-desayuno': null, 'viernes-almuerzo': null, 'viernes-cena': null,
  'sabado-desayuno': null, 'sabado-almuerzo': null, 'sabado-cena': null,
  'domingo-desayuno': null, 'domingo-almuerzo': null, 'domingo-cena': null
};

// Initializer
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupSearchAndCategories();
  setupGlobalFilters();
  setupFridgeFinder();
  setupPlanner();
  setupBottomSheets();
  
  // Render Initial state
  renderRecipes();
});

// 1. TABS NAVIGATION CONTROL
function setupNavigation() {
  const tabs = document.querySelectorAll('.tab-item[data-target]');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-target');
      
      // Update Tab active classes
      tabs.forEach(t => t.classList.toggle('active', t === tab));
      
      // Switch view panel
      document.querySelectorAll('.view-panel').forEach(panel => {
        panel.classList.toggle('active', panel.id === target);
      });
      
      activePanel = target;
      
      // Render targets
      if (target === 'recipes-panel') {
        renderRecipes();
      } else if (target === 'fridge-panel') {
        renderFridgeIngredients();
        searchFridgeRecipes();
      } else if (target === 'planner-panel') {
        renderPlanner();
      }
      
      // Scroll to top
      const contentEl = document.querySelector('.app-content');
      if (contentEl) {
        contentEl.scrollTop = 0;
      }
    });
  });
}

// 2. RECIPES LIST LOGIC
function setupSearchAndCategories() {
  const searchInput = document.getElementById('mobile-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderRecipes();
    });
  }
  
  const categoryChipsContainer = document.getElementById('mobile-categories-container');
  if (categoryChipsContainer) {
    categoryChipsContainer.addEventListener('click', (e) => {
      const chip = e.target.closest('.category-chip');
      if (!chip) return;
      
      document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      categoryFilter = chip.getAttribute('data-category');
      renderRecipes();
    });
  }
}

function getFilteredRecipes() {
  return window.RECIPES.filter(recipe => {
    // 1. Category filter
    if (categoryFilter !== 'all' && recipe.category !== categoryFilter) {
      return false;
    }
    
    // 2. Text Search
    if (searchQuery !== '') {
      const nameMatch = recipe.name.toLowerCase().includes(searchQuery);
      const realNameMatch = recipe.realName.toLowerCase().includes(searchQuery);
      const ingredientMatch = recipe.ingredients.some(ing => ing.name.toLowerCase().includes(searchQuery));
      if (!nameMatch && !realNameMatch && !ingredientMatch) {
        return false;
      }
    }
    
    // 3. Picky Eaters
    if (pickyEatersFilter && !recipe.pickyEaters) {
      return false;
    }
    
    // 4. Cook Mode
    if (airfryerFilter && recipe.cookMode !== 'airfryer') {
      return false;
    }
    if (zerocookFilter && recipe.cookMode !== 'zero-cook') {
      return false;
    }
    
    return true;
  });
}

function renderRecipes() {
  const container = document.getElementById('mobile-recipes-list');
  if (!container) return;
  
  const filtered = getFilteredRecipes();
  
  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem; color: var(--text-secondary);">
        <p style="font-size: 2.5rem; margin-bottom: 0.5rem;">🔎</p>
        <h4>No hay recetas que coincidan</h4>
        <p style="font-size: 0.85rem; margin-top: 0.25rem;">Intenta cambiar los filtros o escribir algo más.</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = filtered.map(recipe => {
    const pickyBadge = recipe.pickyEaters ? `<span class="card-mini-badge" title="Picky Eaters">🤫</span>` : '';
    const airfryerBadge = recipe.cookMode === 'airfryer' ? `<span class="card-mini-badge" title="Freidora de Aire">💨</span>` : '';
    const zerocookBadge = recipe.cookMode === 'zero-cook' ? `<span class="card-mini-badge" title="Cero Cocción">🧊</span>` : '';
    
    return `
      <article class="mobile-recipe-card" onclick="openRecipeSheet('${recipe.id}')">
        <div class="card-media">
          <span class="card-emoji">${recipe.image}</span>
          <span class="card-tag ${recipe.category}">${formatCategory(recipe.category)}</span>
          <div class="card-badge-container">
            ${pickyBadge}
            ${airfryerBadge}
            ${zerocookBadge}
          </div>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span>⏱️ ${recipe.time} min</span>
            <span>🍽️ ${recipe.difficulty}</span>
          </div>
          <h3 class="card-title">${recipe.name}</h3>
          <p class="card-subtitle">${recipe.realName}</p>
          <div class="card-nutrition-tags">
            ${recipe.nutritionTags.slice(0, 2).map(tag => `<span class="card-nutrition-pill">${tag}</span>`).join('')}
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function formatCategory(cat) {
  switch(cat) {
    case 'desayuno': return 'Desayuno';
    case 'almuerzo': return 'Almuerzo';
    case 'cena': return 'Cena';
    case 'jugos-batidos': return 'Batido';
    case 'reposteria': return 'Postre';
    default: return cat;
  }
}

// 3. GLOBAL FILTERS CONTROL
function setupGlobalFilters() {
  const filterBtn = document.getElementById('open-filters-btn');
  if (filterBtn) {
    filterBtn.addEventListener('click', () => {
      openBottomSheet('sheet-filters');
    });
  }
  
  const pickyItem = document.getElementById('filter-mobile-picky');
  const airfryerItem = document.getElementById('filter-mobile-airfryer');
  const zerocookItem = document.getElementById('filter-mobile-zerocook');
  
  pickyItem.addEventListener('click', () => {
    pickyEatersFilter = !pickyEatersFilter;
    pickyItem.classList.toggle('active', pickyEatersFilter);
    showToast(pickyEatersFilter ? 'Picky Eaters: Activado' : 'Picky Eaters: Desactivado');
    refreshUI();
  });
  
  airfryerItem.addEventListener('click', () => {
    airfryerFilter = !airfryerFilter;
    airfryerItem.classList.toggle('active', airfryerFilter);
    if (airfryerFilter && zerocookFilter) {
      zerocookFilter = false;
      zerocookItem.classList.remove('active');
    }
    showToast(airfryerFilter ? 'Solo Freidora de Aire' : 'Filtro de freidora removido');
    refreshUI();
  });
  
  zerocookItem.addEventListener('click', () => {
    zerocookFilter = !zerocookFilter;
    zerocookItem.classList.toggle('active', zerocookFilter);
    if (zerocookFilter && airfryerFilter) {
      airfryerFilter = false;
      airfryerItem.classList.remove('active');
    }
    showToast(zerocookFilter ? 'Solo Cero Cocción' : 'Filtro de cero cocción removido');
    refreshUI();
  });
}

function refreshUI() {
  if (activePanel === 'recipes-panel') {
    renderRecipes();
  } else if (activePanel === 'fridge-panel') {
    searchFridgeRecipes();
  } else if (activePanel === 'planner-panel') {
    renderPlanner();
  }
}

// 4. FRIDGE FINDER CONTROL
function setupFridgeFinder() {
  const addCustomBtn = document.getElementById('mobile-btn-add-custom');
  const customInput = document.getElementById('mobile-custom-input');
  
  if (addCustomBtn && customInput) {
    addCustomBtn.addEventListener('click', addCustomIngredient);
    customInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addCustomIngredient();
    });
  }
}

function addCustomIngredient() {
  const input = document.getElementById('mobile-custom-input');
  const value = input.value.trim().toLowerCase();
  
  if (!value) return;
  
  const total = selectedFridgeIngredients.length + customFridgeIngredients.length;
  if (total >= 5) {
    showToast('Máximo 5 ingredientes seleccionados');
    return;
  }
  
  const isPopular = POPULAR_INGREDIENTS.find(i => i.name === value);
  if (isPopular) {
    if (!selectedFridgeIngredients.includes(value)) {
      selectedFridgeIngredients.push(value);
      showToast(`Añadido: ${value}`);
    } else {
      showToast('Ya está seleccionado');
    }
  } else {
    if (!customFridgeIngredients.includes(value)) {
      customFridgeIngredients.push(value);
      showToast(`Añadido: ${value}`);
    } else {
      showToast('Ya está seleccionado');
    }
  }
  
  input.value = '';
  renderFridgeIngredients();
  searchFridgeRecipes();
}

function renderFridgeIngredients() {
  const container = document.getElementById('mobile-fridge-grid');
  if (!container) return;
  
  const total = selectedFridgeIngredients.length + customFridgeIngredients.length;
  document.getElementById('mobile-fridge-count').innerText = `${total} / 5`;
  
  let html = '';
  
  // Render popular
  POPULAR_INGREDIENTS.forEach(ing => {
    const isChecked = selectedFridgeIngredients.includes(ing.name);
    html += `
      <div>
        <input type="checkbox" id="m-pop-${ing.name}" class="fridge-checkbox" 
               ${isChecked ? 'checked' : ''} onchange="togglePopularIngredient('${ing.name}')">
        <label for="m-pop-${ing.name}" class="mobile-ingredient-chip">
          <span class="mobile-ingredient-chip-icon">${ing.emoji}</span>
          <span class="mobile-ingredient-chip-name">${ing.name}</span>
        </label>
      </div>
    `;
  });
  
  // Render custom
  customFridgeIngredients.forEach(name => {
    html += `
      <div>
        <input type="checkbox" id="m-cust-${name}" class="fridge-checkbox" checked
               onchange="removeCustomIngredient('${name}')">
        <label for="m-cust-${name}" class="mobile-ingredient-chip" style="background-color: var(--accent-honey-light); border-color: var(--accent-honey);">
          <span class="mobile-ingredient-chip-icon">🏷️</span>
          <span class="mobile-ingredient-chip-name">${name}</span>
        </label>
      </div>
    `;
  });
  
  container.innerHTML = html;
}

function togglePopularIngredient(name) {
  const index = selectedFridgeIngredients.indexOf(name);
  const total = selectedFridgeIngredients.length + customFridgeIngredients.length;
  
  if (index === -1) {
    if (total >= 5) {
      showToast('Máximo 5 ingredientes seleccionados');
      renderFridgeIngredients();
      return;
    }
    selectedFridgeIngredients.push(name);
  } else {
    selectedFridgeIngredients.splice(index, 1);
  }
  
  renderFridgeIngredients();
  searchFridgeRecipes();
}

function removeCustomIngredient(name) {
  const index = customFridgeIngredients.indexOf(name);
  if (index !== -1) {
    customFridgeIngredients.splice(index, 1);
  }
  renderFridgeIngredients();
  searchFridgeRecipes();
}

function searchFridgeRecipes() {
  const container = document.getElementById('mobile-fridge-results-list');
  const statusEl = document.getElementById('mobile-results-status');
  if (!container) return;
  
  const allSelected = [...selectedFridgeIngredients, ...customFridgeIngredients];
  
  if (allSelected.length === 0) {
    statusEl.innerText = 'Sin ingredientes';
    container.innerHTML = `
      <div style="text-align: center; padding: 2.5rem 1rem; color: var(--text-secondary);">
        <p style="font-size: 2.5rem; margin-bottom: 0.5rem;">🥕</p>
        <p style="font-size: 0.85rem;">Marca arriba tus ingredientes para ver recetas.</p>
      </div>
    `;
    return;
  }
  
  let matching = [];
  
  window.RECIPES.forEach(recipe => {
    let matched = [];
    
    recipe.ingredients.forEach(recipeIng => {
      const recipeIngName = recipeIng.name.toLowerCase();
      allSelected.forEach(sel => {
        if (recipeIngName.includes(sel) || sel.includes(recipeIngName)) {
          if (!matched.includes(recipeIng.name)) {
            matched.push(recipeIng.name);
          }
        }
      });
    });
    
    if (matched.length > 0) {
      matching.push({
        recipe: recipe,
        matchesCount: matched.length,
        matchedNames: matched
      });
    }
  });
  
  // Sort
  matching.sort((a, b) => {
    if (b.matchesCount !== a.matchesCount) {
      return b.matchesCount - a.matchesCount;
    }
    return a.recipe.time - b.recipe.time;
  });
  
  // Filters
  if (pickyEatersFilter) matching = matching.filter(m => m.recipe.pickyEaters);
  if (airfryerFilter) matching = matching.filter(m => m.recipe.cookMode === 'airfryer');
  if (zerocookFilter) matching = matching.filter(m => m.recipe.cookMode === 'zero-cook');
  
  if (matching.length === 0) {
    statusEl.innerText = '0 encontradas';
    container.innerHTML = `
      <div style="text-align: center; padding: 2rem 1rem; color: var(--text-secondary);">
        <p style="font-size: 0.85rem;">No se encontraron recetas con estos ingredientes.</p>
      </div>
    `;
    return;
  }
  
  statusEl.innerText = `${matching.length} sugeridas`;
  
  container.innerHTML = matching.map(m => {
    const r = m.recipe;
    return `
      <div class="mobile-recipe-card" onclick="openRecipeSheet('${r.id}')" style="flex-direction: row; align-items: center; padding: 0.75rem; gap: 1rem;">
        <div class="card-media" style="width: 70px; height: 70px; border-radius: var(--radius-sm); flex-shrink: 0; background: var(--bg-primary);">
          <span class="card-emoji" style="font-size: 2.2rem;">${r.image}</span>
        </div>
        <div style="flex-grow: 1;">
          <h4 class="card-title" style="font-size: 0.95rem; margin-bottom: 0.15rem;">${r.name}</h4>
          <p style="font-size: 0.72rem; color: var(--accent-mint); font-weight: 700;">
            Tienes: ${m.matchedNames.join(', ')}
          </p>
        </div>
        <div style="font-size: 0.7rem; font-weight: 800; background: var(--accent-mint-light); color: var(--accent-mint); padding: 0.25rem 0.5rem; border-radius: var(--radius-sm);">
          ${m.matchesCount}/${r.ingredients.length}
        </div>
      </div>
    `;
  }).join('');
}

// 5. PLANNER TAB CONTROL
function setupPlanner() {
  const generateBtn = document.getElementById('mobile-btn-generate');
  const showListBtn = document.getElementById('mobile-btn-show-list');
  const showListNav = document.getElementById('mobile-btn-show-list');
  
  if (generateBtn) generateBtn.addEventListener('click', autogenerateMenu);
  if (showListBtn) showListBtn.addEventListener('click', openShoppingSheet);
}

function renderPlanner() {
  const container = document.getElementById('mobile-planner-days');
  if (!container) return;
  
  container.innerHTML = DAYS.map(day => {
    const isExpanded = expandedDays.includes(day.id);
    let slotsHtml = '';
    
    SLOTS.forEach(slot => {
      const stateKey = `${day.id}-${slot.id}`;
      const recipeId = plannerState[stateKey];
      
      if (recipeId) {
        const recipe = window.RECIPES.find(r => r.id === recipeId);
        if (recipe) {
          slotsHtml += `
            <div class="mobile-meal-slot mobile-meal-slot-filled ${slot.id}" onclick="handleSlotTap(event, '${stateKey}', '${recipe.id}')">
              <div>
                <span class="mobile-meal-slot-label">${slot.emoji} ${slot.name}</span>
                <div class="mobile-meal-slot-title">${recipe.name}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span class="mobile-meal-slot-qty">⏱️ ${recipe.time}'</span>
                <button class="btn-delete-mobile-meal" onclick="removeMealSlot(event, '${stateKey}')">×</button>
              </div>
            </div>
          `;
        } else {
          slotsHtml += renderEmptySlot(day.id, slot);
        }
      } else {
        slotsHtml += renderEmptySlot(day.id, slot);
      }
    });
    
    return `
      <div class="mobile-day-card ${isExpanded ? 'expanded' : ''}" id="day-card-${day.id}">
        <div class="mobile-day-header" onclick="toggleDayAccordion('${day.id}')">
          <h4>📅 ${day.name}</h4>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span>${day.short}</span>
            <svg class="mobile-day-chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>
        <div class="mobile-day-body" style="max-height: ${isExpanded ? '400px' : '0'};">
          ${slotsHtml}
        </div>
      </div>
    `;
  }).join('');
}

function renderEmptySlot(dayId, slot) {
  const stateKey = `${dayId}-${slot.id}`;
  return `
    <div class="mobile-meal-slot" onclick="openSlotSheet(event, '${stateKey}', '${slot.id}')">
      <span class="mobile-meal-slot-label">${slot.emoji} ${slot.name}</span>
      <span class="mobile-meal-slot-empty">+ Añadir comida</span>
    </div>
  `;
}

function toggleDayAccordion(dayId) {
  const index = expandedDays.indexOf(dayId);
  if (index === -1) {
    expandedDays.push(dayId);
  } else {
    expandedDays.splice(index, 1);
  }
  renderPlanner();
}

function handleSlotTap(e, stateKey, recipeId) {
  if (e.target.classList.contains('btn-delete-mobile-meal')) return;
  openRecipeSheet(recipeId);
}

function removeMealSlot(e, stateKey) {
  e.stopPropagation();
  plannerState[stateKey] = null;
  renderPlanner();
  updateShoppingBadge();
  showToast('Comida removida del plan');
}

function openSlotSheet(e, stateKey, slotId) {
  e.stopPropagation();
  
  // Create a bottom-sheet on-the-fly or open an inline modal selection sheet
  // Let's open the recipe sheet containing list of valid meals
  const matchingRecipes = window.RECIPES.filter(recipe => {
    if (slotId === 'desayuno') {
      return recipe.category === 'desayuno' || recipe.category === 'jugos-batidos';
    } else if (slotId === 'almuerzo') {
      return recipe.category === 'almuerzo' || recipe.category === 'cena';
    } else if (slotId === 'cena') {
      return recipe.category === 'cena' || recipe.category === 'almuerzo';
    }
    return recipe.category === slotId;
  });
  
  const contentContainer = document.getElementById('sheet-recipe-content');
  const modal = document.getElementById('sheet-recipe-detail');
  if (!contentContainer || !modal) return;
  
  document.querySelector('#sheet-recipe-detail .bottom-sheet-header h3').innerText = 'Seleccionar Comida';
  
  contentContainer.innerHTML = `
    <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 1rem;">Toca la receta para asignarla a este espacio:</p>
    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
      ${matchingRecipes.map(r => `
        <div class="mobile-recipe-card" onclick="selectRecipeForSlot('${stateKey}', '${r.id}')" style="flex-direction: row; align-items: center; padding: 0.75rem; gap: 1rem;">
          <div class="card-media" style="width: 50px; height: 50px; border-radius: var(--radius-sm); flex-shrink: 0; background: var(--bg-primary);">
            <span class="card-emoji" style="font-size: 1.8rem;">${r.image}</span>
          </div>
          <div style="flex-grow: 1;">
            <h4 class="card-title" style="font-size: 0.9rem; margin-bottom: 0.1rem;">${r.name}</h4>
            <span class="card-meta" style="font-size: 0.7rem;">⏱️ ${r.time} min | ${r.difficulty}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  
  openBottomSheet('sheet-recipe-detail');
}

function selectRecipeForSlot(stateKey, recipeId) {
  plannerState[stateKey] = recipeId;
  closeBottomSheet('sheet-recipe-detail');
  renderPlanner();
  updateShoppingBadge();
  showToast('Comida planificada');
}

function autogenerateMenu() {
  const breakfasts = window.RECIPES.filter(r => r.category === 'desayuno');
  const lunches = window.RECIPES.filter(r => r.category === 'almuerzo');
  const dinners = window.RECIPES.filter(r => r.category === 'cena');
  
  DAYS.forEach(day => {
    if (breakfasts.length > 0) {
      const idx = Math.floor(Math.random() * breakfasts.length);
      plannerState[`${day.id}-desayuno`] = breakfasts[idx].id;
    }
    if (lunches.length > 0) {
      const idx = Math.floor(Math.random() * lunches.length);
      plannerState[`${day.id}-almuerzo`] = lunches[idx].id;
    }
    if (dinners.length > 0) {
      const idx = Math.floor(Math.random() * dinners.length);
      plannerState[`${day.id}-cena`] = dinners[idx].id;
    }
  });
  
  renderPlanner();
  updateShoppingBadge();
  showToast('🔄 Menú semanal autogenerado');
}

function updateShoppingBadge() {
  const activeCount = Object.values(plannerState).filter(id => id !== null).length;
  const badge = document.getElementById('shopping-badge');
  if (badge) {
    if (activeCount > 0) {
      badge.innerText = activeCount;
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  }
}

// 6. SHOPPING LIST LOGIC
function openShoppingSheet() {
  const container = document.getElementById('mobile-shopping-items');
  if (!container) return;
  
  const scheduledRecipeIds = Object.values(plannerState).filter(id => id !== null);
  
  if (scheduledRecipeIds.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem; color: var(--text-secondary);">
        <p style="font-size: 2.5rem; margin-bottom: 0.5rem;">🧺</p>
        <h4>Tu planificador está vacío</h4>
        <p style="font-size: 0.82rem; margin-top: 0.25rem;">Autogenera un menú o planifica comidas individuales primero.</p>
      </div>
    `;
    openBottomSheet('sheet-shopping');
    return;
  }
  
  const ingredientsMap = {};
  
  scheduledRecipeIds.forEach(recipeId => {
    const recipe = window.RECIPES.find(r => r.id === recipeId);
    if (!recipe) return;
    
    recipe.ingredients.forEach(ing => {
      const key = ing.name.toLowerCase().trim();
      if (!ingredientsMap[key]) {
        ingredientsMap[key] = {
          name: ing.name,
          amounts: []
        };
      }
      ingredientsMap[key].amounts.push(ing.amount);
    });
  });
  
  // Categorize
  const categories = {
    'verduras_frutas': { title: '🥬 Frutas y Verduras', items: [] },
    'lacteos_huevos': { title: '🥚 Lácteos y Huevos', items: [] },
    'carnes_pescados': { title: '🍗 Carnes y Pescados', items: [] },
    'despensa': { title: '🌾 Despensa y Varios', items: [] }
  };
  
  const vegFruitKeywords = ['espinaca', 'brócoli', 'plátano', 'fresas', 'manzana', 'aguacate', 'tomate', 'cherry', 'piña', 'mango', 'zanahoria', 'limón', 'naranja', 'lechuga', 'pimiento', 'ajo', 'hinojo', 'remolacha', 'guayaba', 'kiwi', 'arándanos', 'rábanos', 'colinabo', 'col', 'jícama', 'apio', 'rúcula', 'membrillo', 'chirivía', 'calabaza', 'calabacín', 'higos', 'melón', 'pera', 'durazno', 'albaricoques', 'grosella', 'uvas', 'menta', 'cilantro', 'patata'];
  const meatFishKeywords = ['pollo', 'pavo', 'jamón', 'pescado', 'merluza', 'carne', 'atún'];
  const dairyKeywords = ['huevo', 'queso', 'yogur', 'mozzarella', 'parmesano', 'cheddar', 'leche', 'crema', 'quesito'];
  
  Object.values(ingredientsMap).forEach(item => {
    const nameLower = item.name.toLowerCase();
    const consolidatedQty = consolidateQty(item.amounts);
    
    const groceryItem = {
      name: item.name,
      qtyText: consolidatedQty
    };
    
    if (vegFruitKeywords.some(kw => nameLower.includes(kw))) {
      categories['verduras_frutas'].items.push(groceryItem);
    } else if (meatFishKeywords.some(kw => nameLower.includes(kw))) {
      categories['carnes_pescados'].items.push(groceryItem);
    } else if (dairyKeywords.some(kw => nameLower.includes(kw))) {
      categories['lacteos_huevos'].items.push(groceryItem);
    } else {
      categories['despensa'].items.push(groceryItem);
    }
  });
  
  let html = '';
  
  Object.keys(categories).forEach(catKey => {
    const cat = categories[catKey];
    if (cat.items.length === 0) return;
    
    html += `
      <div class="shopping-category" style="margin-bottom: 1.25rem;">
        <h4 class="shopping-category-title" style="font-size: 0.9rem; color: var(--text-secondary); margin-bottom: 0.5rem; text-transform: uppercase; border-bottom: 1.5px solid var(--bg-primary); padding-bottom: 0.25rem;">${cat.title}</h4>
        ${cat.items.map(item => `
          <div class="shopping-item" style="display: flex; justify-content: space-between; align-items: center; padding: 0.35rem 0; font-size: 0.9rem;">
            <label class="shopping-item-name" style="display: flex; align-items: center; gap: 0.5rem;">
              <input type="checkbox" style="width: 17px; height: 17px;">
              <span style="text-transform: capitalize;">${item.name}</span>
            </label>
            <span class="shopping-item-qty" style="font-size: 0.75rem; background: var(--bg-primary); padding: 0.15rem 0.5rem; border-radius: var(--radius-sm); font-weight: 700; color: var(--text-secondary);">${item.qtyText}</span>
          </div>
        `).join('')}
      </div>
    `;
  });
  
  container.innerHTML = html;
  openBottomSheet('sheet-shopping');
}

function consolidateQty(amounts) {
  let sumUnidades = 0;
  let hasUnidades = false;
  let other = [];
  
  amounts.forEach(amt => {
    const match = amt.match(/^(\d+(?:\.\d+)?)\s*unidad(?:es)?/i);
    if (match) {
      sumUnidades += parseFloat(match[1]);
      hasUnidades = true;
    } else {
      other.push(amt);
    }
  });
  
  let parts = [];
  if (hasUnidades) parts.push(`${sumUnidades} ud.`);
  
  if (other.length > 0) {
    const freq = {};
    other.forEach(x => freq[x] = (freq[x] || 0) + 1);
    Object.keys(freq).forEach(text => {
      if (freq[text] > 1) {
        parts.push(`${text} (x${freq[text]})`);
      } else {
        parts.push(text);
      }
    });
  }
  
  return parts.join(' + ');
}

// 7. BOTTOM SHEETS CONTROL (SLIDE-UP SHEETS)
function setupBottomSheets() {
  const closeRecipeBtn = document.getElementById('close-recipe-sheet-btn');
  const closeFiltersBtn = document.getElementById('close-filters-sheet-btn');
  const closeShoppingBtn = document.getElementById('close-shopping-sheet-btn');
  
  if (closeRecipeBtn) closeRecipeBtn.addEventListener('click', () => closeBottomSheet('sheet-recipe-detail'));
  if (closeFiltersBtn) closeFiltersBtn.addEventListener('click', () => closeBottomSheet('sheet-filters'));
  if (closeShoppingBtn) closeShoppingBtn.addEventListener('click', () => closeBottomSheet('sheet-shopping'));
  
  // Backdrop click closes sheet
  document.querySelectorAll('.bottom-sheet').forEach(sheet => {
    const backdrop = sheet.querySelector('.bottom-sheet-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', () => {
        closeBottomSheet(sheet.id);
      });
    }
  });
  
  // Shopping cart button in top header
  const openShoppingBtn = document.getElementById('open-shopping-btn');
  if (openShoppingBtn) openShoppingBtn.addEventListener('click', openShoppingSheet);
  
  // Action buttons inside Shopping sheet
  const copyBtn = document.getElementById('mobile-btn-copy-shopping');
  const printBtn = document.getElementById('mobile-btn-print-shopping');
  
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const list = [];
      document.querySelectorAll('#mobile-shopping-items .shopping-item').forEach(item => {
        const name = item.querySelector('.shopping-item-name span').innerText;
        const qty = item.querySelector('.shopping-item-qty').innerText;
        list.push(`- [ ] ${name}: ${qty}`);
      });
      if (list.length === 0) {
        showToast('Lista vacía');
        return;
      }
      navigator.clipboard.writeText(`MenuKIDS Mobile:\n\n${list.join('\n')}`).then(() => {
        showToast('📋 Lista copiada');
      });
    });
  }
  
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }
}

function openBottomSheet(id) {
  const sheet = document.getElementById(id);
  if (!sheet) return;
  
  sheet.classList.add('active');
  const container = sheet.querySelector('.bottom-sheet-container');
  container.style.transform = 'translateY(100%)';
  
  // Trigger layout compile then slide up
  setTimeout(() => {
    container.style.transform = 'translateY(0)';
  }, 30);
}

function closeBottomSheet(id) {
  const sheet = document.getElementById(id);
  if (!sheet) return;
  
  const container = sheet.querySelector('.bottom-sheet-container');
  container.style.transform = 'translateY(100%)';
  
  setTimeout(() => {
    sheet.classList.remove('active');
  }, 280);
}

// 8. RECIPE DETAILS MOBILE SHEET
function openRecipeSheet(recipeId) {
  const recipe = window.RECIPES.find(r => r.id === recipeId);
  if (!recipe) return;
  
  const content = document.getElementById('sheet-recipe-content');
  if (!content) return;
  
  // Reset header text in case it was used for selection
  document.querySelector('#sheet-recipe-detail .bottom-sheet-header h3').innerText = 'Detalles de Receta';
  
  const pickyBadge = recipe.pickyEaters ? `<span class="card-nutrition-pill" style="background-color: var(--accent-coral-light); color: var(--accent-coral); font-weight: 700;">🤫 Picky Eaters</span>` : '';
  const cookModeBadge = recipe.cookMode === 'airfryer' 
    ? '<span class="card-nutrition-pill" style="background-color: var(--accent-mint-light); color: var(--accent-mint); font-weight: 700;">💨 Airfryer</span>'
    : recipe.cookMode === 'zero-cook'
      ? '<span class="card-nutrition-pill" style="background-color: var(--accent-blue-light); color: var(--accent-blue); font-weight: 700;">🧊 Cero Cocción</span>'
      : '<span class="card-nutrition-pill" style="background-color: var(--bg-primary); color: var(--text-secondary); font-weight: 700;">🍳 Cocina</span>';
  
  content.innerHTML = `
    <div class="sheet-hero">
      <span class="sheet-emoji">${recipe.image}</span>
      <div style="flex-grow: 1;">
        <h4 style="font-size: 1.25rem; line-height: 1.2;">${recipe.name}</h4>
        <p style="font-size: 0.8rem; color: var(--text-secondary); font-style: italic; margin-top: 0.15rem;">${recipe.realName}</p>
        <div class="sheet-meta-grid">
          <span class="sheet-meta-item">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            ${recipe.time} min
          </span>
          <span class="sheet-meta-item">
            <svg viewBox="0 0 24 24"><path d="M6 18V6a4 4 0 0 1 8 0v12"/><path d="M18 18V9a4 4 0 0 0-8 0v9"/></svg>
            ${recipe.difficulty}
          </span>
        </div>
      </div>
    </div>
    
    <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 1.25rem;">
      ${pickyBadge}
      ${cookModeBadge}
    </div>
    
    <h5 class="sheet-section-title">🛒 Ingredientes</h5>
    <div style="display: flex; flex-direction: column; gap: 0.6rem; margin-bottom: 1.5rem;">
      ${recipe.ingredients.map((ing, idx) => `
        <label style="display: flex; align-items: flex-start; gap: 0.5rem; font-size: 0.9rem;">
          <input type="checkbox" style="width: 17px; height: 17px; margin-top: 0.1rem; accent-color: var(--accent-coral);">
          <span><strong>${ing.amount}</strong> ${ing.name}</span>
        </label>
      `).join('')}
    </div>
    
    <h5 class="sheet-section-title">👩‍🍳 Preparación</h5>
    <div style="display: flex; flex-direction: column; gap: 0.85rem; margin-bottom: 1.5rem;">
      ${recipe.instructions.map((step, idx) => `
        <div class="sheet-step">
          <span class="sheet-step-num">${idx + 1}</span>
          <p class="sheet-step-text">${step}</p>
        </div>
      `).join('')}
    </div>
    
    <div class="sheet-tips-box">
      <span class="sheet-tips-title">💡 Tip Infantil</span>
      <p class="sheet-tips-text">${recipe.tips}</p>
    </div>
    
    <div style="margin-top: 1.5rem;">
      <h5 class="sheet-section-title" style="margin-top: 0;">✨ Nutrición</h5>
      <div style="display: flex; flex-wrap: wrap; gap: 0.3rem;">
        ${recipe.nutritionTags.map(tag => `<span class="card-nutrition-pill" style="background: var(--accent-mint-light); color: var(--accent-mint); font-weight: 700;">${tag}</span>`).join('')}
      </div>
    </div>
  `;
  
  openBottomSheet('sheet-recipe-detail');
}

// 9. SYSTEM TOAST
function showToast(msg) {
  const toast = document.getElementById('mobile-toast-msg');
  if (!toast) return;
  
  toast.innerText = msg;
  toast.classList.add('show');
  
  if (window.toastTimeout) {
    clearTimeout(window.toastTimeout);
  }
  
  window.toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}
