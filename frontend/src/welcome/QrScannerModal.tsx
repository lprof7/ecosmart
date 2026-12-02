import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import jsQR from "jsqr";
import { Camera, ImageUp, RefreshCw, X } from "lucide-react";
import { Button } from "@/core/ui/components";

export function extractQrId(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  // Match full URLs like https://domain.com/s/<qrId> or /s/<qrId>
  const pathMatch = trimmed.match(/\/s\/([A-Za-z0-9_-]{4,64})/);
  if (pathMatch?.[1]) return pathMatch[1];

  // Match raw qrId token
  if (/^[A-Za-z0-9_-]{4,64}$/.test(trimmed)) return trimmed;
  return null;
}

export function QrScannerModal({
  open,
  onClose
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  const handleDecoded = useCallback(
    (raw: string) => {
      const qrId = extractQrId(raw);
      if (!qrId) {
        setErrorMsg(t("landing.scannerInvalidQr"));
        return;
      }
      stopCamera();
      onClose();
      navigate(`/s/${encodeURIComponent(qrId)}`);
    },
    [navigate, onClose, stopCamera, t]
  );

  const startCamera = useCallback(async () => {
    setErrorMsg("");
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play();
      setCameraReady(true);

      const scanLoop = () => {
        if (!videoRef.current || !canvasRef.current || !streamRef.current) return;
        const vid = videoRef.current;
        if (vid.readyState === vid.HAVE_ENOUGH_DATA && vid.videoWidth > 0) {
          const canvas = canvasRef.current;
          const scale = Math.min(1, 640 / vid.videoWidth);
          canvas.width = Math.round(vid.videoWidth * scale);
          canvas.height = Math.round(vid.videoHeight * scale);
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: "dontInvert"
            });
            if (code?.data) {
              handleDecoded(code.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanLoop);
      };
      rafRef.current = requestAnimationFrame(scanLoop);
    } catch {
      setErrorMsg(t("landing.scannerCameraError"));
    }
  }, [handleDecoded, stopCamera, t]);

  useEffect(() => {
    if (open) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(data.data, data.width, data.height);
        if (code?.data) {
          handleDecoded(code.data);
        } else {
          setErrorMsg(t("landing.scannerInvalidQr"));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-emerald-900/30 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-eco-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-eco-deep text-white">
              <Camera className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-extrabold text-eco-deep">{t("landing.scannerTitle")}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-xl p-2 text-slate-500 hover:bg-eco-surface"
            aria-label={t("common.close")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-950">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover transition-opacity ${cameraReady ? "opacity-100" : "opacity-0"}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Viewfinder frame + animated emerald laser */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-56 w-56 rounded-2xl border border-white/25">
                <span className="absolute -start-0.5 -top-0.5 h-8 w-8 rounded-ss-2xl border-s-4 border-t-4 border-eco-vibrant" />
                <span className="absolute -end-0.5 -top-0.5 h-8 w-8 rounded-se-2xl border-e-4 border-t-4 border-eco-vibrant" />
                <span className="absolute -bottom-0.5 -start-0.5 h-8 w-8 rounded-es-2xl border-b-4 border-s-4 border-eco-vibrant" />
                <span className="absolute -bottom-0.5 -end-0.5 h-8 w-8 rounded-ee-2xl border-b-4 border-e-4 border-eco-vibrant" />
                {cameraReady && (
                  <div className="animate-scan-beam absolute inset-x-3 top-0 h-0.5 rounded-full bg-eco-vibrant shadow-[0_0_12px_#61AA1E]" />
                )}
              </div>
            </div>

            {!cameraReady && !errorMsg && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white">
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-white/20 border-t-eco-vibrant" />
                <p className="text-xs font-semibold text-emerald-100">{t("common.loading")}</p>
              </div>
            )}
          </div>

          <p className="text-center text-sm text-slate-600">{t("landing.scannerHint")}</p>

          {errorMsg && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center text-xs font-bold text-amber-900">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadImage}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageUp className="h-4 w-4" />
              {t("landing.scannerUpload")}
            </Button>
            {errorMsg && (
              <Button type="button" size="sm" onClick={() => void startCamera()}>
                <RefreshCw className="h-4 w-4" />
                {t("common.retry")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
