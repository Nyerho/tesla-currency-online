import { addDoc, collection, getDocs, query, where, serverTimestamp, doc, onSnapshot } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { auth, db } from './firebase-client.js';
import { requireActiveAccount } from './account-guard.js';

const $ = (selector) => document.querySelector(selector);
const notice = (text, error = false) => { let node = $('#financial-form-message'); if (!node) { node = document.createElement('p'); node.id = 'financial-form-message'; document.querySelector('form')?.prepend(node); } node.textContent = text; node.style.color = error ? '#b3132b' : '#198a56'; };

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.replace('login.html'); return; }
  const requestedInvestmentId = new URLSearchParams(window.location.search).get('investmentId') || '';
  const investmentSelect = $('#withdrawal-investment');
  if (investmentSelect) { try { const snapshot = await getDocs(query(collection(db, 'investments'), where('userId', '==', user.uid))); investmentSelect.innerHTML = snapshot.docs.map((item) => { const value = item.data(); return `<option value="${item.id}" ${item.id === requestedInvestmentId ? 'selected' : ''}>${value.plan || value.name || value.type || 'Investment'} · ${value.status || 'pending'}</option>`; }).join('') || '<option value="">No investment accounts</option>'; } catch (error) { console.warn('Investment choices unavailable:', error.code || error.message); } }
  const paymentDetails = { cryptoWallet: '', cryptoWalletBTC: '', cryptoWalletETH: '', cryptoWalletUSDT: '', bankName: '', bankAccountName: '', bankAccountNumber: '', bankRouting: '', cardInstructions: '' };
  const selectedCryptoWallet = () => { const asset=$('#deposit-crypto-asset')?.value || 'BTC'; return paymentDetails[`cryptoWallet${asset}`] || (asset === 'BTC' ? paymentDetails.cryptoWallet : ''); };
  const renderPaymentDetails = (method = 'crypto') => {
    const box=$('#deposit-account-details'); if (!box) return;
    box.replaceChildren();
    const heading=document.createElement('div'); heading.className='panel-title';
    const title=document.createElement('div'); const eyebrow=document.createElement('span'); eyebrow.className='eyebrow eyebrow-red'; eyebrow.textContent='Funding details';
    const h2=document.createElement('h2'); h2.textContent=method==='crypto'?'Crypto wallet':method==='bank_transfer'?'Bank transfer':'Card payment'; title.append(eyebrow,h2); heading.append(title); box.append(heading);
    const intro=document.createElement('p'); intro.className='form-hint'; intro.textContent='Use the details below to complete your deposit.'; box.append(intro);
    const asset=$('#deposit-crypto-asset')?.value || 'BTC';
    const rows=method==='crypto' ? [[`${asset} wallet address`, selectedCryptoWallet()]] : method==='bank_transfer' ? [['Bank name',paymentDetails.bankName],['Account name',paymentDetails.bankAccountName],['Account number / IBAN',paymentDetails.bankAccountNumber],['Routing / SWIFT',paymentDetails.bankRouting]] : [['Card instructions',paymentDetails.cardInstructions]];
    rows.forEach(([label,value])=>{
      const row=document.createElement('div'); row.className='copy-detail'; const detail=document.createElement('div'); const name=document.createElement('small'); name.textContent=label; const content=document.createElement('strong'); content.textContent=value || 'Admin has not configured this detail yet.'; detail.append(name,content); row.append(detail);
      if(value){const copy=document.createElement('button'); copy.type='button'; copy.className='copy-detail-button'; copy.textContent='Copy'; copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(value);copy.textContent='Copied';setTimeout(()=>copy.textContent='Copy',1400)}catch{copy.textContent='Copy failed'}});row.append(copy)}
      box.append(row);
    });
    if(method==='crypto'){
      const wallet=selectedCryptoWallet();
      if(wallet){const qrWrap=document.createElement('div');qrWrap.className='deposit-qr-wrap';const image=document.createElement('img');image.className='deposit-qr';image.alt=`QR code for ${asset} deposit wallet`;image.width=200;image.height=200;image.loading='lazy';image.src=`https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=${encodeURIComponent(wallet)}`;qrWrap.append(image);const caption=document.createElement('small');caption.textContent=`Scan to copy the ${asset} wallet address. Verify the network before sending.`;qrWrap.append(caption);box.append(qrWrap)}
    }
  };
  const methodSelect=$('#deposit-method');
  const syncCryptoPicker=()=>{const picker=$('#crypto-asset-picker');if(picker)picker.hidden=(methodSelect?.value||'crypto')!=='crypto'};
  renderPaymentDetails(methodSelect?.value || 'crypto'); syncCryptoPicker();
  methodSelect?.addEventListener('change',()=>{syncCryptoPicker();renderPaymentDetails(methodSelect.value)});
  $('#deposit-crypto-asset')?.addEventListener('change',()=>renderPaymentDetails('crypto'));
  document.querySelectorAll('.method-card').forEach(card=>card.addEventListener('click',()=>{const label=card.querySelector('strong')?.textContent.toLowerCase()||'';const value=label.includes('bank')?'bank_transfer':label.includes('card')?'card':'crypto';if(methodSelect)methodSelect.value=value;document.querySelectorAll('.method-card').forEach(item=>item.classList.toggle('active',item===card));syncCryptoPicker();renderPaymentDetails(value)}));
  onSnapshot(doc(db,'siteContent','paymentMethods'),snapshot=>{if(snapshot.exists())Object.assign(paymentDetails,snapshot.data());else Object.keys(paymentDetails).forEach(key=>paymentDetails[key]='');renderPaymentDetails(methodSelect?.value||'crypto')},error=>{console.warn('Deposit method details unavailable:',error.code||error.message);renderPaymentDetails(methodSelect?.value||'crypto')});
  const depositForm = $('#deposit-form');
  const depositPlan = new URLSearchParams(window.location.search).get('plan') || '';
  const depositExpectedReturn = Number(new URLSearchParams(window.location.search).get('expectedReturn') || 0);
  const depositDuration = new URLSearchParams(window.location.search).get('duration') || '';
  const planNote = $('#deposit-plan'); if (planNote) planNote.textContent = depositPlan ? `Investment package: ${depositPlan}` : 'External deposit to available balance';
  depositForm?.addEventListener('submit', async (event) => { event.preventDefault(); if (!(await requireActiveAccount(user, (message) => notice(message, true)))) return; const button = depositForm.querySelector('button[type="submit"]'); const amount = Number($('#deposit-amount').value); if (!Number.isFinite(amount) || amount < 100) return notice('Enter a deposit of at least $100.00.', true); button.disabled = true; try { await addDoc(collection(db, 'deposits'), { userId: user.uid, amount, method: $('#deposit-method').value, reference: $('#deposit-reference').value.trim(), note: $('#deposit-note').value.trim(), status: 'pending', plan: depositPlan, expectedReturn: depositExpectedReturn, duration: depositDuration, allocation: depositPlan ? 'investment' : 'available', createdAt: serverTimestamp() }); depositForm.reset(); notice('Deposit submitted. It is pending admin confirmation.'); } catch (error) { notice(error.message || 'The deposit could not be submitted.', true); } finally { button.disabled = false; } });
  const withdrawalForm = $('#withdrawal-form');
  const syncWithdrawalDestination = () => { const isMainTransfer = $('#withdrawal-method')?.value === 'main_account'; ['#withdrawal-account-name', '#withdrawal-bank-name', '#withdrawal-destination'].forEach((selector) => { const field = $(selector); if (field) { field.required = !isMainTransfer; field.disabled = isMainTransfer; if (isMainTransfer) field.value = ''; } }); };
  $('#withdrawal-method')?.addEventListener('change', syncWithdrawalDestination); syncWithdrawalDestination();
  withdrawalForm?.addEventListener('submit', async (event) => { event.preventDefault(); if (!(await requireActiveAccount(user, (message) => notice(message, true)))) return; const button = withdrawalForm.querySelector('button[type="submit"]'); const amount = Number($('#withdrawal-amount').value); const source = $('#withdrawal-source')?.value || 'main'; const investmentId = $('#withdrawal-investment')?.value || ''; const method = $('#withdrawal-method').value; if (!Number.isFinite(amount) || amount <= 0) return notice('Enter a valid withdrawal amount.', true); if (source === 'investment' && !investmentId) return notice('Choose the investment account for this withdrawal.', true); if (method === 'main_account' && source !== 'investment') return notice('Choose Investment account when moving funds to the main account.', true); button.disabled = true; try { await addDoc(collection(db, 'withdrawals'), { userId: user.uid, amount, source, investmentId, method, destination: $('#withdrawal-destination').value.trim(), accountName: $('#withdrawal-account-name').value.trim(), bankName: $('#withdrawal-bank-name').value.trim(), note: $('#withdrawal-note').value.trim(), status: 'pending', createdAt: serverTimestamp() }); withdrawalForm.reset(); syncWithdrawalDestination(); notice('Withdrawal submitted. It is pending admin confirmation.'); } catch (error) { notice(error.message || 'The withdrawal could not be submitted.', true); } finally { button.disabled = false; } });
});
