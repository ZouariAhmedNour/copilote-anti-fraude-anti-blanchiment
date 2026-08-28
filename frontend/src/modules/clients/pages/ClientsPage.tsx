import { useState, useMemo } from "react"
import {
  PageHeader,
  StatCard,
  Card,
  Button,
  Avatar,
  EmptyState,
  AlertBanner,
  Skeleton,
  SectionHeader,
} from "@/components/ui"
import { pageWrap, grid4 } from "@/styles/layouts"
import { colors, gradients, shadows, radius } from "@/theme/tokens"
import {
  useClients,
  useSearchClients,
  useCreateClient,
  useUpdateClient,
  useDeleteClient,
} from "../hooks/useClients"
import type { ClientResponseDto, ClientRequestDto } from "../api/clients.api"
import axios from "axios"

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
}

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === "string") return data
    if (data?.message) return data.message
    if (data?.error) return data.error
    return `Erreur ${err.response?.status ?? "réseau"}`
  }
  if (err instanceof Error) return err.message
  return "Une erreur inattendue est survenue."
}

type ClientStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING"
const STATUS_COLORS: Record<ClientStatus, string> = {
  ACTIVE: colors.success,
  INACTIVE: colors.textMuted,
  SUSPENDED: colors.danger,
  PENDING: colors.warning,
}
const STATUS_LABELS: Record<ClientStatus, string> = {
  ACTIVE: "Actif",
  INACTIVE: "Inactif",
  SUSPENDED: "Suspendu",
  PENDING: "En attente",
}

