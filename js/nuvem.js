// Nuvem (Firebase Auth + Firestore Enterprise): carregamento assíncrono para nunca travar a abertura offline.
export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

let fb = null;
let app = null;
let auth = null;
let db = null;
let unsubs = [];
let ouvinteStatus = null;
let criadoEmCache = null;

async function carregaSDK() {
  if (!fb) fb = await import('./vendor/firebase.js');
  return fb;
}

export function handleFirestoreError(error, operationType, path) {
  const u = auth?.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo: u?.providerData?.map(p => ({ providerId: p.providerId, email: p.email })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function urlStandalone() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
  return u.toString();
}

export const emIframe = () => {
  try { return window.self !== window.top; } catch { return true; }
};

function normalizaAjustes(a = {}) {
  return {
    meta: Number.isInteger(a.meta) && a.meta >= 1 && a.meta <= 7 ? a.meta : null,
    som: a.som !== false,
    vibra: a.vibra !== false,
    tela: a.tela !== false,
    tema: ['auto', 'claro', 'escuro'].includes(a.tema) ? a.tema : 'auto',
    instalarVisto: Boolean(a.instalarVisto),
    copia: Number.isFinite(a.copia) ? Math.round(a.copia) : null,
  };
}

function normalizaPlano(p) {
  const dias = Array.isArray(p?.dias) && p.dias.length === 7
    ? p.dias.map(d => ({
      nome: String(d?.nome ?? '').slice(0, 60),
      itens: Array.isArray(d?.itens) ? d.itens.slice(0, 40) : [],
    }))
    : Array.from({ length: 7 }, () => ({ nome: '', itens: [] }));
  return { dias };
}

function normalizaCorpo(c = {}) {
  const alt = Number.isFinite(c?.alturaCm) && c.alturaCm >= 50 && c.alturaCm <= 260 ? Math.round(c.alturaCm * 10) / 10 : null;
  const meta = Number.isFinite(c?.metaKg) && c.metaKg >= 20 && c.metaKg <= 400 ? Math.round(c.metaKg * 10) / 10 : null;
  return { alturaCm: alt, metaKg: meta };
}

function montaUserDoc(u, estado, createdAt) {
  const agora = Date.now();
  const regs = {};
  for (const [k, v] of Object.entries(estado.regs ?? {}).slice(0, 300)) {
    if (typeof v === 'string' && v.trim()) regs[String(k).slice(0, 80)] = v.trim().slice(0, 80);
  }
  const meus = {};
  for (const [k, v] of Object.entries(estado.meus ?? {}).slice(0, 200)) {
    if (v && typeof v === 'object') meus[String(k).slice(0, 80)] = v;
  }
  const foto = typeof u.photoURL === 'string' && /^https?:\/\//.test(u.photoURL) ? u.photoURL.slice(0, 2048) : '';
  return {
    uid: u.uid,
    displayName: String(u.displayName ?? '').slice(0, 120),
    photoURL: foto,
    plano: normalizaPlano(estado.plano),
    ajustes: normalizaAjustes(estado.ajustes),
    regs,
    meus,
    perfilCorpo: normalizaCorpo(estado.corpo),
    createdAt: Math.round(createdAt || agora),
    updatedAt: agora,
  };
}

function montaSessaoDoc(uid, s) {
  return {
    id: String(s.id).slice(0, 64),
    uid,
    dia: String(s.dia),
    inicio: Math.round(Number(s.inicio) || Date.now()),
    fim: s.fim == null ? null : Math.round(Number(s.fim)),
    manual: Boolean(s.manual),
    diaFicha: Number.isInteger(s.diaFicha) && s.diaFicha >= 0 && s.diaFicha <= 6 ? s.diaFicha : null,
    nome: String(s.nome ?? 'Treino').slice(0, 80),
    itens: Array.isArray(s.itens) ? s.itens.slice(0, 40) : [],
    updatedAt: Math.round(Number(s.updatedAt) || Date.now()),
  };
}

function montaPesagemDoc(uid, p) {
  const kg = Math.round(Number(p.kg) * 10) / 10;
  return {
    id: String(p.id).slice(0, 64),
    uid,
    dia: String(p.dia),
    kg: Math.min(400, Math.max(20, kg)),
    obs: String(p.obs ?? '').slice(0, 120),
    criadoEm: Math.round(Number(p.criadoEm) || Date.now()),
    updatedAt: Math.round(Number(p.updatedAt) || Date.now()),
  };
}

function limpaOuvintes() {
  for (const u of unsubs) { try { u(); } catch { /* ok */ } }
  unsubs = [];
}

/** Inicializa Firebase de forma assíncrona a partir de firebase-applet-config.json */
export async function iniciaNuvem(callbacks) {
  ouvinteStatus = callbacks;
  let cfg;
  try {
    const r = await fetch('firebase-applet-config.json', { cache: 'no-cache' });
    if (!r.ok) { callbacks.aoPronto(null); return false; }
    cfg = await r.json();
    if (!cfg?.apiKey || !cfg?.projectId) { callbacks.aoPronto(null); return false; }
  } catch {
    callbacks.aoPronto(null);
    return false;
  }

  try {
    const sdk = await carregaSDK();
    app = sdk.initializeApp(cfg);
    auth = sdk.getAuth(app);
    db = cfg.firestoreDatabaseId ? sdk.getFirestore(app, cfg.firestoreDatabaseId) : sdk.getFirestore(app);
  } catch (e) {
    console.warn('Firebase indisponível:', e);
    callbacks.aoPronto(null);
    return false;
  }

  let primeiro = true;
  fb.onAuthStateChanged(auth, async user => {
    limpaOuvintes();
    criadoEmCache = null;

    if (!user) {
      callbacks.aoConta(null);
      if (primeiro) { primeiro = false; callbacks.aoPronto(null); }
      return;
    }

    const conta = {
      uid: user.uid,
      nome: user.displayName || '',
      email: user.email || '',
      foto: user.photoURL || '',
    };
    callbacks.aoConta(conta);
    if (primeiro) { primeiro = false; callbacks.aoPronto(conta); }

    try {
      await sincronizaEntrada(user, callbacks);
      ligaTempoReal(user, callbacks);
    } catch (e) {
      const info = handleFirestoreError(e, OperationType.GET, `users/${user.uid}`);
      callbacks.aoErro(info.error);
    }
  });

  return true;
}

async function sincronizaEntrada(user, callbacks) {
  callbacks.aoEstado('sincronizando');
  const { doc, collection, getDoc, getDocs, setDoc, writeBatch } = fb;
  const local = callbacks.pegaLocal();
  const userRef = doc(db, 'users', user.uid);
  const sessoesRef = collection(db, 'users', user.uid, 'sessoes');
  const pesagensRef = collection(db, 'users', user.uid, 'pesagens');

  const [userSnap, sessoesSnap, pesagensSnap] = await Promise.all([
    getDoc(userRef),
    getDocs(sessoesRef),
    getDocs(pesagensRef),
  ]);

  const nuvemSessoes = new Map(sessoesSnap.docs.map(d => [d.id, d.data()]));
  const nuvemPesagens = new Map(pesagensSnap.docs.map(d => [d.id, d.data()]));

  if (!userSnap.exists()) {
    criadoEmCache = Date.now();
    await setDoc(userRef, montaUserDoc(user, local, criadoEmCache));
  } else {
    const d = userSnap.data();
    criadoEmCache = d.createdAt || Date.now();
    const nuvemTemPlano = d.plano?.dias?.some(x => x.itens?.length);
    const localTemPlano = local.plano?.dias?.some(x => x.itens?.length);
    const precisaSubir = (!nuvemTemPlano && localTemPlano)
      || (!d.perfilCorpo?.alturaCm && local.corpo?.alturaCm)
      || (Object.keys(d.regs ?? {}).length === 0 && Object.keys(local.regs ?? {}).length > 0)
      || (Object.keys(d.meus ?? {}).length === 0 && Object.keys(local.meus ?? {}).length > 0);
    if (precisaSubir) {
      const mesclado = {
        plano: nuvemTemPlano ? d.plano : local.plano,
        ajustes: { ...local.ajustes, ...d.ajustes },
        regs: { ...local.regs, ...d.regs },
        meus: { ...local.meus, ...d.meus },
        corpo: {
          alturaCm: d.perfilCorpo?.alturaCm ?? local.corpo?.alturaCm ?? null,
          metaKg: d.perfilCorpo?.metaKg ?? local.corpo?.metaKg ?? null,
        },
      };
      await setDoc(userRef, montaUserDoc(user, mesclado, criadoEmCache));
      callbacks.aplicaConfig(mesclado);
    } else {
      callbacks.aplicaConfig({
        plano: d.plano,
        ajustes: d.ajustes,
        regs: d.regs,
        meus: d.meus,
        corpo: d.perfilCorpo,
      });
    }
  }

  const paraSubirSessoes = local.sessoes.filter(s => {
    const n = nuvemSessoes.get(s.id);
    return !n || (s.updatedAt ?? 0) > (n.updatedAt ?? 0);
  });
  const paraSubirPesagens = local.pesagens.filter(p => {
    const n = nuvemPesagens.get(p.id);
    return !n || (p.updatedAt ?? 0) > (n.updatedAt ?? 0);
  });

  if (paraSubirSessoes.length || paraSubirPesagens.length) {
    const ops = [
      ...paraSubirSessoes.map(s => [doc(db, 'users', user.uid, 'sessoes', s.id), montaSessaoDoc(user.uid, s)]),
      ...paraSubirPesagens.map(p => [doc(db, 'users', user.uid, 'pesagens', p.id), montaPesagemDoc(user.uid, p)]),
    ];
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(db);
      for (const [ref, dado] of ops.slice(i, i + 400)) batch.set(ref, dado);
      await batch.commit();
    }
  }

  if (nuvemSessoes.size) callbacks.mesclaSessoes([...nuvemSessoes.values()]);
  if (nuvemPesagens.size) callbacks.mesclaPesagens([...nuvemPesagens.values()]);
  callbacks.aoEstado('sincronizado');
}

