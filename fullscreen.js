"use strict";

(() => {
  const buttons = document.querySelectorAll("[data-fullscreen-toggle]");
  const supported = document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function";
  const english = document.documentElement.lang.toLowerCase().startsWith("en");

  function reportError(error) {
    console.error(english ? "Could not change fullscreen mode:" : "Helskärmsläget kunde inte ändras:", error);
    window.alert(english ? "Could not change fullscreen mode. Check your browser settings and try again." : "Det gick inte att ändra helskärmsläge. Kontrollera webbläsarens inställningar och försök igen.");
  }

  function updateButtons() {
    const active = Boolean(document.fullscreenElement);
    buttons.forEach(button => {
      button.disabled = !supported;
      button.textContent = english
        ? (supported ? (active ? "Exit fullscreen" : "Fullscreen") : "Fullscreen not supported")
        : (supported ? (active ? "Lämna helskärm" : "Helskärm") : "Helskärm stöds inte");
      button.setAttribute("aria-pressed", String(active));
    });
  }

  buttons.forEach(button => {
    button.addEventListener("click", async event => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await document.documentElement.requestFullscreen();
        }
      } catch (error) {
        reportError(error);
      } finally {
        if (event.detail > 0) button.blur();
      }
    });
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.fullscreenElement) {
      event.preventDefault();
      document.exitFullscreen().catch(reportError);
    }
  });
  document.addEventListener("fullscreenchange", updateButtons);
  updateButtons();
})();
