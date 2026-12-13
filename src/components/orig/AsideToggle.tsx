"use client";

/** Ouverture du menu latéral sur mobile (comme le data-toggle="modal" d'origine). */
export function AsideToggle() {
  return (
    <a className="d-lg-none mr-3" role="button" aria-label="Menu"
      onClick={() => {
        const aside = document.getElementById("aside");
        if (!aside) return;
        const open = aside.classList.toggle("show");
        aside.style.display = open ? "block" : "";
        if (open) aside.addEventListener("click", (e) => { if (e.target === aside) { aside.classList.remove("show"); aside.style.display = ""; } }, { once: true });
      }}>
      <i className="fa fa-bars" style={{ fontSize: 22 }} />
    </a>
  );
}
