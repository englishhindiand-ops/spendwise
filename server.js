const express = require("express");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const pdfParse = require("pdf-parse");

const app = express();
const PORT = process.env.PORT || 10000;

// Serve frontend
app.use(express.static(path.join(__dirname, "public")));
app.use('/node_modules',express.static(path.join(__dirname, 'node_modules')));

// Configure multer
const upload = multer({ dest: "uploads/" });

// Upload route
app.post("/upload", upload.single("statement"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const filePath = req.file.path;

        const dataBuffer = fs.readFileSync(filePath);
        const pdfData = await pdfParse(dataBuffer);

        let text = pdfData.text;

        // Clean extra spaces
        text = text.replace(/\s+/g, " ");

        let transactions = [];

        // Regex to capture: Date, Amount, Description
        const transactionRegex =
            /([A-Z][a-z]{2}\s\d{2},\s\d{4}).*?DEBIT\s*[^\d]*([\d,]+\.\d+|[\d,]+)(.*?)(?=[A-Z][a-z]{2}\s\d{2},\s\d{4}|$)/g;

        // Categorization function
        function categorize(description) {
            const text = description.toLowerCase();

            if (text.includes("swiggy") || text.includes("zomato") || (text.includes("bistro") || text.includes("zepto")) || (text.includes("blinkit") || text.includes("instamart")) || text.includes("minutes"))
                return "Food";

            if (text.includes("uber") || text.includes("ola") || (text.includes("rapido") || text.includes("indrive")))
                return "Travel";

            if (text.includes("amazon") || text.includes("flipkart") || (text.includes("nykaa") || text.includes("myntra")) || text.includes("ajio") || text.includes("meesho") || text.includes("amazon"))
                return "Shopping";

            if (text.includes("netflix") || text.includes("spotify") || text.includes("youtube") || text.includes("prime") || text.includes("hotstar"))
                return "Subscriptions";

            if (
                text.includes("recharge") || text.includes("electricity") || text.includes("bill") || text.includes("water") || text.includes("gas") || text.includes("dth"))
                return "Bills";

            return "Others";
        }

        let match;

        while ((match = transactionRegex.exec(text)) !== null) {
            const date = match[1];
            const amount = parseFloat(match[2].replace(/,/g, ""));

            const description = match[3]
                .trim()
                .split("Transaction ID")[0]
                .trim();

            transactions.push({
                date,
                description,
                amount,
                category: categorize(description),
            });
        }

        fs.unlinkSync(filePath);

        console.log("===== TRANSACTIONS =====");
        console.log(transactions);

        res.json({
            message: "Analysis Complete",
            transactions: transactions,
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error processing PDF" });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});