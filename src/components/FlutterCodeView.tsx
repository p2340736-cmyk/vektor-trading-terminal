import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { FLUTTER_ARTIFACTS, FlutterArtifact } from '../data/flutterBlueprint';

export const FlutterCodeView: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(FLUTTER_ARTIFACTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const active: FlutterArtifact =
    FLUTTER_ARTIFACTS.find((a) => a.id === selectedId) ?? FLUTTER_ARTIFACTS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.code);
      setCopiedId(active.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = () => {
    const filename = active.path.split('/').pop() ?? `${active.id}.txt`;
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Flutter Architecture &amp; Source Code
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Production-ready Dart / Riverpod Clean Architecture matching every screen in this live preview
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File selector list */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131E33] overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
          {FLUTTER_ARTIFACTS.map((item) => {
            const isSel = item.id === active.id;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left px-4 py-3 transition-colors ${
                  isSel
                    ? 'bg-emerald-500/10 text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileCode2
                    className={`w-4 h-4 shrink-0 ${isSel ? 'text-[#00C853]' : 'text-slate-400'}`}
                  />
                  <span className="text-sm font-semibold truncate">{item.title}</span>
                </div>
                <div className="font-mono text-[11px] opacity-70 truncate mt-0.5 pl-6">
                  {item.path}
                </div>
              </button>
            );
          })}
        </div>

        {/* Code viewer panel */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131E33]">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                {active.path}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {active.summary}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {copiedId === active.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#00C853]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00C853] hover:bg-[#00b248] text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[620px] terminal-scroll bg-[#0B1120] p-4">
            <pre className="font-mono text-[12px] leading-relaxed text-slate-200 whitespace-pre">
              <code>{active.code}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
