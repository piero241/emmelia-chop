const API = '/api';

async function loadProducts() {
  const res = await fetch(`${API}/products`);
  const products = await res.json();
  const container = document.getElementById('productsList');
  container.innerHTML = products.map(p => `
    <div class="product-item" data-id="${p.id}">
      <span><strong>${p.name}</strong> - ${p.price}€ (${p.category})</span>
      <button class="edit-prod" data-id="${p.id}">✏️ Modifier</button>
      <button class="del-prod" data-id="${p.id}">🗑️ Supprimer</button>
    </div>
  `).join('');
  document.querySelectorAll('.del-prod').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      await fetch(`${API}/products/${id}`, { method: 'DELETE' });
      loadProducts();
    });
  });
  document.querySelectorAll('.edit-prod').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const product = products.find(p => p.id === id);
      const newName = prompt("Nouveau nom", product.name);
      const newPrice = prompt("Nouveau prix", product.price);
      const newCat = prompt("Catégorie", product.category);
      if(newName && newPrice) {
        await fetch(`${API}/products/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...product, name: newName, price: parseFloat(newPrice), category: newCat })
        });
        loadProducts();
      }
    });
  });
}

async function loadOrders() {
  const res = await fetch(`${API}/orders`);
  const orders = await res.json();
  const container = document.getElementById('ordersList');
  container.innerHTML = orders.map(o => `
    <div class="product-item">
      <div><strong>${o.customerName}</strong> (${o.customerPhone}) - Produit: ${o.productName}<br>Message: ${o.message || '-'}<br><small>${new Date(o.date).toLocaleString()}</small></div>
      <button class="del-order" data-id="${o.id}">Supprimer</button>
    </div>
  `).join('');
  document.querySelectorAll('.del-order').forEach(btn => {
    btn.addEventListener('click', async () => {
      await fetch(`${API}/orders/${btn.dataset.id}`, { method: 'DELETE' });
      loadOrders();
    });
  });
}

async function loadConfig() {
  const res = await fetch(`${API}/config`);
  const config = await res.json();
  const numbersText = config.whatsappNumbers ? config.whatsappNumbers.join('\n') : '';
  document.getElementById('whatsappNumbers').value = numbersText;
  document.getElementById('facebookUrl').value = config.facebookUrl;
}

async function loadPromo() {
  const res = await fetch(`${API}/promotions`);
  const promo = await res.json();
  document.getElementById('promoText').value = promo.bannerText;
  document.getElementById('promoMsg').value = promo.discountMessage || '';
  document.getElementById('promoActive').checked = promo.isActive;
}

document.getElementById('addProductBtn').addEventListener('click', async () => {
  const name = document.getElementById('prodName').value;
  const price = parseFloat(document.getElementById('prodPrice').value);
  const category = document.getElementById('prodCat').value;
  const description = document.getElementById('prodDesc').value;
  const imageUrl = document.getElementById('prodImg').value || 'https://placehold.co/400x400?text=Produit';
  if(!name || isNaN(price)) return alert('Nom et prix valides');
  await fetch(`${API}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, price, category, description, imageUrl })
  });
  loadProducts();
  document.getElementById('prodName').value = '';
  document.getElementById('prodPrice').value = '';
});

document.getElementById('updatePromoBtn').addEventListener('click', async () => {
  const bannerText = document.getElementById('promoText').value;
  const discountMessage = document.getElementById('promoMsg').value;
  const isActive = document.getElementById('promoActive').checked;
  await fetch(`${API}/promotions`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bannerText, discountMessage, isActive })
  });
  alert('Promotion mise à jour');
});

document.getElementById('updateConfigBtn').addEventListener('click', async () => {
  const numbersText = document.getElementById('whatsappNumbers').value;
  let whatsappNumbers = numbersText.split(/\r?\n|,/).map(s => s.trim()).filter(s => s !== '');
  const facebookUrl = document.getElementById('facebookUrl').value;
  await fetch(`${API}/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ whatsappNumbers, facebookUrl })
  });
  alert('Configuration sauvegardée');
});

loadProducts();
loadOrders();
loadConfig();
loadPromo();
