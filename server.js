const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");

const app = express();
const PORT = 3000;

// MongoDB URI (Replace with your own MongoDB URI)
const mongoURI = "mongodb+srv://lubren:lubren123@cluster0.89vz39h.mongodb.net/";

// Connect to MongoDB
mongoose.connect(mongoURI)
  .then(() => {
    console.log("✅ Connected to MongoDB");
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });

// Inventory Schema and Model
const inventorySchema = new mongoose.Schema({
  name: String,
  price: Number,
  cost: Number,
  quantity: Number
});

const Inventory = mongoose.model("Inventory", inventorySchema);

// Sales Schema and Model
const salesSchema = new mongoose.Schema({
  customer: String,
  items: Array,
  total: Number,
  profit: Number,
  soldAt: { type: Date, default: Date.now }
});

const Sale = mongoose.model("Sale", salesSchema);

// Middleware to parse JSON and static files
app.use(express.json());
app.use(express.static("public")); // serve HTML/CSS/JS
app.use(session({
  secret: 'adminsecret',  // Secret key for session
  resave: false,
  saveUninitialized: true
}));

// Admin credentials (For simplicity, stored in code. Use hashed passwords in production)
const adminCredentials = {
  username: 'admin',
  password: 'password'
};

// Middleware to check if the user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session.isAuthenticated) {
    return next();
  }
  res.redirect("/admin-login");  // If not authenticated, redirect to login
}

// Admin login page
app.get("/admin-login", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin-login.html"));
});

// Admin login POST request
app.post("/admin-login", (req, res) => {
  const { username, password } = req.body;

  // Check if the credentials match
  if (username === adminCredentials.username && password === adminCredentials.password) {
    req.session.isAuthenticated = true;  // Set session variable to true
    res.redirect("/admin");  // Redirect to the admin page
  } else {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

// Admin dashboard page (protected route)
app.get("/admin", isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin-dashboard.html"));
});

// Logout route
app.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to log out" });
    }
    res.redirect("/admin-login");
  });
});

// Serve inventory page as root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "inventory.html"));
});

/* ========= INVENTORY ========= */

// GET all inventory
app.get("/inventory", async (req, res) => {
  try {
    const inventory = await Inventory.find();
    res.json(inventory);
  } catch (err) {
    console.error("Error fetching inventory:", err);
    res.status(500).json({ error: "Failed to fetch inventory" });
  }
});

// ADD product (WITH COST)
app.post("/inventory", async (req, res) => {
  const { name, price, cost, quantity } = req.body;

  if (!name || price < 0 || cost < 0 || quantity < 0) {
    return res.status(400).json({ error: "Invalid product data" });
  }

  try {
    const newProduct = new Inventory({
      name,
      price,
      cost,
      quantity
    });

    await newProduct.save();
    res.json(newProduct);
  } catch (err) {
    console.error("Error adding product:", err);
    res.status(500).json({ error: "Failed to add product" });
  }
});

// EDIT product
app.patch("/inventory/:id", async (req, res) => {
  const { id } = req.params;
  const { name, price, cost, quantity } = req.body;

  try {
    const product = await Inventory.findById(id);

    if (!product) return res.status(404).json({ error: "Product not found" });

    if (name !== undefined) product.name = name;
    if (price !== undefined) product.price = price;
    if (cost !== undefined) product.cost = cost;
    if (quantity !== undefined) product.quantity = quantity;

    await product.save();
    res.json(product);
  } catch (err) {
    console.error("Error updating product:", err);
    res.status(500).json({ error: "Failed to update product" });
  }
});

/* ========= SALES ========= */

// POST sale (MULTIPLE ITEMS + PROFIT)
app.post("/sale", async (req, res) => {
  const { customer, items } = req.body;

  if (!customer) return res.status(400).json({ error: "Customer required" });
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ error: "No items in sale" });

  try {
    // Validate stock
    for (let item of items) {
      const product = await Inventory.findById(item.id || item.productId);
      if (!product) {
        return res.status(404).json({ error: `Product not found: ${item.product}` });
      }
      if (item.quantity <= 0 || item.quantity > product.quantity) {
        return res.status(400).json({ error: `Invalid quantity for ${item.product}` });
      }
    }

    // Create sale record
    const saleRecord = new Sale({
      customer,
      items: [],
      total: 0,
      profit: 0
    });

    for (let item of items) {
      const product = await Inventory.findById(item.id || item.productId);

      // Deduct stock
      product.quantity -= item.quantity;
      await product.save();

      const itemTotal = item.quantity * product.price;
      const itemProfit = item.quantity * (product.price - product.cost);

      saleRecord.total += itemTotal;
      saleRecord.profit += itemProfit;

      saleRecord.items.push({
        product: product.name,
        quantity: item.quantity,
        price: product.price,
        cost: product.cost,
        total: itemTotal,
        profit: itemProfit
      });
    }

    await saleRecord.save();
    res.json({ success: true, sale: saleRecord });
  } catch (err) {
    console.error("Error processing sale:", err);
    res.status(500).json({ error: "Failed to process sale" });
  }
});

// GET all sales (latest first)
app.get("/sales", async (req, res) => {
  try {
    const sales = await Sale.find().sort({ soldAt: -1 });
    res.json(sales);
  } catch (err) {
    console.error("Error fetching sales:", err);
    res.status(500).json({ error: "Failed to fetch sales" });
  }
});

/* ========= START SERVER ========= */

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
