const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ---------- PROTECTION ADMIN ----------
const ADMIN_PASSWORD = "Emmelia2025"; // 🔐 Changez ce mot de passe si vous voulez

const protectAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.setHeader('WWW-Authenticate', 'Basic realm="Admin Area"');
    return res.status(401).send('Authentification requise');
  }
  const base64 = authHeader.split(' ')[1];
  const [username, password] = Buffer.from(base64, 'base64').toString().split(':');
  if (password === ADMIN_PASSWORD) {
    return next();
  }
  res.setHeader('WWW-Authenticate', 'Basic realm="Admin Area"');
  res.status(401).send('Mot de passe incorrect');
};

// Appliquer la protection à la page admin.html
app.get('/admin.html', protectAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ---------- FICHIERS DATA ----------
const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const PROMOTIONS_FILE = path.join(DATA_DIR, 'promotions.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

if (!fs.existsSync(PRODUCTS_FILE)) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify([
    { id: uuidv4(), name: "Sac à main élégant", price: 59.99, description: "Sac en cuir véritable, noir et or.", imageUrl: "https://placehold.co/400x400?text=Sac", category: "Sacs" },
    { id: uuidv4(), name: "Talons aiguilles", price: 89.99, description: "Talons 10cm, confortables.", imageUrl: "https://placehold.co/400x400?text=Talons", category: "Talons" },
    { id: uuidv4(), name: "Baskets tendance", price: 69.99, description: "Chaussures sport blanches.", imageUrl: "https://placehold.co/400x400?text=Chaussures", category: "Chaussures" },
    { id: uuidv4(), name: "Robe fluide", price: 45.99, description: "Robe d'été imprimée floral.", imageUrl: "https://placehold.co/400x400?text=Vetement", category: "Vêtements" },
    { id: uuidv4(), name: "Montre chic", price: 39.99, description: "Montre à bracelet en cuir.", imageUrl: "https://placehold.co/400x400?text=Accessoire", category: "Accessoires" }
  ]));
}

if (!fs.existsSync(ORDERS_FILE)) fs.writeFileSync(ORDERS_FILE, JSON.stringify([]));
if (!fs.existsSync(PROMOTIONS_FILE)) fs.writeFileSync(PROMOTIONS_FILE, JSON.stringify({ bannerText: "Livraison gratuite dès 50€", isActive: true, discountMessage: "Profitez de -10% avec code BIENVENUE" }));
if (!fs.existsSync(CONFIG_FILE)) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({
    whatsappNumbers: ["24104208022", "24177499183"],
    facebookUrl: "https://www.facebook.com/emmelia.shop"
  }));
}

const readJSON = (file) => JSON.parse(fs.readFileSync(file));
const writeJSON = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

// ---------- API PRODUITS (protégées en écriture) ----------
app.get('/api/products', (req, res) => {
  const products = readJSON(PRODUCTS_FILE);
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const products = readJSON(PRODUCTS_FILE);
  const product = products.find(p => p.id === req.params.id);
  product ? res.json(product) : res.status(404).json({ error: "Produit non trouvé" });
});

app.post('/api/products', protectAdmin, (req, res) => {
  const products = readJSON(PRODUCTS_FILE);
  const newProduct = { id: uuidv4(), ...req.body };
  products.push(newProduct);
  writeJSON(PRODUCTS_FILE, products);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', protectAdmin, (req, res) => {
  let products = readJSON(PRODUCTS_FILE);
  const index = products.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Produit non trouvé" });
  products[index] = { ...products[index], ...req.body };
  writeJSON(PRODUCTS_FILE, products);
  res.json(products[index]);
});

app.delete('/api/products/:id', protectAdmin, (req, res) => {
  let products = readJSON(PRODUCTS_FILE);
  products = products.filter(p => p.id !== req.params.id);
  writeJSON(PRODUCTS_FILE, products);
  res.status(204).send();
});

// ---------- API COMMANDES ----------
app.get('/api/orders', protectAdmin, (req, res) => {
  const orders = readJSON(ORDERS_FILE);
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const orders = readJSON(ORDERS_FILE);
  const newOrder = { id: uuidv4(), date: new Date().toISOString(), ...req.body };
  orders.push(newOrder);
  writeJSON(ORDERS_FILE, orders);
  res.status(201).json(newOrder);
});

app.delete('/api/orders/:id', protectAdmin, (req, res) => {
  let orders = readJSON(ORDERS_FILE);
  orders = orders.filter(o => o.id !== req.params.id);
  writeJSON(ORDERS_FILE, orders);
  res.status(204).send();
});

// ---------- API PROMOTIONS ----------
app.get('/api/promotions', (req, res) => {
  const promo = readJSON(PROMOTIONS_FILE);
  res.json(promo);
});

app.put('/api/promotions', protectAdmin, (req, res) => {
  writeJSON(PROMOTIONS_FILE, req.body);
  res.json(req.body);
});

// ---------- API CONFIGURATION ----------
app.get('/api/config', (req, res) => {
  const config = readJSON(CONFIG_FILE);
  res.json(config);
});

app.put('/api/config', protectAdmin, (req, res) => {
  writeJSON(CONFIG_FILE, req.body);
  res.json(req.body);
});

// Lancer le serveur
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Serveur Emmelia Shop lancé sur http://localhost:${PORT}`);
  console.log(`🛍️  Interface client : http://localhost:${PORT}`);
  console.log(`🔧 Interface admin (protégée) : http://localhost:${PORT}/admin.html`);
});
