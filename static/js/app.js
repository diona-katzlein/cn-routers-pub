let tab = 'chat';
let isAuthed = false;
let userRole = 'admin';
let sessionApiKey = '';
let chatHistory = [];
let selectedChatModel = '';
let logPeriod = 'all';

document.querySelectorAll('.nav-link').forEach(el => {
  el.onclick = (e) => {
    e.preventDefault();
    if (!isAuthed) return;
    tab = el.dataset.tab;
    document.querySelectorAll('.nav-link').forEach(x => x.classList.toggle('active', x.dataset.tab === tab));
    render();
  };
});

async function checkAuth() {
  if (window.location.hash.startsWith('#invite=')) {
    const code = window.location.hash.slice(8);
    return renderInviteClaim(code);
  }
  const res = await fetch('/api/auth/me');
  const d = await res.json();
  isAuthed = Boolean(d.authenticated);
  userRole = d.role || 'admin';
  sessionApiKey = d.api_key || '';
  const nav = document.getElementById('main-nav');
  if (nav) nav.style.display = isAuthed ? 'flex' : 'none';
  const lb = document.getElementById('logout-btn');
  if (lb) lb.style.display = isAuthed ? 'inline-block' : 'none';
  document.querySelectorAll('.nav-link').forEach(el => {
    if (userRole === 'key' && el.dataset.tab !== 'chat') el.style.display = 'none';
    else el.style.display = 'inline-block';
  });
  if (!isAuthed) return renderLogin();
  render();
}

