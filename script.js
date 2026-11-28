"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "shaxsiy-hisob. yozuvlar";
  const THEME_KEY = "shaxsiy-hisob.mavzu";
  const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const localDateString = (date) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };
  const today = localDateString(new Date());
  const currentMonth = today.slice(0, 7);
  let entries = [];
  let toastTimer;

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function loadEntries() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error("Saqlangan yozuvlar ro‘yxati noto‘g‘ri.");
      return parsed.filter((entry) =>
        entry &&
        typeof entry.id === "string" &&
        (entry.type === "income" || entry.type === "expense") &&
        typeof entry.name === "string" &&
        Number.isSafeInteger(entry.amount) && entry.amount > 0 &&
        typeof entry.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
      ).map((entry) => ({ ...entry, createdAt: Number(entry.createdAt) || 0 }));
    } catch (error) {
      console.error("Saqlangan yozuvlarni o‘qib bo‘lmadi:", error);
      showToast("Saqlangan yozuvlarni o‘qib bo‘lmadi.");
      return [];
    }
  }

  function saveEntries(nextEntries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
      entries = nextEntries;
      return true;
    } catch (error) {
      console.error("Yozuvlarni saqlab bo‘lmadi:", error);
      showToast("Yozuv saqlanmadi. Brauzer xotirasini tekshiring.");
      return false;
    }
  }

  function formatMoney(amount) {
    return `${Math.round(Number(amount) || 0).toLocaleString("en-US").replace(/,/g, " ")} so'm`;
  }

  function formatDate(value) {
    const date = new Date(`${value}T00:00:00`);
    return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  function selectedMonth() {
    return $("#month-select").value || currentMonth;
  }

  function getMonthTotals(month) {
    return entries.reduce((totals, entry) => {
      if (!entry.date.startsWith(month)) return totals;
      if (entry.type === "income") totals.income += entry.amount;
      else totals.expense += entry.amount;
      return totals;
    }, { income: 0, expense: 0 });
  }

  function renderSummary() {
    const month = selectedMonth();
    const totals = getMonthTotals(month);
    const balance = totals.income - totals.expense;
    $("#balance-total").textContent = formatMoney(balance);
    $("#income-total").textContent = formatMoney(totals.income);
    $("#expense-total").textContent = formatMoney(totals.expense);
    const [year, monthNumber] = month.split("-").map(Number);
    const caption = `${MONTHS[monthNumber - 1]} ${year} oyi`;
    $("#balance-caption").textContent = caption;
    $("#income-caption").textContent = `${caption} daromadi`;
    $("#expense-caption").textContent = `${caption} xarajati`;
    $("#history-month-note").textContent = `${caption} yozuvlari`;
  }

  function renderReport() {
    const month = selectedMonth();
    const totals = getMonthTotals(month);
    const net = totals.income - totals.expense;
    $("#report-income").textContent = formatMoney(totals.income);
    $("#report-expense").textContent = formatMoney(totals.expense);
    $("#report-net").textContent = formatMoney(net);
    $("#net-result").classList.toggle("negative", net < 0);
    $("#report-status").textContent = net > 0
      ? "Daromaddan xarajatlar ayrildi"
      : net < 0 ? "Xarajatlar daromaddan oshdi" : "Tanlangan oy yakuni";
  }

  function renderHistory() {
    const month = selectedMonth();
    const filtered = entries
      .filter((entry) => entry.date.startsWith(month))
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const list = $("#history-list");
    list.replaceChildren();
    $("#empty-state").classList.toggle("hidden", filtered.length > 0);
    $(".table-wrap").classList.toggle("hidden", filtered.length === 0);
    $("#record-count").textContent = `${filtered.length} ta yozuv`;

    filtered.forEach((entry) => {
      const row = document.createElement("tr");
      row.dataset.id = entry.id;

      const dateCell = document.createElement("td");
      dateCell.textContent = formatDate(entry.date);

      const nameCell = document.createElement("td");
      nameCell.className = "entry-name";
      nameCell.textContent = entry.name;

      const typeCell = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `type-badge ${entry.type}`;
      badge.textContent = entry.type === "income" ? "＋ Kirim" : "− Xarajat";
      typeCell.append(badge);

      const amountCell = document.createElement("td");
      amountCell.className = `row-amount ${entry.type}`;
      amountCell.textContent = `${entry.type === "income" ? "+" : "−"} ${formatMoney(entry.amount)}`;

      const actionsCell = document.createElement("td");
      const actions = document.createElement("div");
      actions.className = "row-actions";
      const editButton = document.createElement("button");
      editButton.className = "row-action";
      editButton.type = "button";
      editButton.dataset.action = "edit";
      editButton.textContent = "Tahrirlash";
      const deleteButton = document.createElement("button");
      deleteButton.className = "row-action delete";
      deleteButton.type = "button";
      deleteButton.dataset.action = "delete";
      deleteButton.textContent = "O‘chirish";
      actions.append(editButton, deleteButton);
      actionsCell.append(actions);

      row.append(dateCell, nameCell, typeCell, amountCell, actionsCell);
      list.append(row);
    });
  }

  function render() {
    renderSummary();
    renderReport();
    renderHistory();
  }

  function setEntryType(type) {
    $("#entry-type").value = type;
    $$("[data-entry-type]").forEach((button) => {
      button.classList.toggle("active", button.dataset.entryType === type);
    });
  }

  function clearForm() {
    $("#entry-form").reset();
    $("#entry-id").value = "";
    $("#entry-type").value = "income";
    $("#entry-date").value = today;
    setEntryType("income");
    $("#save-entry").innerHTML = 'Saqlash <span aria-hidden="true">→</span>';
    $("#cancel-edit").classList.add("hidden");
  }

  function beginEdit(id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) {
      showToast("Tahrirlanadigan yozuv topilmadi.");
      return;
    }
    $("#entry-id").value = entry.id;
    $("#entry-name").value = entry.name;
    $("#entry-amount").value = String(entry.amount);
    $("#entry-date").value = entry.date;
    setEntryType(entry.type);
    $("#save-entry").innerHTML = 'O‘zgarishni saqlash <span aria-hidden="true">→</span>';
    $("#cancel-edit").classList.remove("hidden");
    $("#entry-name").focus();
    $("#entry-title").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function editOrDeleteHistory(event) {
    const button = event.target.closest("button[data-action]");
    if (!button || !event.currentTarget.contains(button)) return;
    const row = button.closest("tr[data-id]");
    if (!row) return;
    if (button.dataset.action === "edit") {
      beginEdit(row.dataset.id);
      return;
    }
    if (button.dataset.action === "delete") {
      const remaining = entries.filter((entry) => entry.id !== row.dataset.id);
      if (remaining.length === entries.length) {
        showToast("O‘chiriladigan yozuv topilmadi.");
        return;
      }
      if (!saveEntries(remaining)) return;
      if ($("#entry-id").value === row.dataset.id) clearForm();
      render();
      showToast("Yozuv o‘chirildi.");
    }
  }

  function makeReportText() {
    const month = selectedMonth();
    const [year, monthNumber] = month.split("-").map(Number);
    const totals = getMonthTotals(month);
    const net = totals.income - totals.expense;
    return [
      `Oy oxiri hisoboti — ${MONTHS[monthNumber - 1]} ${year}`,
      `Olingan oylik / kirim: ${formatMoney(totals.income)}`,
      `Sarflangan pul: ${formatMoney(totals.expense)}`,
      `Sarmoyaga qolgan sof foyda: ${formatMoney(net)}`
    ].join("\n");
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(makeReportText());
      showToast("Hisobot nusxalandi.");
    } catch (error) {
      console.error("Hisobotni nusxalab bo‘lmadi:", error);
      showToast("Nusxa olib bo‘lmadi. Brauzer ruxsatlarini tekshiring.");
    }
  }

  function applyTheme(theme) {
    const light = theme === "light";
    document.body.classList.toggle("light", light);
    $("#theme-toggle").textContent = light ? "☾" : "☀";
    $("#theme-toggle").setAttribute("aria-label", light ? "Tungi rejimni yoqish" : "Yorug‘ rejimni yoqish");
    $("#theme-toggle").title = light ? "Tungi rejimga o‘tish" : "Yorug‘ rejimga o‘tish";
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      console.error("Mavzu sozlamasini saqlab bo‘lmadi:", error);
      showToast("Mavzu sozlamasini saqlab bo‘lmadi.");
    }
  }

  function loadTheme() {
    try {
      applyTheme(localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark");
    } catch (error) {
      console.error("Mavzu sozlamasini o‘qib bo‘lmadi:", error);
      applyTheme("dark");
    }
  }

  $("#entry-date").value = today;
  $("#month-select").value = currentMonth;
  entries = loadEntries();
  render();
  loadTheme();

  $("#entry-tabs").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-entry-type]");
    if (button && event.currentTarget.contains(button)) setEntryType(button.dataset.entryType);
  });

  $("#entry-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const id = $("#entry-id").value;
    const name = $("#entry-name").value.trim();
    const amount = Number($("#entry-amount").value);
    const date = $("#entry-date").value;

    if (!name) {
      showToast("Yozuv nomini kiriting.");
      $("#entry-name").focus();
      return;
    }
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      showToast("Summani musbat butun son bilan kiriting.");
      $("#entry-amount").focus();
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      showToast("Sanani to‘g‘ri tanlang.");
      $("#entry-date").focus();
      return;
    }

    const oldEntry = entries.find((entry) => entry.id === id);
    const savedEntry = {
      id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`),
      type: $("#entry-type").value,
      name,
      amount,
      date,
      createdAt: oldEntry ? oldEntry.createdAt : Date.now()
    };
    const nextEntries = id
      ? entries.map((entry) => entry.id === id ? savedEntry : entry)
      : [...entries, savedEntry];

    if (!saveEntries(nextEntries)) return;
    $("#month-select").value = date.slice(0, 7);
    clearForm();
    render();
    showToast(id ? "Yozuv muvaffaqiyatli yangilandi!" : "Muvaffaqiyatli saqlandi!");
  });

  $("#history-list").addEventListener("click", editOrDeleteHistory);
  $("#month-select").addEventListener("change", render);
  $("#cancel-edit").addEventListener("click", clearForm);
  $("#copy-report").addEventListener("click", copyReport);
  $("#theme-toggle").addEventListener("click", () => {
    applyTheme(document.body.classList.contains("light") ? "dark" : "light");
  });
});
