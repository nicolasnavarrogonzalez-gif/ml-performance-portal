// ============================================================
// AUTH SERVICE — Username-based + Brute Force mejorado
// ============================================================

const AUTH_KEY    = 'ml_ops_token';
const USER_KEY    = 'ml_ops_user';
const SECRET      = 'ml_ops_xK9!2025_secure';
const SESSION_HRS = 8;

// Política de bloqueo progresiva
const LOCKOUT_POLICY = [
  { after: 3, seconds: 30  },    // 3 intentos → 30 segundos
  { after: 5, seconds: 60  },    // 5 intentos → 1 minuto
  { after: 7, seconds: 300 }    // 7 intentos → 5 minutos
];

const JWT = {
  encode(payload) {
    const h = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const b = btoa(JSON.stringify(payload));
    const s = btoa(SECRET + b).slice(0, 20);
    return `${h}.${b}.${s}`;
  },
  decode(token) {
    try { return JSON.parse(atob(token.split('.')[1])); } catch { return null; }
  },
  verify(token) {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      const p = JSON.parse(atob(parts[1]));
      if (p.exp && Date.now() > p.exp) return false;
      return parts[2] === btoa(SECRET + parts[1]).slice(0, 20);
    } catch { return false; }
  }
};

function sanitize(str) {
  const d = document.createElement('div');
  d.appendChild(document.createTextNode(String(str)));
  return d.innerHTML;
}

// ── Brute Force Store ────────────────────────────────────────
const BF = {
  key(u) { return 'bf2_' + btoa(u); },
  get(u)  { try { return JSON.parse(sessionStorage.getItem(this.key(u))) || { attempts: 0, lockedUntil: 0, lockLevel: 0 }; } catch { return { attempts: 0, lockedUntil: 0, lockLevel: 0 }; } },
  set(u, s) { sessionStorage.setItem(this.key(u), JSON.stringify(s)); },
  reset(u)  { sessionStorage.removeItem(this.key(u)); },

  isLocked(u) {
    const s = this.get(u);
    if (s.lockedUntil && Date.now() < s.lockedUntil) {
      return Math.ceil((s.lockedUntil - Date.now()) / 1000);
    }
    return 0;
  },

  fail(u) {
    const s = this.get(u);
    s.attempts++;
    // Buscar si aplica bloqueo
    let lockSecs = 0;
    for (const p of LOCKOUT_POLICY) {
      if (s.attempts >= p.after) {
        lockSecs = p.seconds;
        s.lockLevel = p.after;
      }
    }
    if (lockSecs > 0) {
      s.lockedUntil = Date.now() + lockSecs * 1000;
    }
    this.set(u, s);
    return lockSecs;
  }
};

// ── Auth Service ─────────────────────────────────────────────
const authService = {

  async login(username, password) {
    username = sanitize(username.trim().toLowerCase());
    password = sanitize(password.trim());

    // Verificar bloqueo
    const lockSecs = BF.isLocked(username);
    if (lockSecs > 0) {
      return { success: false, locked: true, lockSeconds: lockSecs, message: `Cuenta bloqueada por ${lockSecs}s.` };
    }

    // Simular latencia de red (100-400ms random para dificultar timing attacks)
    await new Promise(r => setTimeout(r, 150 + Math.random() * 250));

    const user = window.MOCK_USERS.find(
      u => u.username === username && u.password_hash === password
    );

    if (!user) {
      const lockApplied = BF.fail(username);
      const state = BF.get(username);
      let msg = 'Usuario o contraseña incorrectos.';
      if (lockApplied > 0) {
        const mins = Math.ceil(lockApplied / 60);
        msg = `Demasiados intentos. Cuenta bloqueada ${mins > 1 ? mins + ' minutos' : lockApplied + ' segundos'}.`;
        return { success: false, locked: true, lockSeconds: lockApplied, message: msg };
      }
      // Mensaje genérico sin revelar qué campo está mal
      const restantes = LOCKOUT_POLICY[0].after - state.attempts;
      if (restantes > 0 && restantes <= 2) {
        msg = `Credenciales incorrectas. ${restantes} intento(s) restante(s).`;
      }
      return { success: false, locked: false, message: msg };
    }

    if (!user.activo) {
      return { success: false, locked: false, message: 'Cuenta inactiva. Contacta a tu administrador.' };
    }

    BF.reset(username);

    const payload = {
      sub: user.id, uname: user.username, name: user.nombre,
      role: user.role, equipo: user.equipo,
      iat: Date.now(), exp: Date.now() + SESSION_HRS * 3600 * 1000
    };

    const token    = JWT.encode(payload);
    const safeUser = {
      id: user.id, username: user.username, nombre: user.nombre,
      role: user.role, equipo: user.equipo, fechaIngreso: user.fechaIngreso,
      ldap: user.ldap, warehouse: user.warehouse, defaultProcess: user.defaultProcess
    };

    localStorage.setItem(AUTH_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(safeUser));

    return { success: true, user: safeUser };
  },

  logout() {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(USER_KEY);
    // Determinar ruta relativa
    const isInPages = window.location.pathname.includes('/pages/');
    window.location.href = isInPages ? '../index.html' : 'index.html';
  },

  getCurrentUser() {
    const token = localStorage.getItem(AUTH_KEY);
    const user  = localStorage.getItem(USER_KEY);
    if (!token || !user) return null;
    if (!JWT.verify(token)) {
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
    return JSON.parse(user);
  },

  isAuthenticated() { return !!this.getCurrentUser(); },

  requireAuth(allowedRoles = []) {
    const user = this.getCurrentUser();
    const isInPages = window.location.pathname.includes('/pages/');
    const loginUrl  = isInPages ? '../index.html' : 'index.html';
    if (!user) { window.location.href = loginUrl; return null; }
    if (allowedRoles.length && !allowedRoles.includes(user.role)) {
      window.location.href = user.role === 'admin' ? './admin-dashboard.html' : './employee-dashboard.html';
      return null;
    }
    return user;
  }
};

window.authService = authService;
window.sanitize    = sanitize;
