import { collection, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth, db } from './firebase-client.js';
import { accruedInvestment } from './investment-ledger.js';

const summary = document.querySelector('#investment-tracker-summary');
const list = document.querySelector('#investment-tracker-list');
const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const percent = (value) => `${(Number(value || 0) * 100).toFixed(2)}% daily`;
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
const date = (value) => {
  const source = value?.toDate?.() || (value ? new Date(value) : null);
  return source && !Number.isNaN(source.getTime()) ? source.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not recorded';
};
const status = (item) => String(item.status || 'active').toLowerCase();
const isActive = (item) => ['active', 'approved', 'recorded'].includes(status(item));

function renderSummary(rows) {
  const values = rows.map((item) => accruedInvestment(item));
  const principal = values.reduce((total, value) => total + value.principal, 0);
  const current = values.reduce((total, value) => total + value.currentValue, 0);
  const profit = values.reduce((total, value) => total + value.accruedProfit, 0);
  summary.innerHTML = `<article class="dash-panel"><span class="eyebrow eyebrow-red">Active accounts</span><strong class="tracker-stat">${rows.length}</strong><p>Investments currently being tracked</p></article><article class="dash-panel"><span class="eyebrow eyebrow-red">Capital invested</span><strong class="tracker-stat">${money(principal)}</strong><p>Combined principal</p></article><article class="dash-panel"><span class="eyebrow eyebrow-red">Current value</span><strong class="tracker-stat">${money(current)}</strong><p class="${profit >= 0 ? 'tracker-positive' : 'tracker-negative'}">${money(profit)} profit/loss</p></article>`;
}

function renderList(rows) {
  if (!rows.length) {
    list.innerHTML = '<p class="empty-cell">No active investments are available to track yet. Completed or pending requests will appear in activity.</p>';
    return;
  }
  list.innerHTML = rows.map((item) => {
    const value = accruedInvestment(item);
    const investmentStatus = status(item);
    return `<article class="investment-tracker-card"><div class="tracker-card-head"><div><span class="asset-icon asset-red">◈</span><div><span class="eyebrow eyebrow-red">${esc(investmentStatus)}</span><h3>${esc(item.plan || item.name || item.type || 'Investment')}</h3></div></div><span class="status status-live">${esc(item.status || 'Active')}</span></div><div class="tracker-metrics"><div><span>Current value</span><strong>${money(value.currentValue)}</strong></div><div><span>Principal</span><strong>${money(value.principal)}</strong></div><div><span>Profit/loss</span><strong class="${value.accruedProfit >= 0 ? 'tracker-positive' : 'tracker-negative'}">${money(value.accruedProfit)}</strong></div><div><span>Growth rate</span><strong>${percent(value.dailyRate)}</strong></div></div><div class="tracker-meta"><span>Started ${date(item.startDate || item.createdAt)}</span><span>${value.elapsedDays} day${value.elapsedDays === 1 ? '' : 's'} elapsed</span><span>Updated ${date(item.lastAccruedAt || item.updatedAt)}</span></div><div class="tracker-actions"><a class="app-button app-button-dark" href="track-investment.html?investmentId=${encodeURIComponent(item.id)}">Track details <span>↗</span></a><a class="table-action-link" href="withdraw.html?investmentId=${encodeURIComponent(item.id)}">Withdraw from this investment</a></div></article>`;
  }).join('');
}

async function loadInvestments(user) {
  try {
    const snapshot = await getDocs(query(collection(db, 'investments'), where('userId', '==', user.uid)));
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter(isActive);
    const selectedId = new URLSearchParams(location.search).get('investmentId');
    const ordered = selectedId ? [...rows.filter((item) => item.id === selectedId), ...rows.filter((item) => item.id !== selectedId)] : rows;
    renderSummary(rows);
    renderList(ordered);
  } catch (error) {
    summary.innerHTML = '';
    list.innerHTML = `<p class="empty-cell">Investment performance could not be loaded (${esc(error.code || 'permission error')}).</p>`;
    console.error('Investment tracker load failed:', error);
  }
}

onAuthStateChanged(auth, (user) => { if (user) loadInvestments(user); });
