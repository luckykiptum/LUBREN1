const fs = require("fs");
const path = require("path");

const DB_FILE = path.join(__dirname, "db.json");

// Check if db.json exists
if (!fs.existsSync(DB_FILE)) {
  console.error("❌ db.json not found!");
  process.exit(1);
}

// Read DB
const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));

let updated = false;

// Add cost field to inventory items
if (Array.isArray(db.inventory)) {
  db.inventory.forEach(item => {
    if (item.cost === undefined) {
      item.cost = 0; // default cost
      updated = true;
    }
  });
}

// Add cost field to sales items if they exist
if (Array.isArray(db.sales)) {
  db.sales.forEach(sale => {
    if (Array.isArray(sale.items)) {
      sale.items.forEach(item => {
        if (item.cost === undefined) {
          item.cost = 0; // default cost
          updated = true;
        }
      });
    }
  });
}

// Save changes
if (updated) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  console.log("✅ db.json updated successfully with cost fields!");
} else {
  console.log("No missing cost fields found. No changes made.");
}
