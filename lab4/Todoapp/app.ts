type TodoFilter = 'all' | 'active' | 'completed';
type TodoListener = () => void;

const TRASH_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;

class TodoItem {
  private static nextId = 1;

  readonly id: number = TodoItem.nextId++;
  completed = false;
  private _text = '';

  constructor(text: string) {
    this.text = text;
  }

  get text(): string {
    return this._text;
  }

  set text(value: string) {
    const clean = value.trim();
    if (clean !== '') this._text = clean;
  }

  get isActive(): boolean {
    return !this.completed;
  }
}

class TodoPublisher {
  private listeners: TodoListener[] = [];

  subscribe(listener: TodoListener): void {
    this.listeners.push(listener);
  }

  protected notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}

class TodoStore extends TodoPublisher {
  private todos: TodoItem[] = [];
  filter: TodoFilter = 'all';

  constructor(...starter: string[]) {
    super();
    this.todos = starter.map((text) => new TodoItem(text));
  }

  add(text: string): TodoItem | null {
    const todo = new TodoItem(text);
    if (todo.text === '') return null;
    this.todos = [...this.todos, todo];
    this.notify();
    return todo;
  }

  toggle(id: number): void {
    const todo = this.todos.find((t) => t.id === id);
    if (!todo) return;
    todo.completed = !todo.completed;
    this.notify();
  }

  rename(id: number, text: string): void {
    const todo = this.todos.find((t) => t.id === id);
    if (!todo) return;
    todo.text = text;
    this.notify();
  }

  remove(id: number): void {
    const index = this.todos.findIndex((t) => t.id === id);
    if (index === -1) return;
    this.todos.splice(index, 1);
    this.notify();
  }

  clearCompleted(): void {
    this.todos = this.todos.filter((t) => t.isActive);
    this.notify();
  }

  clearAll(): void {
    this.todos = [];
    this.notify();
  }

  setFilter(filter: TodoFilter): void {
    this.filter = filter;
    this.notify();
  }

  get visible(): TodoItem[] {
    if (this.filter === 'active') return this.todos.filter((t) => t.isActive);
    if (this.filter === 'completed') return this.todos.filter((t) => t.completed);
    return [...this.todos];
  }

  get total(): number {
    return this.todos.length;
  }

  get activeCount(): number {
    return this.todos.filter((t) => t.isActive).length;
  }
}

function pickElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

const formEl = pickElement<HTMLFormElement>('#add-form');
const inputEl = pickElement<HTMLInputElement>('#new-todo');
const listEl = pickElement<HTMLUListElement>('#todo-list');
const filtersEl = pickElement<HTMLElement>('#filters');
const countEl = pickElement<HTMLElement>('#count');
const clearDoneBtn = pickElement<HTMLButtonElement>('#clear-completed');
const clearAllBtn = pickElement<HTMLButtonElement>('#clear-all');

class TodoView {
  private editingId: number | null = null;

  constructor(private store: TodoStore) {
    store.subscribe(() => this.render());
    this.bindEvents();
    this.render();
  }

  private bindEvents(): void {
    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const todo = this.store.add(inputEl.value);
      inputEl.value = '';
      inputEl.focus();
      if (todo) this.flash(todo.id);
    });

    filtersEl.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest('button');
      if (!button) return;
      const { filter } = button.dataset;
      this.store.setFilter(filter as TodoFilter);
    });

    listEl.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const id = Number(target.closest('li')?.dataset.id);
      if (target.matches('input[type="checkbox"]')) this.store.toggle(id);
      else if (target.closest('.todo__delete')) this.store.remove(id);
    });

    listEl.addEventListener('dblclick', (event) => {
      const target = event.target as HTMLElement;
      if (!target.matches('.todo__text')) return;
      this.editingId = Number(target.closest('li')?.dataset.id);
      this.render();
      const edit = listEl.querySelector<HTMLInputElement>('.todo__edit');
      edit?.focus();
      edit?.select();
    });

    listEl.addEventListener('keydown', (event) => {
      const target = event.target as HTMLInputElement;
      if (!target.matches('.todo__edit')) return;
      if (event.key === 'Enter') this.finishEdit(target.value);
      if (event.key === 'Escape') this.finishEdit(null);
    });

    listEl.addEventListener('focusout', (event) => {
      const target = event.target as HTMLInputElement;
      if (target.matches('.todo__edit')) this.finishEdit(target.value);
    });

    clearDoneBtn.addEventListener('click', () => this.store.clearCompleted());
    clearAllBtn.addEventListener('click', () => this.store.clearAll());
  }

  private finishEdit(text: string | null): void {
    if (this.editingId === null) return;
    const id = this.editingId;
    this.editingId = null;
    if (text === null) this.render();
    else this.store.rename(id, text);
  }

  private flash(id: number): void {
    const row = listEl.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (!row) return;
    row.classList.add('is-new');
    setTimeout(() => row.classList.remove('is-new'), 700);
  }

  private createRow(todo: TodoItem): HTMLLIElement {
    const { id, text, completed } = todo;

    const li = document.createElement('li');
    li.className = completed ? 'todo is-done' : 'todo';
    li.dataset.id = String(id);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = completed;
    checkbox.setAttribute('aria-label', `Mark "${text}" as done`);

    let label: HTMLElement;
    if (this.editingId === id) {
      const edit = document.createElement('input');
      edit.type = 'text';
      edit.className = 'todo__edit';
      edit.value = text;
      label = edit;
    } else {
      label = document.createElement('span');
      label.className = 'todo__text';
      label.textContent = text;
    }

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'todo__delete';
    del.setAttribute('aria-label', `Delete "${text}"`);
    del.innerHTML = TRASH_ICON;

    li.append(checkbox, label, del);
    return li;
  }

  private render(): void {
    const { visible, total, activeCount, filter } = this.store;

    listEl.replaceChildren(...visible.map((todo) => this.createRow(todo)));

    countEl.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} left`;
    clearDoneBtn.disabled = total === activeCount;
    clearAllBtn.disabled = total === 0;

    filtersEl.querySelectorAll('button').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.filter === filter);
    });
  }
}

const todoStore = new TodoStore('See Lecture', 'Solve assignment');
new TodoView(todoStore);