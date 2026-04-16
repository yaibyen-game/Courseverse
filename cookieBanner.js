// ── cookie helpers ──────────────────────────────────────
function setCookie(name, value, days) {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
}

function getCookie(name) {
  for (let c of document.cookie.split(";")) {
    const [k, v] = c.trim().split("=");
    if (k === name) return v;
  }
  return null;
}

// ── banner logic ────────────────────────────────────────
function initCookieBanner() {
  console.log("initCookieBanner called");
  console.log("cookieConsent cookie:", getCookie("cookieConsent"));
  if (getCookie("cookieConsent")) return; // already answered

  const banner = document.getElementById("cookie-banner");
  if (banner) {
    console.log("Showing cookie banner");
    banner.style.display = "flex";
  } else {
    console.log("Cookie banner element not found");
  }
}

function acceptCookies() {
  console.log("Accept cookies clicked");
  setCookie("cookieConsent", "accepted", 365);
  hideBanner();
  // put any analytics/tracking init here
}

function declineCookies() {
  console.log("Decline cookies clicked");
  setCookie("cookieConsent", "declined", 365);
  hideBanner();
}

function hideBanner() {
  const banner = document.getElementById("cookie-banner");
  if (banner) {
    banner.style.opacity = "0";
    banner.style.transform = "translateY(20px)";
    setTimeout(() => banner.remove(), 400);
  }
}

document.addEventListener("DOMContentLoaded", initCookieBanner);