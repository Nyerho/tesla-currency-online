import { collection, doc, getDoc, getDocs, query, where, updateDoc } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged, updateProfile } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js';
import { auth, db, storage } from './firebase-client.js';
import { accruedInvestment } from './investment-ledger.js';
const $ = (s) => document.querySelector(s);
const money = (v) => `$${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const esc = (v) => String(v ?? '').replace(/[&<>'"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const firstValue = (profile, keys) => keys.map((key) => profile[key]).find((value) => value !== undefined && value !== null && value !== '');
const recordAmount = (record) => record.type === 'Investment' ? accruedInvestment(record).currentValue : Number(record.amount || 0);
async function records(name, uid) { try { const snap = await getDocs(query(collection(db, name), where('userId', '==', uid))); return snap.docs.map((d) => ({ id: d.id, ...d.data() })); } catch (error) { console.warn(`Optional ${name} data unavailable:`, error.code || error.message); return []; } }
async function load(user) {
  let profile = {};
  let profileDocId = user.uid;
  try { const profileSnap = await getDoc(doc(db, 'users', user.uid)); if (profileSnap.exists()) profile = profileSnap.data(); } catch (error) { console.warn('Direct profile lookup unavailable:', error.code || error.message); }
  if (!Object.keys(profile).length) { try { const profileQuery = await getDocs(query(collection(db, 'users'), where('uid', '==', user.uid))); if (!profileQuery.empty) { profileDocId = profileQuery.docs[0].id; profile = profileQuery.docs[0].data(); } } catch (error) { console.warn('UID profile lookup unavailable:', error.code || error.message); } }
  const [deposits, withdrawals, investments] = await Promise.all([records('deposits', user.uid), records('withdrawals', user.uid), records('investments', user.uid)]);
  const balance = Number(firstValue(profile, ['availableBalance', 'currentBalance', 'balance', 'walletBalance', 'cashBalance']) || 0);
  const walletBalance = $('#wallet-balance'); if (walletBalance) walletBalance.textContent = money(balance);
  const available = $('#available-balance'); if (available) available.textContent = money(balance);
  const totalDeposits = $('#total-deposits'); if (totalDeposits) totalDeposits.textContent = money(deposits.reduce((n, x) => n + Number(x.amount || 0), 0));
  const totalWithdrawals = $('#total-withdrawals'); if (totalWithdrawals) totalWithdrawals.textContent = money(withdrawals.reduce((n, x) => n + Number(x.amount || 0), 0));
  const name = firstValue(profile, ['name', 'displayName', 'fullName', 'username']) || user.displayName || user.email?.split('@')[0] || '';
  if ($('#profile-name')) $('#profile-name').value = name; if ($('#profile-email')) $('#profile-email').value = profile.email || user.email || ''; if ($('#profile-phone')) $('#profile-phone').value = profile.phone || '';
  const avatars = document.querySelectorAll('.avatar');
  const applyAvatar = (url) => avatars.forEach((avatar) => { if (url) { avatar.textContent = ''; avatar.style.backgroundImage = `url("${url}")`; avatar.style.backgroundSize = 'cover'; avatar.style.backgroundPosition = 'center'; } });
  applyAvatar(profile.photoURL || user.photoURL);
  const panel = $('#profile-name')?.closest('.dash-panel');
  if (panel && !$('#profile-photo-input')) {
    const photoRow = document.createElement('div'); photoRow.className = 'profile-photo-upload'; photoRow.innerHTML = '<div class="profile-photo-preview avatar">TE</div><div><strong>Profile photo</strong><small>JPG, PNG, or WEBP up to 5 MB</small><button type="button" class="app-button app-button-dark" id="profile-photo-button">Upload photo</button><input id="profile-photo-input" type="file" accept="image/png,image/jpeg,image/webp" class="profile-photo-input"><p id="profile-photo-status" class="form-hint" aria-live="polite"></p></div>'; panel.insertBefore(photoRow, panel.querySelector('.app-button'));
    applyAvatar(profile.photoURL || user.photoURL);
    const photoInput = $('#profile-photo-input'); const photoButton = $('#profile-photo-button'); const photoStatus = $('#profile-photo-status');
    photoButton?.addEventListener('click', () => photoInput?.click());
    photoInput?.addEventListener('change', async (event) => { const file = event.target.files?.[0]; if (!file) return; if (!['image/png','image/jpeg','image/webp'].includes(file.type)) { if (photoStatus) photoStatus.textContent = 'Choose a PNG, JPG, or WEBP image.'; return; } if (file.size > 5 * 1024 * 1024) { if (photoStatus) photoStatus.textContent = 'Please choose an image smaller than 5 MB.'; return; } if (photoStatus) photoStatus.textContent = 'Uploading photo…'; if (photoButton) photoButton.disabled = true; try { const photoRef = ref(storage, `profilePhotos/${user.uid}`); await uploadBytes(photoRef, file, { contentType: file.type }); const photoURL = await getDownloadURL(photoRef); await updateProfile(user, { photoURL }); await updateDoc(doc(db, 'users', profileDocId), { photoURL, updatedAt: new Date() }); applyAvatar(photoURL); if (photoStatus) photoStatus.textContent = 'Profile photo updated.'; } catch (error) { console.error('Profile photo upload failed:', error); if (photoStatus) photoStatus.textContent = `Upload failed: ${error.code || error.message}`; } finally { if (photoButton) photoButton.disabled = false; } });
  }
  const activePanel = $('#transactions-investments'); if (activePanel) { const active = investments.filter((x) => ['active','approved','recorded'].includes(String(x.status || '').toLowerCase())); activePanel.innerHTML = active.length ? active.map((x) => { const value = accruedInvestment(x); return `<div class="investment-row"><span class="asset-icon asset-red">◈</span><div><strong>${esc(x.plan || x.name || 'Investment')}</strong><small>Principal ${money(value.principal)} · Current value ${money(value.currentValue)} · Profit/loss ${money(value.accruedProfit)}</small><a class="table-action-link" href="withdraw.html?investmentId=${encodeURIComponent(x.id)}">Withdraw from this investment</a></div><b>${money(value.currentValue)}</b><span class="status status-live">Active</span></div>`; }).join('') : '<p class="empty-cell">No active investments yet.</p>'; }
  const tbody = $('#transactions-body'); const all = [...deposits.map((x) => ({...x, type:'Deposit'})), ...withdrawals.map((x) => ({...x, type:'Withdrawal'})), ...investments.map((x) => ({...x, type:'Investment'}))].sort((a,b) => String(b.createdAt?.seconds || '').localeCompare(String(a.createdAt?.seconds || '')));
  if (tbody) tbody.innerHTML = all.length ? all.map((x) => { const investment = x.type === 'Investment'; const accrued = investment ? accruedInvestment(x) : null; const detail = investment ? `${esc(x.plan || x.name || 'Investment')} · Profit ${money(accrued.accruedProfit)}` : esc(x.method || x.plan || x.name || ''); const amount = investment ? money(accrued.currentValue) : money(x.amount); const action = investment && ['active','approved','recorded'].includes(String(x.status || '').toLowerCase()) ? ` <a class="table-action-link" href="withdraw.html?investmentId=${encodeURIComponent(x.id)}">Withdraw</a>` : ''; return `<tr><td><strong>${esc(x.type)}</strong></td><td>${esc(x.date || x.createdAt?.toDate?.().toLocaleDateString?.() || '')}</td><td>${detail}${action}</td><td>${amount}</td><td><span class="status">${esc(x.status || 'Recorded')}</span></td></tr>`; }).join('') : '<tr><td colspan="5" class="empty-cell">No transactions in Firestore.</td></tr>';
  $('#withdraw-balance')?.replaceChildren(document.createTextNode(`Available balance: ${money(balance)}`));
  const activity = $('#wallet-activity');
  const walletEvents = [...deposits.map((x) => ({ ...x, kind: 'Deposit', icon: '↓' })), ...withdrawals.map((x) => ({ ...x, kind: 'Withdrawal', icon: '↑' }))];
  if (activity) activity.innerHTML = walletEvents.length ? walletEvents.map((x) => `<div class=\"investment-row\"><span class=\"asset-icon asset-red\">${x.icon}</span><div><strong>${esc(x.kind)}</strong><small>${esc(x.method || x.type || x.createdAt?.toDate?.().toLocaleDateString?.() || '')}</small></div><b>${money(x.amount)}</b><span class=\"status\">${esc(x.status || 'Recorded')}</span></div>`).join('') : '<p class=\"empty-cell\">No wallet activity in Firestore.</p>';
  const saveProfile = async (e) => { e?.preventDefault(); await updateDoc(doc(db, 'users', profileDocId), { name: $('#profile-name')?.value || '', displayName: $('#profile-name')?.value || '', phone: $('#profile-phone')?.value || '', updatedAt: new Date() }); };
  $('#profile-form')?.addEventListener('submit', saveProfile);
  $('#profile-name')?.closest('.dash-panel')?.querySelector('.app-button')?.addEventListener('click', saveProfile);
}
onAuthStateChanged(auth, (user) => { if (!user) window.location.replace('login.html'); else load(user).catch((e) => console.error('Firestore account data load failed:', e)); });
