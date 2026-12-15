(() => {
  'use strict';
  const TASKS_KEY = 'gunum.tasks.v1';
  const NOTES_KEY = 'gunum.notes.v1';
  const THEME_KEY = 'gunum.theme.v1';
  const $ = (selector) => document.querySelector(selector);
  const els = {
    list: $('#taskList'), empty: $('#emptyState'), emptyTitle: $('#emptyTitle'), emptyMessage: $('#emptyMessage'),
    dialog: $('#taskDialog'), form: $('#taskForm'), title: $('#taskTitle'), details: $('#taskDetails'), time: $('#taskTime'), priority: $('#taskPriority'),
    datePicker: $('#datePicker'), note: $('#dailyNote'), toast: $('#toast')
  };
  let tasks = load(TASKS_KEY, []);
  if (!Array.isArray(tasks)) tasks = [];
  let notes = load(NOTES_KEY, {});
  if (!notes || typeof notes !== 'object' || Array.isArray(notes)) notes = {};
  let selectedDate = dateKey(new Date());
  let allMode = false;
  let filter = 'all';
  let sortByPriority = true;
  let editingId = null;
  let toastTimer;

  function load(key, fallback) {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch { return fallback; }
  }
  function saveTasks() { try { localStorage.setItem(TASKS_KEY, JSON.stringify(tasks)); } catch { showToast('Saxlama mümkün olmadı. Cihaz yaddaşını yoxla.'); } }
  function saveNotes() { try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch { showToast('Qeyd saxlanmadı. Cihaz yaddaşını yoxla.'); } }
  function dateKey(date) { const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, '0'); const d = String(date.getDate()).padStart(2, '0'); return `${y}-${m}-${d}`; }
  function parseDate(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); }
  function dateLabel(key, opts = { weekday: 'long', day: 'numeric', month: 'long' }) { return parseDate(key).toLocaleDateString('az-AZ', opts); }
  function shownTasks() { return (allMode ? tasks.slice() : tasks.filter(task => task.date === selectedDate)); }
  function priorityValue(value) { return ({ high: 0, medium: 1, low: 2 })[value] ?? 1; }
  function showToast(message) { els.toast.textContent = message; els.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2300); }
  function updateHeader() {
    const date = parseDate(selectedDate);
    $('#topDate').textContent = allMode ? 'Bütün tapşırıqlar' : (selectedDate === dateKey(new Date()) ? 'Bu gün' : dateLabel(selectedDate, { day: 'numeric', month: 'short' }));
    $('#dateFull').textContent = dateLabel(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' });
    $('#dateYear').textContent = date.getFullYear();
    $('#datePicker').value = selectedDate;
    $('#todayNav').classList.toggle('active', !allMode);
    $('#allNav').classList.toggle('active', allMode);
    const todayCount = tasks.filter(t => t.date === dateKey(new Date()) && !t.done).length;
    $('#navCount').textContent = todayCount;
    $('#taskSubheading').textContent = allMode ? 'Bütün planlaşdırdığın işlər bir yerdə' : (selectedDate === dateKey(new Date()) ? 'Günün üçün planını qur' : `${dateLabel(selectedDate, { day: 'numeric', month: 'long' })} üçün planın`);
    const hour = new Date().getHours();
    $('#greeting').textContent = hour < 12 ? 'SABAHIN XEYİR' : hour < 18 ? 'GÜNƏ XOŞ GƏLMİSƏN' : 'AXŞAMIN XEYİR';
  }
  function icon(name) {
    if (name === 'clock') return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    if (name === 'edit') return '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg>';
    return '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>';
  }
  function renderTask(task) {
    const row = document.createElement('article');
    row.className = `task-item${task.done ? ' completed' : ''}`;
    row.dataset.id = task.id;
    const checkbox = document.createElement('button');
    checkbox.className = 'check-button'; checkbox.type = 'button'; checkbox.dataset.action = 'toggle';
    checkbox.setAttribute('aria-label', task.done ? 'Tamamlanmayıb kimi işarələ' : 'Tamamlandı kimi işarələ');
    if (task.done) checkbox.innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>';
    const main = document.createElement('div'); main.className = 'task-main';
    const titleRow = document.createElement('div'); titleRow.className = 'task-title-row';
    const title = document.createElement('span'); title.className = 'task-title'; title.textContent = task.title;
    titleRow.append(title); main.append(titleRow);
    if (task.details) { const detail = document.createElement('p'); detail.className = 'task-detail'; detail.textContent = task.details; main.append(detail); }
    const meta = document.createElement('div'); meta.className = 'task-meta';
    if (task.time) { const time = document.createElement('span'); time.className = 'task-time'; time.innerHTML = icon('clock'); const timeText = document.createElement('span'); timeText.textContent = task.time; time.append(timeText); meta.append(time); }
    const priority = document.createElement('span'); priority.className = `priority ${task.priority || 'medium'}`; priority.textContent = ({ high: 'Yüksək', medium: 'Orta', low: 'Aşağı' })[task.priority] || 'Orta'; meta.append(priority);
    if (allMode) { const date = document.createElement('span'); date.className = 'task-time'; date.textContent = dateLabel(task.date, { day: 'numeric', month: 'short' }); meta.append(date); }
    main.append(meta);
    const actions = document.createElement('div'); actions.className = 'task-actions';
    const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'task-action'; edit.dataset.action = 'edit'; edit.title = 'Redaktə et'; edit.setAttribute('aria-label', 'Redaktə et'); edit.innerHTML = icon('edit');
    const del = document.createElement('button'); del.type = 'button'; del.className = 'task-action'; del.dataset.action = 'delete'; del.title = 'Sil'; del.setAttribute('aria-label', 'Sil'); del.innerHTML = icon('delete');
    actions.append(edit, del); row.append(checkbox, main, actions); return row;
  }
  function render() {
    updateHeader();
    const all = shownTasks();
    const filtered = all.filter(task => filter === 'all' || (filter === 'active' ? !task.done : task.done));
    filtered.sort((a, b) => {
      if (a.done !== b.done) return Number(a.done) - Number(b.done);
      if (sortByPriority && priorityValue(a.priority) !== priorityValue(b.priority)) return priorityValue(a.priority) - priorityValue(b.priority);
      if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
      if (a.time !== b.time) return a.time ? -1 : 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    els.list.replaceChildren(...filtered.map(renderTask));
    const done = all.filter(t => t.done).length;
    const active = all.length - done;
    const percent = all.length ? Math.round(done / all.length * 100) : 0;
    $('#taskTotal').textContent = all.length;
    $('#taskDoneLabel').textContent = `${done} tamamlandı`;
    $('#donePercent').textContent = `${percent}%`;
    $('#miniProgress').style.width = `${percent}%`;
    $('#filterAll').textContent = all.length;
    $('#filterActive').textContent = active;
    $('#filterDone').textContent = done;
    $('#ringPercent').textContent = `${percent}%`;
    $('#progressRing').style.strokeDashoffset = String(301.6 * (1 - percent / 100));
    $('#footerCount').textContent = allMode ? `Bütün planında ${all.length} tapşırıq` : `Bu gün üçün ${all.length} tapşırıq`;
    const focus = all.filter(t => !t.done).sort((a,b) => priorityValue(a.priority) - priorityValue(b.priority))[0];
    $('#focusText').textContent = focus ? focus.title : (all.length ? 'Hamısı tamamlandı!' : 'Ən vacib işini seç');
    $('#progressCaption').textContent = all.length === 0 ? 'Hər şey bir tapşırıqla başlayır 🌱' : percent === 100 ? 'Afərin! Bu gün əla iş gördün 🎉' : percent >= 60 ? 'Əla gedirsən, davam et ✨' : 'Hər addım səni irəli aparır 🌱';
    els.empty.classList.toggle('show', filtered.length === 0);
    if (!all.length) { els.emptyTitle.textContent = 'Planında hələ heç nə yoxdur'; els.emptyMessage.textContent = allMode ? 'İlk tapşırığını əlavə et və planını qur.' : 'Bu gün üçün ilk tapşırığını əlavə et və başla.'; }
    else { els.emptyTitle.textContent = filter === 'active' ? 'Gözləyən tapşırıq yoxdur' : 'Bu siyahı hələ boşdur'; els.emptyMessage.textContent = filter === 'done' ? 'Tapşırığı tamamladıqda burada görünəcək.' : 'Başqa süzgəci seç və ya yeni tapşırıq əlavə et.'; }
    $('#clearDone').style.visibility = done ? 'visible' : 'hidden';
    const noteKey = selectedDate;
    if (document.activeElement !== els.note) els.note.value = notes[noteKey] || '';
    $('#noteCount').textContent = `${els.note.value.length} / 300`;
    $('#footerYear').textContent = new Date().getFullYear();
  }
  function openDialog(task = null) {
    editingId = task ? task.id : null;
    $('#dialogTitle').textContent = task ? 'Tapşırığı redaktə et' : 'Yeni tapşırıq';
    $('#submitTask').lastChild.textContent = task ? 'Dəyişiklikləri saxla' : 'Tapşırığı əlavə et';
    els.title.value = task?.title || ''; els.details.value = task?.details || ''; els.time.value = task?.time || ''; els.priority.value = task?.priority || 'medium';
    els.dialog.showModal(); setTimeout(() => els.title.focus(), 30);
  }
  function closeDialog() { els.dialog.close(); els.form.reset(); editingId = null; }
  $('#todayNav').addEventListener('click', () => { allMode = false; selectedDate = dateKey(new Date()); filter = 'all'; updateFilters(); render(); });
  $('#allNav').addEventListener('click', () => { allMode = true; filter = 'all'; updateFilters(); render(); });
  $('#datePickerButton').addEventListener('click', () => { if (els.datePicker.showPicker) els.datePicker.showPicker(); else els.datePicker.click(); });
  els.datePicker.addEventListener('change', () => { if (els.datePicker.value) { selectedDate = els.datePicker.value; allMode = false; filter = 'all'; updateFilters(); render(); } });
  function updateFilters() { document.querySelectorAll('.filter').forEach(button => button.classList.toggle('active', button.dataset.filter === filter)); }
  document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; updateFilters(); render(); }));
  $('#sortButton').addEventListener('click', () => { sortByPriority = !sortByPriority; $('#sortButton').lastChild.textContent = sortByPriority ? ' Vacibliyə görə' : ' Vaxta görə'; render(); });
  $('#openAdd').addEventListener('click', () => openDialog()); $('#emptyAdd').addEventListener('click', () => openDialog());
  $('#closeDialog').addEventListener('click', closeDialog); $('#cancelDialog').addEventListener('click', closeDialog);
  els.dialog.addEventListener('click', event => { if (event.target === els.dialog) closeDialog(); });
  els.form.addEventListener('submit', event => {
    event.preventDefault(); const title = els.title.value.trim(); if (!title) { els.title.focus(); return; }
    if (editingId) {
      const task = tasks.find(item => item.id === editingId);
      if (task) Object.assign(task, { title, details: els.details.value.trim(), time: els.time.value, priority: els.priority.value });
      showToast('Tapşırıq yeniləndi ✨');
    } else {
      tasks.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title, details: els.details.value.trim(), time: els.time.value, priority: els.priority.value, date: selectedDate, done: false, createdAt: Date.now() });
      showToast('Tapşırıq planına əlavə edildi 🌱');
    }
    saveTasks(); closeDialog(); render();
  });
  els.list.addEventListener('click', event => {
    const button = event.target.closest('[data-action]'); if (!button) return;
    const row = button.closest('.task-item'); const task = tasks.find(item => item.id === row?.dataset.id); if (!task) return;
    if (button.dataset.action === 'toggle') { task.done = !task.done; task.completedAt = task.done ? Date.now() : null; saveTasks(); render(); }
    if (button.dataset.action === 'edit') openDialog(task);
    if (button.dataset.action === 'delete') { tasks = tasks.filter(item => item.id !== task.id); saveTasks(); render(); showToast('Tapşırıq silindi'); }
  });
  $('#clearDone').addEventListener('click', () => { const before = tasks.length; tasks = tasks.filter(task => !(task.done && (allMode || task.date === selectedDate))); if (tasks.length !== before) { saveTasks(); render(); showToast('Tamamlanan tapşırıqlar silindi'); } });
  els.note.addEventListener('input', () => { notes[selectedDate] = els.note.value; saveNotes(); $('#noteCount').textContent = `${els.note.value.length} / 300`; $('#noteSaved').textContent = 'Saxlanıldı ✓'; clearTimeout(els.note._saveLabelTimer); els.note._saveLabelTimer = setTimeout(() => $('#noteSaved').textContent = 'Avtomatik saxlanılır', 1500); });
  $('#themeToggle').addEventListener('click', () => { document.body.classList.toggle('dark'); try { localStorage.setItem(THEME_KEY, document.body.classList.contains('dark') ? 'dark' : 'light'); } catch {} });
  try { if (localStorage.getItem(THEME_KEY) === 'dark') document.body.classList.add('dark'); } catch {}
  render();
})();
