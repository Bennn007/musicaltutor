(() => {
  const installButton = document.getElementById('btn-install-app');
  const installDialog = document.getElementById('install-dialog');
  const standalone = window.matchMedia('(display-mode: standalone)');
  let installPrompt;
  let installed = false;

  function updateInstallButton() {
    installButton.hidden = installed || standalone.matches || navigator.standalone === true;
  }

  function showInstallHelp() {
    if (!installDialog.open) installDialog.showModal();
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = undefined;
    installed = true;
    if (installDialog.open) installDialog.close();
    updateInstallButton();
  });

  installButton.addEventListener('click', async () => {
    if (!installPrompt) {
      showInstallHelp();
      return;
    }

    const prompt = installPrompt;
    installPrompt = undefined;
    installButton.disabled = true;
    try {
      await prompt.prompt();
    } catch {
      showInstallHelp();
    } finally {
      installButton.disabled = false;
    }
  });

  standalone.addEventListener('change', updateInstallButton);
  updateInstallButton();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(error => {
      console.warn('Tutor Studio could not set up offline practice.', error);
    });
  }
})();
