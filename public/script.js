
const form = document.getElementById("uploadForm");
const fileInput = document.getElementById("statement");
const fileLabel = document.getElementById("fileLabel");
const resultsBox = document.getElementById("resultsBox");
const message = document.getElementById("message");
const uploadBox = document.querySelector(".upload-box");
const tableDiv = document.getElementById("tableDiv");
const canvas = document.getElementById("spendChart");
const chartContainer = document.getElementById("chartContainer");
let chartInstance = null;

console.log('chart available', typeof window.Chart);

// Show file name on button
fileInput.addEventListener('change', function() {
    fileLabel.textContent = this.files && this.files.length > 0 ? this.files[0].name : "Choose File";
});

// Handle form submission
form.addEventListener("submit", async function(e) {
    e.preventDefault();

    // Hide upload box and show results
        uploadBox.style.display = "none";
        resultsBox.style.display = "block";

        message.innerHTML = "Analyzing transactions...";
    
    // fetch transactions
    const formData = new FormData(this);

    try {
        // Send data to backend
        const response = await fetch("/upload", {
            method: "POST",
            body: formData
        });

        const data = await response.json();
        const transactions = data.transactions;

        console.log('transactions:', transactions);

        // Totals & categories
        let total = 0;
        let categoryTotals = {};
        transactions.forEach(txn => {
            total += txn.amount;
            if (!categoryTotals[txn.category]) categoryTotals[txn.category] = 0;
            categoryTotals[txn.category] += txn.amount;
        });

        console.log('categoryTotals:', categoryTotals);

        const avg = total / transactions.length;
        const topCategory = Object.keys(categoryTotals).reduce((a,b) =>
            categoryTotals[a] > categoryTotals[b] ? a : b, '-'
        );

        // top spending categoryno
        const topAmount = categoryTotals[topCategory];
        let percentage = ((topAmount / total) * 100).toFixed(1);

        // Update insights
        const insightsBox = document.getElementById("insightsBox");
        insightsBox.innerHTML = `
             You spent <strong>₹${topAmount}</strong> on <strong>${topCategory}</strong> 
             this month — that’s <strong>${percentage}%</strong> of your total spend.
        `;

        // Update summary cards
        document.getElementById("totalSpend").textContent = `₹${total.toFixed(2)}`;
        document.getElementById("topCategory").textContent = topCategory;
        document.getElementById("averageSpend").textContent = `₹${avg.toFixed(2)}`;
        document.getElementById("numTransactions").textContent = transactions.length;

        //table
        let html = `<table border="1" cellpadding="8">
            <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount (₹)</th>
            </tr>`;
        transactions.forEach(txn => {
            html += `<tr>
                <td>${txn.date}</td>
                <td>${txn.description}</td>
                <td>${txn.category}</td>
                <td>₹${txn.amount}</td>
            </tr>`;
        });
        html += `</table>`;
        tableDiv.innerHTML = html;

        // Pie Chart
        setTimeout(() => {
        const ctx = document.getElementById("spendChart").getContext("2d");
        if (chartInstance) chartInstance.destroy();

        chartInstance = new Chart(ctx, {
            type: "pie",
            data: {
                labels: Object.keys(categoryTotals),
                datasets: [{
                    label: "Spending by Category",
                    data: Object.values(categoryTotals),
                    backgroundColor: [
                        "#d72658",
                        "#5f43e9",
                        "rgb(181, 19, 132)",
                        "#4CAF50",
                        "#9C27B0",
                        "#FF9800"
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 12, padding: 10 } },
                    animation: {
                        animateRotate: true,
                        animateScale: true
                    }
                }
            }
        });

        // animation
        document.querySelector('.chart-container').classList.add('slide-fade-active');
        }, 50);

        message.textContent = "";

    } catch (error) {
        message.textContent = "Error analyzing transactions. Please try again.";
        console.error(error);
    }
});