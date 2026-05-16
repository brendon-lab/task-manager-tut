const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskDueDate = document.getElementById('taskDueDate');
const taskList = document.getElementById('taskList');
const taskCount = document.getElementById('taskCount');
const statusMessage = document.getElementById('statusMessage');
const filterButtons = document.querySelectorAll('[data-filter]');
const clearCompletedButton = document.querySelector('[data-action="clear-completed"]');
const themeToggle = document.getElementById('themeToggle');
const datePicker = document.getElementById('datePicker');

const STORAGE_KEY = 'taskManagerTasks';
const STORAGE_VERSION = 2;
const DEFAULT_FILTER = 'all';
let currentFilter = DEFAULT_FILTER;
let currentTheme = 'light';
let activeDateInput = null;
let pickerMonth = new Date();

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const tasks = loadTasks();
    currentFilter = button.dataset.filter || DEFAULT_FILTER;
    saveTasks(tasks);
    renderTasks();
  });
});

if (themeToggle) {
  themeToggle.addEventListener('click', toggleTheme);
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);

    if (Array.isArray(parsed)) {
      return parsed.map((task) => ({
        id: String(task.id ?? Date.now()),
        text: task.text ?? '',
        completed: Boolean(task.completed),
        dueDate: task.dueDate ?? '',
        createdAt: task.createdAt ?? new Date().toISOString(),
      }));
    }

    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.items)) {
      if (parsed.filter) currentFilter = parsed.filter;
      if (parsed.theme && currentTheme === 'light') currentTheme = parsed.theme;
      if (parsed.version !== STORAGE_VERSION) {
        return parsed.items.map((task) => ({
          id: String(task.id ?? Date.now()),
          text: task.text ?? '',
          completed: Boolean(task.completed),
          dueDate: task.dueDate ?? '',
          createdAt: task.createdAt ?? new Date().toISOString(),
        }));
      }
      return parsed.items;
    }

    return [];
  } catch (error) {
    console.warn('Unable to load tasks from storage, resetting storage', error);
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function saveTasks(tasks) {
  const payload = {
    version: STORAGE_VERSION,
    filter: currentFilter,
    theme: currentTheme,
    updatedAt: new Date().toISOString(),
    items: tasks,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function applyTheme(theme) {
  const darkMode = theme === 'dark';
  document.body.classList.toggle('dark-theme', darkMode);

  if (themeToggle) {
    themeToggle.textContent = darkMode ? 'Light mode' : 'Dark mode';
    themeToggle.setAttribute('aria-pressed', String(darkMode));
  }
}

function toggleTheme() {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(currentTheme);

  const tasks = loadTasks();
  saveTasks(tasks);
}

function getDateFromInputValue(value) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function formatPickerMonth(date) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function setDatePickerPosition(input) {
  const rect = input.getBoundingClientRect();
  const top = rect.bottom + window.scrollY + 8;
  const left = rect.left + window.scrollX;
  datePicker.style.top = `${top}px`;
  datePicker.style.left = `${left}px`;
}

function renderDatePicker() {
  if (!activeDateInput) return;
  datePicker.innerHTML = '';

  const monthHeader = document.createElement('header');
  const prevButton = document.createElement('button');
  prevButton.type = 'button';
  prevButton.textContent = '←';
  prevButton.setAttribute('aria-label', 'Previous month');
  prevButton.addEventListener('click', () => {
    pickerMonth.setMonth(pickerMonth.getMonth() - 1);
    renderDatePicker();
  });

  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.textContent = '→';
  nextButton.setAttribute('aria-label', 'Next month');
  nextButton.addEventListener('click', () => {
    pickerMonth.setMonth(pickerMonth.getMonth() + 1);
    renderDatePicker();
  });

  const title = document.createElement('h3');
  title.textContent = formatPickerMonth(pickerMonth);
  monthHeader.append(prevButton, title, nextButton);
  datePicker.append(monthHeader);

  const weekdayRow = document.createElement('div');
  weekdayRow.className = 'grid';
  const weekdayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  weekdayNames.forEach((name) => {
    const cell = document.createElement('span');
    cell.className = 'week-day';
    cell.textContent = name;
    weekdayRow.append(cell);
  });
  datePicker.append(weekdayRow);

  const grid = document.createElement('div');
  grid.className = 'grid';
  const firstOfMonth = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth(), 1);
  const daysInMonth = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + 1, 0).getDate();
  const startDay = firstOfMonth.getDay();

  for (let empty = 0; empty < startDay; empty += 1) {
    const spacer = document.createElement('div');
    grid.append(spacer);
  }

  const selectedDate = activeDateInput.value ? getDateFromInputValue(activeDateInput.value) : null;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth(), day);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'day';
    button.textContent = String(day);
    button.addEventListener('click', () => {
      activeDateInput.value = date.toISOString().slice(0, 10);
      hideDatePicker();
      if (activeDateInput === taskDueDate) {
        taskDueDate.focus();
      }
    });

    if (selectedDate &&
      selectedDate.getFullYear() === date.getFullYear() &&
      selectedDate.getMonth() === date.getMonth() &&
      selectedDate.getDate() === date.getDate()) {
      button.classList.add('selected');
    }

    grid.append(button);
  }

  datePicker.append(grid);
}

