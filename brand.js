// Configure your new brand here
const NEW_BRAND_NAME = "Tesla Currency Online";
const BRAND_EMAIL = "support@teslacurrency.online";
const BRAND_BASE_URL = "/"; // use relative login/register on same domain
const NEW_LOGO_URL = "./logo.svg";

function replaceTextNodes(node, from, to) {
  if (node.nodeType === Node.TEXT_NODE) {
    node.textContent = node.textContent.replaceAll(from, to);
  } else {
    node.childNodes.forEach(child => replaceTextNodes(child, from, to));
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Replace visible text branding across page
  replaceTextNodes(document.body, "Tesla Volt Trades", NEW_BRAND_NAME);
  replaceTextNodes(document.body, "TeslaBroker", NEW_BRAND_NAME);

  // Update title and meta
  document.title = document.title.replaceAll("Tesla Volt Trades", NEW_BRAND_NAME);

  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.content = metaDesc.content.replaceAll("Tesla Volt Trades", NEW_BRAND_NAME);

  const metaKeywords = document.querySelector('meta[name="keywords"]');
  if (metaKeywords) metaKeywords.content = metaKeywords.content.replaceAll("Tesla Volt Trades", NEW_BRAND_NAME);

  const metaAuthor = document.querySelector('meta[name="author"]');
  if (metaAuthor) metaAuthor.content = metaAuthor.content.replaceAll("Tesla Volt Trades", NEW_BRAND_NAME);

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = NEW_BRAND_NAME;

  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.content = twitterTitle.content.replaceAll("Tesla Volt Trades", NEW_BRAND_NAME);

  // Update email links
  document.querySelectorAll('a[href^="mailto:"]').forEach(a => {
    a.href = `mailto:${BRAND_EMAIL}`;
    a.textContent = BRAND_EMAIL;
  });

  // Update login/register links to your new domain
  document.querySelectorAll('a[href="https://teslavolttrades.com/login"]').forEach(a => a.href = BRAND_BASE_URL + "login");
  document.querySelectorAll('a[href="https://teslavolttrades.com/register"]').forEach(a => a.href = BRAND_BASE_URL + "register");

  // Optional: swap logos if provided
  if (NEW_LOGO_URL) {
    document.querySelectorAll('img[alt="logo"], img[alt="footer-logo"]').forEach(img => { img.src = NEW_LOGO_URL; });
    const linkIcon = document.querySelector('link[rel="shortcut icon"], link[rel="icon"], link[rel="apple-touch-icon-precomposed"]');
    if (linkIcon) linkIcon.href = NEW_LOGO_URL;
  }
});