function renderLogin() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div style="max-width:400px;margin:60px auto" class="card">
      <div style="font-size:16px;font-weight:600;margin-bottom:12px">Masuk ke CN-Router</div>
      <div style="display:flex;gap:6px;margin-bottom:14px">
        <button onclick="document.getElementById('login-admin-box').style.display='flex';document.getElementById('login-key-box').style.display='none'" style="flex:1">Admin</button>
        <button onclick="document.getElementById('login-admin-box').style.display='none';document.getElementById('login-key-box').style.display='flex'" style="flex:1;background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Login API Key</button>
      </div>
      <div id="login-admin-box" style="display:flex;flex-direction:column;gap:10px">
        <input id="l-user" placeholder="Username" autocomplete="username" />
        <input id="l-pass" type="password" placeholder="Password" autocomplete="current-password" />
        <button onclick="doLogin()">Masuk Admin</button>
      </div>
      <div id="login-key-box" style="display:none;flex-direction:column;gap:10px">
        <input id="l-apikey" placeholder="Masukkan API Key Anda..." />
        <button onclick="doLoginKey()">Masuk ke Web Chat</button>
      </div>
      <div id="l-err" style="color:#ef4444;font-size:11px;display:none;margin-top:8px"></div>
    </div>
  `;
}

async function doLoginKey() {
  const res = await fetch('/api/auth/login-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: document.getElementById('l-apikey').value })
  });
  if (res.ok) {
    tab = 'chat';
    await checkAuth();
  } else {
    const e = document.getElementById('l-err');
    e.textContent = 'API Key tidak valid atau nonaktif.';
    e.style.display = 'block';
  }
}

async function doLogin() {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: document.getElementById('l-user').value, password: document.getElementById('l-pass').value })
  });
  if (res.ok) {
    await checkAuth();
  } else {
    const e = document.getElementById('l-err');
    e.textContent = 'Username atau password salah.';
    e.style.display = 'block';
  }
}

async function doLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  isAuthed = false;
  document.getElementById('logout-btn').style.display = 'none';
  renderLogin();
}

async function render() {
  if (!isAuthed) return renderLogin();
  const app = document.getElementById('app');
  if (tab === 'chat') {
    const mRes = await fetch('/v1/models');
    const models = ((await mRes.json()).data || []).map(x => x.id);
    if (!selectedChatModel && models.length) selectedChatModel = models[0];
    const activeModel = selectedChatModel || models[0] || '-';
    const emptyHero = `
      <div style="margin:auto;text-align:center;max-width:440px;padding:24px 12px">
        <div style="width:52px;height:52px;margin:0 auto 14px;border-radius:14px;background:linear-gradient(135deg,#7c5dfa,#533ca0);box-shadow:0 0 32px rgba(124,93,250,0.45);display:flex;align-items:center;justify-content:center">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
        </div>
        <div style="font-size:15px;font-weight:700;margin-bottom:4px">Mulai uji routing</div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:16px">Model tujuan &middot; <span id="chat-target-lbl">${activeModel}</span></div>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <button type="button" onclick="quickChat('Uji koneksi, balas singkat OK.')" style="background:var(--bg-elevated);color:var(--text-secondary);border:1px solid var(--border);font-weight:500">Uji koneksi</button>
          <button type="button" onclick="quickChat('Tampilkan rute dan identitas model singkat.')" style="background:var(--bg-elevated);color:var(--text-secondary);border:1px solid var(--border);font-weight:500">Tampilkan rute</button>
          <button type="button" onclick="quickChat('Cek batas konteks maksimal yang didukung.')" style="background:var(--bg-elevated);color:var(--text-secondary);border:1px solid var(--border);font-weight:500">Cek batas konteks</button>
        </div>
      </div>`;
    app.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div>
          <div style="font-size:20px;font-weight:700">Web Chat</div>
          <div style="font-size:12px;color:var(--text-muted)">Uji percakapan melalui alias model Anda.</div>
        </div>
        <button onclick="chatHistory=[];render()" style="background:linear-gradient(135deg,#7c5dfa,#533ca0);border:none;padding:8px 14px">+ Chat baru</button>
      </div>
      <div class="card" style="display:flex;flex-direction:column;height:70vh;background:radial-gradient(circle at 50% 42%, rgba(124,93,250,0.09) 0%, var(--bg-card) 68%)">
        <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border)">
          <div style="font-weight:600">Playground</div>
          <select id="chat-model" onchange="selectedChatModel=this.value;const el=document.getElementById('chat-target-lbl');if(el)el.textContent=this.value" style="width:260px;padding:6px 10px">
            ${models.map(m => `<option value="${m}" ${m === selectedChatModel ? 'selected' : ''}>${m}</option>`).join('') || '<option value="">Belum ada alias</option>'}
          </select>
        </div>
        <div id="chat-box" style="flex:1;overflow-y:auto;padding:12px 0;display:flex;flex-direction:column;gap:10px">
          ${chatHistory.length ? chatHistory.map(m => `<div style="padding:10px 12px;border-radius:10px;background:${m.role === 'user' ? 'var(--accent-blue-bg)' : 'var(--bg-elevated)'};border:1px solid var(--border);align-self:${m.role === 'user' ? 'flex-end' : 'flex-start'};max-width:80%;white-space:pre-wrap">${m.content}</div>`).join('') : emptyHero}
        </div>
        <div style="display:flex;gap:8px;align-items:center;padding:6px 8px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border)">
          <input id="chat-input" placeholder="Ketik pesan uji coba..." onkeydown="if(event.key==='Enter')sendChat()" style="border:none;background:transparent;padding:6px" />
          <button onclick="sendChat()" style="white-space:nowrap;background:linear-gradient(135deg,#7c5dfa,#533ca0);border:none;padding:7px 14px">Kirim</button>
        </div>
      </div>
    `;
  } else if (tab === 'providers') {
    const [res, sRes] = await Promise.all([fetch('/api/providers'), fetch('/api/settings')]);
    const list = (await res.json()).providers || [];
    const cfg = await sRes.json();
    app.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div>
          <div style="font-size:20px;font-weight:700">Providers &amp; Pool</div>
          <div style="font-size:12px;color:var(--text-muted)">Kelola koneksi dan urutan fallback berdasarkan prioritas.</div>
        </div>
        <button onclick="document.getElementById('p-form-card').scrollIntoView({behavior:'smooth'});document.getElementById('p-name').focus()" style="background:linear-gradient(135deg,#7c5dfa,#533ca0);border:none;padding:8px 14px">+ Tambah provider</button>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <div>
            <div style="font-weight:600">Konteks &amp; timeout</div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${(cfg.max_context_chars || 3800000).toLocaleString('id-ID')} karakter maksimum &middot; ${cfg.upstream_timeout_sec || 300} detik</div>
          </div>
          <button onclick="const el=document.getElementById('p-cfg-box');el.style.display=el.style.display==='none'?'flex':'none'" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Atur batas</button>
        </div>
        <div id="p-cfg-box" style="display:none;gap:8px;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--border);flex-wrap:wrap">
          <label style="font-size:11px;color:var(--text-muted)">Max Context Chars:</label>
          <input id="cfg-ctx" type="number" value="${cfg.max_context_chars || 3800000}" style="width:130px" />
          <label style="font-size:11px;color:var(--text-muted)">Timeout (dtk):</label>
          <input id="cfg-to" type="number" value="${cfg.upstream_timeout_sec || 300}" style="width:80px" />
          <button onclick="saveRouterCfg()">Simpan</button>
        </div>
      </div>
      <div id="p-form-card" class="card">
        <div style="font-weight:600;margin-bottom:10px">+ Tambah / Edit Provider</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr 80px;gap:8px;margin-bottom:8px">
          <input id="p-name" placeholder="Nama (mis. DeepSeek #1 / SiliconFlow)" />
          <input id="p-url" placeholder="Base URL (https://api.deepseek.com/v1)" />
          <input id="p-key" placeholder="API Key (sk-...)" />
          <input id="p-pri" type="number" value="10" title="Prioritas (kecil = utama)" />
        </div>
        <div style="display:flex;gap:8px">
          <input id="p-models" placeholder="Model (pisahkan koma atau klik Ambil Model)" />
          <button onclick="fetchModelsAuto()" style="white-space:nowrap;background:var(--bg-elevated);color:var(--accent-blue);border:1px solid var(--border)">Ambil Model</button>
          <button id="p-save-btn" onclick="addProv()" style="white-space:nowrap">Simpan Provider</button>
        </div>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <span style="font-weight:600">Pool provider &middot; ${list.length}</span>
          <input id="prov-search" placeholder="Cari provider, URL, atau model..." oninput="filterProvRows(this.value)" style="width:240px;font-size:12px;padding:6px 10px" />
        </div>
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <button onclick="openProvTesterModal()" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border);font-size:12px">Provider tester</button>
          <button onclick="openBulkImportProvModal()" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border);font-size:12px">Impor TXT</button>
          <button onclick="window.open('/api/providers/backup','_blank')" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border);font-size:12px">Backup JSON</button>
        </div>
          <a href="/api/providers/export" download="providers-backup.json" style="padding:5px 10px;border-radius:6px;background:var(--bg-elevated);color:var(--accent-blue);border:1px solid var(--border);text-decoration:none;font-size:11px">Backup JSON</a>
        </div>
        ${list.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)">
            <th style="padding:8px">Prioritas</th><th>Provider / Base URL</th><th>Status</th><th>Model</th><th>API key</th><th style="text-align:right">Tindakan</th>
          </tr></thead>
          <tbody>${list.map(p => {
            const isEn = p.enabled !== false;
            const ms = p.models || [];
            const firstM = ms[0] || '-';
            const extra = ms.length > 1 ? `<button type="button" onclick="toggleProvModels('${p.id}')" style="background:none;border:none;color:var(--text-primary);padding:0;font-size:12px;font-weight:500">&#9654; ${firstM} &middot; ${ms.length} model</button><div id="pm-full-${p.id}" style="display:none;margin-top:6px;font-size:11px;color:var(--text-secondary);max-height:140px;overflow-y:auto;line-height:1.5">${ms.join(', ')}</div>` : `<span style="color:var(--text-secondary)">${firstM}</span>`;
            const searchBlob = `${p.name} ${p.base_url} ${ms.join(' ')}`.toLowerCase();
            const isInf = (p.base_url || '').toLowerCase().includes('inferway.ai');
            const resetBadge = isInf ? ' <span class="badge inferway-reset-cd" style="background:rgba(56,189,248,0.12);color:#38bdf8;font-family:monospace">Reset: --:--:--</span>' : '';
            return `<tr class="prov-row" data-search="${searchBlob.replace(/"/g, '&quot;')}" style="border-bottom:1px solid var(--border);${isEn ? '' : 'opacity:0.55'}">
            <td style="padding:8px"><input type="number" value="${p.priority}" onchange="setProvPriority('${p.id}', this.value)" style="width:62px;padding:4px 6px;font-size:12px;text-align:center" title="Ubah prioritas langsung" /></td>
            <td style="padding:8px"><div style="font-weight:600">${p.name}${resetBadge}</div><div style="font-size:11px;color:var(--text-muted)">${p.base_url}</div></td>
            <td style="padding:8px">${isEn ? '<span class="badge" style="background:rgba(16,185,129,0.15);color:#10b981">Aktif</span>' : '<span class="badge" style="background:rgba(239,68,68,0.15);color:#ef4444">DISABLED</span>' + (p.disable_reason ? '<div style="font-size:10px;color:#f59e0b;margin-top:2px">' + p.disable_reason + '</div>' : '')}</td>
            <td style="padding:8px;max-width:300px">${extra}</td>
            <td style="padding:8px;font-family:monospace;color:var(--text-secondary)">${p.api_key_masked}</td>
            <td style="padding:8px;text-align:right;white-space:nowrap">
              <button onclick="${isEn ? `openDisableProvModal('${p.id}', '${p.name.replace(/'/g, "\\'")}')` : `toggleProv('${p.id}', true, '')`}" style="background:var(--bg-elevated);color:${isEn ? 'var(--text-primary)' : '#10b981'};border:1px solid var(--border)">${isEn ? 'Jeda' : 'Aktifkan'}</button>
              <button onclick="fetchRowModels('${p.id}')" style="background:var(--bg-elevated);color:#34d399;border:1px solid var(--border)">Fetch</button>
              <button onclick='editProv(${JSON.stringify(p)})' style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Edit</button>
              <button onclick="confirmDelProv('${p.id}', '${p.name.replace(/'/g, "\\'")}')" style="background:rgba(239,68,68,0.2);color:#ef4444;border:1px solid rgba(239,68,68,0.35)">Hapus</button>
            </td>
          </tr>`;
          }).join('')}</tbody>
        </table>` : `<p style="color:var(--text-muted)">Belum ada provider.</p>`}
      </div>
    `;
  } else if (tab === 'aliases') {
    const [alRes, pRes] = await Promise.all([fetch('/api/aliases'), fetch('/api/providers')]);
    const alJson = await alRes.json();
    const aliases = alJson.aliases || {};
    const bansosList = alJson.bansos || [];
    const provs = (await pRes.json()).providers || [];
    const allModels = [...new Set(provs.flatMap(p => p.models || []))];
    const modelCounts = {};
    provs.forEach(p => (p.models || []).forEach(m => { modelCounts[m] = (modelCounts[m] || 0) + 1; }));
    const sharedModels = Object.entries(modelCounts)
      .filter(([m, c]) => c >= 2 || /abliterated|obliterated|uncensor|jailbreak|flashx/i.test(m))
      .map(([m, c]) => ({ m, c }));
    const mappedTargets = new Set(Object.values(aliases).flatMap(v => Array.isArray(v) ? v : [v]));
    app.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <div>
          <div style="font-size:20px;font-weight:700">Aliases</div>
          <div style="font-size:12px;color:var(--text-muted)">Atur nama model yang tersedia di /v1/models.</div>
        </div>
        <button onclick="document.getElementById('al-form-card').scrollIntoView({behavior:'smooth'});document.getElementById('al-name').focus()" style="background:linear-gradient(135deg,#7c5dfa,#533ca0);border:none;padding:8px 14px">+ Buat alias</button>
      </div>
      ${sharedModels.length ? `<div class="card">
        <div style="font-weight:600;margin-bottom:4px">Smart Suggest</div>
        <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">Model yang tersedia di dua provider aktif atau lebih. Pilih untuk membuat atau mengedit alias.</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${sharedModels.map(x => {
            const hasAl = mappedTargets.has(x.m);
            const st = hasAl
              ? 'background:rgba(139,92,246,0.16);color:#c4b5fd;border:1px solid rgba(139,92,246,0.38)'
              : 'background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)';
            return `<button type="button" onclick="applySmartSuggest('${x.m}')" style="${st};font-size:11px;padding:6px 10px">${hasAl ? '✓ ' : '+ '}${x.m} <span style="color:var(--text-muted);margin-left:4px">${x.c} provider</span></button>`;
          }).join('')}
        </div>
      </div>` : ''}
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div style="font-weight:600">Daftar alias &middot; ${Object.keys(aliases).length}</div>
          <input id="al-search" placeholder="Cari alias atau model..." oninput="filterAliasRows(this.value)" style="width:220px;font-size:12px;padding:6px 10px" />
        </div>
        ${Object.keys(aliases).length ? `<table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)"><th style="padding:8px">Alias publik</th><th>Model tujuan</th><th>Provider aktif</th><th style="text-align:right">Tindakan</th></tr></thead>
          <tbody>${Object.entries(aliases).map(([k, v]) => {
            const tList = Array.isArray(v) ? v : [v];
            const activeCnt = provs.filter(p => p.enabled !== false && tList.some(t => (p.models || []).includes(t))).length;
            const sBlob = `${k} ${tList.join(' ')}`.toLowerCase();
            return `<tr class="al-row" data-search="${sBlob.replace(/"/g, '&quot;')}" style="border-bottom:1px solid var(--border)">
              <td style="padding:8px"><span class="badge" style="background:rgba(139,92,246,0.16);color:#c4b5fd;font-family:monospace">${k}</span>${bansosList.includes(k) ? ' <span class="badge" style="background:rgba(16,185,129,0.15);color:#10b981">BANSOS</span>' : ''}</td>
              <td style="padding:8px;font-family:monospace;color:var(--text-secondary)">${tList.join(', ')}</td>
              <td style="padding:8px">${activeCnt}</td>
              <td style="padding:8px;text-align:right;white-space:nowrap">
                <button onclick="selectedChatModel='${k}';location.hash='#chat'" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Uji</button>
                <button onclick='editAlias(${JSON.stringify(k)}, ${JSON.stringify(tList)}, ${bansosList.includes(k)})' style="background:var(--accent-blue-bg);color:var(--accent-blue)">Edit</button>
                <button onclick="delAlias('${k}')" style="background:rgba(239,68,68,0.2);color:#ef4444">Hapus</button>
              </td>
            </tr>`;
          }).join('')}</tbody>
        </table>` : `<p style="color:var(--text-muted)">Belum ada alias.</p>`}
      </div>
      <div id="al-form-card" class="card">
        <div style="font-weight:600;margin-bottom:8px">+ Buat / Update Alias (1 Nama Keluar &rarr; Banyak Model Target)</div>
        <div style="display:flex;gap:8px;margin-bottom:10px;align-items:center;flex-wrap:wrap">
          <input id="al-name" placeholder="Nama Alias Keluar (mis. cn-deepseek-fast)" style="flex:1;min-width:220px" />
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;white-space:nowrap;padding:6px 10px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border)">
            <input type="checkbox" id="al-bansos" style="width:auto;accent-color:#10b981" /> Pool Bansos
          </label>
          <button id="al-save-btn" onclick="saveAlias()" style="white-space:nowrap">Simpan Alias</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">
          ${(() => {
            const fam = [
              { key: 'DeepSeek', color: '#60a5fa', match: m => /deepseek/i.test(m) },
              { key: 'Qwen', color: '#a78bfa', match: m => /qwen/i.test(m) },
              { key: 'Kimi', color: '#34d399', match: m => /kimi/i.test(m) },
              { key: 'GLM', color: '#22d3ee', match: m => /glm/i.test(m) },
              { key: 'Mimo / MiniMax', color: '#f59e0b', match: m => /mimo|minimax/i.test(m) },
              { key: 'GPT / Router / Lainnya', color: '#94a3b8', match: () => true }
            ];
            const buckets = Object.fromEntries(fam.map(f => [f.key, []]));
            allModels.forEach(m => { const f = fam.find(x => x.match(m)); buckets[f.key].push(m); });
            return fam.filter(f => buckets[f.key].length).map(f => `
              <div style="padding:10px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border)">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;font-weight:600;font-size:11px;color:${f.color}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>
                  <span>${f.key}</span>
                  <span style="margin-left:auto;color:var(--text-muted)">${buckets[f.key].length}</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  ${buckets[f.key].sort().map(m => `<label style="display:flex;align-items:center;gap:5px;padding:3px 7px;border-radius:5px;background:var(--bg-card);border:1px solid var(--border);cursor:pointer;font-size:11px"><input type="checkbox" class="al-target-cb" value="${m}" style="width:auto" /><span>${m}</span></label>`).join('')}
                </div>
              </div>
            `).join('');
          })() || '<span style="color:var(--text-muted)">Tambahkan provider terlebih dahulu.</span>'}
        </div>
      </div>
    `;
  } else if (tab === 'keys') {
    const [res, pRes] = await Promise.all([fetch('/api/keys'), fetch('/api/providers')]);
    const kd = await res.json();
    const provList = (await pRes.json()).providers || [];
    window._cnProvList = provList;
    const keys = kd.keys || [];
    const invites = kd.invites || [];
    app.innerHTML = `
      <div class="card">
        <div style="font-weight:600;margin-bottom:8px">+ Buat API Key Baru</div>
        <div style="display:grid;grid-template-columns:1fr 120px 90px 90px 110px 90px 100px;gap:8px;align-items:center">
          <input id="k-name" placeholder="Nama API Key" />
          <input id="k-prefix" placeholder="Prefix" value="cn-sk-" />
          <input id="k-maxip" type="number" value="0" min="0" title="Max IP (0=unlimited)" placeholder="Max IP" />
          <input id="k-rpm" type="number" value="0" min="0" title="RPM (0=unlimited)" placeholder="RPM" />
          <select id="k-ltype" style="padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-elevated);color:var(--text-primary)">
            <option value="unlimited">Unlimited</option><option value="request">Request</option><option value="token">Token</option><option value="credit">Credit</option>
          </select>
          <input id="k-lval" type="number" value="0" min="0" placeholder="Limit" />
          <select id="k-rwin" style="padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-elevated);color:var(--text-primary)">
            <option value="hour">Per Jam</option><option value="day" selected>Per Hari</option><option value="month">Per Bulan</option>
          </select>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="k-uncen" onchange="document.getElementById('k-uncen-provs').style.display=this.checked?'flex':'none'" style="width:auto" /> Izinkan Abliterated / Uncensored</label>
          <button id="k-submit-btn" onclick="createKey()">+ Buat API Key</button>
        </div>
        <div id="k-uncen-provs" style="display:none;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
          <span style="font-size:11px;color:var(--text-muted);align-self:center">Provider Uncensored:</span>
          <label style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;background:var(--bg-elevated);border:1px solid var(--border);font-size:11px"><input type="checkbox" id="k-up-all" checked onchange="renderUncenModels()" style="width:auto" /><span>Round-Robin Semua</span></label>
          ${provList.map(p => `<label style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;background:var(--bg-elevated);border:1px solid var(--border);font-size:11px"><input type="checkbox" class="k-up-cb" value="${p.id}" onchange="document.getElementById('k-up-all').checked=false;renderUncenModels()" style="width:auto" /><span>${p.name}</span></label>`).join('')}
          <div id="k-uncen-models-wrap" style="width:100%;display:flex;flex-wrap:wrap;gap:6px;margin-top:4px"></div>
        </div>
      </div>
      <div class="card">
        <div style="font-weight:600;margin-bottom:8px">Invite Link Generator (Setting Sebelum Generate &amp; Auto-Expired)</div>
        <div style="display:grid;grid-template-columns:80px 110px 80px 80px 110px 80px 100px;gap:8px;align-items:center;margin-bottom:8px">
          <input id="inv-max" type="number" value="5" min="1" title="Max User" placeholder="Max" />
          <input id="inv-prefix" value="cn-sk-" placeholder="Prefix" />
          <input id="inv-maxip" type="number" value="1" min="0" title="Max IP" placeholder="Max IP" />
          <input id="inv-rpm" type="number" value="20" min="0" title="RPM" placeholder="RPM" />
          <select id="inv-ltype" style="padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-elevated);color:var(--text-primary)">
            <option value="unlimited">Unlimited</option><option value="request">Request</option><option value="token">Token</option><option value="credit">Credit</option>
          </select>
          <input id="inv-lval" type="number" value="0" min="0" placeholder="Limit" />
          <select id="inv-rwin" style="padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-elevated);color:var(--text-primary)">
            <option value="hour">Per Jam</option><option value="day" selected>Per Hari</option><option value="month">Per Bulan</option>
          </select>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="inv-uncen" onchange="document.getElementById('inv-uncen-provs').style.display=this.checked?'flex':'none'" style="width:auto" /> Izinkan Uncensored</label>
          <button onclick="createInvite()">+ Buat Invite Link</button>
        </div>
        <div id="inv-uncen-provs" style="display:none;flex-wrap:wrap;gap:6px;margin-bottom:10px;padding-top:6px;border-top:1px solid var(--border)">
          <span style="font-size:11px;color:var(--text-muted);align-self:center">Provider Uncensored:</span>
          <label style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;background:var(--bg-elevated);border:1px solid var(--border);font-size:11px"><input type="checkbox" id="inv-up-all" checked style="width:auto" /><span>Round-Robin Semua</span></label>
          ${provList.map(p => `<label style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;background:var(--bg-elevated);border:1px solid var(--border);font-size:11px"><input type="checkbox" class="inv-up-cb" value="${p.id}" onchange="document.getElementById('inv-up-all').checked=false" style="width:auto" /><span>${p.name}</span></label>`).join('')}
        </div>
        ${invites.length ? invites.map(i => {
          const url = `${window.location.origin}/#invite=${i.code}`;
          const exp = i.used_count >= i.max_uses;
          return `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:12px">
            <span style="font-family:monospace;color:${exp ? '#ef4444' : 'var(--accent-blue)'}">${url}</span>
            <div style="display:flex;align-items:center;gap:8px">
              <span>${i.used_count}/${i.max_uses} ${exp ? '(EXPIRED)' : ''}</span>
              <button onclick="delInvite('${i.code}')" style="background:rgba(239,68,68,0.2);color:#ef4444;padding:4px 8px">Revoke</button>
            </div>
          </div>`;
        }).join('') : '<span style="color:var(--text-muted);font-size:12px">Belum ada invite link.</span>'}
      </div>
      <div class="card" style="display:flex;gap:10px;align-items:center">
        <input id="new-admin-pw" type="password" placeholder="Password Admin Baru (min 4 karakter)" style="flex:1" />
        <button onclick="changeAdminPw()" style="white-space:nowrap;background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Ganti Password Admin</button>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <span style="font-weight:600">Manajemen API Keys (${keys.length})</span>
          <button onclick="applyBansosKeys()" style="background:rgba(16,185,129,0.15);color:#10b981;border:1px solid rgba(16,185,129,0.35);font-size:12px">Apply Pool Bansos ke Semua API Key</button>
        </div>
        ${keys.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)">
            <th style="padding:8px">Nama</th><th>API Key</th><th>Limit (IP / RPM / Kuota)</th><th>Uncen</th><th>Status</th><th style="text-align:right">Aksi</th>
          </tr></thead>
          <tbody>${keys.map(k => `<tr style="border-bottom:1px solid var(--border)">
            <td style="padding:8px;font-weight:600">${k.nama}</td>
            <td style="padding:8px;font-family:monospace;color:var(--accent-blue)">${k.api_key}</td>
            <td style="padding:8px;font-size:11px">${k.max_ips || '∞'} IP · ${k.rpm_limit || '∞'} RPM · ${(!k.limit_type || k.limit_type === 'unlimited') ? 'Unlimited' : (k.limit_value || 0) + ' ' + k.limit_type + '/' + (k.reset_window || 'day')}</td>
            <td style="padding:8px"><input type="checkbox" ${k.allow_uncensored ? 'checked' : ''} onchange="toggleUncen('${k.api_key}', this.checked)" style="width:auto" /></td>
            <td style="padding:8px">${k.enabled ? 'ENABLED' : 'DISABLED'}</td>
            <td style="padding:8px;text-align:right;white-space:nowrap">
              <button onclick='openEditKey(${JSON.stringify(k)})' style="background:var(--accent-blue-bg);color:var(--accent-blue)">Edit</button>
              <button onclick="toggleKey('${k.api_key}', ${!k.enabled})" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">${k.enabled ? 'Disable' : 'Enable'}</button>
              <button onclick="delKey('${k.api_key}')" style="background:rgba(239,68,68,0.2);color:#ef4444">Hapus</button>
            </td>
          </tr>`).join('')}</tbody>
        </table>` : `<p style="color:var(--text-muted)">Belum ada API Key.</p>`}
      </div>
    `;
  } else {
    const [res, dailyRes, modelRes] = await Promise.all([
      fetch(`/api/stats?period=${logPeriod}`).catch(() => null),
      fetch('/api/stats/daily?days=30').catch(() => null),
      fetch(`/api/stats/models?period=${window._modelPeriod || 'day'}`).catch(() => null)
    ]);
    const d = ((res && res.ok) ? await res.json().catch(() => null) : null) || {};
    const dailyRows = (dailyRes && dailyRes.ok) ? (((await dailyRes.json().catch(() => null)) || {}).rows || []) : [];
    const modelRows = (modelRes && modelRes.ok) ? (((await modelRes.json().catch(() => null)) || {}).rows || []) : [];
    const logs = d.recent_logs || [];
    const topU = d.top_users || [];
    const fmtK = (n) => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : (n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n));
    const TIERS = [
      { id: 'uncensored', label: 'Uncensored', color: '#a855f7', bg: 'rgba(168,85,247,0.12)', border: 'rgba(168,85,247,0.4)', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>' },
      { id: 'deepseek', label: 'DeepSeek', color: '#3b82f6', bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.4)', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>' },
      { id: 'qwen', label: 'Qwen / Kimi', color: '#10b981', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.4)', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' },
      { id: 'router', label: 'Router', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.4)', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>' },
      { id: 'other', label: 'Lainnya', color: '#64748b', bg: 'rgba(100,116,139,0.12)', border: 'rgba(100,116,139,0.4)', svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 9h6v6H9z"/></svg>' }
    ];
    const getTier = (m, p) => {
      const s = ((m || '') + ' ' + (p || '')).toLowerCase();
      if (/abliterated|obliterated|uncensor|jailbreak|flashx|-mod\b/.test(s)) return TIERS[0];
      if (/deepseek/.test(s)) return TIERS[1];
      if (/qwen|kimi|moonshot/.test(s)) return TIERS[2];
      if (/router|cn-|auto/.test(s)) return TIERS[3];
      return TIERS[4];
    };
    const tierCounts = { uncensored: 0, deepseek: 0, qwen: 0, router: 0, other: 0 };
    logs.forEach(l => { tierCounts[getTier(l.model, l.provider_name).id]++; });
    const feedTotal = logs.length || 1;
    let degAcc = 0;
    const donutStops = TIERS.map(t => {
      const pct = (tierCounts[t.id] / feedTotal) * 360;
      const start = degAcc;
      degAcc += pct;
      return `${t.color} ${start.toFixed(1)}deg ${degAcc.toFixed(1)}deg`;
    }).join(', ');
    app.innerHTML = `
      <style>
        @keyframes cnLogoSpin{from{transform:translate(-50%,-50%) rotate(0deg)}to{transform:translate(-50%,-50%) rotate(360deg)}}
        select{color-scheme:dark;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 10px;outline:none;cursor:pointer}
        select:hover,select:focus{border-color:#60a5fa}
        select option{background:#0f172a;color:#e2e8f0}
        ::-webkit-scrollbar{width:6px;height:6px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#334155;border-radius:9999px}
        ::-webkit-scrollbar-thumb:hover{background:#475569}
        *{scrollbar-width:thin;scrollbar-color:#334155 transparent}
      </style>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-size:20px;font-weight:700">Live Logs</div>
          <div style="font-size:12px;color:var(--text-muted)">Pantau trafik, penggunaan token, dan biaya gateway CN-Router.</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <select onchange="logPeriod=this.value;render()" style="width:auto;padding:6px 10px;font-size:12px">
            <option value="all" ${logPeriod === 'all' ? 'selected' : ''}>Semua Waktu</option>
            <option value="day" ${logPeriod === 'day' ? 'selected' : ''}>Harian (24j)</option>
            <option value="week" ${logPeriod === 'week' ? 'selected' : ''}>Mingguan (7h)</option>
            <option value="month" ${logPeriod === 'month' ? 'selected' : ''}>Bulanan (30h)</option>
            <option value="year" ${logPeriod === 'year' ? 'selected' : ''}>Tahunan (1th)</option>
          </select>
          <button onclick="location.hash='#chat'" style="background:linear-gradient(135deg,#7c5dfa,#533ca0);border:none;padding:7px 14px">Web Chat</button>
        </div>
      </div>
      <div class="card" style="padding:14px">
        <cn-router-flow id="traffic"></cn-router-flow>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px">
          <div style="padding:12px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border)"><div style="font-size:11px;color:var(--text-muted)">Permintaan</div><div style="font-size:20px;font-weight:700;margin:4px 0">${d.req_60s || 0}</div><div style="font-size:10px;color:var(--text-muted)">60 detik terakhir</div></div>
          <div style="padding:12px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border)"><div style="font-size:11px;color:var(--text-muted)">Token</div><div style="font-size:20px;font-weight:700;margin:4px 0">${fmtK(d.tok_60s || 0)}</div><div style="font-size:10px;color:var(--text-muted)">60 detik terakhir</div></div>
          <div style="padding:12px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border)"><div style="font-size:11px;color:var(--text-muted)">Pengguna aktif</div><div style="font-size:20px;font-weight:700;margin:4px 0">${d.users_5m || 0}</div><div style="font-size:10px;color:var(--text-muted)">5 menit terakhir</div></div>
          <div style="padding:12px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border)"><div style="font-size:11px;color:var(--text-muted)">Model aktif</div><div style="font-size:20px;font-weight:700;margin:4px 0">${d.models_5m || 0}</div><div style="font-size:10px;color:var(--text-muted)">5 menit terakhir</div></div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:12px">
        <div class="card" style="margin-bottom:0">
          <div style="font-weight:600;margin-bottom:2px">Live feed</div>
          <div style="font-size:11px;color:var(--text-muted);margin-bottom:10px">Request terbaru</div>
          <div style="display:flex;flex-direction:column;gap:8px;max-height:310px;overflow-y:auto;padding-right:4px">
            ${logs.length ? logs.slice(0, 20).map(l => {
              const t = getTier(l.model, l.provider_name);
              const tot = (l.input_tokens || 0) + (l.output_tokens || 0);
              const timeStr = String(l.ts || '').split(' ').pop() || l.ts;
              return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:8px;background:var(--bg-elevated);border:1px solid ${t.border}">
                <div style="display:flex;align-items:center;gap:10px;min-width:0">
                  <div style="width:28px;height:28px;border-radius:6px;background:${t.bg};color:${t.color};display:flex;align-items:center;justify-content:center;flex-shrink:0">${t.svg}</div>
                  <div style="min-width:0">
                    <div style="font-family:monospace;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${l.model}</div>
                    <div style="font-size:11px;color:var(--text-muted)">${t.label} &middot; ${l.provider_name || '-'}</div>
                  </div>
                </div>
                <div style="text-align:right;flex-shrink:0;margin-left:8px">
                  <div style="font-size:11px;font-weight:600;color:${t.color};font-family:monospace">${fmtK(tot)} token</div>
                  <div style="font-size:10px;color:var(--text-muted);font-family:monospace">${timeStr}</div>
                </div>
              </div>`;
            }).join('') : `<p style="color:var(--text-muted)">Belum ada log.</p>`}
          </div>
        </div>
        <div class="card" style="margin-bottom:0">
          <div style="font-weight:600;margin-bottom:2px">Distribusi tier</div>
          <div style="font-size:11px;color:var(--text-muted);margin-bottom:14px">Dari ${logs.length} request terakhir di live feed</div>
          <div style="display:flex;justify-content:center;margin:10px 0 16px">
            <div style="position:relative;width:116px;height:116px;border-radius:50%;background:conic-gradient(${logs.length ? donutStops : '#1e293b 0deg 360deg'});display:flex;align-items:center;justify-content:center">
              <div style="width:82px;height:82px;border-radius:50%;background:var(--bg-card);display:flex;flex-direction:column;align-items:center;justify-content:center">
                <span style="font-size:18px;font-weight:700">${logs.length}</span>
                <span style="font-size:10px;color:var(--text-muted)">request</span>
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${TIERS.map(t => {
              const cnt = tierCounts[t.id];
              const pct = logs.length ? Math.round((cnt / logs.length) * 100) : 0;
              return `<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px">
                <span style="display:flex;align-items:center;gap:8px"><span style="color:${t.color};display:flex">${t.svg}</span>${t.label}</span>
                <span style="font-family:monospace"><b style="margin-right:8px">${cnt}</b><span style="color:var(--text-muted)">${pct}%</span></span>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1.5fr 1fr;gap:12px;margin-top:12px">
        <div class="card" style="margin-bottom:0">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
            <div style="font-weight:600">Penggunaan</div>
            <div style="display:flex;gap:6px;align-items:center">
              <button type="button" onclick="window._uMode='req';render()" style="padding:4px 8px;font-size:11px;background:${(window._uMode || 'req') === 'req' ? '#533ca0' : 'var(--bg-elevated)'};border:1px solid var(--border)">Permintaan</button>
              <button type="button" onclick="window._uMode='tok';render()" style="padding:4px 8px;font-size:11px;background:${window._uMode === 'tok' ? '#533ca0' : 'var(--bg-elevated)'};border:1px solid var(--border)">Token</button>
              <select onchange="logPeriod=this.value;render()" style="width:auto;padding:4px 8px;font-size:11px">
                <option value="day" ${logPeriod === 'day' ? 'selected' : ''}>24 jam</option>
                <option value="week" ${logPeriod === 'week' ? 'selected' : ''}>7 hari</option>
                <option value="month" ${logPeriod === 'month' ? 'selected' : ''}>1 bulan</option>
                <option value="all" ${logPeriod === 'all' ? 'selected' : ''}>Setiap saat</option>
              </select>
            </div>
          </div>
          <div style="font-size:22px;font-weight:700;margin-bottom:8px">${(window._uMode === 'tok' ? (d.total_tokens || 0) : (d.total_requests || 0)).toLocaleString('id-ID')}</div>
          ${(() => {
            const pts = logs.slice(0, 20).reverse();
            const vals = pts.length ? pts.map(l => window._uMode === 'tok' ? ((l.input_tokens || 0) + (l.output_tokens || 0)) : 1) : [0, 0];
            const maxV = Math.max(1, ...vals);
            const W = 500, H = 110;
            const coords = vals.map((v, i) => [vals.length > 1 ? (i / (vals.length - 1)) * W : W / 2, H - 10 - (v / maxV) * (H - 22)]);
            const lineD = coords.map((c, i) => (i === 0 ? 'M' : 'L') + c[0].toFixed(1) + ',' + c[1].toFixed(1)).join(' ');
            const areaD = lineD + ` L${W},${H} L0,${H} Z`;
            return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:110px;display:block">
              <defs><linearGradient id="cnUg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.45"/><stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.02"/></linearGradient></defs>
              <path d="${areaD}" fill="url(#cnUg)"/>
              <path d="${lineD}" fill="none" stroke="#a78bfa" stroke-width="2.2"/>
            </svg>`;
          })()}
        </div>
        <div class="card" style="margin-bottom:0">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div style="font-weight:600">Estimasi biaya</div>
            <select onchange="logPeriod=this.value;render()" style="width:auto;padding:4px 8px;font-size:11px">
              <option value="day" ${logPeriod === 'day' ? 'selected' : ''}>24 jam</option>
              <option value="week" ${logPeriod === 'week' ? 'selected' : ''}>7 hari</option>
              <option value="month" ${logPeriod === 'month' ? 'selected' : ''}>1 bulan</option>
              <option value="all" ${logPeriod === 'all' ? 'selected' : ''}>Setiap saat</option>
            </select>
          </div>
          <div style="font-size:24px;font-weight:700;color:#fcd34d">Rp ${(d.cost_idr || 0).toLocaleString('id-ID')}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-bottom:12px">US$ ${(d.cost_usd || 0).toFixed(4)} &middot; Kurs Rp ${(d.usd_idr_rate || 16200).toLocaleString('id-ID')}/USD</div>
          ${(() => {
            const totT = Math.max(1, d.total_tokens || 0);
            const inPct = Math.round(((d.input_tokens || 0) / totT) * 100);
            return `<div style="height:8px;border-radius:999px;background:#38bdf8;overflow:hidden;margin-bottom:12px"><div style="width:${inPct}%;height:100%;background:#a78bfa"></div></div>`;
          })()}
          <div style="display:flex;justify-content:space-between;font-size:12px;padding:6px 0;border-bottom:1px solid var(--border)"><span style="color:var(--text-secondary)">Token masuk</span><b style="font-family:monospace">${(d.input_tokens || 0).toLocaleString('id-ID')}</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px;padding:6px 0;border-bottom:1px solid var(--border)"><span style="color:var(--text-secondary)">Token keluar</span><b style="font-family:monospace">${(d.output_tokens || 0).toLocaleString('id-ID')}</b></div>
          <div style="display:flex;justify-content:space-between;font-size:12px;padding:6px 0"><span style="color:var(--text-secondary)">Total token</span><b style="font-family:monospace">${(d.total_tokens || 0).toLocaleString('id-ID')}</b></div>
        </div>
      </div>
      <div class="card">
        <div style="font-weight:600;margin-bottom:10px">Top Usage by Key User</div>
        ${topU.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)"><th style="padding:6px">Key User</th><th>Req</th><th>In / Out</th><th>Total Token</th><th style="text-align:right">Est. Cost</th></tr></thead>
          <tbody>${topU.map(u => {
            const usd = ((u.total_tokens || 0) / 1000000) * 0.50;
            const idr = Math.round(usd * (d.usd_idr_rate || 16200));
            const rawKn = String(u.key_name || '-');
            const maskedKn = rawKn.length > 2 ? rawKn.slice(0, 2) + '*'.repeat(Math.min(10, rawKn.length - 2)) : rawKn;
            return `<tr style="border-bottom:1px solid var(--border)"><td style="padding:6px;font-weight:600">${maskedKn}</td><td>${u.requests}</td><td>${u.input_tokens} / ${u.output_tokens}</td><td style="color:#10b981;font-weight:600">${(u.total_tokens || 0).toLocaleString()}</td><td style="text-align:right;color:#fcd34d">$${usd.toFixed(4)} / Rp ${idr.toLocaleString('id-ID')}</td></tr>`;
          }).join('')}</tbody>
        </table>` : `<p style="color:var(--text-muted)">Belum ada data pemakaian.</p>`}
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div style="font-weight:600">Pemakaian Berdasarkan Model</div>
          <select onchange="window._modelPeriod=this.value;render()" style="width:auto;padding:4px 8px;font-size:11px">
            <option value="day" ${(window._modelPeriod || 'day') === 'day' ? 'selected' : ''}>1 Hari</option>
            <option value="week" ${window._modelPeriod === 'week' ? 'selected' : ''}>7 Hari</option>
            <option value="month" ${window._modelPeriod === 'month' ? 'selected' : ''}>30 Hari</option>
            <option value="3m" ${window._modelPeriod === '3m' ? 'selected' : ''}>3 Bulan</option>
            <option value="7m" ${window._modelPeriod === '7m' ? 'selected' : ''}>7 Bulan</option>
            <option value="year" ${window._modelPeriod === 'year' ? 'selected' : ''}>1 Tahun</option>
            <option value="all" ${window._modelPeriod === 'all' ? 'selected' : ''}>Semua Waktu</option>
          </select>
        </div>
        ${modelRows.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)"><th style="padding:6px">Model</th><th>Permintaan (OK / Err)</th><th>Token Masuk</th><th>Token Keluar</th><th>Total Token</th><th style="text-align:right">Est. Biaya</th></tr></thead>
          <tbody>${modelRows.map(r => `<tr style="border-bottom:1px solid var(--border)">
            <td style="padding:6px;font-family:monospace;font-weight:600;color:var(--accent-blue)">${r.model}</td>
            <td>${r.requests} (<span style="color:#10b981">${r.ok_count}</span> / <span style="color:#ef4444">${r.err_count}</span>)</td>
            <td style="font-family:monospace">${r.input_tokens.toLocaleString('id-ID')}</td>
            <td style="font-family:monospace">${r.output_tokens.toLocaleString('id-ID')}</td>
            <td style="font-family:monospace;color:#10b981;font-weight:600">${r.total_tokens.toLocaleString('id-ID')}</td>
            <td style="text-align:right;color:#fcd34d;font-family:monospace">$${r.cost_usd.toFixed(4)} / Rp ${r.cost_idr.toLocaleString('id-ID')}</td>
          </tr>`).join('')}</tbody>
        </table>` : `<p style="color:var(--text-muted)">Belum ada data pemakaian model.</p>`}
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div style="font-weight:600">Laporan Penggunaan Harian (30 Hari Terakhir)</div>
          ${dailyRows.length ? `<button type="button" onclick="exportDailyCsv()" style="padding:4px 10px;font-size:11px;background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Download CSV</button>` : ''}
        </div>
        ${dailyRows.length ? `<table id="daily-report-tbl" style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)"><th style="padding:6px">Tanggal</th><th>Permintaan (OK / Err)</th><th>Token Masuk</th><th>Token Keluar</th><th>Total Token</th><th style="text-align:right">Est. Biaya</th></tr></thead>
          <tbody>${dailyRows.map(r => `<tr style="border-bottom:1px solid var(--border)">
            <td style="padding:6px;font-family:monospace;font-weight:600">${r.date}</td>
            <td>${r.requests} (<span style="color:#10b981">${r.ok_count}</span> / <span style="color:#ef4444">${r.err_count}</span>)</td>
            <td style="font-family:monospace">${r.input_tokens.toLocaleString('id-ID')}</td>
            <td style="font-family:monospace">${r.output_tokens.toLocaleString('id-ID')}</td>
            <td style="font-family:monospace;color:#10b981;font-weight:600">${r.total_tokens.toLocaleString('id-ID')}</td>
            <td style="text-align:right;color:#fcd34d;font-family:monospace">$${r.cost_usd.toFixed(4)} / Rp ${r.cost_idr.toLocaleString('id-ID')}</td>
          </tr>`).join('')}</tbody>
        </table>` : `<p style="color:var(--text-muted)">Belum ada data harian.</p>`}
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px">
          <div style="font-weight:600">Log permintaan terbaru (Total: ${d.total_requests || 0})</div>
          <div style="display:flex;gap:6px">
            <button type="button" onclick="window._logSt='all';render()" style="padding:4px 10px;font-size:11px;background:${(window._logSt || 'all') === 'all' ? '#533ca0' : 'var(--bg-elevated)'};border:1px solid var(--border)">Semua</button>
            <button type="button" onclick="window._logSt='ok';render()" style="padding:4px 10px;font-size:11px;background:${window._logSt === 'ok' ? '#533ca0' : 'var(--bg-elevated)'};border:1px solid var(--border)">OK</button>
            <button type="button" onclick="window._logSt='err';render()" style="padding:4px 10px;font-size:11px;background:${window._logSt === 'err' ? '#533ca0' : 'var(--bg-elevated)'};border:1px solid var(--border)">Error</button>
          </div>
        </div>
      ${(() => {
        const fLogs = logs.filter(l => (window._logSt || 'all') === 'all' ? true : (window._logSt === 'ok' ? l.status === 200 : l.status !== 200));
        return fLogs.length ? `<table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr style="text-align:left;color:var(--text-muted);border-bottom:1px solid var(--border)"><th style="padding:6px">Waktu</th><th>Key</th><th>Alias &rarr; Model</th><th>Provider</th><th>In / Out / Tot</th><th>Speed</th><th>Status</th><th>Durasi</th></tr></thead>
        <tbody>${fLogs.map(l => `<tr style="border-bottom:1px solid var(--border)">
          <td style="padding:6px">${l.ts}</td><td>${l.key_name || 'Web Chat'}</td>
          <td style="font-family:monospace;color:var(--accent-blue)">${l.alias_name ? l.alias_name + ' &rarr; ' : ''}${l.model}</td>
          <td>${l.provider_name}</td>
          <td style="font-family:monospace">${l.input_tokens || 0} / ${l.output_tokens || 0} / ${(l.input_tokens || 0) + (l.output_tokens || 0)}</td>
          <td>${l.speed_tps || 0} tok/s</td>
          <td><span class="badge" style="background:${l.status === 200 ? 'rgba(16,185,129,0.15);color:#10b981' : 'rgba(239,68,68,0.15);color:#ef4444'}">${l.status === 200 ? 'OK' : 'ERR ' + l.status}</span></td>
          <td>${l.duration_ms} ms</td>
        </tr>`).join('')}</tbody>
      </table>` : `<p style="color:var(--text-muted)">Belum ada log.</p>`;
      })()}</div>`;
    const flowEl = document.getElementById('traffic');
    if (flowEl && typeof flowEl.setCounts === 'function') {
      flowEl.setCounts([tierCounts.deepseek, tierCounts.qwen, tierCounts.uncensored, tierCounts.router, tierCounts.other]);
    }
    initCnRoutingLive(d.total_requests || 0, logs, getTier);
  }
}

let _cnLiveTimer = null;
function exportDailyCsv() {
  const tbl = document.getElementById('daily-report-tbl');
  if (!tbl) return;
  const rows = Array.from(tbl.querySelectorAll('tr')).map(tr => Array.from(tr.children).map(td => `"${td.innerText.replace(/"/g, '""')}"`).join(','));
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `cn-router-daily-usage-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function initCnRoutingLive(initialTotal, initialLogs, getTierFn) {
  const flow = document.getElementById('traffic');
  if (!flow) return;
  let lastCount = initialTotal;
  if (_cnLiveTimer) clearInterval(_cnLiveTimer);
  _cnLiveTimer = setInterval(async () => {
    if (tab !== 'logs' || !document.getElementById('traffic')) { clearInterval(_cnLiveTimer); return; }
    try {
      const r = await fetch(`/api/stats?period=${logPeriod}`);
      const nd = await r.json();
      const nt = nd.total_requests || 0;
      if (nt > lastCount) {
        const diff = Math.min(8, nt - lastCount);
        const newLogs = (nd.recent_logs || []).slice(0, diff);
        newLogs.forEach(l => {
          const t = getTierFn ? getTierFn(l.model, l.provider_name).label : 'Lainnya';
          if (typeof flow.shoot === 'function') flow.shoot(t, l.status === 200);
        });
        lastCount = nt;
        render();
      }
    } catch (_) {}
  }, 3000);
}

function quickChat(txt) {
  const inp = document.getElementById('chat-input');
  if (inp) { inp.value = txt; sendChat(); }
}

async function sendChat() {
  const inp = document.getElementById('chat-input');
  const model = document.getElementById('chat-model').value;
  selectedChatModel = model;
  const text = (inp.value || '').trim();
  if (!text || !model) return;
  inp.value = '';
  chatHistory.push({ role: 'user', content: text });
  render();
  const hdrs = { 'Content-Type': 'application/json' };
  if (sessionApiKey) hdrs['Authorization'] = `Bearer ${sessionApiKey}`;
  const res = await fetch('/v1/chat/completions', {
    method: 'POST',
    headers: hdrs,
    body: JSON.stringify({ model, messages: chatHistory, stream: false })
  });
  const d = await res.json();
  const reply = d?.choices?.[0]?.message?.content || d?.error?.message || '(Tidak ada respons)';
  chatHistory.push({ role: 'assistant', content: reply });
  render();
}

function showToast(msg, ok = true) {
  let el = document.getElementById('cn-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cn-toast';
    el.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:99;padding:10px 16px;border-radius:8px;font-size:12px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.5);transition:opacity 0.2s';
    document.body.appendChild(el);
  }
  el.style.background = ok ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)';
  el.style.border = ok ? '1px solid rgba(16,185,129,0.4)' : '1px solid rgba(239,68,68,0.4)';
  el.style.color = ok ? '#34d399' : '#f87171';
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.style.opacity = '0'; }, 3200);
}

async function fetchModelsAuto() {
  const res = await fetch('/api/providers/fetch-models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base_url: document.getElementById('p-url').value, api_key: document.getElementById('p-key').value })
  });
  const d = await res.json();
  if (d.ok && d.models.length) {
    document.getElementById('p-models').value = d.models.join(', ');
    showToast(`Berhasil mengambil ${d.models.length} model.`, true);
  } else {
    showToast('Gagal ambil model: ' + (d.error || 'kosong'), false);
  }
}

async function saveRouterCfg() {
  await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      max_context_chars: parseInt(document.getElementById('cfg-ctx').value || '3800000', 10),
      upstream_timeout_sec: parseInt(document.getElementById('cfg-to').value || '300', 10)
    })
  });
  showToast('Pengaturan Context & Timeout disimpan!', true);
}

let editingProvId = null;
function editProv(p) {
  editingProvId = p.id;
  document.getElementById('p-name').value = p.name || '';
  document.getElementById('p-url').value = p.base_url || '';
  document.getElementById('p-key').value = '';
  document.getElementById('p-pri').value = p.priority || 10;
  document.getElementById('p-models').value = (p.models || []).join(', ');
  const btn = document.getElementById('p-save-btn');
  if (btn) btn.textContent = 'Simpan Perubahan';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  showToast(`Mode Edit: ubah data "${p.name}" lalu klik Simpan Perubahan.`, true);
}
function filterProvRows(q) {
  const s = (q || '').trim().toLowerCase();
  document.querySelectorAll('.prov-row').forEach(tr => {
    tr.style.display = (!s || (tr.dataset.search || '').includes(s)) ? '' : 'none';
  });
}
function toggleProvModels(id) {
  const el = document.getElementById('pm-full-' + id);
  if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
if (!window._inferwayCdTimer) {
  window._inferwayCdTimer = setInterval(() => {
    const els = document.querySelectorAll('.inferway-reset-cd');
    if (!els.length) return;
    const now = new Date();
    const nextReset = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
    let sec = Math.max(0, Math.floor((nextReset - now.getTime()) / 1000));
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    const txt = `Reset: ${h}j ${m}m ${s}d`;
    els.forEach(el => { el.textContent = txt; });
  }, 1000);
}

async function fetchRowModels(id) {
  const r = await fetch('/api/providers/fetch-row', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
  const d = await r.json();
  if (d.ok) { showToast(`Berhasil fetch ${d.count} model terbaru!`, true); render(); }
  else showToast('Gagal fetch model: ' + d.error, false);
}

async function addProv() {
  const url = editingProvId ? '/api/providers/update' : '/api/providers';
  const body = {
    name: document.getElementById('p-name').value,
    base_url: document.getElementById('p-url').value,
    api_key: document.getElementById('p-key').value,
    priority: parseInt(document.getElementById('p-pri').value || '10', 10),
    models: document.getElementById('p-models').value
  };
  if (editingProvId) body.id = editingProvId;
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  showToast(editingProvId ? 'Provider diperbarui!' : 'Provider ditambahkan!', true);
  editingProvId = null;
  render();
}
function confirmDelProv(id, name) {
  let modal = document.getElementById('cn-confirm-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'cn-confirm-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;padding:16px';
    document.body.appendChild(modal);
  }
  modal.style.display = 'flex';
  const closeConfirm = () => {
    modal.style.display = 'none';
    if (window._cnConfirmKeyHandler) {
      document.removeEventListener('keydown', window._cnConfirmKeyHandler);
      window._cnConfirmKeyHandler = null;
    }
  };
  modal.innerHTML = `
    <div class="card" style="max-width:380px;width:100%;border-color:rgba(239,68,68,0.35)">
      <div style="font-weight:600;font-size:14px;color:#f87171;margin-bottom:6px">Konfirmasi Hapus Provider</div>
      <div style="color:var(--text-secondary);font-size:12px;margin-bottom:14px">Yakin ingin menghapus provider <b>${name}</b> dari pool?</div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button id="cn-confirm-no" style="background:var(--bg-elevated);color:var(--text-primary);border:1px solid var(--border)">Batal (N)</button>
        <button id="cn-confirm-yes" style="background:#ef4444;color:#fff">Ya, Hapus (Y)</button>
      </div>
    </div>
  `;
  document.getElementById('cn-confirm-no').onclick = closeConfirm;
  document.getElementById('cn-confirm-yes').onclick = () => { closeConfirm(); delProv(id); };
  if (window._cnConfirmKeyHandler) document.removeEventListener('keydown', window._cnConfirmKeyHandler);
  window._cnConfirmKeyHandler = (e) => {
    if (modal.style.display === 'none') return;
    const k = (e.key || '').toLowerCase();
    if (k === 'y') { e.preventDefault(); closeConfirm(); delProv(id); }
    else if (k === 'n' || k === 'escape') { e.preventDefault(); closeConfirm(); }
  };
  document.addEventListener('keydown', window._cnConfirmKeyHandler);
}

async function openProvTesterModal() {
  const old = document.getElementById('cn-prov-tester-modal');
  if (old) old.remove();
  const res = await fetch('/api/providers');
  const provs = (await res.json()).providers || [];
  const allModels = [...new Set(provs.flatMap(p => p.models || []))].sort();
  const ov = document.createElement('div');
  ov.id = 'cn-prov-tester-modal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = `<div style="background:#0f172a;border:1px solid #334155;border-radius:12px;padding:18px;width:700px;max-width:95vw;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,0.6)">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <div>
        <div style="font-weight:700;font-size:14px">Provider Tester</div>
        <div style="font-size:12px;color:#94a3b8">Pilih model &amp; kirim prompt test ke semua provider yang memilikinya.</div>
      </div>
      <button onclick="document.getElementById('cn-prov-tester-modal').remove()" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155">Tutup</button>
    </div>
    <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
      <select id="cn-pt-model" style="flex:1;min-width:220px;font-size:12px">
        ${allModels.map(m => `<option value="${m}">${m}</option>`).join('')}
      </select>
      <input id="cn-pt-prompt" value="Balas singkat: OK" placeholder="Prompt test..." style="flex:1;min-width:180px;font-size:12px;background:#0b1120;border:1px solid #334155;border-radius:8px;padding:7px 10px;color:#e2e8f0" />
      <button id="cn-pt-run" style="background:rgba(16,185,129,0.2);color:#10b981;border:1px solid rgba(16,185,129,0.4);white-space:nowrap">Jalankan Test</button>
    </div>
    <div id="cn-pt-results" style="overflow-y:auto;max-height:55vh;border:1px solid #1e293b;border-radius:8px;padding:8px;background:#0b1120;font-size:12px;color:#94a3b8">
      Pilih model lalu klik <b>Jalankan Test</b>.
    </div>
  </div>`;
  document.body.appendChild(ov);
  document.getElementById('cn-pt-run').onclick = async () => {
    const model = document.getElementById('cn-pt-model').value;
    const prompt = document.getElementById('cn-pt-prompt').value || 'Balas singkat: OK';
    const box = document.getElementById('cn-pt-results');
    box.innerHTML = 'Mengirim test ke semua provider yang cocok...';
    const r = await fetch('/api/providers/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt })
    });
    const d = await r.json();
    if (!d.ok) { box.innerHTML = `<span style="color:#ef4444">${d.error || 'Gagal test'}</span>`; return; }
    box.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:11px">
      <thead><tr style="text-align:left;color:#94a3b8;border-bottom:1px solid #1e293b"><th style="padding:6px">Provider</th><th>Status</th><th>Latency</th><th>Response</th><th style="text-align:right">Aksi</th></tr></thead>
      <tbody>${(d.results || []).map(x => `<tr style="border-bottom:1px solid #1e293b">
        <td style="padding:6px;font-weight:600;color:#e2e8f0">${x.name}</td>
        <td><span class="badge" style="background:${x.ok ? 'rgba(16,185,129,0.15);color:#10b981' : 'rgba(239,68,68,0.15);color:#ef4444'}">${x.ok ? 'OK 200' : 'ERR ' + x.status}</span></td>
        <td style="font-family:monospace">${x.latency_ms} ms</td>
        <td style="max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#cbd5e1" title="${String(x.reply || '').replace(/"/g, '&quot;')}">${x.reply || '-'}</td>
        <td style="text-align:right"><button onclick="openDisableProvModal('${x.id}', '${x.name.replace(/'/g, "\\'")}')" style="background:rgba(245,158,11,0.15);color:#f59e0b;border:1px solid rgba(245,158,11,0.3);padding:3px 8px;font-size:11px">Disable</button></td>
      </tr>`).join('')}</tbody>
    </table>`;
  };
}

