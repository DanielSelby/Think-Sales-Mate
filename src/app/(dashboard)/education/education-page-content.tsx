"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { TransactionFeedback } from "@/components/transactions/transaction-feedback";

type EducationNotice = {
  kind: "success" | "error" | "warning";
  message: string;
  pathname: string;
  actionHref?: string;
  actionLabel?: string;
};

function preventImplicitFormSubmit(event: KeyboardEvent<HTMLDivElement>) {
  if (
    event.key !== "Enter"
    || event.nativeEvent.isComposing
    || event.shiftKey
    || event.altKey
    || event.ctrlKey
    || event.metaKey
    || !(event.target instanceof HTMLInputElement)
  ) return;

  const inputType = event.target.type;
  if (["button", "checkbox", "file", "image", "radio", "reset", "submit"].includes(inputType)) return;

  const form = event.target.form;
  if (!form || form.getAttribute("method")?.toLowerCase() === "get") return;

  event.preventDefault();
}

function getPendingButtonLabel(label: string) {
  const match = label.trim().match(/^(save|submit|create|apply|approve|post|record|review|cancel|archive|publish|reject|delete|send|upload|generate|request|pay|void|complete|confirm|assign|update|enroll|print|export|import|add|remove|mark)\b(.*)$/i);
  if (!match) return "Processing…";

  const pendingVerbs: Record<string, string> = {
    add: "Adding",
    apply: "Applying",
    approve: "Approving",
    archive: "Archiving",
    assign: "Assigning",
    cancel: "Cancelling",
    complete: "Completing",
    confirm: "Confirming",
    create: "Creating",
    delete: "Deleting",
    enroll: "Enrolling",
    export: "Exporting",
    generate: "Generating",
    import: "Importing",
    mark: "Marking",
    pay: "Paying",
    post: "Posting",
    print: "Printing",
    publish: "Publishing",
    record: "Recording",
    reject: "Rejecting",
    remove: "Removing",
    request: "Requesting",
    review: "Reviewing",
    save: "Saving",
    send: "Sending",
    submit: "Submitting",
    update: "Updating",
    upload: "Uploading",
    void: "Voiding",
  };
  const object = match[2].trim();
  return `${pendingVerbs[match[1].toLowerCase()]}${object ? ` ${object}` : ""}…`;
}

function restoreSubmitButton(button: HTMLButtonElement | null) {
  const label = button?.dataset.pendingLabel;
  if (!button || !label) return;

  const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  if (textNodes.length) {
    textNodes[0].textContent = label;
    for (const node of textNodes.slice(1)) node.remove();
  }
  button.removeAttribute("aria-busy");
  delete button.dataset.pendingLabel;
}

function showSubmitPendingLabel(event: FormEvent<HTMLDivElement>, onSubmit: () => void) {
  onSubmit();
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return null;
  const submitter = (event.nativeEvent as SubmitEvent).submitter;
  if (!(submitter instanceof HTMLButtonElement) || submitter.type !== "submit") return null;
  const method = submitter.getAttribute("formmethod")?.toLowerCase() ?? form.getAttribute("method")?.toLowerCase();
  if (method === "get") return null;
  if (form.hasAttribute("data-education-pending-managed")
    || submitter.hasAttribute("data-education-pending-managed")) return null;

  const label = submitter.textContent?.trim() ?? "";
  if (!label || submitter.dataset.pendingLabel) return null;
  submitter.dataset.pendingLabel = label;
  submitter.setAttribute("aria-busy", "true");

  const walker = document.createTreeWalker(submitter, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.textContent?.trim()) textNodes.push(node);
  }
  if (textNodes.length) {
    textNodes[0].textContent = getPendingButtonLabel(label);
    for (const node of textNodes.slice(1)) node.remove();
  } else {
    submitter.append(document.createTextNode(getPendingButtonLabel(label)));
  }
  return submitter;
}

