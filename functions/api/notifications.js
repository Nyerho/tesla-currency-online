const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});

const value = (field) => {
  if (!field || typeof field !== 'object') return undefined;
  for (const [key, item] of Object.entries(field)) {
    if (key === 'mapValue') return Object.fromEntries(Object.entries(item.fields || {}).map(([name, nested]) => [name, value(nested)]));
    if (key === 'arrayValue') return (item.values || []).map(value);
    if (key.endsWith('Value')) return item;
  }
  return undefined;
};

const firestoreFields = (document) => Object.fromEntries(Object.entries(document?.fields || {}).map(([key, field]) => [key, value(field)]));
const escapeHtml = (input) => String(input ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const formatMoney = (amount) => `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function getAuthenticatedUser(token, env) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.FIREBASE_API_KEY || '')}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token })
  });
  if (!response.ok) throw new Error('Unauthorized');
  const body = await response.json();
  const user = body.users?.[0];
  if (!user?.localId || !user.email || user.disabled) throw new Error('Unauthorized');
  return { uid: user.localId, email: user.email, displayName: user.displayName || '' };
}

async function readFirestoreDocument(env, token, path) {
  const projectId = env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('Firebase project is not configured');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${path.split('/').map(encodeURIComponent).join('/')}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Could not verify the requested account record');
  const document = await response.json();
  return { name: document.name, ...firestoreFields(document) };
}

async function requireAdmin(env, token, user) {
  const admin = await readFirestoreDocument(env, token, `admins/${user.uid}`);
  if (!admin || admin.active !== true || (admin.uid && admin.uid !== user.uid)) throw new Error('Administrator access required');
}

function buildEmail(event, details, recipientName) {
  const hello = recipientName ? `Hello ${recipientName},` : 'Hello,';
  const money = formatMoney(details.amount);
  let subject;
  let lines;

  switch (event) {
    case 'sign_in':
      subject = 'New sign-in to your Tesla account';
      lines = [hello, 'A sign-in to your account was recorded.', `Time: ${new Date().toISOString()}`, 'If this was not you, reset your password and contact support.'];
      break;
    case 'account_created':
      subject = 'Welcome — your Tesla account is ready';
      lines = [hello, 'Your account has been created.', 'A separate Firebase email may arrive with a link to verify your email address.', 'If you did not create this account, contact support.'];
      break;
    case 'transaction_submitted':
      subject = `We received your ${details.label} request`;
      lines = [hello, `We received your ${details.label} request for ${money}.`, 'Status: Pending review.', 'You will receive another email when its status changes.'];
      break;
    case 'transaction_status':
      subject = `Your ${details.label} request was ${details.status}`;
      lines = [hello, `Your ${details.label} request for ${money} was ${details.status}.`, `Current status: ${details.status}.`, 'Contact support if you have questions.'];
      break;
    case 'balance_adjustment':
      subject = `Your account was ${details.action === 'debit' ? 'debited' : 'credited'}`;
      lines = [hello, `An administrator ${details.action === 'debit' ? 'debited' : 'credited'} ${money} to your main account.`, `Updated available balance: ${formatMoney(details.balance)}.`, 'Contact support if you do not recognize this adjustment.'];
      break;
    case 'investment_adjustment':
      subject = `An investment ${details.action} was recorded`;
      lines = [hello, `An administrator recorded a ${details.action} of ${money} on your investment account.`, `Updated investment value: ${formatMoney(details.balance)}.`, 'Contact support if you do not recognize this adjustment.'];
      break;
    case 'account_verification':
      subject = `Account verification status: ${details.status}`;
      lines = [hello, `Your account verification status is now ${details.status}.`, 'Sign in to your account or contact support if you need help.'];
      break;
    case 'withdrawal_code':
      subject = 'Your withdrawal verification code';
      lines = [hello, `Your one-time withdrawal verification code is: ${details.code}`, 'Only enter this code in your signed-in account. Support will never ask you to share your password.'];
      break;
    default:
      throw new Error('Unsupported notification type');
  }

  const footer = 'This is an automated account notification.';
  const textContent = [...lines, footer].join('\n\n');
  const htmlContent = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head><body style="margin:0;padding:0;background:#f4f4f4"><div style="display:none;max-height:0;overflow:hidden">${escapeHtml(lines[1] || subject)}</div><main style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#ffffff;color:#161616;line-height:1.6"><h2 style="margin:0 0 16px;font-size:20px">${escapeHtml(subject)}</h2>${lines.map((line) => `<p style="margin:0 0 12px">${escapeHtml(line)}</p>`).join('')}<hr style="border:0;border-top:1px solid #e4e4e4;margin:24px 0 12px"><small style="color:#6b6b6b">${escapeHtml(footer)} You can reply to this email to reach support.</small></main></body></html>`;
  return { subject, textContent, htmlContent };
}