function openBulkImportProvModal() {
  const old = document.getElementById('cn-bulk-prov-modal');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'cn-bulk-prov-modal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = `<div style="background:#0f172a;border:1px solid #334155;border-radius:12px;padding:18px;width:520px;max-width:94vw;box-shadow:0 20px 50px rgba(0,0,0,0.6)">
    <div style="font-weight:700;font-size:14px;margin-bottom:4px">Bulk Import Provider (.txt / Paste)</div>
    <div style="font-size:12px;color:#94a3b8;margin-bottom:12px">Upload file .txt atau paste daftar Base URL + API Keys (otomatis deteksi).</div>
    <div style="display:flex;gap:8px;margin-bottom:8px">
      <input id="cn-bi-prefix" value="Inferway" placeholder="Prefix Nama (mis. Inferway)" style="flex:1;font-size:12px;background:#0b1120;border:1px solid #334155;border-radius:8px;padding:7px 10px;color:#e2e8f0" />
      <input id="cn-bi-prio" type="number" value="10" placeholder="Prioritas" style="width:90px;font-size:12px;background:#0b1120;border:1px solid #334155;border-radius:8px;padding:7px 10px;color:#e2e8f0" />
    </div>
    <input id="cn-bi-url" placeholder="Base URL (opsional jika sudah ada di .txt, mis. https://api.inferway.ai/v1)" style="width:100%;margin-bottom:8px;font-size:12px;background:#0b1120;border:1px solid #334155;border-radius:8px;padding:7px 10px;color:#e2e8f0" />
    <input id="cn-bi-file" type="file" accept=".txt" style="margin-bottom:8px;font-size:12px;color:#94a3b8" />
    <textarea id="cn-bi-text" rows="8" placeholder="Paste isi file .txt di sini..." style="width:100%;font-family:monospace;font-size:11px;background:#0b1120;border:1px solid #334155;border-radius:8px;padding:8px 10px;color:#e2e8f0;margin-bottom:12px"></textarea>
    <div style="display:flex;justify-content:flex-end;gap:8px">
      <button onclick="document.getElementById('cn-bulk-prov-modal').remove()" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155">Batal</button>
      <button id="cn-bi-submit" style="background:rgba(59,130,246,0.2);color:#60a5fa;border:1px solid rgba(59,130,246,0.4)">Import Sekarang</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  document.getElementById('cn-bi-file').onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { document.getElementById('cn-bi-text').value = rd.result || ''; };
    rd.readAsText(f);
  };
  document.getElementById('cn-bi-submit').onclick = async () => {
    const txt = document.getElementById('cn-bi-text').value || '';
    const manualUrl = (document.getElementById('cn-bi-url').value || '').trim().replace(/\/+$/, '');
    const urlMatch = txt.match(/https?:\/\/[^\s"'<>]+/i);
    const base_url = manualUrl || (urlMatch ? urlMatch[0].replace(/\/+$/, '') : '');
    const keys = [];
    const seen = new Set();
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:\d+[\.\)]\s*)?([A-Za-z0-9_\-\.]{16,})\s*$/);
      if (m && !m[1].startsWith('http') && !/^[-=_.]+$/.test(m[1]) && /[A-Za-z]/.test(m[1]) && !seen.has(m[1])) { seen.add(m[1]); keys.push(m[1]); }
    }
    if (!base_url || !keys.length) { showToast('Base URL atau API Key tidak ditemukan di teks.', false); return; }
    const prefix = (document.getElementById('cn-bi-prefix').value || 'Provider').trim();
    const priority = parseInt(document.getElementById('cn-bi-prio').value || '10', 10);
    const r = await fetch('/api/providers/bulk-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, base_url, keys, priority })
    });
    const d = await r.json();
    ov.remove();
    if (d.ok) {
      showToast(`Berhasil import ${d.added} provider (${d.skipped} duplikat dilewati)!`, true);
      render();
    } else {
      showToast(d.error || 'Gagal import.', false);
    }
  };
}

