"use client";

import { BrowserQRCodeReader } from "@zxing/browser";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import {
  issueEducationSecurityBadge,
  returnEducationSecurityBadge,
  verifyEducationSecurityBadge,
} from "./actions";

export function SecurityVisitorBadgeControls({
  visitId,
  visitorName,
  visitorReference,
  visitPurpose,
  hasActiveBadge,
}: {
  visitId: string;
  visitorName: string;
  visitorReference: string;
  visitPurpose: string;
  hasActiveBadge: boolean;
}) {
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [scanToken, setScanToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [badgeActive, setBadgeActive] = useState(hasActiveBadge);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerControlsRef = useRef<{ stop: () => void } | null>(null);
  const cameraRequestRef = useRef(0);

  useEffect(() => () => {
    cameraRequestRef.current += 1;
    scannerControlsRef.current?.stop();
  }, []);
  useEffect(() => {
    if (!printing) return;
    const resetPrinting = () => setPrinting(false);
    window.addEventListener("afterprint", resetPrinting, { once: true });
    const frame = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", resetPrinting);
    };
  }, [printing]);

  async function issueBadge() {
    setWorking(true);
    setError("");
    setMessage("");
    setQrDataUrl("");
    try {
      const result = await issueEducationSecurityBadge(visitId);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setBadgeActive(true);
      const dataUrl = await QRCode.toDataURL(result.token, {
        errorCorrectionLevel: "H",
        margin: 1,
        width: 256,
      });
      setQrDataUrl(dataUrl);
      setMessage("Badge issued. Print it now; issuing another badge replaces this QR code.");
    } catch (issueError) {
      console.error("Could not prepare the visitor badge for printing:", issueError);
      setError("The badge was issued but its QR code could not be prepared. Issue a replacement badge.");
    } finally {
      setWorking(false);
    }
  }

  async function returnBadge() {
    setWorking(true);
    setError("");
    setMessage("");
    try {
      const result = await returnEducationSecurityBadge(visitId);
      if (!result.success) {
        setError(result.message);
        return;
      }
      setBadgeActive(false);
      setQrDataUrl("");
      setMessage("Badge returned. Its QR code has been invalidated.");
    } catch (returnError) {
      console.error("Could not record the visitor badge return:", returnError);
      setError("The badge return request failed. Try again.");
    } finally {
      setWorking(false);
    }
  }

  async function verifyBadge(token: string) {
    const submittedToken = token.trim();
    setWorking(true);
    setError("");
    setMessage("");
    try {
      const result = await verifyEducationSecurityBadge(visitId, submittedToken);
      if (result.status === "valid") {
        setMessage("Badge verified for this checked-in visitor.");
      } else if (result.status === "invalid") {
        setError("Badge is invalid, inactive, or belongs to another visit.");
      } else {
        setError(result.message);
      }
    } catch (verificationError) {
      console.error("Could not verify the visitor badge:", verificationError);
      setError("The badge verification request failed. Try again.");
    } finally {
      setWorking(false);
      setScanToken("");
    }
  }

  async function startCamera() {
    if (!videoRef.current) {
      setError("The camera preview is unavailable. Use the scan-code field instead.");
      return;
    }
    setError("");
    const requestId = cameraRequestRef.current + 1;
    cameraRequestRef.current = requestId;
    setCameraOpen(true);
    try {
      const reader = new BrowserQRCodeReader();
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result, _decodeError, callbackControls) => {
          if (!result) return;
          callbackControls.stop();
          scannerControlsRef.current = null;
          cameraRequestRef.current += 1;
          setCameraOpen(false);
          void verifyBadge(result.getText());
        },
      );
      if (cameraRequestRef.current !== requestId) {
        controls.stop();
        return;
      }
      scannerControlsRef.current = controls;
    } catch (cameraError) {
      console.error("Could not start the visitor badge camera scanner:", cameraError);
      if (cameraRequestRef.current === requestId) {
        setCameraOpen(false);
        setError("Could not start the camera. Check browser camera permission or scan the code using the field.");
      }
    }
  }

  function stopCamera() {
    cameraRequestRef.current += 1;
    scannerControlsRef.current?.stop();
    scannerControlsRef.current = null;
    setCameraOpen(false);
  }

  function printBadge() {
    setPrinting(true);
  }

  return <section className="mt-3 w-full rounded-lg border border-slate-200 p-3 dark:border-slate-700">
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={working} onClick={issueBadge} className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-50 dark:border-blue-800 dark:text-blue-200 dark:hover:bg-blue-950">
        {working ? "Working..." : badgeActive ? "Replace badge" : "Issue badge"}
      </button>
      {badgeActive && <button type="button" disabled={working} onClick={returnBadge} className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-950">Record badge return</button>}
      <form onSubmit={(event) => {
        event.preventDefault();
        void verifyBadge(scanToken);
      }} className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-slate-600 dark:text-slate-400">Scan badge code
          <input
            name="badge_token"
            value={scanToken}
            onChange={(event) => setScanToken(event.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            maxLength={100}
            className="mt-1 block w-52 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
          />
        </label>
        <button type="submit" disabled={working || !scanToken.trim()} className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-950">Verify</button>
      </form>
      {!cameraOpen
        ? <button type="button" disabled={working} onClick={startCamera} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Use camera</button>
        : <button type="button" onClick={stopCamera} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Stop camera</button>}
    </div>
    <video ref={videoRef} aria-label="Camera preview for visitor badge QR scanning" className={`mt-3 aspect-video max-h-64 w-full rounded-lg bg-black object-cover ${cameraOpen ? "" : "hidden"}`} muted playsInline />
    {message && <p role="status" className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}
    {error && <p role="alert" className="mt-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
    {qrDataUrl && <div
      className="security-badge-print mt-3 max-w-sm rounded-lg border border-slate-300 bg-white p-4 text-center text-slate-950"
      data-printing={printing ? "true" : "false"}
    >
      <p className="text-xs font-semibold uppercase tracking-wide">Visitor pass</p>
      <p className="mt-2 text-lg font-bold">{visitorName}</p>
      <p className="text-xs">{visitorReference}</p>
      <p className="mt-1 text-sm">{visitPurpose}</p>
      <img src={qrDataUrl} alt="QR code for visitor badge verification" className="mx-auto mt-3 h-48 w-48" />
      <p className="mt-2 text-xs">Valid only while the visitor is checked in. Reissuing replaces this badge.</p>
      <button type="button" onClick={printBadge} className="mt-3 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white print:hidden">Print badge</button>
      <style jsx global>{`
        @media print {
          body * { visibility: hidden !important; }
          .security-badge-print[data-printing="true"],
          .security-badge-print[data-printing="true"] * { visibility: visible !important; }
          .security-badge-print[data-printing="true"] {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 3.25in !important;
            max-width: 3.25in !important;
            border: 1px solid #111 !important;
          }
        }
      `}</style>
    </div>}
  </section>;
}