function showDatePickerFor(input) {
  activeDateInput = input;
  pickerMonth = input.value ? getDateFromInputValue(input.value) : new Date();
  renderDatePicker();
  setDatePickerPosition(input);
  datePicker.hidden = false;
}

function hideDatePicker() {
  datePicker.hidden = true;
  activeDateInput = null;
}

function stopDatePickerClicks(event) {
  event.stopPropagation();
}

function createTaskElement(task, index, tasks) {
  const item = document.createElement('li');
  item.className = `task-item${task.completed ? ' completed' : ''}`;
  item.dataset.id = task.id;
  item.draggable = false;

  const control = document.createElement('div');
  control.className = 'task-control';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.id = `task-${task.id}`;
  checkbox.setAttribute('aria-label', `Mark task ${task.text} as completed`);

  const label = document.createElement('label');
  label.htmlFor = checkbox.id;
  label.className = 'task-label';
  label.textContent = task.text;

  const editInput = document.createElement('input');
  editInput.type = 'text';
  editInput.className = 'task-edit-input';
  editInput.value = task.text;
  editInput.setAttribute('aria-label', `Edit task ${task.text}`);
  editInput.hidden = true;

  const editDueInput = document.createElement('input');
  editDueInput.type = 'text';
  editDueInput.className = 'task-edit-input date-input';
  editDueInput.placeholder = 'Due date';
  editDueInput.value = task.dueDate || '';
  editDueInput.setAttribute('aria-label', `Edit due date for ${task.text}`);
  editDueInput.hidden = true;

  const clearDueDateButton = document.createElement('button');
  clearDueDateButton.type = 'button';
  clearDueDateButton.className = 'clear-date-button';
  clearDueDateButton.textContent = 'Clear date';
  clearDueDateButton.hidden = true;
  clearDueDateButton.setAttribute('aria-label', `Clear due date for ${task.text}`);

  const meta = document.createElement('p');
  meta.className = 'task-meta';
  meta.textContent = task.completed ? 'Completed' : 'Open';
  if (task.dueDate) {
    const dueDate = document.createElement('span');
    dueDate.className = 'due-date';
    dueDate.textContent = `Due ${formatDueDate(task.dueDate)}`;
    meta.append(dueDate);
  }

  control.append(checkbox, label, editInput, editDueInput, meta);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const dragHandle = document.createElement('button');
  dragHandle.type = 'button';
  dragHandle.className = 'drag-handle';
  dragHandle.textContent = '☰';
  dragHandle.setAttribute('aria-label', `Drag to reorder task ${task.text}`);
  dragHandle.tabIndex = 0;

  const moveUpButton = document.createElement('button');
  moveUpButton.type = 'button';
  moveUpButton.textContent = '↑';
  moveUpButton.className = 'move-button';
  moveUpButton.setAttribute('aria-label', `Move task ${task.text} up`);
  moveUpButton.disabled = index === 0;

  const moveDownButton = document.createElement('button');
  moveDownButton.type = 'button';
  moveDownButton.textContent = '↓';
  moveDownButton.className = 'move-button';
  moveDownButton.setAttribute('aria-label', `Move task ${task.text} down`);
  moveDownButton.disabled = index === tasks.length - 1;

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.textContent = 'Edit';
  editButton.className = 'edit-button';
  editButton.setAttribute('aria-label', `Edit task ${task.text}`);

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.textContent = 'Cancel';
  cancelButton.className = 'cancel-button';
  cancelButton.hidden = true;
  cancelButton.setAttribute('aria-label', `Cancel editing task ${task.text}`);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.textContent = 'Delete';
  deleteButton.setAttribute('aria-label', `Delete task ${task.text}`);

  actions.append(dragHandle, moveUpButton, moveDownButton, editButton, cancelButton, clearDueDateButton, deleteButton);

  item.append(control, actions);

  function exitEditMode() {
    label.hidden = false;
    editInput.hidden = true;
    editDueInput.hidden = true;
    cancelButton.hidden = true;
    clearDueDateButton.hidden = true;
    editButton.textContent = 'Edit';
    editButton.setAttribute('aria-label', `Edit task ${task.text}`);
    editInput.value = task.text;
    editDueInput.value = task.dueDate || '';
  }

  function enterEditMode() {
    label.hidden = true;
    editInput.hidden = false;
    editDueInput.hidden = false;
    cancelButton.hidden = false;
    clearDueDateButton.hidden = false;
    editButton.textContent = 'Save';
    editButton.setAttribute('aria-label', `Save task ${task.text}`);
    editInput.focus();
    editInput.select();
  }

  function saveEdits() {
    const updatedText = editInput.value.trim();
    if (!updatedText) {
      editInput.focus();
      return;
    }
    const updatedDueDate = editDueInput.value;
    updateTaskText(task.id, updatedText, updatedDueDate);
  }

  checkbox.addEventListener('change', () => toggleTaskCompleted(task.id));
  moveUpButton.addEventListener('click', () => moveTask(task.id, -1));
  moveDownButton.addEventListener('click', () => moveTask(task.id, 1));
  editButton.addEventListener('click', () => {
    if (editButton.textContent === 'Edit') {
      enterEditMode();
    } else {
      saveEdits();
    }
  });

  cancelButton.addEventListener('click', exitEditMode);

  editInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveEdits();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      exitEditMode();
    }
  });

  editDueInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveEdits();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      exitEditMode();
    }
  });

  editDueInput.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    showDatePickerFor(editDueInput);
    editDueInput.focus();
  });

  clearDueDateButton.addEventListener('click', () => {
    editDueInput.value = '';
    editDueInput.focus();
  });

  deleteButton.addEventListener('click', () => removeTask(task.id));

  item.addEventListener('dragstart', (event) => startDrag(event, task.id));
  item.addEventListener('dragover', handleDragOver);
  item.addEventListener('dragleave', handleDragLeave);
  item.addEventListener('drop', handleDrop);
  item.addEventListener('dragend', handleDragEnd);

  dragHandle.addEventListener('mousedown', (event) => {
    event.stopPropagation();
    item.draggable = true;
  });

  item.addEventListener('dragend', () => {
    item.draggable = false;
  });

  return item;
}

