(() => {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const compactCurrency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  });
  const dataBody = document.getElementById("monthly-data");
  const dataTab = document.getElementById("data-tab");
  const chartTab = document.getElementById("chart-tab");
  const dataPanel = document.getElementById("data-panel");
  const chartPanel = document.getElementById("chart-panel");
  const chartError = document.getElementById("chart-error");
  const usernameForm = document.getElementById("username-form");
  const usernameInput = document.getElementById("username-input");
  const usernameStatus = document.getElementById("username-status");
  const downloadChartButton = document.getElementById("download-chart-button");
  const uploadButton = document.getElementById("upload-expenses-button");
  const fileInput = document.getElementById("expense-file-input");
  const importStatus = document.getElementById("import-status");
  const inputs = [];
  let financeChart;

  usernameInput.addEventListener("input", () => {
    usernameStatus.textContent = "";
    usernameStatus.hidden = true;
  });

  usernameForm.addEventListener("submit", event => {
    event.preventDefault();
    usernameStatus.textContent = "Username accepted.";
    usernameStatus.hidden = false;
  });

  months.forEach((month, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <th class="month-name" scope="row">${month}</th>
      <td>
        <label class="input-wrap">
          <span class="input-currency" aria-hidden="true">$</span>
          <input class="money-input" type="number" min="0" step="0.01" inputmode="decimal"
            aria-label="${month} income in US dollars" placeholder="0.00" data-index="${index}" data-kind="income">
        </label>
      </td>
      <td>
        <label class="input-wrap">
          <span class="input-currency" aria-hidden="true">$</span>
          <input class="money-input" type="number" min="0" step="0.01" inputmode="decimal"
            aria-label="${month} expenses in US dollars" placeholder="0.00" data-index="${index}" data-kind="expenses">
        </label>
      </td>`;
    dataBody.appendChild(row);
    inputs.push(...row.querySelectorAll("input"));
  });

  function getMonthlyValues() {
    return months.map((_, index) => {
      const incomeInput = inputs[index * 2];
      const expenseInput = inputs[index * 2 + 1];
      return {
        income: readAmount(incomeInput),
        expenses: readAmount(expenseInput)
      };
    });
  }

  function readAmount(input) {
    const value = input.valueAsNumber;
    return input.value === "" || !Number.isFinite(value) || value < 0 ? 0 : value;
  }

  function updateSummary(values) {
    const income = values.reduce((total, month) => total + month.income, 0);
    const expenses = values.reduce((total, month) => total + month.expenses, 0);
    document.getElementById("total-income").textContent = currency.format(income);
    document.getElementById("total-expenses").textContent = currency.format(expenses);
    document.getElementById("net-cash-flow").textContent = currency.format(income - expenses);
  }

  function createChart(values) {
    if (typeof Chart === "undefined") {
      chartError.classList.add("visible");
      document.querySelector(".chart-container").hidden = true;
      return;
    }

    financeChart = new Chart(document.getElementById("finance-chart"), {
      type: "bar",
      data: {
        labels: months.map(month => month.slice(0, 3)),
        datasets: [
          {
            label: "Income",
            data: values.map(month => month.income),
            backgroundColor: "#4667e8",
            borderRadius: 4,
            maxBarThickness: 23
          },
          {
            label: "Expenses",
            data: values.map(month => month.expenses),
            backgroundColor: "#a9b6d5",
            borderRadius: 4,
            maxBarThickness: 23
          }
        ]
      },
      options: {
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: "index" },
        plugins: {
          legend: {
            display: true,
            position: "top",
            align: "end",
            labels: {
              boxWidth: 8,
              boxHeight: 8,
              color: "#7d899b",
              font: { size: 11 },
              padding: 18
            }
          },
          tooltip: {
            backgroundColor: "#17243b",
            padding: 12,
            callbacks: {
              label: context => `${context.dataset.label}: ${currency.format(context.parsed.y)}`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: "#8995a8", font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            border: { display: false, dash: [4, 4] },
            grid: { color: "#edf0f5" },
            ticks: {
              color: "#8995a8",
              font: { size: 10 },
              callback: value => compactCurrency.format(value)
            }
          }
        }
      }
    });
    downloadChartButton.disabled = false;
  }

  downloadChartButton.addEventListener("click", () => {
    if (!financeChart) return;
    const link = document.createElement("a");
    link.href = document.getElementById("finance-chart").toDataURL("image/png");
    link.download = "bucks2bar-monthly-finances.png";
    link.click();
  });

  function refresh() {
    const values = getMonthlyValues();
    updateSummary(values);
    if (financeChart) {
      financeChart.data.datasets[0].data = values.map(month => month.income);
      financeChart.data.datasets[1].data = values.map(month => month.expenses);
      financeChart.update();
    }
  }

  inputs.forEach(input => input.addEventListener("input", refresh));

  const monthPattern = /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|october|oct|november|nov|december|dec)\b/i;

  function getMonthIndex(value) {
    const text = String(value).trim().toLowerCase();
    return months.findIndex(month => {
      const shortName = month.slice(0, 3).toLowerCase();
      return text === month.toLowerCase() ||
        text === shortName ||
        text.startsWith(`${month.toLowerCase()} `) ||
        text.startsWith(`${shortName} `);
    });
  }

  function parseExpenseAmount(value, rowNumber) {
    let text = String(value).trim();
    if (!text) return null;
    if (/^\(.*\)$/.test(text)) text = `-${text.slice(1, -1)}`;
    text = text.replace(/[$,\s]/g, "").replace(/USD/gi, "");
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text)) {
      throw new Error(`The expense amount on row ${rowNumber} is not a valid number.`);
    }
    const amount = Number(text);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(`The expense amount on row ${rowNumber} must be zero or more.`);
    }
    return amount;
  }

  function addMonthlyExpense(expenses, monthIndex, amount) {
    const total = (expenses.get(monthIndex) || 0) + amount;
    expenses.set(monthIndex, Math.round(total * 100) / 100);
  }

  async function parseSpreadsheet(file) {
    if (typeof XLSX === "undefined") {
      throw new Error("The spreadsheet reader could not be loaded. Check your internet connection and reload.");
    }
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!firstSheet) throw new Error("The spreadsheet does not contain a worksheet.");

    const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: "" });
    const headerIndex = rows.findIndex(row => {
      const headers = row.map(value => String(value).trim().toLowerCase());
      return headers.some(value => /\bmonth\b/.test(value)) &&
        headers.some(value => /\bexpenses?\b/.test(value));
    });
    if (headerIndex < 0) {
      throw new Error("Add a header row with Month and Expenses columns, followed by monthly values.");
    }

    const headers = rows[headerIndex].map(value => String(value).trim().toLowerCase());
    const monthColumn = headers.findIndex(value => /\bmonth\b/.test(value));
    const expenseColumn = headers.findIndex(value => /\bexpenses?\b/.test(value));
    const expenses = new Map();

    rows.slice(headerIndex + 1).forEach((row, index) => {
      const monthIndex = getMonthIndex(row[monthColumn]);
      if (monthIndex < 0) return;
      const amount = parseExpenseAmount(row[expenseColumn], headerIndex + index + 2);
      if (amount !== null) addMonthlyExpense(expenses, monthIndex, amount);
    });

    if (expenses.size === 0) {
      throw new Error("No monthly expense values were found. Check the Month and Expenses columns.");
    }
    return expenses;
  }

  async function parsePdf(file) {
    if (typeof pdfjsLib === "undefined") {
      throw new Error("The PDF reader could not be loaded. Check your internet connection and reload.");
    }
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const expenses = new Map();

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const items = content.items
        .filter(item => item.str && Array.isArray(item.transform))
        .sort((a, b) => b.transform[5] - a.transform[5] || a.transform[4] - b.transform[4]);
      const lines = [];

      items.forEach(item => {
        const y = item.transform[5];
        let line = lines[lines.length - 1];
        if (!line || Math.abs(line.y - y) > 3) {
          line = { y, items: [] };
          lines.push(line);
        }
        line.items.push(item);
      });

      lines.forEach(line => {
        const text = line.items
          .sort((a, b) => a.transform[4] - b.transform[4])
          .map(item => item.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        const monthMatch = monthPattern.exec(text);
        if (!monthMatch) return;
        const monthIndex = getMonthIndex(monthMatch[0]);
        const afterMonth = text.slice(monthMatch.index + monthMatch[0].length);
        const amountMatch = afterMonth.match(/\(\s*\$?\s*\d[\d,]*(?:\.\d+)?\s*\)|-?\s*\$?\s*\d[\d,]*(?:\.\d+)?/);
        if (monthIndex < 0 || !amountMatch) return;
        const amount = parseExpenseAmount(amountMatch[0], pageNumber);
        if (amount !== null) addMonthlyExpense(expenses, monthIndex, amount);
      });
    }

    if (expenses.size === 0) {
      throw new Error("No monthly expense rows found. Use a text-based PDF with one month and expense amount per row.");
    }
    return expenses;
  }

  function setImportStatus(message, isError) {
    importStatus.textContent = message;
    importStatus.classList.toggle("error", Boolean(isError));
    importStatus.hidden = !message;
  }

  uploadButton.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;

    uploadButton.disabled = true;
    setImportStatus(`Reading ${file.name}…`, false);
    try {
      const extension = file.name.split(".").pop().toLowerCase();
      let expenses;
      if (extension === "pdf") {
        expenses = await parsePdf(file);
      } else if (["csv", "xls", "xlsx"].includes(extension)) {
        expenses = await parseSpreadsheet(file);
      } else {
        throw new Error("Choose a CSV, Excel (.xls or .xlsx), or PDF file.");
      }

      expenses.forEach((amount, monthIndex) => {
        inputs[monthIndex * 2 + 1].value = amount.toFixed(2);
      });
      refresh();
      setImportStatus(
        `Imported expenses for ${expenses.size} month${expenses.size === 1 ? "" : "s"} from ${file.name}. Other months were left unchanged.`,
        false
      );
    } catch (error) {
      setImportStatus(`Import failed: ${error.message}`, true);
    } finally {
      uploadButton.disabled = false;
      fileInput.value = "";
    }
  });

  function selectTab(selectedTab) {
    const isData = selectedTab === dataTab;
    dataTab.setAttribute("aria-selected", String(isData));
    dataTab.tabIndex = isData ? 0 : -1;
    chartTab.setAttribute("aria-selected", String(!isData));
    chartTab.tabIndex = isData ? -1 : 0;
    dataPanel.hidden = !isData;
    chartPanel.hidden = isData;

    if (!isData) {
      if (!financeChart && typeof Chart !== "undefined") {
        createChart(getMonthlyValues());
      } else if (financeChart) {
        financeChart.resize();
      } else {
        createChart(getMonthlyValues());
      }
    }
  }

  [dataTab, chartTab].forEach((tab, index, tabs) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const nextTab = tabs[(index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        selectTab(nextTab);
        nextTab.focus();
      }
    });
  });

  refresh();
})();