export function EducationPageContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [pendingChildren, setPendingChildren] = useState<ReactNode>(null);
  const isPending = children !== null && pendingChildren === children;
  const [notice, setNotice] = useState<EducationNotice | null>(null);
  const pendingSubmitter = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    restoreSubmitButton(pendingSubmitter.current);
    pendingSubmitter.current = null;
  }, [children, pathname]);

  useEffect(() => {
    const root = document.querySelector(".education-page-content");
    if (!root) return;

    const convertPageFeedback = () => {
      const messages = Array.from(root.querySelectorAll<HTMLParagraphElement>('p[role="alert"], p[role="status"]'))
        .filter((element) => !element.hidden && element.getAttribute("aria-hidden") !== "true")
        .map((element) => ({
          element,
          message: element.textContent?.trim() ?? "",
          actionHref: element.querySelector<HTMLAnchorElement>("a[href]")?.href,
          actionLabel: element.querySelector<HTMLAnchorElement>("a[href]")?.textContent?.trim(),
          kind: element.getAttribute("role") === "alert" ? "error" as const : "success" as const,
        }))
        .filter((item) => item.message.length > 0);

      if (!messages.length) return;

      const kind = messages.some((item) => item.kind === "error")
        ? "error"
        : messages.some((item) => item.element.className.includes("amber")
          || /\b(warning|invalid|ignored|rejected|resubmission|outside|unauthorized|restricted|blocked)\b/i.test(item.message))
          ? "warning"
          : "success";
      const message = messages.map((item) => item.message).join(" ");
      const action = messages.find((item) => item.actionHref && item.actionLabel);
      for (const { element } of messages) {
        element.classList.add("hidden");
        element.setAttribute("aria-hidden", "true");
      }
      setNotice({
        kind,
        message,
        pathname,
        actionHref: action?.actionHref,
        actionLabel: action?.actionLabel,
      });
    };

    convertPageFeedback();
    const observer = new MutationObserver(convertPageFeedback);
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [children, pathname]);

  useEffect(() => {
    const start = () => setPendingChildren(children);
    const finish = () => {
      setPendingChildren(null);
      restoreSubmitButton(pendingSubmitter.current);
      pendingSubmitter.current = null;
    };
    window.addEventListener("education:action-start", start);
    window.addEventListener("education:action-complete", finish);
    return () => {
      window.removeEventListener("education:action-start", start);
      window.removeEventListener("education:action-complete", finish);
    };
  }, [children, pathname]);

  function showNavigationFeedback(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented
      || event.button !== 0
      || event.metaKey
      || event.ctrlKey
      || event.shiftKey
      || event.altKey
      || !(event.target instanceof Element)
    ) return;

    const link = event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
    const destination = new URL(link.href, window.location.href);
    if (destination.origin === window.location.origin
      && `${destination.pathname}${destination.search}` !== `${window.location.pathname}${window.location.search}`) {
      setPendingChildren(children);
    restoreSubmitButton(pendingSubmitter.current);
    pendingSubmitter.current = null;
    }
  }

  function showFormFeedback(event: FormEvent<HTMLDivElement>) {
    restoreSubmitButton(pendingSubmitter.current);
    pendingSubmitter.current = showSubmitPendingLabel(event, () => setPendingChildren(children));
  }

  const noticeActionHref = notice?.actionHref;

  return (
    <div
      className="education-page-content"
      onKeyDownCapture={preventImplicitFormSubmit}
      onClickCapture={showNavigationFeedback}
      onSubmitCapture={showFormFeedback}
    >
      {isPending && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex justify-center" role="status" aria-live="polite">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/95 px-4 py-2 text-sm font-medium text-slate-700 shadow-lg backdrop-blur">
            <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
            Loading Think Education…
          </span>
        </div>
      )}
      {notice?.pathname === pathname && (
        <TransactionFeedback
          kind={notice.kind}
          message={notice.message}
          onClose={() => setNotice(null)}
          actionLabel={notice.actionLabel}
          onAction={noticeActionHref ? () => window.location.assign(noticeActionHref) : undefined}
        />
      )}
      {children}
    </div>
  );
}
