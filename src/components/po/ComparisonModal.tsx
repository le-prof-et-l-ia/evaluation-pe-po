"use client";

import { motion, AnimatePresence } from "framer-motion";
import { GitCompare, FileText, Zap } from "lucide-react";
import { formatScore } from "@/lib/scoreUtils";
import { DEFAULT_INTERPRETATION_CRITERIA } from "@/lib/po/interpretationEngine";
import { getPoExamDisplayName } from "@/lib/po/promptUtils";
import Aide from "@/components/Aide";

interface ComparisonModalProps {
  comparisonModalData: any;
  setComparisonModalData: (value: any) => void;
  level: string;
  /**
   * Bilan tel qu'il est affiché dans le rapport (notes retouchées comprises).
   * S'il est fourni, la « Note finale retenue » est celle du bilan ; sinon on
   * prend la dernière évaluation disponible (3e, sinon 2e, sinon 1re).
   */
  finalData?: { globalScore?: number; criteriaScores?: Record<string, number>; maxScore?: number } | null;
}

interface PoCritere { key: string; label: string; maxScore: number }

// Mêmes grilles que celles du bilan (EvaluationResultView).
const grilleB1: PoCritere[] = [
  { key: "entretien", label: "Entretien dirigé", maxScore: 4 },
  { key: "interaction", label: "Exercice en interaction", maxScore: 4 },
  { key: "monologue", label: "Expression d'un point de vue", maxScore: 4 },
  { key: "lexique", label: "Lexique / Vocabulaire", maxScore: 5 },
  { key: "morphosyntaxe", label: "Morphosyntaxe / Grammaire", maxScore: 4 },
  { key: "phonologie", label: "Maîtrise du système phonologique", maxScore: 4 },
];

const grilleB2: PoCritere[] = [
  { key: "monologue", label: "Monologue suivi", maxScore: 5 },
  { key: "interaction", label: "Exercice en interaction (Débat)", maxScore: 5 },
  { key: "lexique", label: "Lexique / Vocabulaire", maxScore: 5 },
  { key: "morphosyntaxe", label: "Morphosyntaxe / Grammaire", maxScore: 5 },
  { key: "phonologie", label: "Maîtrise du système phonologique", maxScore: 5 },
];

const grilleC1: PoCritere[] = [
  { key: "monologue", label: "Réalisation de la tâche 1 : exposé", maxScore: 5 },
  { key: "interaction", label: "Réalisation de la tâche 2 : entretien / débat", maxScore: 5 },
  { key: "lexique", label: "Lexique", maxScore: 5 },
  { key: "morphosyntaxe", label: "Morphosyntaxe", maxScore: 5 },
  { key: "phonologie", label: "Maîtrise du système phonologique", maxScore: 5 },
];

function grillePour(level: string, data: any): PoCritere[] {
  if (data?.firstEval?.examType === "interpretation" || data?.examType === "interpretation") {
    return DEFAULT_INTERPRETATION_CRITERIA;
  }
  if (level === "B1") return grilleB1;
  if (level === "C1") return grilleC1;
  return grilleB2;
}

