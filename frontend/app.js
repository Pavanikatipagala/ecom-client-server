const backend = 'http://localhost:4000';

async function loadProducts(){
  try {
    const res = await fetch(backend + '/products');
    if (!res.ok) throw new Error('Failed to load products: ' + res.status);
    const products = await res.json();
    const container = document.getElementById('products');
    const sel = document.getElementById('productSelect');
    container.innerHTML = '';
    sel.innerHTML = '';
    products.forEach(p => {
      const el = document.createElement('div');
      el.className = 'product';
      el.innerHTML = `<strong>${p.name}</strong><div>Price: ₹${p.price} | Stock: ${p.stock}</div>`;
      container.appendChild(el);

      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.name} (₹${p.price})`;
      sel.appendChild(opt);
    });
  } catch (e) {
    showOutput({ error: e.message });
    document.getElementById('products').textContent = 'Failed to load products. See response below.';
  }
}

function showOutput(obj){
  document.getElementById('output').textContent = JSON.stringify(obj, null, 2);
}

document.getElementById('place').addEventListener('click', async () => {
  const productId = document.getElementById('productSelect').value;
  const qty = Number(document.getElementById('qty').value);
  try {
    const res = await fetch(backend + '/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ productId, qty })
    });
    const data = await res.json();
    showOutput(data);
    loadProducts();
  } catch(e) { showOutput({ error: e.message }); }
});

document.getElementById('check').addEventListener('click', async () => {
  const id = document.getElementById('orderId').value.trim();
  if (!id) return showOutput({ error: 'enter order id' });
  try {
    const res = await fetch(backend + '/orders/' + id);
    const data = await res.json();
    showOutput(data);
  } catch(e) { showOutput({ error: e.message }); }
});

loadProducts();
