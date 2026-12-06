"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const copyLabels = {
  zh: { idle: "复制", copied: "已复制", failed: "复制失败" },
  en: { idle: "Copy", copied: "Copied", failed: "Copy failed" },
};

type CopyState = keyof typeof copyLabels.zh;

export default function DocsCodeBlock({
  children,
  locale,
}: {
  children: ReactNode;
  locale: string;
}) {
  const codeBlock = useRef<HTMLPreElement>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const language = locale === "en" ? "en" : "zh";
  const labels = copyLabels[language];

  useEffect(() => {
    if (copyState === "idle") return;

    const timeoutId = window.setTimeout(() => setCopyState("idle"), 2500);
    return () => window.clearTimeout(timeoutId);
  }, [copyState]);

  async function copyCode() {
    const text = codeBlock.current?.textContent;
    if (text == null) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="docs-code-block">
      <div className="docs-code-toolbar">
        <button type="button" lang={language} onClick={copyCode}>
          <span aria-live="polite">{labels[copyState]}</span>
        </button>
      </div>
      <pre ref={codeBlock} tabIndex={0}>{children}</pre>
    </div>
  );
}