function ligaTempoReal(user, callbacks) {
  const { doc, collection, onSnapshot } = fb;
  const userRef = doc(db, 'users', user.uid);
  const sessoesRef = collection(db, 'users', user.uid, 'sessoes');
  const pesagensRef = collection(db, 'users', user.uid, 'pesagens');

  unsubs.push(onSnapshot(userRef, snap => {
    if (!snap.exists()) return;
    const d = snap.data();
    criadoEmCache = d.createdAt || criadoEmCache || Date.now();
    if (snap.metadata.hasPendingWrites) return;
    callbacks.aplicaConfig({
      plano: d.plano,
      ajustes: d.ajustes,
      regs: d.regs,
      meus: d.meus,
      corpo: d.perfilCorpo,
    });
    callbacks.aoEstado('sincronizado');
  }, err => {
    const info = handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    callbacks.aoErro(info.error);
  }));

  unsubs.push(onSnapshot(sessoesRef, snap => {
    if (snap.metadata.hasPendingWrites) return;
    callbacks.substituiSessoes(snap.docs.map(d => d.data()));
    callbacks.aoEstado('sincronizado');
  }, err => {
    const info = handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/sessoes`);
    callbacks.aoErro(info.error);
  }));

  unsubs.push(onSnapshot(pesagensRef, snap => {
    if (snap.metadata.hasPendingWrites) return;
    callbacks.substituiPesagens(snap.docs.map(d => d.data()));
    callbacks.aoEstado('sincronizado');
  }, err => {
    const info = handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/pesagens`);
    callbacks.aoErro(info.error);
  }));
}

