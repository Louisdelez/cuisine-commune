// Démarrage de la nouvelle application : charge le WebAssembly, puis le fichier hors ligne écrit à la main.
// Aucun script en ligne (politique de sécurité du site : script-src 'self').
performance.mark('cuisine-boot')
import init from '/pkg/cuisine_appli.js?v=__VERSION__'

try {
  await init({ module_or_path: '/pkg/cuisine_appli_bg.wasm?v=__VERSION__' })
  document.getElementById('boot')?.remove()
} catch (error) {
  const boot = document.getElementById('boot')
  if (boot) boot.lastElementChild.textContent = 'Impossible de démarrer : ' + error
}

// Demande au téléphone de ne pas effacer les données de l’application quand la place manque.
navigator.storage?.persist?.().catch(() => {})

if ('serviceWorker' in navigator) {
  const pastille = document.getElementById('nouvelle-version')
  const proposer = (registration) => {
    // Une mise à jour ne recharge jamais la page en pleine saisie : elle attend un toucher.
    if (!registration.waiting || !navigator.serviceWorker.controller) return
    pastille.hidden = false
    pastille.onclick = () => registration.waiting?.postMessage({ type: 'activer' })
  }
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((registration) => {
    proposer(registration)
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', () => proposer(registration))
    })
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') registration.update() })
  })
  let recharge = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recharge || pastille.hidden) return
    recharge = true
    location.reload()
  })
}
