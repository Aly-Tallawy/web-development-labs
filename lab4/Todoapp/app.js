"use strict";
const TRASH_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;
class TodoItem {
    constructor(text) {
        this.id = TodoItem.nextId++;
        this.completed = false;
        this._text = '';
        this.text = text;
    }
    get text() {
        return this._text;
    }
    set text(value) {
        const clean = value.trim();
        if (clean !== '')
            this._text = clean;
    }
    get isActive() {
        return !this.completed;
    }
}
TodoItem.nextId = 1;
class TodoPublisher {
    constructor() {
        this.listeners = [];
    }
    subscribe(listener) {
        this.listeners.push(listener);
    }
    notify() {
        this.listeners.forEach((listener) => listener());
    }
}
class TodoStore extends TodoPublisher {
    constructor(...starter) {
        super();
        this.todos = [];
        this.filter = 'all';
        this.todos = starter.map((text) => new TodoItem(text));
    }
    add(text) {
        const todo = new TodoItem(text);
        if (todo.text === '')
            return null;
        this.todos = [...this.todos, todo];
        this.notify();
        return todo;
    }
    toggle(id) {
        const todo = this.todos.find((t) => t.id === id);
        if (!todo)
            return;
        todo.completed = !todo.completed;
        this.notify();
    }
    rename(id, text) {
        const todo = this.todos.find((t) => t.id === id);
        if (!todo)
            return;
        todo.text = text;
        this.notify();
    }
    remove(id) {
        const index = this.todos.findIndex((t) => t.id === id);
        if (index === -1)
            return;
        this.todos.splice(index, 1);
        this.notify();
    }
    clearCompleted() {
        this.todos = this.todos.filter((t) => t.isActive);
        this.notify();
    }
    clearAll() {
        this.todos = [];
        this.notify();
    }
    setFilter(filter) {
        this.filter = filter;
        this.notify();
    }
    get visible() {
        if (this.filter === 'active')
            return this.todos.filter((t) => t.isActive);
        if (this.filter === 'completed')
            return this.todos.filter((t) => t.completed);
        return [...this.todos];
    }
    get total() {
        return this.todos.length;
    }
    get activeCount() {
        return this.todos.filter((t) => t.isActive).length;
    }
}
function pickElement(selector) {
    const element = document.querySelector(selector);
    if (!element)
        throw new Error(`Missing element: ${selector}`);
    return element;
}
const formEl = pickElement('#add-form');
const inputEl = pickElement('#new-todo');
const listEl = pickElement('#todo-list');
const filtersEl = pickElement('#filters');
const countEl = pickElement('#count');
const clearDoneBtn = pickElement('#clear-completed');
const clearAllBtn = pickElement('#clear-all');
class TodoView {
    constructor(store) {
        this.store = store;
        this.editingId = null;
        store.subscribe(() => this.render());
        this.bindEvents();
        this.render();
    }
    bindEvents() {
        formEl.addEventListener('submit', (event) => {
            event.preventDefault();
            const todo = this.store.add(inputEl.value);
            inputEl.value = '';
            inputEl.focus();
            if (todo)
                this.flash(todo.id);
        });
        filtersEl.addEventListener('click', (event) => {
            const button = event.target.closest('button');
            if (!button)
                return;
            const { filter } = button.dataset;
            this.store.setFilter(filter);
        });
        listEl.addEventListener('click', (event) => {
            const target = event.target;
            const id = Number(target.closest('li')?.dataset.id);
            if (target.matches('input[type="checkbox"]'))
                this.store.toggle(id);
            else if (target.closest('.todo__delete'))
                this.store.remove(id);
        });
        listEl.addEventListener('dblclick', (event) => {
            const target = event.target;
            if (!target.matches('.todo__text'))
                return;
            this.editingId = Number(target.closest('li')?.dataset.id);
            this.render();
            const edit = listEl.querySelector('.todo__edit');
            edit?.focus();
            edit?.select();
        });
        listEl.addEventListener('keydown', (event) => {
            const target = event.target;
            if (!target.matches('.todo__edit'))
                return;
            if (event.key === 'Enter')
                this.finishEdit(target.value);
            if (event.key === 'Escape')
                this.finishEdit(null);
        });
        listEl.addEventListener('focusout', (event) => {
            const target = event.target;
            if (target.matches('.todo__edit'))
                this.finishEdit(target.value);
        });
        clearDoneBtn.addEventListener('click', () => this.store.clearCompleted());
        clearAllBtn.addEventListener('click', () => this.store.clearAll());
    }
    finishEdit(text) {
        if (this.editingId === null)
            return;
        const id = this.editingId;
        this.editingId = null;
        if (text === null)
            this.render();
        else
            this.store.rename(id, text);
    }
    flash(id) {
        const row = listEl.querySelector(`[data-id="${id}"]`);
        if (!row)
            return;
        row.classList.add('is-new');
        setTimeout(() => row.classList.remove('is-new'), 700);
    }
    createRow(todo) {
        const { id, text, completed } = todo;
        const li = document.createElement('li');
        li.className = completed ? 'todo is-done' : 'todo';
        li.dataset.id = String(id);
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = completed;
        checkbox.setAttribute('aria-label', `Mark "${text}" as done`);
        let label;
        if (this.editingId === id) {
            const edit = document.createElement('input');
            edit.type = 'text';
            edit.className = 'todo__edit';
            edit.value = text;
            label = edit;
        }
        else {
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
    render() {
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