function openDisableProvModal(id, name) {
  const old = document.getElementById('cn-disable-prov-modal');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'cn-disable-prov-modal';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:9999';
  ov.innerHTML = `<div style="background:#0f172a;border:1px solid #334155;border-radius:12px;padding:18px;width:360px;max-width:92vw;box-shadow:0 20px 50px rgba(0,0,0,0.6)">
    <div style="font-weight:700;font-size:14px;margin-bottom:4px">Nonaktifkan Provider</div>
    <div style="font-size:12px;color:#94a3b8;margin-bottom:14px">Pilih alasan menonaktifkan <b style="color:#e2e8f0">${name}</b>:</div>
    <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:#1e293b;border:1px solid #334155;margin-bottom:8px;cursor:pointer;font-size:12px">
      <input type="checkbox" class="cn-dis-rsn" value="Provider MT" style="width:auto;accent-color:#f59e0b" /> Provider MT
    </label>
    <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:#1e293b;border:1px solid #334155;margin-bottom:10px;cursor:pointer;font-size:12px">
      <input type="checkbox" class="cn-dis-rsn" value="LOW BALANCE" style="width:auto;accent-color:#ef4444" /> LOW BALANCE
    </label>
    <input id="cn-dis-note" type="text" placeholder="Catatan tambahan (opsional)..." style="width:100%;margin-bottom:14px;font-size:12px;background:#0b1120;border:1px solid #334155;border-radius:8px;padding:8px 10px;color:#e2e8f0" />
    <div style="display:flex;justify-content:flex-end;gap:8px">
      <button onclick="document.getElementById('cn-disable-prov-modal').remove()" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155">Batal</button>
      <button id="cn-dis-confirm" style="background:rgba(239,68,68,0.2);color:#ef4444;border:1px solid rgba(239,68,68,0.4)">Nonaktifkan</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  document.getElementById('cn-dis-confirm').onclick = async () => {
    const checks = Array.from(ov.querySelectorAll('.cn-dis-rsn:checked')).map(c => c.value);
    const note = (document.getElementById('cn-dis-note').value || '').trim();
    if (note) checks.push(note);
    if (!checks.length) { showToast('Pilih minimal 1 alasan (Provider MT / LOW BALANCE).', false); return; }
    ov.remove();
    await toggleProv(id, false, checks.join(' • '));
  };
}

async function setProvPriority(id, pri) {
  const r = await fetch('/api/providers/priority', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, priority: parseInt(pri || '10', 10) }) });
  const d = await r.json();
  if (d.ok) { showToast(`Prioritas diubah ke #${d.priority}`, true); render(); }
  else { showToast(d.error || 'Gagal ubah prioritas', false); }
}

