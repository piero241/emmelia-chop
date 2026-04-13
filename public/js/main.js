let allProducts = [];
let currentConfig = { whatsappNumbers: [], facebookUrl: "" };
let currentPromo = null;

const API_BASE = '/api';

async function fetchConfig() {
  const res = await fetch(`${API_BASE}/config`);
  currentConfig = await res.json();
  document.querySelectorAll('#fbHeader, #fbFooter, .fb-link').forEach(link => {
    if(link.href) link.href = currentConfig.facebookUrl;
  });
}

async function fetchPromo() {
  const res = await fetch(`${API_BASE}/promotions`);
  currentPromo = await res.json();
}

async function fetchProducts() {
  const res = await fetch(`${API_BASE}/products`);
  allProducts = await res.json();
  return allProducts;
}

function openWhatsApp(product) {
  if (!currentConfig.whatsappNumbers || currentConfig.whatsappNumbers.length === 0) {
    alert("Numéro WhatsApp non configuré. Contactez l'administrateur.");
    return;
  }
  // Choix aléatoire parmi les numéros
  const randomIndex = Math.floor(Math.random() * currentConfig.whatsappNumbers.length);
  const numero = currentConfig.whatsappNumbers[randomIndex];
  
  const message = `🛍️ *NOUVELLE COMMANDE Emmelia Shop* 🛍️%0a%0a` +
                  `▪️ *Produit :* ${product.name}%0a` +
                  `▪️ *Prix :* ${product.price} €%0a` +
                  `▪️ *Description :* ${product.description}%0a` +
                  `▪️ *Catégorie :* ${product.category}%0a%0a` +
                  `📦 *Disponibilité ?* Merci de confirmer.%0a%0a` +
                  `✍️ *Mes coordonnées :*%0a` +
                  `Nom : %0a` +
                  `Téléphone : %0a` +
                  `Adresse de livraison : %0a%0a` +
                  `🙏 Merci pour votre réponse rapide !`;
  
  const url = `https://wa.me/${numero}?text=${message}`;
  window.open(url, '_blank');
}

function renderHome(productsToShow = null) {
  const products = productsToShow || allProducts;
  const main = document.getElementById('mainContent');
  const promoHtml = currentPromo && currentPromo.isActive ? `
    <div class="promo-banner">
      <h3>🎉 ${currentPromo.bannerText}</h3>
      <p>${currentPromo.discountMessage || ''}</p>
    </div>
  ` : '';

  const categories = ['Tous', 'Sacs', 'Talons', 'Chaussures', 'Vêtements', 'Accessoires'];
  const catButtons = categories.map(cat => `<button class="cat-btn" data-cat="${cat}">${cat}</button>`).join('');

  const productsHtml = products.map(product => `
    <div class="product-card" data-id="${product.id}">
      <img src="${product.imageUrl}" alt="${product.name}" class="product-img" onerror="this.src='https://placehold.co/400x400?text=Image'">
      <div class="product-info">
        <div class="product-category">${product.category}</div>
        <div class="product-title">${product.name}</div>
        <div class="product-price">${product.price} €</div>
        <button class="detail-btn" data-id="${product.id}">Voir détails</button>
        <a href="#" class="whatsapp-btn" data-id="${product.id}">WhatsApp</a>
      </div>
    </div>
  `).join('');

  main.innerHTML = `
    <div class="container">
      ${promoHtml}
      <div class="categories" id="categoriesContainer">
        ${catButtons}
      </div>
      <div class="products-grid" id="productsGrid">
        ${productsHtml}
      </div>
    </div>
  `;

  document.querySelectorAll('.detail-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = btn.dataset.id;
      showProductDetail(id);
    });
  });
  document.querySelectorAll('.whatsapp-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const id = btn.dataset.id;
      const product = allProducts.find(p => p.id === id);
      if(product) openWhatsApp(product);
    });
  });

  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      const filtered = cat === 'Tous' ? allProducts : allProducts.filter(p => p.category === cat);
      renderHome(filtered);
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
  document.querySelector('.cat-btn')?.classList.add('active');
}

async function showProductDetail(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;
  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <div class="container">
      <button class="back-home" id="backHomeBtn"><i class="fas fa-arrow-left"></i> Retour à l'accueil</button>
      <div class="product-detail">
        <img src="${product.imageUrl}" class="detail-img" onerror="this.src='https://placehold.co/400x400?text=Image'">
        <div class="detail-info">
          <h2>${product.name}</h2>
          <p class="product-price">${product.price} €</p>
          <p><strong>Catégorie :</strong> ${product.category}</p>
          <p>${product.description}</p>
          <a href="#" id="detailWhatsapp" class="whatsapp-btn">Commander via WhatsApp</a>
          <div class="order-form">
            <h3>Ou passez commande rapide</h3>
            <input type="text" id="custName" placeholder="Votre nom">
            <input type="tel" id="custPhone" placeholder="Téléphone">
            <textarea id="custMsg" placeholder="Message optionnel"></textarea>
            <button id="submitOrderBtn">Envoyer la commande</button>
            <div id="orderFeedback"></div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('backHomeBtn').addEventListener('click', () => initHome());
  document.getElementById('detailWhatsapp').addEventListener('click', (e) => {
    e.preventDefault();
    openWhatsApp(product);
  });
  document.getElementById('submitOrderBtn').addEventListener('click', async () => {
    const name = document.getElementById('custName').value;
    const phone = document.getElementById('custPhone').value;
    const msg = document.getElementById('custMsg').value;
    if(!name || !phone) {
      document.getElementById('orderFeedback').innerText = 'Veuillez remplir nom et téléphone';
      return;
    }
    const order = { customerName: name, customerPhone: phone, productId: product.id, productName: product.name, message: msg };
    const res = await fetch(`${API_BASE}/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) });
    if(res.ok) {
      document.getElementById('orderFeedback').innerHTML = '✅ Commande enregistrée, nous vous contacterons.';
      document.getElementById('custName').value = '';
      document.getElementById('custPhone').value = '';
      document.getElementById('custMsg').value = '';
    } else {
      document.getElementById('orderFeedback').innerHTML = '❌ Erreur, réessayez.';
    }
  });
}

async function initHome() {
  await fetchConfig();
  await fetchPromo();
  await fetchProducts();
  renderHome();
}

document.getElementById('homeLink')?.addEventListener('click', (e) => {
  e.preventDefault();
  initHome();
});
document.getElementById('adminLink')?.addEventListener('click', (e) => {
  e.preventDefault();
  window.open('/admin.html', '_blank');
});
initHome();

// Enregistrement du Service Worker pour PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(console.log);
}
