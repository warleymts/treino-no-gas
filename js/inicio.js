// Monitora a abertura do app: se algo falhar ou demorar, nunca deixa tela preta travada.
window.__inicioNoGas = performance.now();

function mostraFallback(msg) {
  const tela = document.getElementById('despertar');
  if (!tela || tela.dataset.pronto === '1') return;
  const st = document.getElementById('despertar-estado');
  if (st) st.textContent = msg;
  if (!tela.querySelector('button')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bt gas';
    b.style.marginTop = '8px';
    b.textContent = 'Tentar de novo';
    b.onclick = () => location.reload();
    tela.querySelector('.despertar-miolo')?.appendChild(b);
  }
}

window.addEventListener('error', () => {
  const app = document.getElementById('app');
  if (app && app.childElementCount > 0) {
    document.getElementById('despertar')?.remove();
  } else {
    mostraFallback('Algo impediu a abertura. Toque para tentar de novo.');
  }
});

setTimeout(() => {
  const tela = document.getElementById('despertar');
  if (!tela || tela.dataset.pronto === '1') return;
  const app = document.getElementById('app');
  if (app && app.childElementCount > 0) {
    tela.classList.add('saindo');
    setTimeout(() => tela.remove(), 350);
  } else {
    mostraFallback('O app demorou para abrir. Confira a internet.');
  }
}, 5500);
