/**
 * ClientDetailModal — Pure presentational modal displaying full client details.
 */
import { Button } from "@/components/ui"
import { colors, gradients, radius, shadows } from "@/theme/tokens"
import type { ClientResponseDto } from "../api/clients.api"

interface ClientDetailModalProps {
  client: ClientResponseDto
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  canManage?: boolean
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—"
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Actif",
  INACTIVE: "Inactif",
  SUSPENDED: "Suspendu",
  PENDING: "En attente",
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: colors.success,
  INACTIVE: colors.textMuted,
  SUSPENDED: colors.danger,
  PENDING: colors.warning,
}

export function ClientDetailModal({
  client,
  onClose,
  onEdit,
  onDelete,
  canManage = true,
}: ClientDetailModalProps) {
  const initials = `${client.firstName?.[0] ?? ""}${client.lastName?.[0] ?? ""}`.toUpperCase()
  const status = client.status ?? "PENDING"
  const statusColor = STATUS_COLORS[status] ?? colors.textMuted

  const infoFields = [
    { label: "Adresse e-mail", value: client.email },
    { label: "Numéro de téléphone", value: client.phoneNumber || "—" },
    { label: "N° Carte d'identité (CIN)", value: client.identityNumber || "—" },
    { label: "Nationalité", value: client.nationality || "—" },
    { label: "Date de naissance", value: formatDate(client.dateOfBirth) },
    { label: "Score de risque AML", value: `${client.riskScore ?? 0}/100` },
    { label: "Adresse de résidence", value: client.address || "—", fullWidth: true },
  ]

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: "rgba(11,18,32,0.85)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: 580,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          maxHeight: "90vh",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}
        >
          <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>
            Fiche Client #{client.id}
          </h2>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fermer"
            style={{ color: colors.textMuted, cursor: "pointer", background: "none", border: "none" }}
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto px-6 py-5 flex flex-col gap-5">
          {/* Identity Header */}
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold flex-shrink-0"
              style={{ background: gradients.brand, color: "#fff" }}
            >
              {initials || "C"}
            </div>
            <div>
              <h3 className="text-lg font-bold" style={{ color: colors.textPrimary }}>
                {client.firstName} {client.lastName}
              </h3>
              <p className="text-sm" style={{ color: colors.textMuted }}>{client.email}</p>
              <div className="mt-1">
                <span
                  style={{
                    background: `${statusColor}18`,
                    color: statusColor,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "3px 8px",
                    borderRadius: radius.full,
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor }} />
                  {STATUS_LABELS[status] ?? status}
                </span>
              </div>
            </div>
          </div>

          {/* Keycloak Account ID */}
          {client.keycloakId && (
            <div
              className="p-3 rounded-lg flex items-center justify-between text-xs"
              style={{ background: colors.bgBase, border: `1px solid ${colors.borderSubtle}` }}
            >
              <span style={{ color: colors.textFaint }}>Identifiant d'accès (Keycloak) :</span>
              <span className="font-mono font-medium" style={{ color: colors.teal }}>
                {client.keycloakId}
              </span>
            </div>
          )}

          {/* Details Grid */}
          <div
            className="grid grid-cols-2 gap-3.5 p-4 rounded-xl"
            style={{ background: colors.bgBase, border: `1px solid ${colors.borderSubtle}` }}
          >
            {infoFields.map((field) => (
              <div
                key={field.label}
                className={`flex flex-col gap-1 ${field.fullWidth ? "col-span-2" : ""}`}
              >
                <span className="text-xs" style={{ color: colors.textFaint }}>
                  {field.label}
                </span>
                <p className="text-sm font-medium" style={{ color: colors.textPrimary }}>
                  {field.value}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs" style={{ color: colors.textFaint }}>
            Client enregistré le {formatDate(client.createdAt || client.creationDate)}
          </p>

          {/* Footer Actions */}
          <div
            className="flex gap-2 justify-end pt-3"
            style={{ borderTop: `1px solid ${colors.borderSubtle}` }}
          >
            <Button variant="secondary" onClick={onClose}>
              Fermer
            </Button>
            {canManage && (
              <>
                <Button variant="danger" onClick={onDelete}>
                  Supprimer
                </Button>
                <Button variant="primary" onClick={onEdit}>
                  Modifier
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