/** Login com Google via signInWithPopup (com normalização 127.0.0.1 -> localhost e fallback em iframe) */
export async function entrarGoogle() {
  if (!auth || !fb) return { erro: 'Login com Google não está disponível neste ambiente.' };
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
    window.location.replace(u.toString());
    return { redirecionando: true };
  }
  const provedor = new fb.GoogleAuthProvider();
  provedor.setCustomParameters({ prompt: 'select_account' });
  try {
    await fb.signInWithPopup(auth, provedor);
    return { ok: true };
  } catch (e) {
    const codigo = e?.code || '';
    if (['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain'].includes(codigo)) {
      return {
        bloqueadoPopup: true,
        codigo,
        erro: codigo === 'auth/unauthorized-domain'
          ? 'Este endereço ainda está sendo autorizado. Abra o link oficial ou aguarde 1 minuto.'
          : codigo === 'auth/popup-closed-by-user'
            ? 'A janela do Google foi fechada antes de concluir.'
            : 'O navegador bloqueou a janela do Google. Abra o app no navegador para entrar.',
      };
    }
    return { erro: 'Não consegui entrar com o Google agora. Tente de novo.' };
  }
}

export async function sairGoogle() {
  limpaOuvintes();
  if (auth && fb) await fb.signOut(auth);
}

