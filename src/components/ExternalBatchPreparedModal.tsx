"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X, Copy, Check, FolderCheck, FileText, FolderOpen } from "lucide-react";

export interface ExternalBatchPreparedInfo {
  taskType: "ocr" | "eval" | "supervision";
  section: "pe" | "po";
  exchangeFolder?: string;
  instructionsPath?: string;
  livrablesDir?: string;
  totalItems?: number;
  isWeb?: boolean;
  zipName?: string;
  copiesIncluded?: number;
}

interface Props {
  info: ExternalBatchPreparedInfo;
  onClose: () => void;
}

type CopyKey = "instructions" | "folder" | "zip" | "all";

function getTaskLabel(section: "pe" | "po", taskType: ExternalBatchPreparedInfo["taskType"]): string {
  if (taskType === "ocr") {
    return section === "po" ? "Transcription externe" : "OCR externe";
  }
  if (taskType === "supervision") {
    return "Double évaluation externe";
  }
  return "Correction externe";
}

function getItemsCountLabel(section: "pe" | "po", totalItems?: number): string | null {
  if (typeof totalItems !== "number") return null;
  if (section === "po") {
    return `${totalItems} fichier${totalItems > 1 ? "s" : ""}`;
  }
  return `${totalItems} copie${totalItems > 1 ? "s" : ""}`;
}

function getWebCopiesIncludedSuffix(
  section: "pe" | "po",
  totalItems?: number,
  copiesIncluded?: number
): string {
  if (typeof totalItems !== "number" || !copiesIncluded) return "";
  if (copiesIncluded === totalItems) {
    if (section === "po") {
      return totalItems > 1 ? ", tous joints" : ", joint";
    }
    return totalItems > 1 ? ", toutes jointes" : ", jointe";
  }
  if (section === "po") {
    return `, dont ${copiesIncluded} joint${copiesIncluded > 1 ? "s" : ""}`;
  }
  return `, dont ${copiesIncluded} jointe${copiesIncluded > 1 ? "s" : ""}`;
}