function updateTaskText(taskId, updatedText, updatedDueDate) {
  const tasks = loadTasks().map((task) =>
    task.id === taskId
      ? {
          ...task,
          text: updatedText,
          dueDate: updatedDueDate ?? task.dueDate,
          updatedAt: new Date().toISOString(),
        }
      : task
  );
  saveTasks(tasks);
  renderTasks();
}

function moveTask(taskId, direction) {
  const tasks = loadTasks();
  const index = tasks.findIndex((task) => task.id === taskId);
  if (index === -1) return;

  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= tasks.length) return;

  const [movedTask] = tasks.splice(index, 1);
  tasks.splice(newIndex, 0, movedTask);
  saveTasks(tasks);
  renderTasks();
}

function moveTaskByIds(sourceId, targetId) {
  const tasks = loadTasks();
  const fromIndex = tasks.findIndex((task) => task.id === sourceId);
  const toIndex = tasks.findIndex((task) => task.id === targetId);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

  const [movedTask] = tasks.splice(fromIndex, 1);
  tasks.splice(toIndex, 0, movedTask);
  saveTasks(tasks);
  renderTasks();
}

function startDrag(event, taskId) {
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', taskId);
  event.currentTarget.classList.add('dragging');
}

function handleDragOver(event) {
  event.preventDefault();
  if (event.currentTarget.classList.contains('dragging')) return;
  event.currentTarget.classList.add('drag-over');
  event.dataTransfer.dropEffect = 'move';
}

