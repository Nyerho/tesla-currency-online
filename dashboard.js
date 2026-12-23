import { collection, doc, getDoc, getDocs, query, where } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { auth, db } from './firebase-client.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { accruedInvestment } from './investment-ledger.js';

const $ = (selector) => document.querySelector(selector);
const money = (value) => `$${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (value) => String(value ?? '').replace(/[&<>'"]/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', "'":'&#39;', '"':'&quot;' }[c]));
const firstValue = (profile, keys) => keys.map((key) => profile[key]).find((value) => value !== undefined && value !== null && value !== '');
const status = (item) => String(item.status || '').toLowerCase();
const isActive = (item) => ['approved', 'active', 'recorded'].includes(status(item));
const dateValue = (item) => item.createdAt?.toDate?.() || (item.createdAt ? new Date(item.createdAt) : new Date(0));

async function records(name, uid) {
  try { const snap = await getDocs(query(collection(db, name), where('userId', '==', uid))); return snap.docs.map((item) => ({ id: item.id, ...item.data() })); }
  catch (error) { console.warn(`${name} data unavailable:`, error.code || error.message); return []; }
}

async function loadDashboard(user) {
  let profile = {};
  try { const profileSnap = await getDoc(doc(db, 'users', user.uid)); if (profileSnap.exists()) profile = profileSnap.data(); }
  catch (error) { console.warn('Direct profile lookup unavailable:', error.code || error.message); }
  if (!Object.keys(profile).length) {
    try { const profileQuery = await getDocs(query(collection(db, 'users'), where('uid', '==', user.uid))); if (!profileQuery.empty) profile = profileQuery.docs[0].data(); }
    catch (error) { console.warn('UID profile lookup unavailable:', error.code || error.message); }
  }
  const [investments, deposits, withdrawals] = await Promise.all([records('investments', user.uid), records('deposits', user.uid), records('withdrawals', user.uid)]);
  const activeInvestments = investments.filter(isActive);
  const values = activeInvestments.map((item) => ({ item, accrued: accruedInvestment(item) }));
  const investmentValue = values.reduce((sum, value) => sum + value.accrued.currentValue, 0);
  const investmentReturns = values.reduce((sum, value) => sum + value.accrued.accruedProfit, 0);
  const balance = Number(firstValue(profile, ['availableBalance', 'currentBalance', 'balance', 'walletBalance', 'cashBalance']) || 0);
  const portfolio = balance + investmentValue;
  const name = firstValue(profile, ['name', 'displayName', 'fullName', 'username']) || user.displayName || user.email?.split('@')[0] || 'Investor';
  $('#dashboard-user-name')?.replaceChildren(document.createTextNode(name)); $('#top-user-name')?.replaceChildren(document.createTextNode(name));
  document.querySelectorAll('[data-user-avatar]').forEach((avatar) => { if (profile.photoURL || user.photoURL) { avatar.textContent = ''; avatar.style.backgroundImage = `url("${profile.photoURL || user.photoURL}")`; avatar.style.backgroundSize = 'cover'; avatar.style.backgroundPosition = 'center'; } else avatar.textContent = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(); });
  $('#dashboard-date')?.replaceChildren(document.createTextNode(new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })));
  $('#dashboard-subtitle')?.replaceChildren(document.createTextNode(`Available cash ${money(balance)} · Investment accounts ${money(investmentValue)}.`));
  $('#portfolio-value')?.replaceChildren(document.createTextNode(money(portfolio))); $('#available-balance')?.replaceChildren(document.createTextNode(money(balance)));
  $('#active-investments')?.replaceChildren(document.createTextNode(String(activeInvestments.length))); $('#investment-summary')?.replaceChildren(document.createTextNode(activeInvestments.length ? `${activeInvestments.length} active account${activeInvestments.length === 1 ? '' : 's'}` : 'No active investments'));
  $('#total-returns')?.replaceChildren(document.createTextNode(money(investmentReturns))); $('#returns-summary')?.replaceChildren(document.createTextNode(investmentReturns ? 'Accrued across active accounts' : 'No returns yet'));
  const list = $('#investment-list');
  if (list) list.innerHTML = values.length ? values.map(({ item, accrued }) => `<div class="investment-row"><span class="asset-icon asset-red">◈</span><div><strong>${esc(item.plan || item.name || item.type || 'Investment')}</strong><small>Active · Account value ${money(accrued.currentValue)} · Principal ${money(accrued.principal)} · Profit/loss ${money(accrued.accruedProfit)}</small><span class="investment-actions"><a class="table-action-link" href="track-investment.html?investmentId=${encodeURIComponent(item.id)}">Track investment</a><a class="table-action-link" href="withdraw.html?investmentId=${encodeURIComponent(item.id)}">Withdraw</a></span></div><b>${money(accrued.accruedProfit)}</b><span class="status status-live">Active</span></div>`).join('') : '<p class="empty-cell">No active investments yet. Choose a plan to get started.</p>';
  const events = [...deposits.map((item) => ({ ...item, kind: item.plan ? 'Investment deposit' : 'Cash deposit', icon: '↓', detail: item.plan || item.method || 'External account' })), ...investments.map((item) => ({ ...item, kind: 'Investment account', icon: '◈', detail: item.plan || 'Investment' })), ...withdrawals.map((item) => ({ ...item, kind: item.source === 'investment' ? 'Investment withdrawal' : 'Cash withdrawal', icon: '↑', detail: item.method || 'External account' }))].sort((a, b) => dateValue(b) - dateValue(a));
  const activity = $('#recent-activity'); if (activity) activity.innerHTML = events.length ? events.slice(0, 6).map((item) => `<div class="investment-row"><span class="asset-icon asset-red">${item.icon}</span><div><strong>${esc(item.kind)}</strong><small>${esc(item.detail)}</small></div><b>${money(item.amount || item.currentValue || 0)}</b><span class="status ${status(item) === 'pending' ? 'status-pending' : 'status-live'}">${esc(item.status || 'Recorded')}</span></div>`).join('') : '<p class="empty-cell">No recent account activity.</p>';
}

document.addEventListener('DOMContentLoaded', () => { onAuthStateChanged(auth, (user) => { if (!user) { window.location.replace('login.html'); return; } loadDashboard(user).catch((error) => console.error('Dashboard Firestore load failed:', error)); }); });