async function toggleProv(id, enabled, reason = '') {
  await fetch('/api/providers/toggle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, enabled, reason }) });
  showToast(enabled ? 'Provider diaktifkan!' : `Provider dinonaktifkan (${reason}).`, true);
  render();
}

async function delProv(id) { await fetch('/api/providers/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); showToast('Provider dihapus.', true); render(); }
let editingAliasOld = null;
async function saveAlias() {
  const newName = document.getElementById('al-name').value.trim();
  const targets = Array.from(document.querySelectorAll('.al-target-cb:checked')).map(c => c.value);
  const bansos = !!document.getElementById('al-bansos')?.checked;
  if (editingAliasOld && editingAliasOld !== newName) {
    await fetch('/api/aliases/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alias: editingAliasOld }) });
  }
  await fetch('/api/aliases', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alias: newName, targets, bansos }) });
  showToast(editingAliasOld ? 'Alias berhasil di-update!' : 'Alias baru disimpan!', true);
  editingAliasOld = null;
  render();
}
function filterAliasRows(q) {
  const s = (q || '').trim().toLowerCase();
  document.querySelectorAll('.al-row').forEach(tr => {
    tr.style.display = (!s || (tr.dataset.search || '').includes(s)) ? '' : 'none';
  });
}

async function delAlias(alias) { await fetch('/api/aliases/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ alias }) }); render(); }
function copyText(txt, label) {
  navigator.clipboard.writeText(txt);
  showToast(`${label} berhasil disalin!`, true);
}

function renderUncenModels() {
  const wrap = document.getElementById('k-uncen-models-wrap');
  if (!wrap) return;
  const pickedPids = Array.from(document.querySelectorAll('.k-up-cb:checked')).map(c => c.value);
  const allChecked = document.getElementById('k-up-all')?.checked && pickedPids.length === 0;
  const provs = (window._cnProvList || []).filter(p => allChecked || pickedPids.includes(p.id));
  const uModels = [...new Set(provs.flatMap(p => (p.models || []).filter(m => /abliterated|obliterated|uncensor|uncesor|jailbreak|flashx|-mod/i.test(m))))];
  wrap.innerHTML = uModels.length
    ? `<span style="font-size:11px;color:var(--text-muted);align-self:center">Model Uncensored:</span>` +
      uModels.map(m => `<label style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;background:var(--bg-card);border:1px solid var(--border);font-size:11px"><input type="checkbox" class="k-um-cb" value="${m}" checked style="width:auto" /><span>${m}</span></label>`).join('')
    : '<span style="font-size:11px;color:var(--text-muted)">Tidak ada model uncensored/abliterated di provider terpilih.</span>';
}

let editingKeyStr = null;
async function createKey() {
  const url = editingKeyStr ? '/api/keys/update' : '/api/keys';
  const allUp = document.getElementById('k-up-all')?.checked;
  const pickedUp = Array.from(document.querySelectorAll('.k-up-cb:checked')).map(c => c.value);
  const body = {
    nama: document.getElementById('k-name').value,
    prefix: document.getElementById('k-prefix').value,
    allow_uncensored: document.getElementById('k-uncen').checked,
    uncensored_providers: (allUp || !pickedUp.length) ? ['all'] : pickedUp,
    max_ips: parseInt(document.getElementById('k-maxip').value || '0', 10),
    rpm_limit: parseInt(document.getElementById('k-rpm').value || '0', 10),
    limit_type: document.getElementById('k-ltype').value,
    limit_value: parseFloat(document.getElementById('k-lval').value || '0'),
    reset_window: document.getElementById('k-rwin').value
  };
  if (editingKeyStr) body.api_key = editingKeyStr;
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  showToast(editingKeyStr ? 'Perubahan API Key disimpan!' : 'API Key baru berhasil dibuat!', true);
  editingKeyStr = null;
  render();
}

function applySmartSuggest(modelName) {
  editingAliasOld = null;
  document.getElementById('al-name').value = `cn-${modelName}`;
  document.querySelectorAll('.al-target-cb').forEach(c => { c.checked = (c.value === modelName); });
  const btn = document.getElementById('al-save-btn');
  if (btn) btn.textContent = 'Simpan Alias';
  showToast(`Smart Suggest: "${modelName}" dipilih. Klik Simpan Alias.`, true);
}

function editAlias(name, targets, isBansos = false) {
  editingAliasOld = name;
  document.getElementById('al-name').value = name;
  const bCb = document.getElementById('al-bansos');
  if (bCb) bCb.checked = !!isBansos;
  document.querySelectorAll('.al-target-cb').forEach(c => { c.checked = targets.includes(c.value); });
  const btn = document.getElementById('al-save-btn');
  if (btn) btn.textContent = 'Update Alias';
  showToast(`Mode Edit: ubah alias "${name}" lalu klik Update Alias.`, true);
}

async function createInvite() {
  await fetch('/api/keys/invites', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      max_uses: parseInt(document.getElementById('inv-max').value || '5', 10),
      prefix: document.getElementById('inv-prefix').value,
      max_ips: parseInt(document.getElementById('inv-maxip').value || '1', 10),
      rpm_limit: parseInt(document.getElementById('inv-rpm').value || '20', 10),
      limit_type: document.getElementById('inv-ltype').value,
      limit_value: parseFloat(document.getElementById('inv-lval').value || '0'),
      reset_window: document.getElementById('inv-rwin').value,
      allow_uncensored: document.getElementById('inv-uncen').checked,
      uncensored_providers: (document.getElementById('inv-up-all')?.checked && !document.querySelectorAll('.inv-up-cb:checked').length) ? ['all'] : Array.from(document.querySelectorAll('.inv-up-cb:checked')).map(c => c.value)
    })
  });
  showToast('Invite link dibuat!', true);
  render();
}

