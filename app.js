(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const storage = {
    get(key, fallback) { try { const value = localStorage.getItem(`smallgood.${key}`); return value ? JSON.parse(value) : fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(`smallgood.${key}`, JSON.stringify(value)); } catch { toast('Could not save on this device.'); } }
  };
  const profile = storage.get('profile', { name: '', contact: '', currency: 'NGN' });
  let debts = storage.get('debts', []);
  let lastReceipt = null;
  let lastDelivery = null;
  let toastTimer;

  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }
  function applyTheme(theme, save = false) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    $('#themeIcon').textContent = dark ? '☀' : '☾';
    $('#themeLabel').textContent = dark ? 'Light theme' : 'Dark theme';
    $('#themeToggle').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
    $('#themeToggle').setAttribute('aria-pressed', String(dark));
    $('meta[name="theme-color"]').content = dark ? '#111713' : '#f7f6f2';
    if (save) storage.set('theme', dark ? 'dark' : 'light');
  }
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const savedTheme = storage.get('theme', null);
  applyTheme(savedTheme || (systemTheme.matches ? 'dark' : 'light'));
  systemTheme.addEventListener?.('change', event => {
    if (!storage.get('theme', null)) applyTheme(event.matches ? 'dark' : 'light');
  });
  $('#themeToggle').addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme, true);
  });
  function money(value, currency = profile.currency) {
    const amount = Number(value) || 0;
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); }
    catch { return `${currency} ${amount.toFixed(2)}`; }
  }
  function formatDate(date = new Date()) { return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(date); }
  function safeText(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
  function setProfileUI() {
    const name = profile.name.trim() || 'Your business';
    $('#sideBusinessName').textContent = name; $('#topBusinessName').textContent = name;
    $('.profile .avatar').textContent = name === 'Your business' ? 'J' : name[0].toUpperCase();
    $('.profile-chip .avatar').textContent = name === 'Your business' ? 'J' : name[0].toUpperCase();
    $('#previewBusiness').textContent = name;
    $('#previewContact').textContent = profile.contact.trim() || 'Sales receipt';
    renderDebts(); updateReceipt();
  }
  function showView(name) {
    $$('.view').forEach(view => view.classList.toggle('active', view.id === `view-${name}`));
    $$('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === name));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $$('.nav-item').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
  $$('[data-go]').forEach(button => button.addEventListener('click', () => showView(button.dataset.go)));
  $$('[data-scroll]').forEach(button => button.addEventListener('click', () => {
    document.querySelector(button.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));

  const dialog = $('#settingsDialog');
  function openSettings() {
    $('#businessName').value = profile.name; $('#businessContact').value = profile.contact; $('#businessCurrency').value = profile.currency;
    dialog.showModal();
  }
  $('#settingsButton').addEventListener('click', openSettings);
  $('#settingsButtonTop').addEventListener('click', openSettings);
  $('#howtoProfile').addEventListener('click', openSettings);
  $('#cancelSettings').addEventListener('click', () => dialog.close());
  $('#settingsForm').addEventListener('submit', event => {
    event.preventDefault();
    profile.name = $('#businessName').value.trim(); profile.contact = $('#businessContact').value.trim(); profile.currency = $('#businessCurrency').value;
    storage.set('profile', profile); setProfileUI(); dialog.close(); toast('Business details saved.');
  });

  const receiptInputs = ['#receiptCustomer','#itemName','#itemQty','#itemPrice','#receiptDiscount','#receiptDelivery','#paymentStatus','#receiptNote'];
  receiptInputs.forEach(selector => $(selector).addEventListener('input', updateReceipt));
  $('#receiptForm').addEventListener('reset', () => setTimeout(updateReceipt, 0));
  function updateReceipt() {
    const qty = Math.max(1, Number($('#itemQty').value) || 1);
    const unitPrice = Math.max(0, Number($('#itemPrice').value) || 0);
    const subtotal = qty * unitPrice;
    const discount = Math.min(subtotal, Math.max(0, Number($('#receiptDiscount').value) || 0));
    const delivery = Math.max(0, Number($('#receiptDelivery').value) || 0);
    const total = Math.max(0, subtotal - discount + delivery);
    const item = $('#itemName').value.trim();
    const status = $('#paymentStatus').value;
    $('#previewDate').textContent = formatDate();
    $('#previewCustomer').textContent = $('#receiptCustomer').value.trim() ? `Prepared for ${$('#receiptCustomer').value.trim()}` : 'Thank you for your order!';
    $('#previewItem').textContent = item ? `${item}${qty > 1 ? ` × ${qty}` : ''}` : 'Your item goes here';
    $('#previewItemTotal').textContent = money(subtotal); $('#previewSubtotal').textContent = money(subtotal);
    $('#previewDiscount').textContent = `− ${money(discount)}`; $('#previewDelivery').textContent = money(delivery); $('#previewTotal').textContent = money(total);
    $('#previewStatus').textContent = status.toUpperCase(); $('#previewStatus').className = `receipt-status ${status.toLowerCase().replace(' ', '')}`;
    $('#previewNote').textContent = $('#receiptNote').value.trim() || 'Thanks for shopping small ✿';
    lastReceipt = { customer: $('#receiptCustomer').value.trim(), item, qty, subtotal, discount, delivery, total, status, note: $('#receiptNote').value.trim() };
  }
  $('#receiptForm').addEventListener('submit', event => {
    event.preventDefault(); updateReceipt();
    if (!lastReceipt.item) { $('#itemName').focus(); return; }
    toast('Receipt is ready to print or share.');
  });
  function receiptMessage() {
    const r = lastReceipt; const lines = [profile.name || 'Sales receipt', `Receipt • ${formatDate()}`, r.customer ? `For: ${r.customer}` : '', r.item ? `${r.item}${r.qty > 1 ? ` × ${r.qty}` : ''}: ${money(r.subtotal)}` : '', `Discount: ${money(r.discount)}`, `Delivery: ${money(r.delivery)}`, `TOTAL: ${money(r.total)}`, `Payment: ${r.status}`, r.note || 'Thank you for supporting my business!'];
    if (profile.contact) lines.splice(1, 0, profile.contact);
    return lines.filter(Boolean).join('\n');
  }
  $('#shareReceipt').addEventListener('click', async () => {
    if (!lastReceipt?.item) { toast('Add an item to your receipt first.'); return; }
    const message = receiptMessage();
    const whatsappTab = window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    try { await navigator.clipboard.writeText(message); toast(whatsappTab ? 'Receipt copied. Choose a customer in WhatsApp to share it.' : 'Receipt copied. Your browser blocked the WhatsApp pop-up.'); }
    catch { toast(whatsappTab ? 'WhatsApp opened with your receipt.' : 'Allow pop-ups to open WhatsApp with your receipt.'); }
  });
  $('#printReceipt').addEventListener('click', () => {
    if (!lastReceipt?.item) { toast('Add an item to your receipt first.'); return; }
    const content = $('#receiptPreview').outerHTML;
    const printWindow = window.open('', '_blank', 'width=480,height=700');
    if (!printWindow) { toast('Allow pop-ups to print this receipt.'); return; }
    printWindow.document.write(`<!doctype html><html><head><title>Receipt</title><meta name="viewport" content="width=device-width"><style>body{font:14px Arial,sans-serif;color:#405247;padding:30px}.receipt-paper{max-width:340px;margin:auto;padding:22px;border:1px solid #eee}.receipt-brand{display:flex;gap:10px;align-items:center}.brand-mark{display:grid;place-items:center;width:32px;height:32px;background:#275d48;color:white;border-radius:9px;font-weight:bold}.receipt-brand strong,.receipt-brand small{display:block}.receipt-brand small,.receipt-meta,.receipt-breakdown,.receipt-thanks{font-size:11px;color:#777}.receipt-rule{border-top:1px solid #ddd;margin:18px 0}.receipt-meta,.receipt-line,.receipt-breakdown div,.receipt-total{display:flex;justify-content:space-between;margin:8px 0}.receipt-customer{margin:20px 0}.receipt-total{border-top:1px solid #ddd;padding-top:10px}.receipt-total strong{font-size:18px}.receipt-status{display:inline-block;background:#eaf3e9;padding:5px;font-size:10px}.receipt-thanks{text-align:center;margin-top:24px}</style></head><body>${content}<script>window.onload=()=>window.print()<\/script></body></html>`);
    printWindow.document.close();
  });

  $('#debtForm').addEventListener('submit', event => {
    event.preventDefault();
    const amount = Number($('#debtAmount').value);
    if (!(amount > 0)) { toast('Enter an amount greater than zero.'); return; }
    debts.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2,7)}`, name: $('#debtName').value.trim(), phone: $('#debtPhone').value.trim(), amount, original: amount, note: $('#debtNote').value.trim(), due: $('#debtDue').value, created: new Date().toISOString() });
    storage.set('debts', debts); event.target.reset(); renderDebts(); toast('Balance saved on this device.');
  });
  function renderDebts() {
    const list = $('#debtList'); if (!list) return;
    list.replaceChildren();
    const owed = debts.reduce((sum, item) => sum + item.amount, 0);
    const count = debts.length;
    $('#totalOwed').textContent = money(owed); $('#customerCount').textContent = String(count);
    $('#debtPageTotal').textContent = money(owed); $('#debtPageCount').textContent = String(count);
    $('#navDebtCount').textContent = String(count); $('#listCount').textContent = `${count} ${count === 1 ? 'NOTE' : 'NOTES'}`;
    $('#debtEmpty').style.display = count ? 'none' : 'block';
    debts.forEach(item => {
      const article = document.createElement('article'); article.className = 'debt-entry';
      const details = [item.note, item.due ? `Due ${formatDate(new Date(`${item.due}T12:00:00`))}` : '', item.phone].filter(Boolean).join(' · ') || 'No extra details';
      article.innerHTML = `<div class="debt-entry-avatar">${safeText(item.name.slice(0,1).toUpperCase())}</div><div class="debt-entry-main"><strong>${safeText(item.name)}</strong><small>${safeText(details)}</small></div><div class="debt-entry-amount">${money(item.amount)}<small>still due</small></div><div class="debt-entry-actions"><button class="mini-button" data-action="pay" data-id="${safeText(item.id)}">Record payment</button><button class="mini-button" data-action="paid" data-id="${safeText(item.id)}">Mark paid</button><button class="mini-button delete" data-action="delete" data-id="${safeText(item.id)}">Remove</button></div>`;
      list.append(article);
    });
  }
  $('#debtList').addEventListener('click', event => {
    const button = event.target.closest('button[data-action]'); if (!button) return;
    const item = debts.find(row => row.id === button.dataset.id); if (!item) return;
    if (button.dataset.action === 'delete') {
      debts = debts.filter(row => row.id !== item.id); toast('Balance removed.');
    } else if (button.dataset.action === 'paid') {
      debts = debts.filter(row => row.id !== item.id); toast('Marked as paid.');
    } else if (button.dataset.action === 'pay') {
      const entered = window.prompt(`Amount received from ${item.name} (still due ${money(item.amount)}):`);
      if (entered === null) return;
      const payment = Number(entered);
      if (!(payment > 0)) { toast('Enter a payment greater than zero.'); return; }
      item.amount = Math.max(0, item.amount - payment);
      if (item.amount <= 0.005) { debts = debts.filter(row => row.id !== item.id); toast('Balance paid in full.'); }
      else toast(`Payment recorded. ${money(item.amount)} left.`);
    }
    storage.set('debts', debts); renderDebts();
  });

  $('#deliveryForm').addEventListener('submit', event => {
    event.preventDefault();
    const distance = Math.max(0, Number($('#distance').value) || 0);
    const base = Math.max(0, Number($('#baseFee').value) || 0);
    const rate = Math.max(0, Number($('#perKm').value) || 0);
    const extra = Math.max(0, Number($('#extraFee').value) || 0);
    const distanceCost = distance * rate; const total = base + distanceCost + extra;
    $('#deliveryTotal').textContent = money(total); $('#resultBase').textContent = money(base);
    $('#resultDistance').textContent = money(distanceCost); $('#resultExtra').textContent = money(extra);
    $('#deliveryMessage').textContent = `${distance} km at ${money(rate)} per km${distance === 1 ? '' : ''}.`;
    lastDelivery = { distance, base, rate, extra, total };
    $('#shareDelivery').disabled = false;
  });
  $('#shareDelivery').addEventListener('click', async () => {
    if (!lastDelivery) return;
    const text = `Delivery fee: ${money(lastDelivery.total)} (${lastDelivery.distance} km)`;
    try { await navigator.clipboard.writeText(text); toast('Delivery fee copied. Ready to send to your customer.'); }
    catch { toast(text); }
  });

  $('#todayLabel').textContent = formatDate();
  $('#previewDate').textContent = formatDate();
  setProfileUI();
})();
