import { collection, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth, db } from './firebase-client.js';
import { accruedInvestment } from './investment-ledger.js';

const list = document.querySelector('#investment-list');
const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));

async function loadActiveInvestments(user) {
  if (!list) return;
  try {
    const snapshot = await getDocs(query(collection(db, 'investments'), where('userId', '==', user.uid)));
    const rows = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })).filter((item) => ['active', 'approved', 'recorded'].includes(String(item.status || '').toLowerCase()));
    list.innerHTML = rows.length ? rows.map((item) => { const value = accruedInvestment(item); return `<div class="investment-row"><span class="asset-icon asset-red">◈</span><div><strong>${esc(item.plan || item.name || 'Investment')}</strong><small>Principal ${money(value.principal)} · Current value ${money(value.currentValue)} · Profit/loss ${money(value.accruedProfit)}</small><span class="investment-actions"><a class="table-action-link" href="track-investment.html?investmentId=${encodeURIComponent(item.id)}">Track investment</a><a class="table-action-link" href="withdraw.html?investmentId=${encodeURIComponent(item.id)}">Withdraw</a></span></div><b>${money(value.accruedProfit)}</b><span class="status status-live">Active</span></div>`; }).join('') : '<p class="empty-cell">No active investments yet. Choose a plan or contact support.</p>';
  } catch (error) { console.error('Active investment page load failed:', error); list.innerHTML = `<p class="empty-cell">Investment accounts could not be loaded (${esc(error.code || 'permission error')}).</p>`; }
}

onAuthStateChanged(auth, (user) => { if (user) loadActiveInvestments(user); });