function ClientStatusBadge({ status }: { status?: string }) {
  const s = (status as ClientStatus) ?? "PENDING"
  const c = STATUS_COLORS[s] ?? colors.textMuted
  return (
    <span
      className="badge"
      style={{ background: `${c}18`, color: c, display: "inline-flex", alignItems: "center", gap: 5 }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: c }} />
      {STATUS_LABELS[s] ?? s}
    </span>
  )
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icons = {
  Users: () => (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Active: () => (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  Search: () => (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Plus: () => (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Edit: () => (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Delete: () => (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
    </svg>
  ),
  Eye: () => (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Close: () => (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Refresh: () => (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
    </svg>
  ),
  Phone: () => (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.68A2 2 0 012 .18h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
    </svg>
  ),
  Mail: () => (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Id: () => (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  ),
}

// ─── Form input style ──────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  background: colors.bgBase,
  border: `1px solid ${colors.borderSubtle}`,
  borderRadius: radius.md,
  color: colors.textPrimary,
  fontSize: 14,
  outline: "none",
  transition: "border-color 200ms",
}

// ─── Field ────────────────────────────────────────────────────────────────────
function Field({
  label, id, required, children, hint,
}: {
  label: string; id: string; required?: boolean; children: React.ReactNode; hint?: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium" style={{ color: colors.textMuted }}>
        {label}{required && <span style={{ color: colors.danger }}> *</span>}
      </label>
      {children}
      {hint && <p className="text-xs" style={{ color: colors.textFaint }}>{hint}</p>}
    </div>
  )
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function Modal({ title, onClose, children, width = 520 }: {
  title: string; onClose: () => void; children: React.ReactNode; width?: number
}) {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: "rgba(11,18,32,0.85)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: width,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          maxHeight: "90vh",
          overflow: "hidden",
        }}
      >
        <div
          className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
        >
          <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>{title}</h2>
          <button onClick={onClose} className="btn-icon" aria-label="Fermer"><Icons.Close /></button>
        </div>
        <div
          className="overflow-y-auto flex-1 px-6 py-5"
          style={{ scrollbarWidth: "thin", scrollbarColor: `${colors.borderMedium} transparent` }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── Client Form with full Tunisian & Backend Validators ────────────────────────
function ClientForm({
  form,
  onChange,
  isEdit = false,
}: {
  form: ClientRequestDto
  onChange: (f: ClientRequestDto) => void
  isEdit?: boolean
}) {
  const set = (k: keyof ClientRequestDto, v: any) => onChange({ ...form, [k]: v })

  return (
    <div className="flex flex-col gap-3.5">
      {/* Prénom & Nom */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Prénom" id="cf-firstName" required hint="Max 100 caractères">
          <input
            id="cf-firstName"
            style={inputStyle}
            value={form.firstName}
            onChange={(e) => set("firstName", e.target.value)}
            placeholder="Ex: Ahmed"
          />
        </Field>
        <Field label="Nom de famille" id="cf-lastName" required hint="Max 100 caractères">
          <input
            id="cf-lastName"
            style={inputStyle}
            value={form.lastName}
            onChange={(e) => set("lastName", e.target.value)}
            placeholder="Ex: Ben Ali"
          />
        </Field>
      </div>

      {/* Email */}
      <Field label="Adresse e-mail" id="cf-email" required hint="Format email valide">
        <input
          id="cf-email"
          type="email"
          style={inputStyle}
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder="ahmed.benali@example.com"
        />
      </Field>

      {/* CIN & Téléphone (Règles Tunisie) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field
          label="N° Carte d'Identité (CIN)"
          id="cf-identity"
          required
          hint="Exactement 8 chiffres (ex: 08123456)"
        >
          <input
            id="cf-identity"
            maxLength={8}
            style={inputStyle}
            value={form.identityNumber}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "")
              set("identityNumber", val)
            }}
            placeholder="12345678"
          />
        </Field>

        <Field
          label="Téléphone (Tunisie)"
          id="cf-phone"
          required
          hint="Format: +216 XX XXX XXX"
        >
          <input
            id="cf-phone"
            type="tel"
            style={inputStyle}
            value={form.phoneNumber}
            onChange={(e) => set("phoneNumber", e.target.value)}
            placeholder="+216 20 123 456"
          />
        </Field>
      </div>

      {/* Date de naissance & Nationalité */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field
          label="Date de naissance"
          id="cf-dob"
          required
          hint="Date dans le passé"
        >
          <input
            id="cf-dob"
            type="date"
            max={new Date().toISOString().split("T")[0]}
            style={inputStyle}
            value={form.dateOfBirth}
            onChange={(e) => set("dateOfBirth", e.target.value)}
          />
        </Field>

        <Field label="Nationalité" id="cf-nationality" required>
          <input
            id="cf-nationality"
            style={inputStyle}
            value={form.nationality}
            onChange={(e) => set("nationality", e.target.value)}
            placeholder="Ex: Tunisienne"
          />
        </Field>
      </div>

      {/* Adresse */}
      <Field label="Adresse de résidence" id="cf-address" required hint="Rue, Ville, Code Postal">
        <input
          id="cf-address"
          style={inputStyle}
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
          placeholder="Ex: 12 Avenue Habib Bourguiba, Tunis"
        />
      </Field>

      {/* Mot de passe (Keycloak) — Requis uniquement à la création */}
      {!isEdit && (
        <Field
          label="Mot de passe initial (Compte Client)"
          id="cf-password"
          required
          hint="Min. 8 caractères (crée l'accès Keycloak)"
        >
          <input
            id="cf-password"
            type="password"
            style={inputStyle}
            value={form.password ?? ""}
            onChange={(e) => set("password", e.target.value)}
            placeholder="••••••••"
          />
        </Field>
      )}

      {/* Score de risque initial & Statut */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Score de risque (0 - 100)" id="cf-risk">
          <input
            id="cf-risk"
            type="number"
            min="0"
            max="100"
            step="0.1"
            style={inputStyle}
            value={form.riskScore ?? 0}
            onChange={(e) => set("riskScore", parseFloat(e.target.value) || 0)}
          />
        </Field>
        <Field label="Statut" id="cf-status">
          <select
            id="cf-status"
            style={{ ...inputStyle, cursor: "pointer" }}
            value={form.status ?? "ACTIVE"}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="ACTIVE">Actif</option>
            <option value="PENDING">En attente</option>
            <option value="INACTIVE">Inactif</option>
            <option value="SUSPENDED">Suspendu</option>
          </select>
        </Field>
      </div>
    </div>
  )
}

// ─── Delete Confirm ───────────────────────────────────────────────────────────
function DeleteConfirm({ client, loading, onConfirm, onCancel }: {
  client: ClientResponseDto; loading: boolean; onConfirm: () => void; onCancel: () => void
}) {
  return (
    <Modal title="Confirmer la suppression" onClose={onCancel} width={440}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: colors.dangerBg, border: `1px solid ${colors.danger}22` }}>
          <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.danger} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div>
            <p className="text-sm font-semibold" style={{ color: colors.danger }}>Action irréversible</p>
            <p className="text-xs mt-0.5" style={{ color: colors.textMuted }}>Cette action ne peut pas être annulée.</p>
          </div>
        </div>
        <p className="text-sm" style={{ color: colors.textSecondary }}>
          Vous allez supprimer{" "}
          <strong style={{ color: colors.textPrimary }}>{client.firstName} {client.lastName}</strong>{" "}
          ({client.email}). Toutes ses données associées seront perdues.
        </p>
        <div className="flex gap-2 justify-end pt-2">
          <Button variant="secondary" onClick={onCancel}>Annuler</Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>Supprimer définitivement</Button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Client Detail ────────────────────────────────────────────────────────────
function ClientDetail({ client, onClose, onEdit, onDelete }: {
  client: ClientResponseDto; onClose: () => void; onEdit: () => void; onDelete: () => void
}) {
  const initials = `${client.firstName?.[0] ?? ""}${client.lastName?.[0] ?? ""}`.toUpperCase()
  const info = [
    { icon: <Icons.Mail />, label: "Email", value: client.email },
    { icon: <Icons.Phone />, label: "Téléphone", value: client.phoneNumber || "—" },
    { icon: <Icons.Id />, label: "N° identité", value: client.identityNumber || "—" },
    { icon: <Icons.Users />, label: "ID client", value: `#${client.id}` },
  ]
  return (
    <Modal title="Fiche client" onClose={onClose} width={560}>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold flex-shrink-0"
            style={{ background: gradients.brand, color: "#fff" }}
          >
            {initials || "C"}
          </div>
          <div>
            <h3 className="text-lg font-bold" style={{ color: colors.textPrimary }}>{client.firstName} {client.lastName}</h3>
            <p className="text-sm" style={{ color: colors.textMuted }}>{client.email}</p>
            <div className="mt-1"><ClientStatusBadge status={client.status} /></div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4 rounded-xl" style={{ background: colors.bgBase, border: `1px solid ${colors.borderSubtle}` }}>
          {info.map(({ icon, label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5" style={{ color: colors.textFaint }}>
                {icon}<span className="text-xs">{label}</span>
              </div>
              <p className="text-sm font-medium" style={{ color: colors.textPrimary }}>{value}</p>
            </div>
          ))}
        </div>

        <p className="text-xs" style={{ color: colors.textFaint }}>Créé le {formatDate(client.createdAt)}</p>

        <div className="flex gap-2 justify-end" style={{ borderTop: `1px solid ${colors.borderSubtle}`, paddingTop: 16 }}>
          <Button variant="danger" size="sm" leftIcon={<Icons.Delete />} onClick={onDelete}>Supprimer</Button>
          <Button variant="primary" size="sm" leftIcon={<Icons.Edit />} onClick={onEdit}>Modifier</Button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Pagination ───────────────────────────────────────────────────────────────
function Pagination({ page, totalPages, onPrev, onNext }: {
  page: number; totalPages: number; onPrev: () => void; onNext: () => void
}) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between pt-3" style={{ borderTop: `1px solid ${colors.borderSubtle}` }}>
      <p className="text-xs" style={{ color: colors.textMuted }}>Page {page + 1} sur {totalPages}</p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={onPrev} disabled={page === 0}>← Précédent</Button>
        <Button variant="secondary" size="sm" onClick={onNext} disabled={page >= totalPages - 1}>Suivant →</Button>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const PAGE_SIZE = 10
const emptyForm: ClientRequestDto = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "+216 ",
  identityNumber: "",
  dateOfBirth: "",
  nationality: "Tunisienne",
  address: "",
  password: "",
  riskScore: 0.0,
  status: "ACTIVE",
}

export default function ClientsPage() {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<ClientResponseDto | null>(null)
  const [detailClient, setDetailClient] = useState<ClientResponseDto | null>(null)
  const [clientToDelete, setClientToDelete] = useState<ClientResponseDto | null>(null)

  const [notification, setNotification] = useState<{
    type: "success" | "danger" | "warning" | "info"; title: string; message?: string
  } | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState<ClientRequestDto>(emptyForm)
  const [editForm, setEditForm] = useState<ClientRequestDto>(emptyForm)

  // Debounce search
  let debounceTimer: ReturnType<typeof setTimeout>
  const handleSearchChange = (val: string) => {
    setSearch(val)
    setPage(0)
    clearTimeout(debounceTimer)
    debounceTimer = setTimeout(() => setDebouncedSearch(val.trim()), 400)
  }

  const isSearching = debouncedSearch.length > 0
  const listQuery = useClients(page, PAGE_SIZE, { enabled: !isSearching })
  const searchQuery = useSearchClients(debouncedSearch, page, PAGE_SIZE)
  const activeQuery = isSearching ? searchQuery : listQuery

  const rawClients: ClientResponseDto[] = activeQuery.data?.content ?? []
  const totalPages = activeQuery.data?.totalPages ?? 0
  const totalElements = activeQuery.data?.totalElements ?? 0

  const createMutation = useCreateClient()
  const updateMutation = useUpdateClient()
  const deleteMutation = useDeleteClient()

  const clients = useMemo(
    () => (statusFilter === "ALL" ? rawClients : rawClients.filter((c) => c.status === statusFilter)),
    [rawClients, statusFilter]
  )

  const activeCount = rawClients.filter((c) => c.status === "ACTIVE").length
  const pendingCount = rawClients.filter((c) => c.status === "PENDING").length

  const showNotif = (type: "success" | "danger", title: string, message?: string) => {
    setNotification({ type, title, message })
    setTimeout(() => setNotification(null), 4000)
  }

  // ── Validation Client Form ──
  const validateForm = (form: ClientRequestDto, isEdit = false): string | null => {
    if (!form.firstName.trim()) return "Le prénom est obligatoire (max 100 caractères)."
    if (!form.lastName.trim()) return "Le nom de famille est obligatoire (max 100 caractères)."
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      return "Une adresse email valide est obligatoire."
    }
    // Validation CIN Tunisie : exactement 8 chiffres
    if (!/^[0-9]{8}$/.test(form.identityNumber.trim())) {
      return "Le numéro de CIN doit comporter exactement 8 chiffres (ex: 08123456)."
    }
    // Validation Téléphone Tunisie : +216 ou 8 chiffres
    const cleanPhone = form.phoneNumber.replace(/[\s\-]/g, "")
    if (!/^(\+216|216)?[245973][0-9]{7}$/.test(cleanPhone)) {
      return "Le numéro de téléphone doit être un numéro tunisien valide (+216 XX XXX XXX)."
    }
    if (!form.dateOfBirth) return "La date de naissance est obligatoire."
    const dob = new Date(form.dateOfBirth)
    if (isNaN(dob.getTime()) || dob >= new Date()) {
      return "La date de naissance doit être valide et située dans le passé."
    }
    if (!form.nationality.trim()) return "La nationalité est obligatoire."
    if (!form.address.trim()) return "L'adresse de résidence est obligatoire."
    if (!isEdit && (!form.password || form.password.length < 8)) {
      return "Le mot de passe initial doit comporter au moins 8 caractères."
    }
    return null
  }

  const handleCreate = async () => {
    setFormError(null)
    const err = validateForm(createForm, false)
    if (err) {
      setFormError(err)
      return
    }
    try {
      await createMutation.mutateAsync(createForm)
      setIsCreateOpen(false)
      setCreateForm(emptyForm)
      showNotif("success", "Client créé", `${createForm.firstName} ${createForm.lastName} a été enregistré avec succès.`)
    } catch (err) {
      setFormError(extractErrorMessage(err))
    }
  }

  const openEdit = (client: ClientResponseDto) => {
    setDetailClient(null)
    setEditingClient(client)
    setEditForm({
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phoneNumber: client.phoneNumber ?? "+216 ",
      identityNumber: client.identityNumber ?? "",
      dateOfBirth: client.dateOfBirth ? client.dateOfBirth.split("T")[0] : "",
      nationality: client.nationality ?? "Tunisienne",
      address: client.address ?? "",
      riskScore: client.riskScore ?? 0.0,
      status: client.status ?? "ACTIVE",
    })
    setFormError(null)
  }

  const handleUpdate = async () => {
    if (!editingClient) return
    setFormError(null)
    const err = validateForm(editForm, true)
    if (err) {
      setFormError(err)
      return
    }
    try {
      await updateMutation.mutateAsync({ id: editingClient.id, data: editForm })
      showNotif("success", "Client mis à jour", `${editForm.firstName} ${editForm.lastName} a été modifié.`)
      setEditingClient(null)
    } catch (err) {
      setFormError(extractErrorMessage(err))
    }
  }

  const handleDelete = async () => {
    if (!clientToDelete) return
    try {
      await deleteMutation.mutateAsync(clientToDelete.id)
      showNotif("success", "Client supprimé", `${clientToDelete.firstName} ${clientToDelete.lastName} a été supprimé.`)
      setClientToDelete(null)
      setDetailClient(null)
    } catch (err) {
      showNotif("danger", "Erreur de suppression", extractErrorMessage(err))
      setClientToDelete(null)
    }
  }

  return (
    <div className={pageWrap}>
      {notification && (
        <AlertBanner type={notification.type} title={notification.title} message={notification.message} onClose={() => setNotification(null)} />
      )}

      <PageHeader
        title="Gestion des Clients"
        subtitle="Enregistrez, consultez et gérez les clients bancaires. Accès réservé aux agents."
        breadcrumb={["TrustGuard", "Clients"]}
        actions={
          <>
            <Button variant="secondary" size="sm" leftIcon={<Icons.Refresh />} loading={activeQuery.isFetching} onClick={() => activeQuery.refetch()}>
              Actualiser
            </Button>
            <Button
              id="create-client-btn"
              variant="primary"
              size="sm"
              leftIcon={<Icons.Plus />}
              onClick={() => { setIsCreateOpen(true); setFormError(null); setCreateForm(emptyForm) }}
            >
              Nouveau client
            </Button>
          </>
        }
      />

      <div className={grid4}>
        <StatCard label="Total clients" value={activeQuery.isLoading ? "..." : totalElements.toLocaleString("fr-FR")} color={colors.teal} icon={<Icons.Users />} loading={activeQuery.isLoading} />
        <StatCard label="Actifs (page actuelle)" value={activeQuery.isLoading ? "..." : activeCount} color={colors.success} icon={<Icons.Active />} loading={activeQuery.isLoading} />
        <StatCard label="En attente (page actuelle)" value={activeQuery.isLoading ? "..." : pendingCount} color={colors.warning} loading={activeQuery.isLoading} />
        <StatCard label="Résultats affichés" value={activeQuery.isLoading ? "..." : clients.length} color={colors.info} loading={activeQuery.isLoading} />
      </div>

      <Card>
        <SectionHeader
          title="Liste des clients"
          subtitle={debouncedSearch ? `Résultats pour "${debouncedSearch}" — ${totalElements} trouvé(s)` : `${totalElements} client(s) enregistré(s)`}
        />

        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: colors.textFaint }}>
              <Icons.Search />
            </span>
            <input
              id="client-search"
              placeholder="Rechercher par nom de famille..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              style={{ ...inputStyle, paddingLeft: 36 }}
            />
          </div>
          <select
            id="client-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ ...inputStyle, width: "auto", minWidth: 150, cursor: "pointer" }}
          >
            <option value="ALL">Tous les statuts</option>
            <option value="ACTIVE">Actif</option>
            <option value="PENDING">En attente</option>
            <option value="INACTIVE">Inactif</option>
            <option value="SUSPENDED">Suspendu</option>
          </select>
        </div>

        {activeQuery.isError && (
          <div className="flex items-center gap-3 p-4 rounded-xl mb-4" style={{ background: colors.dangerBg, border: `1px solid ${colors.danger}22` }}>
            <p className="text-sm" style={{ color: colors.danger }}>
              {extractErrorMessage(activeQuery.error)} —{" "}
              <button className="underline" onClick={() => activeQuery.refetch()} style={{ color: colors.danger }}>Réessayer</button>
            </p>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl" style={{ border: `1px solid ${colors.borderSubtle}` }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: colors.bgBase, borderBottom: `1px solid ${colors.borderSubtle}` }}>
                {["Client", "Email", "Téléphone", "N° identité", "Statut", "Créé le", "Actions"].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold uppercase tracking-wider px-4 py-3" style={{ color: colors.textFaint, whiteSpace: "nowrap" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeQuery.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton height="0.875rem" width={j === 0 ? "140px" : j === 6 ? "80px" : "100px"} />
                      </td>
                    ))}
                  </tr>
                ))}

              {!activeQuery.isLoading && clients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12">
                    <EmptyState
                      title={debouncedSearch ? "Aucun client trouvé" : "Aucun client enregistré"}
                      desc={debouncedSearch ? `Aucun résultat pour "${debouncedSearch}".` : `Cliquez sur "Nouveau client" pour commencer.`}
                      icon={<Icons.Users />}
                      action={!debouncedSearch ? (
                        <Button variant="primary" size="sm" leftIcon={<Icons.Plus />} onClick={() => setIsCreateOpen(true)}>Nouveau client</Button>
                      ) : undefined}
                    />
                  </td>
                </tr>
              )}

              {!activeQuery.isLoading && clients.map((client) => (
                <tr
                  key={client.id}
                  id={`client-row-${client.id}`}
                  style={{ borderBottom: `1px solid ${colors.borderSubtle}`, transition: "background 150ms" }}
                  className="hover:bg-[#111D33] cursor-pointer"
                  onClick={() => setDetailClient(client)}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={`${client.firstName} ${client.lastName}`} size="sm" color={colors.teal} />
                      <div>
                        <p className="text-sm font-medium" style={{ color: colors.textPrimary }}>{client.firstName} {client.lastName}</p>
                        <p className="text-xs" style={{ color: colors.textFaint }}>#{client.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><p className="text-sm" style={{ color: colors.textSecondary }}>{client.email}</p></td>
                  <td className="px-4 py-3"><p className="text-sm" style={{ color: colors.textMuted }}>{client.phoneNumber || "—"}</p></td>
                  <td className="px-4 py-3">
                    <code className="text-xs px-2 py-0.5 rounded" style={{ background: colors.bgBase, color: colors.textSecondary }}>
                      {client.identityNumber || "—"}
                    </code>
                  </td>
                  <td className="px-4 py-3"><ClientStatusBadge status={client.status} /></td>
                  <td className="px-4 py-3"><p className="text-xs" style={{ color: colors.textFaint }}>{formatDate(client.createdAt)}</p></td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1">
                      <button id={`view-client-${client.id}`} className="btn-icon" title="Voir" onClick={() => setDetailClient(client)} style={{ color: colors.textMuted }}>
                        <Icons.Eye />
                      </button>
                      <button id={`edit-client-${client.id}`} className="btn-icon" title="Modifier" onClick={() => openEdit(client)} style={{ color: colors.info }}>
                        <Icons.Edit />
                      </button>
                      <button id={`delete-client-${client.id}`} className="btn-icon" title="Supprimer" onClick={() => setClientToDelete(client)} style={{ color: colors.danger }}>
                        <Icons.Delete />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Pagination page={page} totalPages={totalPages} onPrev={() => setPage((p) => Math.max(0, p - 1))} onNext={() => setPage((p) => p + 1)} />
      </Card>

      {/* Modal: Créer */}
      {isCreateOpen && (
        <Modal title="Nouveau client" onClose={() => setIsCreateOpen(false)}>
          <div className="flex flex-col gap-4">
            {formError && <div className="p-3 rounded-lg text-sm" style={{ background: colors.dangerBg, color: colors.danger }}>{formError}</div>}
            <ClientForm form={createForm} onChange={setCreateForm} />
            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: `1px solid ${colors.borderSubtle}` }}>
              <Button variant="secondary" onClick={() => setIsCreateOpen(false)}>Annuler</Button>
              <Button id="submit-create-client" variant="primary" loading={createMutation.isPending} onClick={handleCreate}>Créer le client</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Éditer */}
      {editingClient && (
        <Modal title={`Modifier — ${editingClient.firstName} ${editingClient.lastName}`} onClose={() => setEditingClient(null)}>
          <div className="flex flex-col gap-4">
            {formError && <div className="p-3 rounded-lg text-sm" style={{ background: colors.dangerBg, color: colors.danger }}>{formError}</div>}
            <ClientForm form={editForm} onChange={setEditForm} />
            <div className="flex gap-2 justify-end pt-3" style={{ borderTop: `1px solid ${colors.borderSubtle}` }}>
              <Button variant="secondary" onClick={() => setEditingClient(null)}>Annuler</Button>
              <Button id="submit-update-client" variant="primary" loading={updateMutation.isPending} onClick={handleUpdate}>Enregistrer</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Détail */}
      {detailClient && !editingClient && !clientToDelete && (
        <ClientDetail
          client={detailClient}
          onClose={() => setDetailClient(null)}
          onEdit={() => openEdit(detailClient)}
          onDelete={() => { setClientToDelete(detailClient); setDetailClient(null) }}
        />
      )}

      {/* Modal: Suppression */}
      {clientToDelete && (
        <DeleteConfirm
          client={clientToDelete}
          loading={deleteMutation.isPending}
          onConfirm={handleDelete}
          onCancel={() => setClientToDelete(null)}
        />
      )}
    </div>
  )
}
