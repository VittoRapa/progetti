(function () {
  'use strict';

  const STORAGE_KEYS = {
    FAVORITES: 'paolo_projects_favorites_v1',
    CUSTOM_PROJECTS: 'paolo_projects_custom_v1'
  };

  const DEFAULT_ACCENT = '#1F5F8B';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const staticProjects = Array.isArray(window.INITIAL_PROJECTS)
    ? window.INITIAL_PROJECTS.map((item) => ({
        ...item,
        source: 'static'
      }))
    : [];

  let customProjects = loadStorage(STORAGE_KEYS.CUSTOM_PROJECTS, []);
  if (!Array.isArray(customProjects)) customProjects = [];

  let favoriteIds = loadStorage(STORAGE_KEYS.FAVORITES, []);
  if (!Array.isArray(favoriteIds)) favoriteIds = [];

  let searchQuery = '';
  let activeCategory = 'all';
  let editingProjectId = null;
  let pendingDeleteId = null;
  let toastTimer = null;
  let lastTriggerEl = null;

  /* Riferimenti DOM */
  const searchInput = document.getElementById('searchInput');
  const openNewProjectBtn = document.getElementById('openNewProjectBtn');

  const favoritesCount = document.getElementById('favoritesCount');
  const favoritesList = document.getElementById('favoritesList');
  const favoritesEmpty = document.getElementById('favoritesEmpty');
  const toggleFavPickerBtn = document.getElementById('toggleFavPickerBtn');
  const favPicker = document.getElementById('favPicker');
  const favPickerList = document.getElementById('favPickerList');
  const favPickerEmpty = document.getElementById('favPickerEmpty');

  const projectsCount = document.getElementById('projectsCount');
  const categoryFilters = document.getElementById('categoryFilters');
  const projectsList = document.getElementById('projectsList');
  const noResultsState = document.getElementById('noResultsState');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  const copyExportBtn = document.getElementById('copyExportBtn');
  const downloadExportBtn = document.getElementById('downloadExportBtn');

  const projectDialog = document.getElementById('projectDialog');
  const projectForm = document.getElementById('projectForm');
  const dialogTitle = document.getElementById('dialogTitle');
  const closeDialogBtn = document.getElementById('closeDialogBtn');
  const cancelDialogBtn = document.getElementById('cancelDialogBtn');
  const saveProjectBtn = document.getElementById('saveProjectBtn');
  const formError = document.getElementById('formError');
  const projectTitleInput = document.getElementById('projectTitle');
  const projectHrefInput = document.getElementById('projectHref');
  const projectDescInput = document.getElementById('projectDescription');
  const projectCategoryInput = document.getElementById('projectCategory');
  const categorySuggestions = document.getElementById('categorySuggestions');
  const projectFavoriteInput = document.getElementById('projectFavorite');
  const pickFileBtn = document.getElementById('pickFileBtn');
  const hiddenFileInput = document.getElementById('hiddenFileInput');

  const confirmDeleteDialog = document.getElementById('confirmDeleteDialog');
  const deleteDialogMessage = document.getElementById('deleteDialogMessage');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  const toastEl = document.getElementById('toast');

  /* ========================================================================
     Utility & storage
     ======================================================================== */
  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      showToast('Impossibile salvare nel browser');
    }
  }

  function getAllProjects() {
    const staticIds = new Set(staticProjects.map((item) => item.id));
    const normalizedCustom = customProjects
      .filter((item) => item && !staticIds.has(item.id))
      .map((item) => ({
        ...item,
        source: 'custom'
      }));
    return [...staticProjects, ...normalizedCustom];
  }

  function getProjectById(id) {
    return getAllProjects().find((project) => project.id === id) || null;
  }

  function isFavorite(id) {
    return favoriteIds.includes(id);
  }

  function sanitizeHref(raw) {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim().replace(/\\/g, '/');
    if (!trimmed) return '';
    if (/[\u0000-\u001F\u007F]/.test(trimmed)) return '';
    if (/^\s*(javascript|vbscript|data):/i.test(trimmed)) return '';
    if (/^[a-zA-Z]+:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) return '';
    return trimmed;
  }

  function sanitizeColor(color) {
    if (typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim())) {
      return color.trim();
    }
    return DEFAULT_ACCENT;
  }

  function createSlug(text) {
    const base = String(text || 'progetto')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    return (base || 'progetto') + '-' + Date.now().toString(36).slice(-4);
  }

  function titleFromFilename(filename) {
    const clean = filename
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim();
    if (!clean) return '';
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }

  function getInitials(title) {
    const words = String(title || '?')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return words[0].slice(0, 2).toUpperCase();
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach((key) => {
      el.setAttribute(key, String(attrs[key]));
    });
    return el;
  }

  function createStarIcon(filled) {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 24 24',
      width: '18',
      height: '18',
      fill: filled ? 'currentColor' : 'none',
      stroke: 'currentColor',
      'stroke-width': filled ? '1.4' : '1.9',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(
      createSvgEl('path', {
        d: 'M12 2.9l2.74 5.55 6.12.89-4.43 4.32 1.05 6.1L12 16.88l-5.48 2.88 1.05-6.1L3.14 9.34l6.12-.89L12 2.9z'
      })
    );
    return svg;
  }

  function createCloseIcon() {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 24 24',
      width: '16',
      height: '16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('line', { x1: 18, y1: 6, x2: 6, y2: 18 }));
    svg.appendChild(createSvgEl('line', { x1: 6, y1: 6, x2: 18, y2: 18 }));
    return svg;
  }

  function createEditIcon() {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 24 24',
      width: '16',
      height: '16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.9',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('path', { d: 'M12 20h9' }));
    svg.appendChild(
      createSvgEl('path', {
        d: 'M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z'
      })
    );
    return svg;
  }

  function createTrashIcon() {
    const svg = createSvgEl('svg', {
      viewBox: '0 0 24 24',
      width: '16',
      height: '16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.9',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('polyline', { points: '3 6 5 6 21 6' }));
    svg.appendChild(createSvgEl('path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }));
    svg.appendChild(createSvgEl('path', { d: 'M10 11v6' }));
    svg.appendChild(createSvgEl('path', { d: 'M14 11v6' }));
    svg.appendChild(createSvgEl('path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' }));
    return svg;
  }

  function createThumbnail(project) {
    const thumb = document.createElement('div');
    const accent = sanitizeColor(project.accent);

    if (project.preview === 'pomodoro') {
      thumb.className = 'project-thumb project-thumb-pomodoro';
      thumb.setAttribute('aria-hidden', 'true');

      const svg = createSvgEl('svg', {
        viewBox: '0 0 84 62',
        width: '100%',
        height: '100%'
      });
      svg.appendChild(
        createSvgEl('rect', {
          x: 0,
          y: 0,
          width: 84,
          height: 62,
          fill: '#F6F4EF'
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 9,
          y: 8,
          width: 44,
          height: 46,
          rx: 6,
          fill: '#FFFFFF',
          stroke: '#E6E2D8',
          'stroke-width': '1'
        })
      );
      svg.appendChild(
        createSvgEl('circle', {
          cx: 31,
          cy: 29,
          r: 13.5,
          fill: 'none',
          stroke: '#E8ECE9',
          'stroke-width': '3'
        })
      );
      svg.appendChild(
        createSvgEl('circle', {
          cx: 31,
          cy: 29,
          r: 13.5,
          fill: 'none',
          stroke: accent,
          'stroke-width': '3',
          'stroke-linecap': 'round',
          'stroke-dasharray': '58 28',
          transform: 'rotate(-90 31 29)'
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 24,
          y: 27,
          width: 14,
          height: 4,
          rx: 2,
          fill: '#1E2220'
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 23,
          y: 47,
          width: 16,
          height: 3.5,
          rx: 1.75,
          fill: accent
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 58,
          y: 8,
          width: 17,
          height: 46,
          rx: 6,
          fill: '#FFFFFF',
          stroke: '#E6E2D8',
          'stroke-width': '1'
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 62,
          y: 16,
          width: 9,
          height: 3,
          rx: 1.5,
          fill: '#D7D2C6'
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 62,
          y: 24,
          width: 9,
          height: 3,
          rx: 1.5,
          fill: '#D7D2C6'
        })
      );
      svg.appendChild(
        createSvgEl('rect', {
          x: 62,
          y: 32,
          width: 9,
          height: 3,
          rx: 1.5,
          fill: '#E7E3D9'
        })
      );
      thumb.appendChild(svg);
      return thumb;
    }

    thumb.className = 'project-thumb project-thumb-monogram';
    thumb.style.setProperty('--thumb-accent', accent);
    thumb.setAttribute('aria-hidden', 'true');
    thumb.textContent = getInitials(project.title);
    return thumb;
  }

  /* ========================================================================
     Favorites state
     ======================================================================== */
  function pruneMissingFavorites() {
    const validIds = new Set(getAllProjects().map((p) => p.id));
    const pruned = favoriteIds.filter((id) => validIds.has(id));
    if (pruned.length !== favoriteIds.length) {
      favoriteIds = pruned;
      saveStorage(STORAGE_KEYS.FAVORITES, favoriteIds);
    }
  }

  function toggleFavorite(id) {
    const project = getProjectById(id);
    if (!project) return;

    if (isFavorite(id)) {
      favoriteIds = favoriteIds.filter((favId) => favId !== id);
      saveStorage(STORAGE_KEYS.FAVORITES, favoriteIds);
      showToast('Rimosso dai preferiti: ' + project.title);
    } else {
      favoriteIds = [...favoriteIds, id];
      saveStorage(STORAGE_KEYS.FAVORITES, favoriteIds);
      showToast('Aggiunto ai preferiti: ' + project.title);
    }

    renderAll();
  }

  function setFavPickerOpen(open) {
    favPicker.hidden = !open;
    toggleFavPickerBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggleFavPickerBtn.textContent = open ? 'Chiudi' : 'Aggiungi';
  }

  /* ========================================================================
     Rendering
     ======================================================================== */
  function renderFavorites() {
    const allProjects = getAllProjects();
    const projectMap = new Map(allProjects.map((p) => [p.id, p]));
    const favProjects = favoriteIds.map((id) => projectMap.get(id)).filter(Boolean);

    favoritesCount.textContent = String(favProjects.length);
    favoritesList.textContent = '';

    if (favProjects.length === 0) {
      favoritesEmpty.hidden = false;
    } else {
      favoritesEmpty.hidden = true;
      favProjects.forEach((project) => {
        const li = document.createElement('li');
        li.className = 'favorite-row';

        const safeHref = sanitizeHref(project.href);
        const link = document.createElement('a');
        link.className = 'favorite-link';
        link.href = safeHref || '#';

        const pip = document.createElement('span');
        pip.className = 'color-pip';
        pip.style.setProperty('--pip-color', sanitizeColor(project.accent));
        pip.setAttribute('aria-hidden', 'true');

        const textWrap = document.createElement('span');
        textWrap.className = 'favorite-text';

        const titleEl = document.createElement('span');
        titleEl.className = 'favorite-title';
        titleEl.textContent = project.title;

        textWrap.appendChild(titleEl);

        if (project.category) {
          const metaEl = document.createElement('span');
          metaEl.className = 'favorite-meta';
          metaEl.textContent = project.category;
          textWrap.appendChild(metaEl);
        }

        link.appendChild(pip);
        link.appendChild(textWrap);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'icon-btn favorite-remove-btn';
        removeBtn.title = 'Rimuovi dai preferiti';
        removeBtn.setAttribute('aria-label', 'Rimuovi ' + project.title + ' dai preferiti');
        removeBtn.appendChild(createCloseIcon());
        removeBtn.addEventListener('click', () => toggleFavorite(project.id));

        li.appendChild(link);
        li.appendChild(removeBtn);
        favoritesList.appendChild(li);
      });
    }

    renderFavPicker(allProjects);
  }

  function renderFavPicker(allProjects) {
    const candidates = allProjects.filter((p) => !isFavorite(p.id));
    favPickerList.textContent = '';

    if (candidates.length === 0) {
      favPickerEmpty.hidden = false;
      return;
    }

    favPickerEmpty.hidden = true;
    candidates.forEach((project) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fav-picker-btn';

      const main = document.createElement('span');
      main.className = 'fav-picker-item-main';

      const pip = document.createElement('span');
      pip.className = 'color-pip';
      pip.style.setProperty('--pip-color', sanitizeColor(project.accent));
      pip.setAttribute('aria-hidden', 'true');

      const name = document.createElement('span');
      name.className = 'fav-picker-name';
      name.textContent = project.title;

      main.appendChild(pip);
      main.appendChild(name);

      const addLabel = document.createElement('span');
      addLabel.className = 'fav-picker-add-label';
      addLabel.textContent = 'Aggiungi';

      btn.appendChild(main);
      btn.appendChild(addLabel);
      btn.addEventListener('click', () => toggleFavorite(project.id));

      li.appendChild(btn);
      favPickerList.appendChild(li);
    });
  }

  function renderCategories(allProjects) {
    const categories = [];
    const seen = new Set();

    allProjects.forEach((p) => {
      const cat = String(p.category || '').trim();
      if (!cat) return;
      const key = cat.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        categories.push(cat);
      }
    });

    /* Suggerimenti nel form */
    categorySuggestions.textContent = '';
    categories.forEach((cat) => {
      const option = document.createElement('option');
      option.value = cat;
      categorySuggestions.appendChild(option);
    });

    /* Se la categoria attiva non esiste più, reset */
    if (activeCategory !== 'all' && !seen.has(activeCategory.toLowerCase())) {
      activeCategory = 'all';
    }

    categoryFilters.textContent = '';
    if (categories.length < 2) {
      categoryFilters.hidden = true;
      return;
    }

    categoryFilters.hidden = false;
    const items = [{ value: 'all', label: 'Tutte' }].concat(
      categories.map((cat) => ({ value: cat, label: cat }))
    );

    items.forEach(({ value, label }) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip' + (activeCategory.toLowerCase() === value.toLowerCase() ? ' is-active' : '');
      chip.textContent = label;
      chip.setAttribute('aria-pressed', activeCategory.toLowerCase() === value.toLowerCase() ? 'true' : 'false');
      chip.addEventListener('click', () => {
        activeCategory = value;
        renderCatalog();
      });
      categoryFilters.appendChild(chip);
    });
  }

  function renderCatalog() {
    const allProjects = getAllProjects();
    renderCategories(allProjects);

    const query = searchQuery.trim().toLowerCase();
    const filtered = allProjects.filter((project) => {
      if (activeCategory !== 'all') {
        const cat = String(project.category || '').trim().toLowerCase();
        if (cat !== activeCategory.toLowerCase()) return false;
      }
      if (!query) return true;
      const haystack = [project.title, project.description, project.category, project.href]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });

    projectsCount.textContent = String(filtered.length);
    projectsList.textContent = '';

    if (filtered.length === 0) {
      noResultsState.hidden = false;
      return;
    }

    noResultsState.hidden = true;

    filtered.forEach((project) => {
      const fav = isFavorite(project.id);
      const safeHref = sanitizeHref(project.href);

      const li = document.createElement('li');
      li.className = 'project-row' + (fav ? ' is-favorite' : '');

      const link = document.createElement('a');
      link.className = 'project-link';
      link.href = safeHref || '#';

      const titleId = 'project-title-' + project.id;
      link.setAttribute('aria-labelledby', titleId);

      link.appendChild(createThumbnail(project));

      const info = document.createElement('div');
      info.className = 'project-info';

      const titleLine = document.createElement('div');
      titleLine.className = 'project-title-line';

      const titleEl = document.createElement('h3');
      titleEl.id = titleId;
      titleEl.className = 'project-title';
      titleEl.textContent = project.title;
      titleLine.appendChild(titleEl);

      info.appendChild(titleLine);

      if (project.description) {
        const descId = 'project-desc-' + project.id;
        const descEl = document.createElement('p');
        descEl.id = descId;
        descEl.className = 'project-description';
        descEl.textContent = project.description;
        info.appendChild(descEl);
        link.setAttribute('aria-describedby', descId);
      }

      const metaRow = document.createElement('div');
      metaRow.className = 'project-meta';

      if (project.category) {
        const tagEl = document.createElement('span');
        tagEl.className = 'category-tag';
        tagEl.textContent = project.category;
        metaRow.appendChild(tagEl);
      }

      const pathEl = document.createElement('span');
      pathEl.className = 'file-path';
      pathEl.textContent = project.href;
      metaRow.appendChild(pathEl);

      info.appendChild(metaRow);
      link.appendChild(info);

      const actions = document.createElement('div');
      actions.className = 'project-actions';

      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.className = 'star-btn' + (fav ? ' is-favorite' : '');
      starBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
      starBtn.setAttribute(
        'aria-label',
        fav ? 'Rimuovi ' + project.title + ' dai preferiti' : 'Aggiungi ' + project.title + ' ai preferiti'
      );
      starBtn.title = fav ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti';
      starBtn.appendChild(createStarIcon(fav));
      starBtn.addEventListener('click', () => toggleFavorite(project.id));
      actions.appendChild(starBtn);

      if (project.source === 'custom') {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'icon-btn';
        editBtn.title = 'Modifica progetto';
        editBtn.setAttribute('aria-label', 'Modifica ' + project.title);
        editBtn.appendChild(createEditIcon());
        editBtn.addEventListener('click', () => openProjectDialog(project, editBtn));
        actions.appendChild(editBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'icon-btn';
        deleteBtn.title = 'Elimina progetto';
        deleteBtn.setAttribute('aria-label', 'Elimina ' + project.title);
        deleteBtn.appendChild(createTrashIcon());
        deleteBtn.addEventListener('click', () => openDeleteDialog(project, deleteBtn));
        actions.appendChild(deleteBtn);
      }

      li.appendChild(link);
      li.appendChild(actions);
      projectsList.appendChild(li);
    });
  }

  function renderAll() {
    pruneMissingFavorites();
    renderFavorites();
    renderCatalog();
  }

  /* ========================================================================
     Add / Edit Dialog
     ======================================================================== */
  function setFormError(msg) {
    if (!msg) {
      formError.hidden = true;
      formError.textContent = '';
      return;
    }
    formError.textContent = msg;
    formError.hidden = false;
  }

  function selectAccentRadio(hex) {
    const target = sanitizeColor(hex).toUpperCase();
    const radios = projectForm.querySelectorAll('input[name="accent"]');
    let matched = false;
    radios.forEach((radio) => {
      if (radio.value.toUpperCase() === target) {
        radio.checked = true;
        matched = true;
      }
    });
    if (!matched && radios.length > 0) {
      radios[0].checked = true;
    }
  }

  function openProjectDialog(project, triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    setFormError('');
    projectForm.reset();

    if (project) {
      editingProjectId = project.id;
      dialogTitle.textContent = 'Modifica progetto';
      saveProjectBtn.textContent = 'Salva modifiche';
      projectTitleInput.value = project.title || '';
      projectHrefInput.value = project.href || '';
      projectDescInput.value = project.description || '';
      projectCategoryInput.value = project.category || '';
      selectAccentRadio(project.accent || DEFAULT_ACCENT);
      projectFavoriteInput.checked = isFavorite(project.id);
    } else {
      editingProjectId = null;
      dialogTitle.textContent = 'Nuovo progetto';
      saveProjectBtn.textContent = 'Salva progetto';
      selectAccentRadio(DEFAULT_ACCENT);
      projectFavoriteInput.checked = false;
    }

    if (typeof projectDialog.showModal === 'function') {
      projectDialog.showModal();
    } else {
      projectDialog.setAttribute('open', '');
    }
    projectTitleInput.focus();
  }

  function closeProjectDialog() {
    if (typeof projectDialog.close === 'function' && projectDialog.open) {
      projectDialog.close();
    } else {
      projectDialog.removeAttribute('open');
    }
    editingProjectId = null;
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
      lastTriggerEl = null;
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    setFormError('');

    const title = projectTitleInput.value.trim();
    const rawHref = projectHrefInput.value;
    const href = sanitizeHref(rawHref);
    const description = projectDescInput.value.trim();
    const category = projectCategoryInput.value.trim();
    const checkedAccent = projectForm.querySelector('input[name="accent"]:checked');
    const accent = sanitizeColor(checkedAccent ? checkedAccent.value : DEFAULT_ACCENT);
    const wantFavorite = projectFavoriteInput.checked;

    if (!title) {
      setFormError('Inserisci un nome per il progetto.');
      projectTitleInput.focus();
      return;
    }

    if (!rawHref.trim()) {
      setFormError('Inserisci il percorso del file HTML o un URL.');
      projectHrefInput.focus();
      return;
    }

    if (!href) {
      setFormError('Percorso non valido. Usa un file relativo (esempio: projects/app.html) oppure http/https.');
      projectHrefInput.focus();
      return;
    }

    if (editingProjectId) {
      customProjects = customProjects.map((item) => {
        if (item.id !== editingProjectId) return item;
        return {
          ...item,
          title,
          href,
          description,
          category,
          accent
        };
      });

      if (wantFavorite && !isFavorite(editingProjectId)) {
        favoriteIds = [...favoriteIds, editingProjectId];
      } else if (!wantFavorite && isFavorite(editingProjectId)) {
        favoriteIds = favoriteIds.filter((id) => id !== editingProjectId);
      }

      saveStorage(STORAGE_KEYS.CUSTOM_PROJECTS, customProjects);
      saveStorage(STORAGE_KEYS.FAVORITES, favoriteIds);
      closeProjectDialog();
      renderAll();
      showToast('Modifiche salvate');
      return;
    }

    const newProject = {
      id: createSlug(title),
      title,
      description,
      href,
      category,
      accent,
      createdAt: new Date().toISOString().slice(0, 10)
    };

    customProjects = [...customProjects, newProject];
    if (wantFavorite) {
      favoriteIds = [...favoriteIds, newProject.id];
    }

    saveStorage(STORAGE_KEYS.CUSTOM_PROJECTS, customProjects);
    saveStorage(STORAGE_KEYS.FAVORITES, favoriteIds);
    closeProjectDialog();
    renderAll();
    showToast('Progetto salvato');
  }

  /* ========================================================================
     Delete confirm dialog
     ======================================================================== */
  function openDeleteDialog(project, triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    pendingDeleteId = project.id;
    deleteDialogMessage.textContent = 'Vuoi eliminare "' + project.title + '" dalla lista?';

    if (typeof confirmDeleteDialog.showModal === 'function') {
      confirmDeleteDialog.showModal();
    } else {
      confirmDeleteDialog.setAttribute('open', '');
    }
    cancelDeleteBtn.focus();
  }

  function closeDeleteDialog() {
    if (typeof confirmDeleteDialog.close === 'function' && confirmDeleteDialog.open) {
      confirmDeleteDialog.close();
    } else {
      confirmDeleteDialog.removeAttribute('open');
    }
    pendingDeleteId = null;
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
      lastTriggerEl = null;
    }
  }

  function confirmDelete() {
    if (!pendingDeleteId) return;
    customProjects = customProjects.filter((item) => item.id !== pendingDeleteId);
    favoriteIds = favoriteIds.filter((id) => id !== pendingDeleteId);
    saveStorage(STORAGE_KEYS.CUSTOM_PROJECTS, customProjects);
    saveStorage(STORAGE_KEYS.FAVORITES, favoriteIds);
    closeDeleteDialog();
    renderAll();
    showToast('Progetto eliminato');
  }

  /* ========================================================================
     Export projects.js helper
     ======================================================================== */
  function buildProjectsFileContent() {
    const cleanList = getAllProjects().map((project) => {
      const entry = {
        id: project.id,
        title: project.title,
        description: project.description || '',
        href: project.href,
        category: project.category || '',
        accent: sanitizeColor(project.accent)
      };
      if (project.preview) entry.preview = project.preview;
      if (project.createdAt) entry.createdAt = project.createdAt;
      return entry;
    });

    return (
      '/**\n' +
      ' * Elenco dei progetti statici dell\'archivio.\n' +
      ' */\n' +
      'window.INITIAL_PROJECTS = ' +
      JSON.stringify(cleanList, null, 2) +
      ';\n'
    );
  }

  function copyExport() {
    const content = buildProjectsFileContent();
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(content).then(
        () => showToast('Codice projects.js copiato'),
        () => fallbackCopy(content)
      );
      return;
    }
    fallbackCopy(content);
  }

  function fallbackCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      showToast('Codice projects.js copiato');
    } catch (err) {
      showToast('Copia non riuscita, usa Scarica projects.js');
    }
    document.body.removeChild(area);
  }

  function downloadExport() {
    const content = buildProjectsFileContent();
    const blob = new Blob([content], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projects.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File projects.js scaricato');
  }

  /* ========================================================================
     Event listeners
     ======================================================================== */
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderCatalog();
  });

  resetFiltersBtn.addEventListener('click', () => {
    searchQuery = '';
    activeCategory = 'all';
    searchInput.value = '';
    renderCatalog();
    searchInput.focus();
  });

  toggleFavPickerBtn.addEventListener('click', () => {
    setFavPickerOpen(favPicker.hidden);
  });

  openNewProjectBtn.addEventListener('click', () => {
    openProjectDialog(null, openNewProjectBtn);
  });

  closeDialogBtn.addEventListener('click', closeProjectDialog);
  cancelDialogBtn.addEventListener('click', closeProjectDialog);
  projectForm.addEventListener('submit', handleFormSubmit);

  projectDialog.addEventListener('click', (event) => {
    if (event.target === projectDialog) closeProjectDialog();
  });

  projectDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeProjectDialog();
  });

  pickFileBtn.addEventListener('click', () => hiddenFileInput.click());

  hiddenFileInput.addEventListener('change', () => {
    const file = hiddenFileInput.files && hiddenFileInput.files[0];
    if (!file) return;
    projectHrefInput.value = 'projects/' + file.name;
    if (!projectTitleInput.value.trim()) {
      projectTitleInput.value = titleFromFilename(file.name);
    }
    hiddenFileInput.value = '';
  });

  cancelDeleteBtn.addEventListener('click', closeDeleteDialog);
  confirmDeleteBtn.addEventListener('click', confirmDelete);

  confirmDeleteDialog.addEventListener('click', (event) => {
    if (event.target === confirmDeleteDialog) closeDeleteDialog();
  });

  confirmDeleteDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDeleteDialog();
  });

  copyExportBtn.addEventListener('click', copyExport);
  downloadExportBtn.addEventListener('click', downloadExport);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !favPicker.hidden && !projectDialog.open && !confirmDeleteDialog.open) {
      setFavPickerOpen(false);
      toggleFavPickerBtn.focus();
    }
  });

  /* Avvio iniziale */
  renderAll();
})();
