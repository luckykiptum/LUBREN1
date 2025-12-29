document.addEventListener("DOMContentLoaded", () => {
  const dailyTotalEl = document.getElementById("dailyTotal");
  const weeklyTotalEl = document.getElementById("weeklyTotal");
  const monthlyTotalEl = document.getElementById("monthlyTotal");
  const salesDataEl = document.getElementById("salesData");

  const fromDateInput = document.getElementById("fromDate");
  const toDateInput = document.getElementById("toDate");
  const applyFilterBtn = document.getElementById("applyFilterBtn");

  const dailyCtx = document.getElementById("dailyProfitChart").getContext("2d");
  const weeklyCtx = document.getElementById("weeklyProfitChart").getContext("2d");
  const monthlyCtx = document.getElementById("monthlyProfitChart").getContext("2d");

  let sales = [];

  // Fetch sales data from the server
  function loadSales() {
    fetch("/sales")
      .then(res => res.json())
      .then(data => {
        sales = data;
        renderData();
      })
      .catch(err => {
        console.error("Error fetching sales:", err);
        alert("Failed to load sales data.");
      });
  }

  // Apply filters based on date range
  function applyFilters() {
    const fromDate = new Date(fromDateInput.value);
    const toDate = new Date(toDateInput.value);

    let filteredSales = sales.filter(sale => {
      const saleDate = new Date(sale.soldAt);
      return (!fromDate || saleDate >= fromDate) && (!toDate || saleDate <= toDate);
    });

    renderData(filteredSales);
  }

  applyFilterBtn.addEventListener("click", applyFilters);

  // Render the total profit (daily, weekly, monthly)
  function calculateProfits(sales) {
    let dailyProfit = 0;
    let weeklyProfit = 0;
    let monthlyProfit = 0;

    const daily = {};
    const weekly = {};
    const monthly = {};

    sales.forEach(sale => {
      let saleTotal = 0;
      let saleProfit = 0;

      sale.items.forEach(item => {
        const itemProfit = item.quantity * (item.price - item.cost);
        saleTotal += item.quantity * item.price;
        saleProfit += itemProfit;
      });

      const saleDate = new Date(sale.soldAt);
      const dayKey = saleDate.toISOString().slice(0, 10);
      daily[dayKey] = (daily[dayKey] || 0) + saleProfit;

      const week = Math.ceil((((saleDate - new Date(saleDate.getFullYear(),0,1)) / 86400000) + 1) / 7);
      const weekKey = `${saleDate.getFullYear()} Week ${week}`;
      weekly[weekKey] = (weekly[weekKey] || 0) + saleProfit;

      const monthKey = `${saleDate.getFullYear()}-${String(saleDate.getMonth()+1).padStart(2,"0")}`;
      monthly[monthKey] = (monthly[monthKey] || 0) + saleProfit;

      dailyProfit += saleProfit;
      weeklyProfit += saleProfit;
      monthlyProfit += saleProfit;
    });

    dailyTotalEl.textContent = dailyProfit.toFixed(2);
    weeklyTotalEl.textContent = weeklyProfit.toFixed(2);
    monthlyTotalEl.textContent = monthlyProfit.toFixed(2);

    return { daily, weekly, monthly };
  }

  // Render sales data in the table
  function renderSalesTable(sales) {
    salesDataEl.innerHTML = ""; // Clear previous data

    sales.forEach(sale => {
      let totalAmount = 0;
      let totalProfit = 0;

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${new Date(sale.soldAt).toLocaleString()}</td>
        <td>${sale.customer}</td>
        <td>
          <ul>
            ${sale.items.map(item => `<li>${item.product} (Qty: ${item.quantity})</li>`).join('')}
          </ul>
        </td>
        <td>KES ${sale.total.toFixed(2)}</td>
        <td>KES ${sale.profit.toFixed(2)}</td>
      `;
      salesDataEl.appendChild(row);
    });
  }

  // Render charts
  function renderCharts({ daily, weekly, monthly }) {
    new Chart(dailyCtx, {
      type: "bar",
      data: {
        labels: Object.keys(daily),
        datasets: [{
          label: "Daily sales (KES)",
          data: Object.values(daily),
          backgroundColor: "rgba(0,128,0,0.6)"
        }]
      }
    });

    new Chart(weeklyCtx, {
      type: "bar",
      data: {
        labels: Object.keys(weekly),
        datasets: [{
          label: "Weekly sales (KES)",
          data: Object.values(weekly),
          backgroundColor: "rgba(0,128,0,0.6)"
        }]
      }
    });

    new Chart(monthlyCtx, {
      type: "bar",
      data: {
        labels: Object.keys(monthly),
        datasets: [{
          label: "Monthly sales (KES)",
          data: Object.values(monthly),
          backgroundColor: "rgba(0,128,0,0.6)"
        }]
      }
    });
  }

  // Render all the data (total profits, charts, and sales table)
  function renderData(filteredSales = sales) {
    const profits = calculateProfits(filteredSales);
    renderSalesTable(filteredSales);
    renderCharts(profits);
  }

  // Initial load of sales data
  loadSales();
});
