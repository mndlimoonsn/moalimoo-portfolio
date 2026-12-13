export function initializeProjectDialogs() {
  document.querySelectorAll("[data-project-dialog]").forEach((button) => {
    const dialog = document.getElementById(button.dataset.projectDialog);
    const closeButton = dialog?.querySelector(".dialog-close");
    button.addEventListener("click", () => dialog?.showModal?.());
    closeButton?.addEventListener("click", () => dialog?.close());
    dialog?.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  });
}