export default function ExternalBatchPreparedModal({ info, onClose }: Props) {
  const [copiedKey, setCopiedKey] = useState<CopyKey | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const taskLabel = getTaskLabel(info.section, info.taskType);
  const countLabel = getItemsCountLabel(info.section, info.totalItems);
  const webSuffix = info.isWeb
    ? getWebCopiesIncludedSuffix(info.section, info.totalItems, info.copiesIncluded)
    : "";
  const subtitle = countLabel ? `${taskLabel} — ${countLabel}${webSuffix}` : taskLabel;

  const isWeb = Boolean(info.isWeb);
  const zipName = info.zipName || "echange_ia.zip";
  const instructionsPath = info.instructionsPath || "";
  const exchangeFolder = info.exchangeFolder || "";

  const modalTitle = isWeb
    ? "Archive d'échange téléchargée pour l'IA externe"
    : "Dossier d'échange préparé pour l'IA externe";

  const fullSummary = isWeb
    ? [
        `${modalTitle} (${subtitle})`,
        "",
        `Archive téléchargée : ${zipName}`,
        "",
        "Étapes à suivre :",
        "1. Décompressez l'archive dans un dossier.",
        "2. Donnez ce dossier à Claude ou ChatGPT (application de bureau avec accès aux fichiers) en lui demandant de suivre CONSIGNES.md.",
        "3. L'IA enregistrera ses résultats dans le sous-dossier « livrables ».",
        "4. Revenez ici, cliquez sur « Importer livrables externes » et choisissez les fichiers de ce sous-dossier.",
      ].join("\n")
    : [
        `${modalTitle} (${subtitle})`,
        "",
        `Fichier de consignes : ${instructionsPath}`,
        `Emplacement : ${exchangeFolder}`,
        "",
        "Étapes à suivre :",
        "1. Ouvrez votre application d'IA de bureau (Claude ou ChatGPT avec accès au disque local).",
        "2. Donnez-lui le fichier CONSIGNES.md ci-dessus (ou glissez le dossier d'échange).",
        "3. L'IA enregistrera ses résultats dans le sous-dossier « livrables ».",
        "4. Une fois le traitement terminé, revenez ici et cliquez sur « Importer livrables externes ».",
      ].join("\n");

  const copyText = async (key: CopyKey, value: string) => {
    setCopyError(null);
    let copied = false;

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied && typeof document !== "undefined") {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = value;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.top = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      setCopyError("La copie automatique a échoué : sélectionnez le texte manuellement avec Ctrl+C.");
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setCopiedKey(key);
    timerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      timerRef.current = null;
    }, 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4 sm:p-6 print:hidden"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 40, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, scale: 0.97 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="external-batch-prepared-title"
        className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden select-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-6 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-violet-50 text-violet-600 border border-violet-100 shrink-0">
              <FolderCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 id="external-batch-prepared-title" className="text-xl font-black text-slate-800">
                {modalTitle}
              </h3>
              <p className="text-xs font-semibold text-violet-700 mt-1">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-5 select-text">
          {isWeb ? (
            <>
              {/* Archive téléchargée (mode en ligne) */}
              <div className="bg-violet-50/60 rounded-2xl border border-violet-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-violet-900">
                    <FileText className="w-4 h-4 text-violet-600 shrink-0" />
                    <span>Archive téléchargée (.zip)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText("zip", zipName)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-xl font-bold text-xs hover:bg-violet-700 transition-colors shadow-sm shrink-0 cursor-pointer"
                  >
                    {copiedKey === "zip" ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copié
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copier
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-white border border-violet-200/80 rounded-xl px-3.5 py-2.5 select-all font-mono text-xs text-slate-800 break-all">
                  {zipName}
                </div>
              </div>

              {/* Étapes à suivre (mode en ligne) */}
              <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-2.5 select-text">
                <div className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Étapes à suivre
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 leading-relaxed">
                  <li>Décompressez l&apos;archive dans un dossier.</li>
                  <li>
                    Donnez ce dossier à Claude ou ChatGPT (application de bureau avec accès aux fichiers) en lui demandant de suivre <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">CONSIGNES.md</code>.
                  </li>
                  <li>
                    L&apos;IA enregistrera ses résultats dans le sous-dossier <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">livrables</code>.
                  </li>
                  <li>Revenez ici, cliquez sur « Importer livrables externes » et choisissez les fichiers de ce sous-dossier.</li>
                </ol>
              </div>
            </>
          ) : (
            <>
              {/* Fichier de consignes */}
              <div className="bg-violet-50/60 rounded-2xl border border-violet-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-violet-900">
                    <FileText className="w-4 h-4 text-violet-600 shrink-0" />
                    <span>Fichier de consignes à soumettre à l&apos;IA (CONSIGNES.md)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText("instructions", instructionsPath)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-xl font-bold text-xs hover:bg-violet-700 transition-colors shadow-sm shrink-0 cursor-pointer"
                  >
                    {copiedKey === "instructions" ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copié
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copier
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-white border border-violet-200/80 rounded-xl px-3.5 py-2.5 select-all font-mono text-xs text-slate-800 break-all">
                  {instructionsPath}
                </div>
              </div>

              {/* Dossier d'échange */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-600">
                    <FolderOpen className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>Dossier d&apos;échange (_ECHANGE_IA)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText("folder", exchangeFolder)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedKey === "folder" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Copié
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copier
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 select-all font-mono text-xs text-slate-700 break-all">
                  {exchangeFolder}
                </div>
              </div>

              {/* Étapes à suivre */}
              <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-2.5 select-text">
                <div className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Étapes à suivre
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-700 leading-relaxed">
                  <li>Ouvrez votre application d&apos;IA de bureau (Claude ou ChatGPT avec accès au disque local).</li>
                  <li>
                    Donnez-lui le fichier <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">CONSIGNES.md</code> ci-dessus (ou glissez le dossier d&apos;échange).
                  </li>
                  <li>
                    L&apos;IA enregistrera ses résultats dans le sous-dossier <code className="font-mono text-xs bg-slate-200/70 px-1.5 py-0.5 rounded">livrables</code>.
                  </li>
                  <li>Une fois le traitement terminé, revenez ici et cliquez sur « Importer livrables externes ».</li>
                </ol>
              </div>
            </>
          )}

          {copyError && (
            <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
              {copyError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/60">
          <button
            type="button"
            onClick={() => copyText("all", fullSummary)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-bold text-sm hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {copiedKey === "all" ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" /> Texte copié
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Copier tout le texte
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-900 transition-colors cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
