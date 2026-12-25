# Keep notification emails out of spam

Two things control this:

1. **Sender domain authentication (DNS).** This is the main cause. It is done at Dynadot.
2. **The message itself.** The code in `functions/api/notifications.js` now sends clean HTML, a plain-text part, a preview line and a Reply-To address.

## 1. Turn on domain authentication at Dynadot

Use the domain of `BREVO_SENDER_EMAIL` (for example `yourdomain.com`). Do not send from a Gmail, Yahoo or Outlook address: those always land in spam.

### a. SPF (TXT record on the root domain, name `@`)

There must be exactly **one** SPF record per domain. Add Brevo to it, keep the parts you already have:

```
v=spf1 include:spf.brevo.com include:spf.dynadot.com ~all
```

If Dynadot is not your mail host, delete the `include:spf.dynadot.com` part.
If a record already exists, merge the `include:` parts into that one record. Two SPF records break delivery.

### b. DKIM (TXT records for Brevo)

In Brevo: **Senders, Domains & Dedicated IPs → Domains → your domain → Authenticate**.
Brevo shows two records that look like this. Copy the exact values from Brevo, because they differ per account:

```
mail._domainkey.yourdomain.com   TXT   k=rsa; p=MIGfMA0GCS...   (selector 1)
brevo2._domainkey.yourdomain.com TXT   k=rsa; p=MIGfMA0GCS...   (selector 2)
```

Add both at Dynadot: **My Domains → Manage DNS → DNS Settings → Add Record**, type TXT, host = the part before `.yourdomain.com`.
Wait for Brevo to show **Authenticated** (usually 15 minutes to 4 hours).

### c. DMARC (TXT record named `_dmarc`)

```
v=DMARC1; p=none; rua=mailto:support@yourdomain.com; adkim=s; aspf=s
```

Start with `p=none` and watch the reports for one or two weeks. Then change it to `p=quarantine`.
`adkim=s; aspf=s` makes the From domain and the sending domain match strictly, which inboxes like.

### d. Reverse DNS and the sender address

- Send from a mailbox that exists on the domain, for example `notifications@yourdomain.com`. Brevo must show it as a **verified sender**.
- Do not use `noreply@` in the visible From name if you want replies. Reply-To is already set to `BREVO_REPLY_TO`.

## 2. Cloudflare Pages variables

Set these for Production and Preview, then redeploy:

```env
BREVO_API_KEY=...
BREVO_SENDER_EMAIL=notifications@yourdomain.com   # must be verified in Brevo
BREVO_SENDER_NAME=Tesla Account Notifications
BREVO_REPLY_TO=support@yourdomain.com             # optional; defaults to the sender
```

## 3. Password reset and verification links (Firebase)

Firebase Authentication sends these from `noreply@<project>.firebaseapp.com`. Inboxes often treat that domain as spam, and no DNS record on your domain can change it.

To fix it, send those mails through your own mailbox:

1. Firebase console → **Authentication → Templates → SMTP** (or **Project settings → Email**).
2. Add the Dynadot SMTP server, port 587, with a mailbox on your domain and its password.
3. Set the sender name and address to that mailbox.
4. Send a test reset to a Gmail address and check the inbox.

## 4. Ask receivers to trust you

- Send the first few mails to real addresses that open and reply. Inbox providers learn from that.
- In the webmail, mark these mails **Not spam** once. This also trains the filter.
- Keep the first email short. Long HTML with many links is a spam signal; this handler sends short text-only style mail.

## How to check a message

Open a received mail → **Show original** (Gmail) or **View source**. Look for:

```
SPF: PASS
DKIM: PASS
DMARC: PASS
```

If any line says FAIL or NONE, the DNS records in step 1 are still missing or wrong for that domain.