export default function ComparisonModal({
  comparisonModalData,
  setComparisonModalData,
  level,
  finalData,
}: ComparisonModalProps) {
  const grille = grillePour(level, comparisonModalData);
  const criteriaLabels: Record<string, string> = Object.fromEntries(grille.map((c) => [c.key, c.label]));
  const maxGlobal: number =
    Number(comparisonModalData?.firstEval?.maxScore) ||
    Number(finalData?.maxScore) ||
    grille.reduce((somme, c) => somme + c.maxScore, 0);
  const noteFinaleGlobale = (): number | undefined =>
    finalData?.globalScore ??
    comparisonModalData?.thirdEval?.globalScore ??
    comparisonModalData?.secondEval?.globalScore ??
    comparisonModalData?.firstEval?.globalScore;

  return (
    <AnimatePresence>
      {comparisonModalData && (
        <motion.div 
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setComparisonModalData(null)}
        >
          <motion.div 
            initial={{ y: 50, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.95 }}
            className="bg-white rounded-3xl p-6 md:p-8 max-w-5xl w-full flex flex-col shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                <GitCompare className="w-7 h-7 text-fuchsia-600" />
                Analyse de la double évaluation PO ({getPoExamDisplayName(level)})
                <Aide cle="c_cmpColonnes" taille={18} />
              </h3>
              <button onClick={() => setComparisonModalData(null)} className="p-2 border-2 border-slate-200 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-all font-bold">
                ✕
              </button>
            </div>
            
            <div className="overflow-y-auto pr-2 custom-scrollbar flex-1 space-y-6">
              {/* TABLEAU DES NOTES */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-black">
                    <tr>
                      <th className="px-4 py-3">Critère</th>
                      <th className="px-4 py-3 text-center border-l border-slate-200 text-blue-700">Modèle INITIAL ({comparisonModalData.firstProvider || 'Examinateur 1'})</th>
                      <th className="px-4 py-3 text-center border-l border-slate-200 text-purple-700">DOUBLE ÉVALUATION ({comparisonModalData.secondProvider || 'Examinateur 2'})</th>
                      <th className="px-4 py-3 text-center border-l border-slate-200 text-indigo-700"><span className="inline-flex items-center gap-1">Note Finale retenue <Aide cle="c_cmpNoteFinale" taille={13} /></span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(comparisonModalData.firstEval?.criteriaScores || {}).map((crit) => {
                      const val1 = comparisonModalData.firstEval.criteriaScores[crit];
                      const val2 = comparisonModalData.secondEval?.criteriaScores?.[crit];
                      const finalVal = finalData?.criteriaScores?.[crit] ?? comparisonModalData.thirdEval?.criteriaScores?.[crit] ?? val2 ?? val1;
                      const maxScore = grille.find((c) => c.key === crit)?.maxScore ?? 5;
                      const critLabel = criteriaLabels[crit] || crit;

                      return (
                        <tr key={crit} className="border-b border-slate-100 last:border-0 bg-white">
                          <td className="px-4 py-3 font-bold text-slate-600">{critLabel}</td>
                          <td className="px-4 py-3 text-center border-l border-slate-100 text-slate-500">{formatScore(val1)}/{maxScore}</td>
                          <td className="px-4 py-3 text-center border-l border-slate-100 border-r text-slate-500 font-medium">
                            {formatScore(val2)}/{maxScore}
                            {val1 !== undefined && val2 !== undefined && val1 !== val2 && (
                              <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded-md font-bold ${val2 > val1 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                {val2 > val1 ? "+" : ""}{(Math.round((val2 - val1) * 100) / 100)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center font-black text-slate-800 bg-slate-50">{formatScore(finalVal)}/{maxScore}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 font-black">
                    <tr>
                      <td className="px-4 py-3 uppercase text-xs text-slate-500">Note Finale Retenue</td>
                      <td className="px-4 py-3 text-center border-l border-slate-200 text-slate-500">{formatScore(comparisonModalData.firstEval?.globalScore)}/{maxGlobal}</td>
                      <td className="px-4 py-3 text-center border-l border-slate-200 text-slate-500">{formatScore(comparisonModalData.secondEval?.globalScore)}/{maxGlobal}</td>
                      <td className="px-4 py-3 text-center border-l border-slate-200 text-slate-800 text-lg">{formatScore(noteFinaleGlobale())}/{maxGlobal}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* FEEDBACKS MODIFIÉS */}
              <h4 className="text-sm font-black text-slate-700 uppercase tracking-wider mb-2 mt-8 flex items-center gap-2">
                 <FileText className="w-4 h-4 text-slate-400"/> Feedbacks modifiés <Aide cle="c_cmpFeedbacks" taille={14} />
              </h4>
              <div className="space-y-4">
                {Object.keys(comparisonModalData.firstEval?.criteriaScores || {}).map((crit) => {
                   const justif1 = comparisonModalData.firstEval.justifications?.[crit];
                   const justif2 = comparisonModalData.secondEval?.justifications?.[crit];
                   const adv1 = comparisonModalData.firstEval.advices?.[crit];
                   const adv2 = comparisonModalData.secondEval?.advices?.[crit];
                   const changed = (justif1 !== justif2) || (adv1 !== adv2);
                   if (!changed) return null;
                   
                   const critLabel = criteriaLabels[crit] || crit;

                   return (
                     <div key={"feedback-"+crit} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                       <div className="bg-slate-100 px-4 py-2 font-bold text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200">
                         Critère: {critLabel}
                       </div>
                       <div className="grid grid-cols-2 divide-x divide-slate-100">
                         <div className="p-4 bg-slate-50">
                            <div className="text-[10px] font-bold text-slate-400 mb-2 uppercase">Initial</div>
                            {justif1 !== justif2 && <p className="text-xs text-slate-600 mb-3"><strong className="text-slate-800">Justif:</strong> {justif1}</p>}
                            {adv1 !== adv2 && <p className="text-xs text-slate-600"><strong className="text-slate-800">Conseil:</strong> {adv1}</p>}
                         </div>
                         <div className="p-4 bg-fuchsia-50/30">
                            <div className="text-[10px] font-bold text-fuchsia-400 mb-2 uppercase">Double éval.</div>
                            {justif1 !== justif2 && <p className="text-xs text-slate-800 mb-3"><strong>Justif:</strong> {justif2}</p>}
                            {adv1 !== adv2 && <p className="text-xs text-slate-800"><strong>Conseil:</strong> {adv2}</p>}
                         </div>
                       </div>
                     </div>
                   );
                })}
              </div>

              {/* NOUVELLES ERREURS REPÉRÉES */}
              <h4 className="text-sm font-black text-slate-700 uppercase tracking-wider mb-2 mt-8 flex items-center gap-2">
                 <Zap className="w-4 h-4 text-amber-500"/> Fautes non repérées dans l'évaluation initiale <Aide cle="c_cmpFautes" taille={14} />
              </h4>
              <div className="bg-white border text-sm border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <tr><th className="px-4 py-3">Original</th><th className="px-4 py-3">Correction (Double évaluation)</th><th className="px-4 py-3">Règle</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const errors1 = comparisonModalData.firstEval?.errorsTable || [];
                      const errors2 = comparisonModalData.secondEval?.errorsTable || [];
                      
                      const newErrors = errors2.filter((e2: any) => 
                        !errors1.some((e1: any) => e1?.original?.trim()?.toLowerCase() === e2?.original?.trim()?.toLowerCase())
                      );

                      if (newErrors.length === 0) {
                        return <tr><td colSpan={3} className="p-6 text-center text-slate-400 italic font-medium text-xs">La double évaluation n'a trouvé aucune faute supplémentaire.</td></tr>;
                      }

                      return newErrors.map((err: any, i: number) => (
                        <tr key={i} className="hover:bg-amber-50/50 transition-colors">
                          <td className="px-4 py-3 text-red-500 font-medium text-xs line-through decoration-red-300">{err.original}</td>
                          <td className="px-4 py-3 text-emerald-600 font-medium text-xs">{err.correction}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs italic">{err.rule}</td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>

            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
