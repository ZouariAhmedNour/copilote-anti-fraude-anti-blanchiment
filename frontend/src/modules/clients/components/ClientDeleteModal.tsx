/**
 * ClientDeleteModal — Confirmation modal for irreversible deletion.
 */
import { Button } from "@/components/ui"
import { colors, radius, shadows } from "@/theme/tokens"
import type { ClientResponseDto } from "../api/clients.api"

interface ClientDeleteModalProps {
  client: ClientResponseDto | null
  loading: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ClientDeleteModal({
  client,
  loading,
  onCancel,
  onConfirm,
}: ClientDeleteModalProps) {
  if (!client) return null

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 z-[100] animate-fade-in"
      style={{ background: "rgba(11,18,32,0.85)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        className="flex flex-col w-full animate-fade-in"
        style={{
          maxWidth: 460,
          background: colors.bgElevated,
          border: `1px solid ${colors.borderSubtle}`,
          borderRadius: radius.xl,
          boxShadow: shadows.modal,
          padding: 24,
          gap: 16,
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-base" style={{ color: colors.textPrimary }}>
            Confirmer la suppression
          </h2>
          <button
            onClick={onCancel}
            className="btn-icon"
            aria-label="Fermer"
            style={{ color: colors.textMuted, cursor: "pointer", background: "none", border: "none" }}
          >
            ✕
          </button>
        </div>

        <div
          className="flex items-center gap-3 p-3.5 rounded-xl"
          style={{ background: colors.dangerBg, border: `1px solid ${colors.danger}25` }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: colors.danger,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "bold",
              fontSize: 16,
              flexShrink: 0,
            }}
          >
            !
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: colors.danger, margin: 0 }}>
              Action irréversible
            </p>
            <p className="text-xs" style={{ color: colors.textMuted, margin: "2px 0 0" }}>
              Le compte client et ses données d'accès associées seront supprimés.
            </p>
          </div>
        </div>

        <p className="text-sm" style={{ color: colors.textSecondary, margin: 0, lineHeight: 1.5 }}>
          Êtes-vous sûr de vouloir supprimer définitivement le client{" "}
          <strong style={{ color: colors.textPrimary }}>
            {client.firstName} {client.lastName}
          </strong>{" "}
          ({client.email}) ?
        </p>

        <div className="flex gap-2 justify-end pt-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Annuler
          </Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>
            Supprimer définitivement
          </Button>
        </div>
      </div>
    </div>
  )
}
