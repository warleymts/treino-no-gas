// Se a internet falhar na primeira abertura, o app instalado não tem botão de recarregar: oferece um.
setTimeout(() => {
  const p = document.querySelector('#app > .carregando'); if (!p) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'bt gas'; b.textContent = 'Tentar de novo'; b.onclick = () => location.reload();
  p.replaceChildren('O app ainda não abriu. Confira a internet.', b);
}, 8000);
