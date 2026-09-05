package com.copilote.antifraud.backend.investigation.enums;

/**
 * Cycle de vie d'un dossier d'investigation.
 *
 * <p>La distinction vivant / clos n'est pas cosmetique : elle pilote
 * l'index unique partiel {@code uq_investigation_case_open_client}, qui
 * interdit deux dossiers vivants pour le meme client. Toute modification de
 * {@link #isTerminal()} doit donc etre repercutee dans la clause WHERE de cet
 * index par une nouvelle migration, sinon la regle metier et la contrainte de
 * base divergent silencieusement.</p>
 *
 * <p>{@code ESCALATED} est deliberement NON terminal : un dossier transmis au
 * responsable conformite est toujours en cours de traitement, et une nouvelle
 * alerte sur ce client doit continuer a le rejoindre plutot que d'ouvrir un
 * second dossier en parallele.</p>
 */
public enum InvestigationStatus {

    /** Ouvert automatiquement par une alerte, personne ne l'a encore pris. */
    OPEN("Ouvert", false),

    /** Un analyste l'a pris en charge. */
    IN_REVIEW("En cours d'analyse", false),

    /** Transmis a la conformite pour decision ou declaration. */
    ESCALATED("Escalade", false),

    /** Cloture : la fraude ou le blanchiment est retenu. */
    CLOSED_CONFIRMED("Cloture - suspicion confirmee", true),

    /** Cloture : rien a retenir, les alertes etaient des faux positifs. */
    CLOSED_DISMISSED("Cloture - non fonde", true);

    private final String label;
    private final boolean terminal;

    InvestigationStatus(String label, boolean terminal) {
        this.label = label;
        this.terminal = terminal;
    }

    /** Libelle francais, affichable tel quel. */
    public String getLabel() {
        return label;
    }

    /** Vrai si le dossier est clos : il n'accueille plus de nouvelle alerte. */
    public boolean isTerminal() {
        return terminal;
    }

    /** Statuts qui interdisent l'ouverture d'un second dossier pour le client. */
    public static java.util.List<InvestigationStatus> liveStatuses() {
        return java.util.List.of(OPEN, IN_REVIEW, ESCALATED);
    }
}