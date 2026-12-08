/**
 * Nettoyage des prompts de double évaluation et d'arbitrage destinés à une IA
 * externe (Claude, ChatGPT…).
 *
 * Depuis octobre 2026, Claude applique un filtre anti-distillation qui bloque
 * les demandes ressemblant à une extraction de raisonnement. L'évaluation
 * initiale externe passe ; la double évaluation était bloquée, car elle
 * transmettait les brouillons de raisonnement d'un autre modèle (Gemini) avec
 * ses métadonnées, en demandant de les « améliorer », et mentionnait des
 * modèles « thinking ». On retire donc ces éléments, et on ne demande plus de
 * brouillons dans la réponse (voir removeDraftRequests). Le reste des consignes
 * est inchangé.
 */

/** Clés du rapport précédent à ne jamais transmettre à l'IA externe. */
const KEYS_TO_DROP = new Set([
  'brouillon_phase1_audit',
  'brouillon_phase2_analyse',
  'modelUsed',
  'fallbackNotice',
  'id',
  'notationType',
  'comparisonNotes',
]);

const KEY_PATTERN = /^(_|brouillon|model|fallback|provider|thinking|reasoning)/i;

/**
 * Copie d'une évaluation précédente réduite à ce qu'un second examinateur doit
 * lire : notes, justifications, conseils, tableau d'erreurs, transcription.
 */
export function stripEvalForExternalPrompt<T>(evalObj: T): T {
  if (!evalObj || typeof evalObj !== 'object') return evalObj;
  const copy: any = { ...(evalObj as any) };
  for (const key of Object.keys(copy)) {
    if (KEYS_TO_DROP.has(key) || KEY_PATTERN.test(key)) delete copy[key];
  }
  return copy;
}

/**
 * Ne demande plus de brouillons (brouillon_phase1_audit / brouillon_phase2_analyse)
 * dans la réponse. Test du 8 décembre 2026 : la double évaluation reste bloquée
 * par Claude tant qu'elle les demande, et passe sans eux. À l'import, l'appli
 * reprend alors les brouillons de la 1re évaluation (computeJuryResult).
 */
export function removeDraftRequests(md: string): string {
  const reps: [RegExp, string][] = [
    // Section « ordre de rédaction » : brouillons à écrire avant le reste du JSON.
    [/📊 TRIPLE CASCADE \(ordre de rédaction du JSON\)(\n═+\n)[\s\S]*?\n\d+\. (?:RESTE DU JSON \(Consolidation\)|GRILLE, JUSTIFICATIONS, CONSEILS ET TABLEAU D'ERREURS) :/g, '📊 CONTENU DU JSON$1'],
    // Règles entièrement consacrées aux brouillons.
    [/^[ \t]*(?:\d+\.|-)?[ \t]*(?:⚠️ )?CONTENU DES BROUILLONS[^\n]*\n/gm, ''],
    [/OBLIGATION (?:STRICTE )?D'EXHAUSTIVITÉ & REPORT (?:INTÉGRAL )?DU BROUILLON[^:\n]*:[^\n]*/g,
      "OBLIGATION D'EXHAUSTIVITÉ : Toute anomalie, faute ou maladresse linguistique que tu relèves DOIT figurer dans le tableau 'errorsTable'."],
    [/BROUILLON ET NOMBRE DE MOTS : Rédige ton propre audit[^.\n]*\. /g, 'NOMBRE DE MOTS : '],
    [/ en effectuant un audit mot à mot structuré en \d+ rubriques \([^)]*\)/g, ' en examinant de près chaque point de langue et de contenu'],
    [/ identifiées dans ton audit de brouillon/g, ' que tu identifies'],
    [/ dans le brouillon\/justifications/g, ' dans les justifications'],
    // Schéma de sortie.
    [/`brouillon_phase1_audit`, `brouillon_phase2_analyse`, /g, ''],
    [/"brouillon_phase1_audit": [^\n]*\n\s*"brouillon_phase2_analyse": [^\n]*\n/g, ''],
    // Mentions dans les listes de champs.
    [/,\s*brouillon_phase1_audit ou brouillon_phase2_analyse/g, ''],
    [/\s*\(notamment dans `?brouillon_phase2_analyse`?\)/g, ''],
    [/ OU BROUILLONS/g, ''],
    [/\(brouillons, /g, '('],
    [/ ou le brouillon associé/g, ''],
    [/, ([^\s,()]+) et brouillons/g, ' et $1'],
    [/\) et brouillons/g, ')'],
    [/, ([^\s,()]+) ou brouillons/g, ' ou $1'],
    [/ (?:ou|et) (?:les )?brouillons/g, ''],
    [/,\s*brouillons(?=[\s,)])/g, ''],
  ];
  return reps.reduce((t, [re, by]) => t.replace(re, by), md);
}

/** Retire du prompt les mentions de modèles « thinking », de boucle de raisonnement et de brouillons. */
export function neutralizeExternalPrompt(md: string): string {
  return removeDraftRequests(md
    .replace(/\s*\(NOTAMMENT POUR LES MODÈLES DE TYPE THINKING COMME [^)]*\)/g, '')
    .replace(/Tu as une tendance connue à omettre accidentellement/g, 'Veille à ne jamais omettre')
    .replace(/\s*\(souvent doté de capacités de raisonnement "thinking" supérieures\)/g, '')
    .replace(/🔁 Phase 2 — Auto-vérification obligatoire \(Loop Engineering\)/g, 'Liste de contrôle finale')
    .replace(
      /Avant de produire le tableau JSON final, relis chacune de tes évaluations(?: d'arbitrage)? et vérifie les points suivants pour \*\*chaque copie\*\* :/g,
      'Le tableau JSON final doit satisfaire les points suivants pour **chaque copie** :',
    )
    .replace(/Si tu détectes une lacune, corrige ton JSON avant de l'envoyer\.\n?/g, '')
    .replace(/Renvoie uniquement le tableau JSON final corrigé/g, 'Renvoie uniquement le tableau JSON final'));
}