function handleDragLeave(event) {
  event.currentTarget.classList.remove('drag-over');
}

function handleDrop(event) {
  event.preventDefault();
  const sourceId = event.dataTransfer.getData('text/plain');
  const targetId = event.currentTarget.dataset.id;
  event.currentTarget.classList.remove('drag-over');
  if (sourceId && targetId && sourceId !== targetId) {
    moveTaskByIds(sourceId, targetId);
  }
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove('dragging');
  document.querySelectorAll('.task-item').forEach((item) => item.classList.remove('drag-over'));
}

function formatDueDate(value) {
  try {
    const date = new Date(value);
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return value;
  }
}

function getFilteredTasks(tasks) {
  return tasks.filter((task) => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });
}

function updateFilterButtons() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.setAttribute('aria-pressed', String(isActive));
    button.classList.toggle('active', isActive);
  });
}

function updateClearButtonState(tasks) {
  if (!clearCompletedButton) return;
  clearCompletedButton.disabled = !tasks.some((task) => task.completed);
}

function renderTasks() {
  const tasks = loadTasks();
  const visibleTasks = getFilteredTasks(tasks);
  taskList.innerHTML = '';

  if (visibleTasks.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';

    if (tasks.length === 0) {
      empty.textContent = 'No tasks yet. Add a new task to get started.';
      statusMessage.textContent = 'Task list is empty.';
    } else if (currentFilter === 'active') {
      empty.textContent = 'No active tasks. Mark tasks complete or choose a different filter.';
      statusMessage.textContent = `Showing 0 of ${tasks.length} tasks.`;
    } else if (currentFilter === 'completed') {
      empty.textContent = 'No completed tasks yet. Finish a task to see it here.';
      statusMessage.textContent = `Showing 0 of ${tasks.length} tasks.`;
    } else {
      empty.textContent = 'No tasks match the current filter.';
      statusMessage.textContent = `Showing 0 of ${tasks.length} tasks.`;
    }

    taskList.append(empty);
  } else {
    visibleTasks.forEach((task) => {
      const index = tasks.findIndex((item) => item.id === task.id);
      taskList.append(createTaskElement(task, index, tasks));
    });
    const completedCount = tasks.filter((task) => task.completed).length;
    statusMessage.textContent = `Showing ${visibleTasks.length} of ${tasks.length} tasks. ${completedCount} completed.`;
  }

  taskCount.textContent = `${tasks.length}`;
  updateFilterButtons();
  updateClearButtonState(tasks);
}

function addTask(text, dueDate) {
  const tasks = loadTasks();
  const newTask = {
    id: Date.now().toString(),
    text: text.trim(),
    completed: false,
    dueDate: dueDate || '',
    createdAt: new Date().toISOString(),
  };
  tasks.unshift(newTask);
  saveTasks(tasks);
  renderTasks();
  taskInput.value = '';
  taskDueDate.value = '';
  taskInput.focus();
}

function toggleTaskCompleted(taskId) {
  const tasks = loadTasks();
  const updated = tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  saveTasks(updated);
  renderTasks();
}

function removeTask(taskId) {
  const tasks = loadTasks().filter((task) => task.id !== taskId);
  saveTasks(tasks);
  renderTasks();
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = taskInput.value.trim();
  const dueDateValue = taskDueDate.value;
  if (!value) {
    taskInput.focus();
    return;
  }
  addTask(value, dueDateValue);
});

document.addEventListener('click', (event) => {
  if (!activeDateInput) return;
  if (!datePicker.contains(event.target) && event.target !== activeDateInput) {
    hideDatePicker();
  }
});

datePicker.addEventListener('click', stopDatePickerClicks);

taskDueDate.addEventListener('focus', () => showDatePickerFor(taskDueDate));
taskDueDate.addEventListener('click', () => showDatePickerFor(taskDueDate));
taskDueDate.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  showDatePickerFor(taskDueDate);
  taskDueDate.focus();
});

document.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLInputElement && event.target.classList.contains('date-input')) {
    showDatePickerFor(event.target);
  }
});

if (clearCompletedButton) {
  clearCompletedButton.addEventListener('click', () => {
    const tasks = loadTasks();
    const activeTasks = tasks.filter((task) => !task.completed);
    saveTasks(activeTasks);
    renderTasks();
  });
}

  window.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    applyTheme(currentTheme);
  });