async function delInvite(code) {
  await fetch('/api/keys/invites/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
  showToast('Invite link di-revoke!', true);
  render();
}

function renderInviteClaim(code) {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div style="max-width:420px;margin:60px auto" class="card">
      <div style="font-size:16px;font-weight:600;margin-bottom:6px">Klaim API Key CN-Router</div>
      <div style="color:var(--text-muted);font-size:12px;margin-bottom:14px">Masukkan nama Anda untuk mendapatkan API Key pribadi.</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <input id="inv-nama" placeholder="Nama Lengkap Anda..." />
        <button onclick="claimInvite('${code}')">Dapatkan API Key</button>
      </div>
      <div id="inv-result" style="display:none;margin-top:14px;padding:12px;border-radius:8px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.35)"></div>
    </div>
  `;
}

async function claimInvite(code) {
  const nama = document.getElementById('inv-nama').value.trim();
  const res = await fetch('/api/keys/invites/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, nama }) });
  const d = await res.json();
  const box = document.getElementById('inv-result');
  box.style.display = 'block';
  if (res.ok && d.api_key) {
    const baseUrl = `${window.location.origin}/v1`;
    const mHtml = (d.models && d.models.length)
      ? `<div style="margin-top:12px;font-size:11px;color:var(--text-secondary)"><b>Model yang Didapatkan (klik untuk salin):</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${d.models.map(m => `<button type="button" onclick="copyText('${m}', 'Model')" class="badge" style="cursor:pointer;border:1px solid rgba(59,130,246,0.35)">${m} ⎘</button>`).join('')}</div></div>`
      : '';
    box.innerHTML = `<div style="padding:10px;border-radius:6px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.45);color:#fcd34d;font-weight:700;margin-bottom:10px">⚠️ SEGERA SIMPAN API KEY INI! Key hanya ditampilkan sekali.</div>
      <div style="margin-bottom:8px">
        <div style="font-size:11px;color:var(--text-muted);margin-bottom:3px">API Key:</div>
        <div style="display:flex;gap:6px;align-items:center">
          <code style="flex:1;padding:6px 8px;border-radius:5px;background:var(--bg-elevated);color:#34d399;word-break:break-all">${d.api_key}</code>
          <button type="button" onclick="copyText('${d.api_key}', 'API Key')" style="white-space:nowrap">Salin Key</button>
        </div>
      </div>
      <div>
        <div style="font-size:11px;color:var(--text-muted);margin-bottom:3px">Base URL (OpenAI Compatible):</div>
        <div style="display:flex;gap:6px;align-items:center">
          <code style="flex:1;padding:6px 8px;border-radius:5px;background:var(--bg-elevated);color:var(--accent-blue);word-break:break-all">${baseUrl}</code>
          <button type="button" onclick="copyText('${baseUrl}', 'Base URL')" style="white-space:nowrap">Salin URL</button>
        </div>
      </div>${mHtml}`;
  } else {
    box.style.background = 'rgba(239,68,68,0.12)';
    box.style.borderColor = 'rgba(239,68,68,0.35)';
    box.innerHTML = `<div style="color:#f87171">${d.error || 'Gagal klaim invite.'}</div>`;
  }
}

function openEditKey(k) {
  editingKeyStr = k.api_key;
  document.getElementById('k-name').value = k.nama || '';
  document.getElementById('k-maxip').value = k.max_ips || 0;
  document.getElementById('k-rpm').value = k.rpm_limit || 0;
  document.getElementById('k-ltype').value = k.limit_type || 'unlimited';
  document.getElementById('k-lval').value = k.limit_value || 0;
  document.getElementById('k-rwin').value = k.reset_window || 'day';
  document.getElementById('k-uncen').checked = Boolean(k.allow_uncensored);
  const btn = document.getElementById('k-submit-btn');
  if (btn) btn.textContent = 'Simpan Perubahan';
  showToast(`Mode Edit: ubah data "${k.nama}" lalu klik Simpan Perubahan.`, true);
}
async function changeAdminPw() {
  const pw = document.getElementById('new-admin-pw').value;
  const r = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ new_password: pw }) });
  const d = await r.json().catch(() => ({}));
  if (r.ok) { document.getElementById('new-admin-pw').value = ''; showToast('Password admin berhasil diubah!', true); }
  else showToast(d.error || 'Gagal mengganti password.', false);
}
async function toggleUncen(api_key, allow_uncensored) { await fetch('/api/keys/toggle-uncensored', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key, allow_uncensored }) }); }
async function applyBansosKeys() {
  const r = await fetch('/api/keys/apply-bansos', { method: 'POST' });
  const d = await r.json();
  if (d.ok) {
    showToast(`Pool Bansos (${d.bansos_count} alias) aktif untuk ${d.keys_total} API Key (${d.uncen_keys} key Uncensored)!`, true);
  } else {
    showToast('Gagal menerapkan Pool Bansos.', false);
  }
}
async function toggleKey(api_key, enabled) { await fetch('/api/keys/toggle', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key, enabled }) }); render(); }
async function delKey(api_key) { await fetch('/api/keys/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key }) }); render(); }

checkAuth();