/* ---------- envio incremental para o Firestore ---------- */
export async function salvaConfigNuvem(estado) {
  const u = auth?.currentUser;
  if (!db || !fb || !u) return;
  const path = `users/${u.uid}`;
  try {
    if (!criadoEmCache) {
      const snap = await fb.getDoc(fb.doc(db, 'users', u.uid));
      criadoEmCache = snap.exists() ? (snap.data().createdAt || Date.now()) : Date.now();
    }
    await fb.setDoc(fb.doc(db, 'users', u.uid), montaUserDoc(u, estado, criadoEmCache));
    ouvinteStatus?.aoEstado('sincronizado');
  } catch (e) {
    const info = handleFirestoreError(e, OperationType.WRITE, path);
    ouvinteStatus?.aoErro(info.error);
  }
}

export async function salvaSessaoNuvem(s) {
  const u = auth?.currentUser;
  if (!db || !fb || !u || !s?.id) return;
  const path = `users/${u.uid}/sessoes/${s.id}`;
  try {
    await fb.setDoc(fb.doc(db, 'users', u.uid, 'sessoes', s.id), montaSessaoDoc(u.uid, s));
    ouvinteStatus?.aoEstado('sincronizado');
  } catch (e) {
    const info = handleFirestoreError(e, OperationType.WRITE, path);
    ouvinteStatus?.aoErro(info.error);
  }
}

export async function apagaSessaoNuvem(id) {
  const u = auth?.currentUser;
  if (!db || !fb || !u || !id) return;
  const path = `users/${u.uid}/sessoes/${id}`;
  try {
    await fb.deleteDoc(fb.doc(db, 'users', u.uid, 'sessoes', id));
    ouvinteStatus?.aoEstado('sincronizado');
  } catch (e) {
    const info = handleFirestoreError(e, OperationType.DELETE, path);
    ouvinteStatus?.aoErro(info.error);
  }
}

export async function salvaPesagemNuvem(p) {
  const u = auth?.currentUser;
  if (!db || !fb || !u || !p?.id) return;
  const path = `users/${u.uid}/pesagens/${p.id}`;
  try {
    await fb.setDoc(fb.doc(db, 'users', u.uid, 'pesagens', p.id), montaPesagemDoc(u.uid, p));
    ouvinteStatus?.aoEstado('sincronizado');
  } catch (e) {
    const info = handleFirestoreError(e, OperationType.WRITE, path);
    ouvinteStatus?.aoErro(info.error);
  }
}

export async function apagaPesagemNuvem(id) {
  const u = auth?.currentUser;
  if (!db || !fb || !u || !id) return;
  const path = `users/${u.uid}/pesagens/${id}`;
  try {
    await fb.deleteDoc(fb.doc(db, 'users', u.uid, 'pesagens', id));
    ouvinteStatus?.aoEstado('sincronizado');
  } catch (e) {
    const info = handleFirestoreError(e, OperationType.DELETE, path);
    ouvinteStatus?.aoErro(info.error);
  }
}

export async function substituiTudoNuvem(estado) {
  const u = auth?.currentUser;
  if (!db || !fb || !u) return;
  try {
    await salvaConfigNuvem(estado);
    const [ss, ps] = await Promise.all([
      fb.getDocs(fb.collection(db, 'users', u.uid, 'sessoes')),
      fb.getDocs(fb.collection(db, 'users', u.uid, 'pesagens')),
    ]);
    const ops = [];
    for (const d of ss.docs) ops.push({ del: d.ref });
    for (const d of ps.docs) ops.push({ del: d.ref });
    for (const s of estado.sessoes) ops.push({ ref: fb.doc(db, 'users', u.uid, 'sessoes', s.id), dado: montaSessaoDoc(u.uid, s) });
    for (const p of estado.pesagens) ops.push({ ref: fb.doc(db, 'users', u.uid, 'pesagens', p.id), dado: montaPesagemDoc(u.uid, p) });
    for (let i = 0; i < ops.length; i += 400) {
      const b = fb.writeBatch(db);
      for (const op of ops.slice(i, i + 400)) {
        if (op.del) b.delete(op.del); else b.set(op.ref, op.dado);
      }
      await b.commit();
    }
    ouvinteStatus?.aoEstado('sincronizado');
  } catch (e) {
    const info = handleFirestoreError(e, OperationType.WRITE, `users/${u.uid}`);
    ouvinteStatus?.aoErro(info.error);
  }
}