export async function onRequestPost({ request, env }) {
  try {
    const origin = request.headers.get('Origin');
    if (origin && origin !== new URL(request.url).origin) return json({ error: 'Cross-origin request rejected' }, 403);
    if (!env.FIREBASE_API_KEY || !env.FIREBASE_PROJECT_ID) return json({ error: 'Firebase notification authentication is not configured' }, 503);

    const authorization = request.headers.get('Authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!token) return json({ error: 'Authentication required' }, 401);
    const rawBody = await request.text();
    if (rawBody.length > 4096) return json({ error: 'Request is too large' }, 413);
    const body = JSON.parse(rawBody || '{}');
    const event = body.event;
    const details = body.details && typeof body.details === 'object' ? body.details : {};
    const user = await getAuthenticatedUser(token, env);

    let recipientEmail = user.email;
    let recipientName = user.displayName;
    let emailDetails = {};
    const selfEvents = new Set(['sign_in', 'account_created', 'transaction_submitted']);

    if (selfEvents.has(event)) {
      if (event === 'transaction_submitted') {
        const transactionLabels = { deposit: 'deposit', withdrawal: 'withdrawal', investment: 'investment' };
        const label = transactionLabels[details.transactionKind];
        const amount = Number(details.amount);
        if (!label || !Number.isFinite(amount) || amount <= 0 || amount > 1000000000) return json({ error: 'Invalid transaction notification details' }, 400);
        emailDetails = { label, amount };
      }
    } else {
      await requireAdmin(env, token, user);
      if (event === 'withdrawal_code') {
        const id = String(details.withdrawalId || '');
        if (!/^[A-Za-z0-9_-]{1,160}$/.test(id)) return json({ error: 'Invalid withdrawal request' }, 400);
        const [withdrawal, codeRecord] = await Promise.all([
          readFirestoreDocument(env, token, `withdrawals/${id}`),
          readFirestoreDocument(env, token, `withdrawalCodes/${id}`)
        ]);
        if (!withdrawal || !codeRecord?.code || withdrawal.status !== 'pending' || withdrawal.codeVerified === true) return json({ error: 'No unverified pending withdrawal code was found' }, 409);
        const target = await readFirestoreDocument(env, token, `users/${withdrawal.userId || withdrawal.uid}`);
        if (!target?.email) return json({ error: 'The account has no email address' }, 404);
        recipientEmail = target.email;
        recipientName = target.name || target.displayName || '';
        emailDetails = { code: String(codeRecord.code) };
      } else if (event === 'balance_adjustment' || event === 'investment_adjustment') {
        const targetId = String(details.userId || '');
        const target = await readFirestoreDocument(env, token, `users/${targetId}`);
        const action = String(details.action || '');
        const amount = Number(details.amount);
        const balance = Number(details.balance);
        const allowedActions = event === 'balance_adjustment' ? ['credit', 'debit'] : ['profit', 'loss'];
        if (!target?.email || !allowedActions.includes(action) || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(balance) || balance < 0) return json({ error: 'Invalid account adjustment notification' }, 400);
        recipientEmail = target.email;
        recipientName = target.name || target.displayName || '';
        emailDetails = { action, amount, balance };
      } else if (event === 'transaction_status') {
        const collectionName = String(details.collection || '');
        const collections = { deposits: 'deposit', withdrawals: 'withdrawal', investments: 'investment' };
        const label = collections[collectionName];
        const id = String(details.requestId || '');
        if (!label || !/^[A-Za-z0-9_-]{1,160}$/.test(id)) return json({ error: 'Invalid transaction record' }, 400);
        const record = await readFirestoreDocument(env, token, `${collectionName}/${id}`);
        if (!record || !['approved', 'rejected'].includes(String(record.status || '').toLowerCase())) return json({ error: 'Transaction has not reached a final status' }, 409);
        const target = await readFirestoreDocument(env, token, `users/${record.userId || record.uid}`);
        if (!target?.email) return json({ error: 'The account has no email address' }, 404);
        recipientEmail = target.email;
        recipientName = target.name || target.displayName || '';
        emailDetails = { label, amount: Number(record.amount || record.principal || 0), status: String(record.status).toLowerCase() };
      } else if (event === 'account_verification') {
        const targetId = String(details.userId || '');
        const target = await readFirestoreDocument(env, token, `users/${targetId}`);
        const status = String(target?.kycStatus || target?.kyc || '').toLowerCase();
        if (!target?.email || !['verified', 'approved', 'rejected'].includes(status)) return json({ error: 'No final account verification status was found' }, 409);
        recipientEmail = target.email;
        recipientName = target.name || target.displayName || '';
        emailDetails = { status };
      } else {
        return json({ error: 'Unsupported notification type' }, 400);
      }
    }

    if (!env.BREVO_API_KEY || !env.BREVO_SENDER_EMAIL) return json({ error: 'Brevo is not configured yet' }, 503);
    const message = buildEmail(event, emailDetails, recipientName);
    const brevoResponse = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME || 'Tesla Account Notifications' },
        replyTo: { email: env.BREVO_REPLY_TO || env.BREVO_SENDER_EMAIL, name: env.BREVO_SENDER_NAME || 'Tesla Support' },
        to: [{ email: recipientEmail, ...(recipientName ? { name: recipientName } : {}) }],
        headers: { 'X-Mailer': 'tesla-account-notifications' },
        subject: message.subject,
        htmlContent: message.htmlContent,
        textContent: message.textContent
      })
    });
    if (!brevoResponse.ok) {
      console.error('Brevo delivery error:', brevoResponse.status, (await brevoResponse.text()).slice(0, 500));
      return json({ error: 'Brevo could not send the email' }, 502);
    }
    return json({ sent: true });
  } catch (error) {
    const unauthorized = error.message === 'Unauthorized';
    if (!unauthorized) console.error('Notification handler error:', error.message || error);
    return json({ error: unauthorized ? 'Invalid or expired Firebase session' : (error.message || 'Notification failed') }, unauthorized ? 401 : 500);
  }
}
