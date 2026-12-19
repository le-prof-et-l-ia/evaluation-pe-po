/**
 * Conversion d'un identifiant de modèle (ou d'un alias interne) en libellé
 * lisible pour l'utilisateur. Source unique partagée par l'UI (page principale
 * et vue de résultat) pour éviter les mappings divergents.
 */
export function getFriendlyModelName(model: string, provider?: string): string {
  if (!model) return 'Modèle inconnu';
  const modelLower = model.toLowerCase();

  // Gemini
  if (modelLower.includes('gemini-transcribe-1') || modelLower.includes('transcribe-1') || modelLower === 'transcribe') return 'Gemini Transcribe 1';
  if (modelLower.includes('gemini-helium') || modelLower === 'helium' || modelLower.includes('helium')) return 'Gemini Helium';
  if (modelLower.includes('gemini-4-hydrogen') || modelLower.includes('hydrogen')) return 'Gemini 4 Hydrogen';
  if (modelLower.includes('gemini-3.8-flash') || modelLower === 'flash' || modelLower === 'gemini-flash') return 'Gemini 3.8 Flash';
  if (modelLower.includes('gemini-3.7-flash')) return 'Gemini 3.7 Flash';
  if (modelLower.includes('gemini-3.6-flash')) return 'Gemini 3.6 Flash';
  if (modelLower.includes('gemini-3.5-flash')) return 'Gemini 3.5 Flash';
  if (modelLower.includes('gemini-4-neon') || modelLower.includes('neon') || modelLower.includes('gemini-4-argon') || modelLower.includes('argon') || modelLower.includes('gemini-3.1-pro') || modelLower.includes('gemini-3.5-pro') || modelLower.includes('3.1-pro') || modelLower === 'pro' || modelLower === 'gemini-pro') return 'Gemini 4 Neon';

  return model;
}
