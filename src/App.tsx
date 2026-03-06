import { useState, useEffect } from "react";

const SUPABASE_URL = "https://hgvrucdaqukciachpzug.supabase.co";
const SUPABASE_KEY = "sb_publishable_TsndZuP4zHktXZfJQt_SDw_U1782auq";
const ADMIN_PASSWORD = "admin1234";

const headers = {
  "Content-Type": "application/json",
  "apikey": SUPABASE_KEY,
  "Authorization": `Bearer ${SUPABASE_KEY}`,
};

function sanitizeFilename(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
}

async function sbGet(table: string, filter?: string) {
  const url = `${SUPABASE_URL}/rest/v1/${table}${filter ? "?" + filter : ""}`;
  const res = await fetch(url, { headers });
  return res.json();
}
async function sbPost(table: string, body: object) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...headers, "Prefer": "return=representation" },
    body: JSON.stringify(body),
  });
  return res.json();
}
async function sbPatch(table: string, filter: string, body: object) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, {
    method: "PATCH",
    headers: { ...headers, "Prefer": "return=representation" },
    body: JSON.stringify(body),
  });
  return res.json();
}
async function sbDelete(table: string, filter: string) {
  await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, { method: "DELETE", headers });
}

async function uploadFile(clientId: string, docId: string, file: File): Promise<{ url: string; name: string }> {
  const safeName = sanitizeFilename(file.name);
  const path = `${clientId}/${docId}/${Date.now()}_${safeName}`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/documentos/${path}`, {
    method: "POST",
    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": file.type || "application/octet-stream", "x-upsert": "true" },
    body: file,
  });
  if (!res.ok) throw new Error(await res.text());
  return { url: `${SUPABASE_URL}/storage/v1/object/public/documentos/${path}`, name: file.name };
}

interface UploadedFile { name: string; url: string; date: string; }
interface Doc { id: string; client_id: string; label: string; icon: string; required: boolean; note: string; files: UploadedFile[]; sort_order: number; enabled?: boolean; }
interface Client { id: string; name: string; description: string; account_type: string; created_at: string; }

// ─── ACCOUNT TYPE PRESETS ─────────────────────────────────────────────────────
const ALL_DOCS: Record<string, { label: string; icon: string }> = {
  pasaporte: { label: "Pasaporte", icon: "📘" },
  dni: { label: "DNI (frente y dorso)", icon: "🪪" },
  extractos: { label: "Últimos 3 extractos bancarios", icon: "🏦" },
  cuit: { label: "Constancia de CUIT", icon: "📄" },
  direccion: { label: "Prueba de dirección física (factura de luz, agua, cable emitido a su nombre y con la dirección del domicilio)", icon: "🏠" },
  direccion90: { label: "Prueba de dirección física con vigencia mínima de 90 días (factura de luz, agua, cable emitido a su nombre y con la dirección del domicilio)", icon: "🏠" },
  pasaporte_ext: { label: "Pasaporte extranjero", icon: "📗" },
  visa: { label: "VISA estadounidense", icon: "✈️" },
  cv: { label: "Curriculum / descargar perfil de LinkedIn en PDF", icon: "📝" },
  cv10: { label: "Breve resumen de trayectoria profesional de los pasados 10 años (Curriculum / descargar perfil de LinkedIn en PDF)", icon: "📝" },
  pasaporte_ben: { label: "Pasaporte beneficiario", icon: "📙" },
  form_personal_info: { label: 'Formulario "Personal Account Information"', icon: "📋" },
  form_authorized: { label: 'Formulario "Authorized Signer Information"', icon: "📋" },
  estado_fin_personal: { label: "Estado financiero personal (en dólares)", icon: "💵" },
  form_perfil_personal: { label: 'Formulario "Perfil del Cliente - Relación Personal"', icon: "📋" },
  form_new_personal: { label: 'Formulario "New Personal Relationship Form"', icon: "📋" },
  form_business: { label: 'Formulario "Business Account Information"', icon: "📋" },
  cert_registro: { label: "Certificado de Registro de la empresa", icon: "🏢" },
  carta_irs: { label: "Carta del IRS confirmando el número de EIN asignado", icon: "📬" },
  cert_incorporacion: { label: "Certificado de Incorporación", icon: "📜" },
  articulos_inc: { label: "Artículos de Incorporación", icon: "📜" },
  operating: { label: "Operating Agreement", icon: "📜" },
  resumen_empresa: { label: "Breve resumen de la operación de la empresa, incluyendo el origen de su creación (fuente de fondos) y trayectoria de negocios", icon: "📊" },
  organigrama: { label: "Organigrama de la estructura accionaria", icon: "🗂️" },
  acta_activa: { label: "Copia de acta reciente (no mayor de un año) o carta de abogado que certifique que la empresa está activa y en cumplimiento", icon: "⚖️" },
  ref_bancaria: { label: "Carta de referencia bancaria", icon: "🏦" },
  estado_fin_empresa: { label: "Último estado financiero (o proyección financiera si es empresa recién constituida a través del Perfil Relación Corporativa)", icon: "💵" },
  extractos_empresa: { label: "Últimos 3 estados de cuenta bancarios (o del banco de origen del depósito inicial si nunca tuvo cuenta)", icon: "🏦" },
  form_new_corporate: { label: 'Formulario "New Corporate Relationship Form"', icon: "📋" },
  estatutos: { label: "Estatutos originales de incorporación (requerido si la empresa tiene como accionista a otra empresa)", icon: "📜" },
  asamblea: { label: "Última asamblea de accionistas donde se confirmen directores y accionistas actuales (requerido si la empresa tiene como accionista a otra empresa)", icon: "📋" },
  form_perfil_personal2: { label: 'Formulario "Perfil Relación Personal"', icon: "📋" },
  accionistas_nota: { label: "── DOCUMENTACIÓN DE ACCIONISTAS (10%+) Y FIRMANTES AUTORIZADOS ──", icon: "👥" },
  otros: { label: "Otros documentos", icon: "📎" },
};

const ACCOUNT_TYPES: Record<string, { label: string; color: string; docs: string[]; notes?: string[] }> = {
  banesco_personal: {
    label: "Cuenta Personal Banesco",
    color: "#1d4ed8",
    docs: ["pasaporte", "dni", "extractos", "cuit", "direccion", "pasaporte_ext", "visa", "cv", "pasaporte_ben", "form_personal_info", "form_authorized", "estado_fin_personal", "otros"],
  },
  ocean_personal: {
    label: "Cuenta Personal Ocean Bank",
    color: "#0369a1",
    docs: ["pasaporte", "dni", "extractos", "cuit", "direccion", "pasaporte_ext", "visa", "cv", "pasaporte_ben", "form_perfil_personal", "form_new_personal", "otros"],
  },
  banesco_empresa_intl: {
    label: "Cuenta de Empresa Internacional Banesco",
    color: "#7c3aed",
    docs: ["form_business", "cert_registro", "carta_irs", "cert_incorporacion", "articulos_inc", "operating", "resumen_empresa", "organigrama", "acta_activa", "ref_bancaria", "accionistas_nota", "pasaporte", "dni", "visa", "direccion", "cv10", "ref_bancaria", "form_authorized", "estado_fin_personal", "otros"],
  },
  ocean_empresa_intl: {
    label: "Cuenta de Empresa Internacional Ocean Bank",
    color: "#0e7490",
    docs: ["articulos_inc", "operating", "carta_irs", "estado_fin_empresa", "extractos_empresa", "form_new_corporate", "estatutos", "asamblea", "accionistas_nota", "pasaporte", "dni", "visa", "direccion90", "form_perfil_personal2", "otros"],
  },
  banesco_empresa_dom: {
    label: "Cuenta de Empresa Doméstica Banesco",
    color: "#b45309",
    docs: ["form_business", "cert_registro", "carta_irs", "cert_incorporacion", "articulos_inc", "operating", "resumen_empresa", "organigrama", "accionistas_nota", "pasaporte", "dni", "visa", "direccion", "cv10", "form_authorized", "estado_fin_personal", "otros"],
  },
  ocean_empresa_dom: {
    label: "Cuenta de Empresa Doméstica Ocean Bank",
    color: "#047857",
    docs: ["articulos_inc", "operating", "carta_irs", "estado_fin_empresa", "extractos_empresa", "form_new_corporate", "estatutos", "asamblea", "accionistas_nota", "pasaporte", "dni", "visa", "direccion90", "form_perfil_personal2", "otros"],
  },
  personalizada: {
    label: "Documentación personalizada",
    color: "#6366f1",
    docs: [],
  },
};

function generateId(): string { return Math.random().toString(36).substr(2, 9); }

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState(false);
  const attempt = () => {
    if (pw === ADMIN_PASSWORD) { sessionStorage.setItem("admin_auth", "1"); onLogin(); }
    else { setError(true); setPw(""); }
  };
  return (
    <div style={{ minHeight: "100vh", background: "#1a1a2e", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif" }}>
      <div style={{ background: "white", borderRadius: 16, padding: 40, width: 340, boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ fontSize: 32, textAlign: "center", marginBottom: 8 }}>🔐</div>
        <div style={{ fontWeight: 700, fontSize: 20, textAlign: "center", marginBottom: 4, color: "#1a1a2e" }}>Panel de administración</div>
        <div style={{ fontSize: 13, color: "#888", textAlign: "center", marginBottom: 28 }}>Ingresá tu contraseña para continuar</div>
        <input type="password" value={pw} onChange={e => { setPw(e.target.value); setError(false); }} onKeyDown={e => { if (e.key === "Enter") attempt(); }} placeholder="Contraseña"
          style={{ width: "100%", padding: "12px 14px", border: "1.5px solid " + (error ? "#f87171" : "#ddd"), borderRadius: 8, fontSize: 15, boxSizing: "border-box", marginBottom: 8, outline: "none" }} autoFocus />
        {error && <div style={{ color: "#ef4444", fontSize: 13, marginBottom: 8 }}>Contraseña incorrecta</div>}
        <button onClick={attempt} style={{ width: "100%", background: "#6366f1", color: "white", border: "none", padding: "13px", borderRadius: 8, fontWeight: 700, fontSize: 15, cursor: "pointer", marginTop: 4 }}>Entrar</button>
      </div>
    </div>
  );
}

// ─── UPLOAD AREA ──────────────────────────────────────────────────────────────
function UploadArea({ onFiles, uploading }: { onFiles: (files: FileList) => void; uploading: boolean }) {
  const [drag, setDrag] = useState(false);
  return (
    <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files); }}
      style={{ border: "2px dashed " + (drag ? "#6366f1" : "#e0e3f0"), borderRadius: 10, padding: "16px", textAlign: "center", background: drag ? "#eef0ff" : "#fafafa", cursor: "pointer", position: "relative" }}>
      <input type="file" multiple style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} onChange={e => { if (e.target.files?.length) onFiles(e.target.files); }} />
      {uploading ? <div style={{ color: "#6366f1", fontSize: 14 }}>⏳ Subiendo...</div> : (
        <><div style={{ fontSize: 20, marginBottom: 4 }}>📎</div>
          <div style={{ fontSize: 13, color: "#666" }}>Arrastrá o <span style={{ color: "#6366f1", fontWeight: 600 }}>hacé clic para seleccionar</span></div>
          <div style={{ fontSize: 11, color: "#aaa", marginTop: 3 }}>PDF, JPG, PNG — podés subir varios a la vez</div></>
      )}
    </div>
  );
}

// ─── FILE LIST ────────────────────────────────────────────────────────────────
function FileList({ files, onRemove }: { files: UploadedFile[]; onRemove?: (idx: number) => void }) {
  if (!files.length) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
      {files.map((f, i) => (
        <div key={i} style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "9px 12px", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ fontSize: 16 }}>📁</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: "#166534", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
            <div style={{ fontSize: 11, color: "#555" }}>Subido el {f.date}</div>
          </div>
          <a href={f.url} download={f.name} target="_blank" rel="noreferrer"
            style={{ background: "#16a34a", color: "white", fontSize: 11, fontWeight: 600, textDecoration: "none", padding: "4px 10px", borderRadius: 6, whiteSpace: "nowrap" }}>⬇️ Descargar</a>
          {onRemove && (
            <button onClick={() => onRemove(i)} style={{ background: "none", border: "none", color: "#bbb", cursor: "pointer", fontSize: 18, padding: "0 2px" }} title="Eliminar">×</button>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── VISTA CLIENTE ────────────────────────────────────────────────────────────
function ClientView({ clientId }: { clientId: string }) {
  const [client, setClient] = useState<Client | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      const clients = await sbGet("clients", `id=eq.${clientId}`);
      if (!clients || clients.length === 0) { setNotFound(true); setLoading(false); return; }
      setClient(clients[0]);
      const d = await sbGet("documents", `client_id=eq.${clientId}&order=sort_order.asc`);
      setDocs((d || []).map((doc: Doc & { files: string | UploadedFile[] }) => ({ ...doc, files: typeof doc.files === "string" ? JSON.parse(doc.files || "[]") : (doc.files || []) })));
      setLoading(false);
    })();
  }, [clientId]);

  const handleFiles = async (docId: string, fileList: FileList) => {
    setUploading(docId);
    try {
      const newFiles: UploadedFile[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const { url, name } = await uploadFile(clientId, docId, fileList[i]);
        newFiles.push({ name, url, date: new Date().toLocaleString("es-AR") });
      }
      const doc = docs.find(d => d.id === docId)!;
      const updated = [...(doc.files || []), ...newFiles];
      await sbPatch("documents", `id=eq.${docId}`, { files: JSON.stringify(updated) });
      setDocs(prev => prev.map(d => d.id === docId ? { ...d, files: updated } : d));
    } catch (e) { alert("Error al subir el archivo. Intentá de nuevo."); console.error(e); }
    setUploading(null);
  };

  const removeFile = async (docId: string, idx: number) => {
    const doc = docs.find(d => d.id === docId)!;
    const updated = doc.files.filter((_, i) => i !== idx);
    await sbPatch("documents", `id=eq.${docId}`, { files: JSON.stringify(updated) });
    setDocs(prev => prev.map(d => d.id === docId ? { ...d, files: updated } : d));
  };

  if (loading) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", color: "#888" }}>Cargando...</div>;
  if (notFound) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", flexDirection: "column", gap: 12, color: "#888" }}><div style={{ fontSize: 48 }}>🔍</div><div style={{ fontSize: 18, fontWeight: 600 }}>Página no encontrada</div></div>;

  const required = docs.filter(d => d.required);
  const done = required.filter(d => d.files?.length > 0).length;
  const pct = required.length ? Math.round((done / required.length) * 100) : 0;
  const accountType = client!.account_type ? ACCOUNT_TYPES[client!.account_type] : null;

  return (
    <div style={{ minHeight: "100vh", background: "#f7f8fa", fontFamily: "'Segoe UI', sans-serif" }}>
      <div style={{ background: "#1a1a2e", padding: "28px 32px", color: "white" }}>
        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          <div style={{ fontSize: 12, color: "#7b7fa3", letterSpacing: 2, textTransform: "uppercase", marginBottom: 6 }}>Portal de documentación</div>
          <div style={{ fontSize: 26, fontWeight: 700 }}>{client!.name}</div>
          {accountType && <div style={{ display: "inline-block", marginTop: 6, background: accountType.color, color: "white", fontSize: 12, fontWeight: 600, padding: "3px 12px", borderRadius: 20 }}>{accountType.label}</div>}
          {client!.description && <div style={{ fontSize: 14, color: "#a0a4c8", marginTop: 6 }}>{client!.description}</div>}
        </div>
      </div>
      <div style={{ background: "#eef0f7", borderBottom: "1px solid #dde0f0" }}>
        <div style={{ maxWidth: 680, margin: "0 auto", padding: "14px 32px", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ flex: 1, height: 8, background: "#d4d7ec", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ width: pct + "%", height: "100%", background: pct === 100 ? "#22c55e" : "#6366f1", borderRadius: 8, transition: "width 0.5s" }} />
          </div>
          <div style={{ fontSize: 13, color: "#555", whiteSpace: "nowrap" }}>{done} de {required.length} documentos obligatorios</div>
        </div>
      </div>
      <div style={{ maxWidth: 680, margin: "0 auto", padding: "32px 24px" }}>
        {docs.map(doc => {
          const isSection = doc.label.startsWith("──");
          if (isSection) return (
            <div key={doc.id} style={{ background: "#1a1a2e", color: "white", borderRadius: 10, padding: "12px 18px", marginBottom: 12, marginTop: 8, fontSize: 13, fontWeight: 700, letterSpacing: 0.5 }}>
              👥 Documentación requerida de cada accionista con 10% o más y de cada firmante autorizado
            </div>
          );
          const hasFiles = doc.files?.length > 0;
          return (
            <div key={doc.id} style={{ background: "white", borderRadius: 14, marginBottom: 12, border: "2px solid " + (hasFiles ? "#d1fae5" : "#e5e7eb"), overflow: "hidden" }}>
              <div style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ fontSize: 22 }}>{doc.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: "#1a1a2e", lineHeight: 1.4 }}>
                    {doc.label}
                    {doc.required && <span style={{ marginLeft: 8, fontSize: 11, background: "#fef3c7", color: "#b45309", padding: "2px 7px", borderRadius: 20, fontWeight: 600 }}>Obligatorio</span>}
                  </div>
                  {doc.note && <div style={{ fontSize: 12, color: "#888", marginTop: 3 }}>{doc.note}</div>}
                </div>
                <div style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, background: hasFiles ? "#d1fae5" : "#fef9ec", color: hasFiles ? "#15803d" : "#b45309", whiteSpace: "nowrap" }}>
                  {hasFiles ? `✓ ${doc.files.length} archivo${doc.files.length > 1 ? "s" : ""}` : "Pendiente"}
                </div>
              </div>
              <div style={{ padding: "0 20px 16px" }}>
                <FileList files={doc.files || []} onRemove={(idx) => removeFile(doc.id, idx)} />
                <UploadArea onFiles={(fl) => handleFiles(doc.id, fl)} uploading={uploading === doc.id} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── DOC FORM ────────────────────────────────────────────────────────────────
interface DocFormRow { id: string; label: string; icon: string; required: boolean; note: string; enabled: boolean; files?: UploadedFile[]; }

function DocForm({ initialDocs, accountType, onSave, onCancel, saveLabel }: {
  initialDocs: Doc[]; accountType: string; onSave: (docs: DocFormRow[]) => void; onCancel: () => void; saveLabel: string;
}) {
  const preset = ACCOUNT_TYPES[accountType]?.docs || [];
  const presetSet = new Set(preset);
  const allDocIds = Object.keys(ALL_DOCS);

  const buildState = (): DocFormRow[] => {
    const existingMap = new Map(initialDocs.map(d => [d.id, d]));
    const rows: DocFormRow[] = allDocIds.map(id => {
      const existing = existingMap.get(id);
      const def = ALL_DOCS[id];
      return {
        id, label: def.label, icon: def.icon,
        required: existing ? existing.required : true,
        note: existing ? existing.note : "",
        enabled: existing ? true : presetSet.has(id),
        files: existing?.files,
      };
    });
    // Add any custom docs from initialDocs not in ALL_DOCS
    initialDocs.filter(d => !ALL_DOCS[d.id]).forEach(d => rows.push({ ...d, enabled: true }));
    return rows;
  };

  const [docs, setDocs] = useState<DocFormRow[]>(buildState);
  const [newDocLabel, setNewDocLabel] = useState("");

  // Re-apply preset when accountType changes
  useEffect(() => {
    if (initialDocs.length > 0) return; // don't reset when editing
    const newPreset = new Set(ACCOUNT_TYPES[accountType]?.docs || []);
    setDocs(prev => prev.map(d => ALL_DOCS[d.id] ? { ...d, enabled: newPreset.has(d.id) } : d));
  }, [accountType]);

  const addDoc = () => {
    if (!newDocLabel.trim()) return;
    setDocs(prev => [...prev, { id: generateId(), label: newDocLabel.trim(), icon: "📎", required: true, note: "", enabled: true }]);
    setNewDocLabel("");
  };
  const toggle = (i: number, key: keyof DocFormRow, val: unknown) => { setDocs(prev => { const n = [...prev]; n[i] = { ...n[i], [key]: val }; return n; }); };
  const allEnabled = docs.every(d => d.enabled);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: "#1a1a2e" }}>Documentos a solicitar</div>
        <button onClick={() => setDocs(prev => prev.map(d => ({ ...d, enabled: !allEnabled })))} style={{ background: "none", border: "1px solid #ddd", borderRadius: 6, padding: "4px 12px", fontSize: 12, cursor: "pointer", color: "#555" }}>
          {allEnabled ? "Deseleccionar todos" : "Seleccionar todos"}
        </button>
      </div>
      <div style={{ maxHeight: 400, overflowY: "auto", paddingRight: 4 }}>
        {docs.map((doc, i) => {
          const isSection = doc.label.startsWith("──");
          return (
            <div key={doc.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", background: isSection ? "#1a1a2e" : (doc.enabled ? "#fafafa" : "#f3f3f3"), borderRadius: 8, marginBottom: 6, border: "1px solid " + (isSection ? "#1a1a2e" : (doc.enabled ? "#e5e7eb" : "#eee")) }}>
              {!isSection && <input type="checkbox" checked={doc.enabled} onChange={e => toggle(i, "enabled", e.target.checked)} style={{ width: 15, height: 15, flexShrink: 0 }} />}
              {isSection && <span style={{ fontSize: 14 }}>👥</span>}
              <span style={{ fontSize: isSection ? 13 : 16, flexShrink: 0 }}>{isSection ? "" : doc.icon}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: isSection ? 700 : 500, color: isSection ? "white" : (doc.enabled ? "#1a1a2e" : "#aaa"), lineHeight: 1.3 }}>
                {isSection ? "Documentación de accionistas (10%+) y firmantes autorizados" : doc.label}
              </span>
              {!isSection && <>
                <label style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#666", flexShrink: 0 }}>
                  <input type="checkbox" checked={doc.required} disabled={!doc.enabled} onChange={e => toggle(i, "required", e.target.checked)} />Obligatorio
                </label>
                <input value={doc.note} disabled={!doc.enabled} onChange={e => toggle(i, "note", e.target.value)} placeholder="Aclaración" style={{ width: 140, padding: "5px 8px", border: "1px solid #ddd", borderRadius: 6, fontSize: 12, background: doc.enabled ? "white" : "#f0f0f0", flexShrink: 0 }} />
                {!ALL_DOCS[doc.id] && <button onClick={() => setDocs(prev => prev.filter((_, j) => j !== i))} style={{ background: "none", border: "none", color: "#bbb", cursor: "pointer", fontSize: 18, padding: "0 2px", flexShrink: 0 }}>×</button>}
              </>}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <input value={newDocLabel} onChange={e => setNewDocLabel(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addDoc(); }} placeholder="+ Agregar documento personalizado..." style={{ flex: 1, padding: "10px 14px", border: "1.5px dashed #c7c9f0", borderRadius: 8, fontSize: 13, outline: "none", background: "#fafbff" }} />
        <button onClick={addDoc} style={{ background: "#eef0ff", color: "#6366f1", border: "1.5px solid #c7c9f0", padding: "10px 18px", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14 }}>+ Agregar</button>
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
        <button onClick={() => onSave(docs.filter(d => d.enabled))} style={{ background: "#6366f1", color: "white", border: "none", padding: "12px 24px", borderRadius: 8, fontWeight: 700, cursor: "pointer", fontSize: 14 }}>{saveLabel}</button>
        <button onClick={onCancel} style={{ background: "#eee", color: "#555", border: "none", padding: "12px 24px", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 14 }}>Cancelar</button>
      </div>
    </div>
  );
}

// ─── ADMIN PANEL ──────────────────────────────────────────────────────────────
function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [allDocs, setAllDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", account_type: "banesco_personal" });
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [adminUploading, setAdminUploading] = useState<string | null>(null);

  const load = async () => {
    const c = await sbGet("clients", "order=created_at.desc");
    const d = await sbGet("documents", "order=sort_order.asc");
    setClients(c || []);
    setAllDocs((d || []).map((doc: Doc & { files: string | UploadedFile[] }) => ({ ...doc, files: typeof doc.files === "string" ? JSON.parse(doc.files || "[]") : (doc.files || []) })));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const docsForClient = (clientId: string) => allDocs.filter(d => d.client_id === clientId);

  const handleCreate = async (docRows: DocFormRow[]) => {
    if (!form.name.trim()) return;
    setSaving(true);
    const clientId = generateId();
    await sbPost("clients", { id: clientId, name: form.name, description: form.description, account_type: form.account_type, created_at: new Date().toLocaleString("es-AR") });
    for (let i = 0; i < docRows.length; i++) {
      const d = docRows[i];
      await sbPost("documents", { id: d.id, client_id: clientId, label: d.label, icon: d.icon, required: d.required, note: d.note, files: "[]", sort_order: i });
    }
    await load();
    setForm({ name: "", description: "", account_type: "banesco_personal" });
    setShowForm(false);
    setSaving(false);
  };

  const handleEdit = async (docRows: DocFormRow[]) => {
    if (!editing) return;
    setSaving(true);
    await sbDelete("documents", `client_id=eq.${editing}`);
    for (let i = 0; i < docRows.length; i++) {
      const d = docRows[i];
      await sbPost("documents", { id: d.id, client_id: editing, label: d.label, icon: d.icon, required: d.required, note: d.note, files: JSON.stringify(d.files || []), sort_order: i });
    }
    await load();
    setEditing(null);
    setSaving(false);
  };

  const handleDelete = async (clientId: string) => {
    await sbDelete("documents", `client_id=eq.${clientId}`);
    await sbDelete("clients", `id=eq.${clientId}`);
    await load();
    setConfirmDelete(null);
  };

  const handleAdminUpload = async (clientId: string, docId: string, fileList: FileList) => {
    setAdminUploading(docId);
    try {
      const newFiles: UploadedFile[] = [];
      for (let i = 0; i < fileList.length; i++) {
        const { url, name } = await uploadFile(clientId, docId, fileList[i]);
        newFiles.push({ name, url, date: new Date().toLocaleString("es-AR") });
      }
      const doc = allDocs.find(d => d.id === docId)!;
      const updated = [...(doc.files || []), ...newFiles];
      await sbPatch("documents", `id=eq.${docId}`, { files: JSON.stringify(updated) });
      await load();
    } catch (e) { alert("Error al subir el archivo."); }
    setAdminUploading(null);
  };

  const handleAdminRemoveFile = async (docId: string, idx: number) => {
    const doc = allDocs.find(d => d.id === docId)!;
    const updated = doc.files.filter((_, i) => i !== idx);
    await sbPatch("documents", `id=eq.${docId}`, { files: JSON.stringify(updated) });
    await load();
  };

  const copyLink = (clientId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/?c=${clientId}`);
    setCopiedId(clientId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", color: "#888" }}>Cargando...</div>;

  // ── Vista archivos admin
  if (viewing) {
    const client = clients.find(c => c.id === viewing);
    const docs = docsForClient(viewing);
    if (!client) { setViewing(null); return null; }
    const accountType = ACCOUNT_TYPES[client.account_type];
    return (
      <div style={{ minHeight: "100vh", background: "#f7f8fa", fontFamily: "'Segoe UI', sans-serif" }}>
        <div style={{ background: "#1a1a2e", padding: "18px 28px", display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={() => setViewing(null)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13 }}>← Volver</button>
          <div>
            <span style={{ color: "white", fontWeight: 600, fontSize: 18 }}>{client.name}</span>
            {accountType && <span style={{ marginLeft: 10, background: accountType.color, color: "white", fontSize: 11, fontWeight: 600, padding: "2px 10px", borderRadius: 20 }}>{accountType.label}</span>}
          </div>
        </div>
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "32px 24px" }}>
          {docs.map(doc => {
            const isSection = doc.label.startsWith("──");
            if (isSection) return (
              <div key={doc.id} style={{ background: "#1a1a2e", color: "white", borderRadius: 10, padding: "12px 18px", marginBottom: 12, marginTop: 8, fontSize: 13, fontWeight: 700 }}>
                👥 Documentación de accionistas (10%+) y firmantes autorizados
              </div>
            );
            const hasFiles = doc.files?.length > 0;
            return (
              <div key={doc.id} style={{ background: "white", borderRadius: 14, marginBottom: 12, border: "2px solid " + (hasFiles ? "#d1fae5" : "#e5e7eb"), overflow: "hidden" }}>
                <div style={{ padding: "14px 18px", display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ fontSize: 20 }}>{doc.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#1a1a2e", lineHeight: 1.4 }}>{doc.label}</div>
                    {doc.note && <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{doc.note}</div>}
                  </div>
                  <div style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: hasFiles ? "#d1fae5" : "#fef9ec", color: hasFiles ? "#15803d" : "#b45309", whiteSpace: "nowrap" }}>
                    {hasFiles ? `✓ ${doc.files.length} archivo${doc.files.length > 1 ? "s" : ""}` : "Pendiente"}
                  </div>
                </div>
                <div style={{ padding: "0 18px 14px" }}>
                  <FileList files={doc.files || []} onRemove={(idx) => handleAdminRemoveFile(doc.id, idx)} />
                  <UploadArea onFiles={(fl) => handleAdminUpload(viewing, doc.id, fl)} uploading={adminUploading === doc.id} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Editar docs
  if (editing) {
    const client = clients.find(c => c.id === editing);
    if (!client) { setEditing(null); return null; }
    return (
      <div style={{ minHeight: "100vh", background: "#f7f8fa", fontFamily: "'Segoe UI', sans-serif" }}>
        <div style={{ background: "#1a1a2e", padding: "18px 28px", display: "flex", alignItems: "center", gap: 16 }}>
          <button onClick={() => setEditing(null)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontSize: 13 }}>← Volver</button>
          <span style={{ color: "white", fontWeight: 600, fontSize: 18 }}>Editar documentos: {client.name}</span>
        </div>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 24px" }}>
          <div style={{ background: "white", borderRadius: 16, padding: 28, border: "2px solid #6366f1", boxShadow: "0 4px 24px rgba(99,102,241,0.1)" }}>
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 17, color: "#1a1a2e" }}>{client.name}</div>
              <div style={{ fontSize: 12, color: "#aaa", marginTop: 6 }}>⚠️ Los archivos ya recibidos se conservarán.</div>
            </div>
            {saving ? <div style={{ color: "#6366f1", padding: 20 }}>Guardando...</div> :
              <DocForm initialDocs={docsForClient(editing)} accountType={client.account_type} saveLabel="Guardar cambios" onSave={handleEdit} onCancel={() => setEditing(null)} />}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f7f8fa", fontFamily: "'Segoe UI', sans-serif" }}>
      {confirmDelete && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 }}>
          <div style={{ background: "white", borderRadius: 16, padding: 32, width: 360, boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
            <div style={{ fontSize: 28, textAlign: "center", marginBottom: 12 }}>⚠️</div>
            <div style={{ fontWeight: 700, fontSize: 18, textAlign: "center", marginBottom: 8 }}>¿Eliminar cliente?</div>
            <div style={{ fontSize: 13, color: "#666", textAlign: "center", marginBottom: 24 }}>Se eliminará <strong>{clients.find(c => c.id === confirmDelete)?.name}</strong> y todos sus documentos. Esta acción no se puede deshacer.</div>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setConfirmDelete(null)} style={{ flex: 1, background: "#eee", color: "#555", border: "none", padding: "12px", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>Cancelar</button>
              <button onClick={() => handleDelete(confirmDelete)} style={{ flex: 1, background: "#ef4444", color: "white", border: "none", padding: "12px", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>Eliminar</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ background: "#1a1a2e", padding: "24px 32px", color: "white" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 11, color: "#7b7fa3", letterSpacing: 2, textTransform: "uppercase" }}>Panel de administración</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>Mis Clientes</div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setShowForm(true)} style={{ background: "#6366f1", color: "white", border: "none", padding: "12px 22px", borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>+ Nuevo cliente</button>
            <button onClick={onLogout} style={{ background: "rgba(255,255,255,0.1)", color: "white", border: "none", padding: "12px 18px", borderRadius: 10, fontSize: 13, cursor: "pointer" }}>Salir</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "32px 24px" }}>
        {showForm && (
          <div style={{ background: "white", borderRadius: 16, padding: 28, marginBottom: 28, border: "2px solid #6366f1", boxShadow: "0 4px 24px rgba(99,102,241,0.1)" }}>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 20, color: "#1a1a2e" }}>Nuevo cliente</div>

            {/* Tipo de cuenta */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#555", display: "block", marginBottom: 10 }}>TIPO DE CUENTA</label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
                {Object.entries(ACCOUNT_TYPES).map(([key, at]) => (
                  <button key={key} onClick={() => setForm(f => ({ ...f, account_type: key }))}
                    style={{ padding: "10px 14px", borderRadius: 10, border: "2px solid " + (form.account_type === key ? at.color : "#e5e7eb"), background: form.account_type === key ? at.color : "white", color: form.account_type === key ? "white" : "#374151", fontWeight: 600, fontSize: 13, cursor: "pointer", textAlign: "left", transition: "all 0.15s" }}>
                    {at.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#555", display: "block", marginBottom: 6 }}>NOMBRE DEL CLIENTE *</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ej: María González" style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 8, fontSize: 14, boxSizing: "border-box" }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#555", display: "block", marginBottom: 6 }}>DESCRIPCIÓN / NOTA (opcional)</label>
                <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Ej: Referido por Juan" style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 8, fontSize: 14, boxSizing: "border-box" }} />
              </div>
            </div>

            {saving ? <div style={{ color: "#6366f1" }}>Guardando...</div> :
              <DocForm initialDocs={[]} accountType={form.account_type} saveLabel="Crear cliente" onSave={handleCreate} onCancel={() => { setShowForm(false); setForm({ name: "", description: "", account_type: "banesco_personal" }); }} />}
          </div>
        )}

        {clients.length === 0 && !showForm && (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#aaa" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Sin clientes aún</div>
            <div style={{ fontSize: 14 }}>Creá el primer cliente para empezar</div>
          </div>
        )}

        {clients.map((client: Client) => {
          const docs = docsForClient(client.id);
          const total = docs.filter(d => !d.label.startsWith("──")).length;
          const received = docs.filter(d => !d.label.startsWith("──") && d.files?.length > 0).length;
          const pct = total ? Math.round((received / total) * 100) : 0;
          const allDone = received === total && total > 0;
          const at = ACCOUNT_TYPES[client.account_type];
          return (
            <div key={client.id} style={{ background: "white", borderRadius: 14, marginBottom: 16, padding: "20px 24px", border: "1.5px solid " + (allDone ? "#d1fae5" : "#e5e7eb"), boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                    <div style={{ fontWeight: 700, fontSize: 17, color: "#1a1a2e" }}>{client.name}</div>
                    {at && <span style={{ fontSize: 11, fontWeight: 700, background: at.color, color: "white", padding: "2px 10px", borderRadius: 20 }}>{at.label}</span>}
                  </div>
                  {client.description && <div style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>{client.description}</div>}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {docs.filter(d => !d.label.startsWith("──")).map(doc => (
                      <span key={doc.id} style={{ fontSize: 11, padding: "3px 9px", borderRadius: 20, fontWeight: 600, background: doc.files?.length > 0 ? "#d1fae5" : "#fef9ec", color: doc.files?.length > 0 ? "#15803d" : "#b45309" }}>
                        {doc.files?.length > 0 ? "✓" : "⏳"} {doc.label.length > 25 ? doc.label.slice(0, 25) + "…" : doc.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ textAlign: "center", minWidth: 72 }}>
                  <div style={{ fontSize: 26, fontWeight: 800, color: allDone ? "#16a34a" : "#6366f1" }}>{pct}%</div>
                  <div style={{ fontSize: 11, color: "#aaa" }}>{received}/{total}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <button onClick={() => copyLink(client.id)} style={{ background: copiedId === client.id ? "#d1fae5" : "#f3f4f6", color: copiedId === client.id ? "#15803d" : "#374151", border: "1px solid #e5e7eb", padding: "9px 14px", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 12, whiteSpace: "nowrap" }}>
                    {copiedId === client.id ? "✓ Copiado" : "📋 Copiar link"}
                  </button>
                  <button onClick={() => setViewing(client.id)} style={{ background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", padding: "9px 14px", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>📁 Ver archivos</button>
                  <button onClick={() => setEditing(client.id)} style={{ background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", padding: "9px 14px", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>✏️ Editar docs</button>
                  <button onClick={() => setConfirmDelete(client.id)} style={{ background: "#fff5f5", color: "#ef4444", border: "1px solid #fecaca", padding: "9px 14px", borderRadius: 8, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>🗑️ Eliminar</button>
                </div>
              </div>
              <div style={{ marginTop: 12, padding: "8px 12px", background: "#f8f9ff", borderRadius: 8, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, color: "#888" }}>Link del cliente:</span>
                <span style={{ fontSize: 12, color: "#6366f1", fontFamily: "monospace", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{window.location.origin}/?c={client.id}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const clientId = params.get("c");
  const [authed, setAuthed] = useState(() => sessionStorage.getItem("admin_auth") === "1");
  if (clientId) return <ClientView clientId={clientId} />;
  if (!authed) return <LoginScreen onLogin={() => setAuthed(true)} />;
  return <AdminPanel onLogout={() => { sessionStorage.removeItem("admin_auth"); setAuthed(false); }} />;
}
