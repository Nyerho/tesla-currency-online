# Email DNS records (Cloudflare) and spam prevention

The domain is on Cloudflare DNS, and the mailboxes are on the Dynadot Email plan.
Copy each block below into **Cloudflare → your domain → DNS → Records → Add record**.

In Cloudflare, every CNAME here must be **DNS only** (grey cloud, not orange), or mail checks fail.

Replace `yourdomain.com` with the real domain you send from. In Cloudflare the **Name** field needs only the part before the domain (for example `_dmarc`, not `_dmarc.yourdomain.com`); type `@` for the root.

## 1. Dynadot email (your webmail inbox)

These records make the Dynadot mailbox receive mail.

| Type | Name | Content | Priority | Proxy |
| --- | --- | --- | --- | --- |
| MX | `@` | `webhost.dynadot.com` | `0` | DNS only |
| CNAME | `default._domainkey` | `clients._domainkey.webhost.dynadot.com` | — | DNS only |

There must be **only one MX record** on the root. Delete any other MX record first.

## 2. SPF (one TXT record on the root, `@`)

One domain can have only one SPF record. This one covers both Dynadot mail and Brevo:

```
v=spf1 mx include:webhost-mail-out.dynadot.com include:spf.webhost.dynadot.com include:spf.brevo.com ~all
```

If a TXT record that starts with `v=spf1` already exists, edit it instead of adding a second one.
Brevo on a shared IP does not need the SPF include, but it does no harm and it helps if you send through Brevo's SMTP.

## 3. Brevo sending records

Get the exact values from **Brevo → Senders, Domains & Dedicated IPs → Domains → your domain**. Brevo shows them in a copy box.
The shapes are:

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| TXT | `@` | `brevo-code:XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX` | — |
| CNAME | `brevo1._domainkey` | `b1.yourdomain-com.dkim.brevo.com` | DNS only |
| CNAME | `brevo2._domainkey` | `b2.yourdomain-com.dkim.brevo.com` | DNS only |

The `brevo-code` value comes from your Brevo account only. It proves you own the domain.
In the DKIM targets, the domain appears with dashes in place of dots: `yourdomain-com`, not `yourdomain.com`.
Older Brevo accounts show one DKIM TXT record at `mail._domainkey` instead of the two CNAMEs. Add what Brevo shows.

## 4. DMARC (one TXT record)

| Type | Name | Content |
| --- | --- | --- |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com; adkim=r; aspf=r` |

Only one DMARC record per domain. Keep `p=none` for two weeks, then move to `p=quarantine`.

## 5. Cloudflare Pages variables

Set these for Production and Preview, then redeploy:

```env
BREVO_API_KEY=...
BREVO_SENDER_EMAIL=notifications@yourdomain.com   # must be a verified sender in Brevo
BREVO_SENDER_NAME=Tesla Account Notifications
BREVO_REPLY_TO=support@yourdomain.com             # optional; defaults to the sender
```

Send from an address that exists on your own domain. A Gmail or Yahoo From address always lands in spam.

## 6. Password reset and verification links (Firebase)

Firebase Authentication sends these from `noreply@<project>.firebaseapp.com`, and inboxes often call them spam. DNS on your domain cannot change that.

1. Firebase console → **Authentication → Templates** (or **Project settings → Email**).
2. Add the Dynadot SMTP server, port 587, with a mailbox on your domain and its password.
3. Set the sender name and sender address to that mailbox.
4. Send a test password reset and check the inbox.

## 7. Check the result

Wait 15 minutes to 4 hours, then open a received mail → **Show original**. You want:

```
SPF: PASS
DKIM: PASS
DMARC: PASS
```

Also click **Not spam** once in the webmail for these mails. That trains the filter.
