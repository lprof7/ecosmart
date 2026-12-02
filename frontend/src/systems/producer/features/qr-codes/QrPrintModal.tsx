import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useTranslation } from "react-i18next";
import { Download, ExternalLink, Printer } from "lucide-react";
import { Button, Modal } from "@/core/ui/components";

export function QrPrintModal({
  open,
  onClose,
  lotNumber,
  qrId,
  qrUrl
}: {
  open: boolean;
  onClose: () => void;
  lotNumber: string;
  qrId: string;
  qrUrl: string;
}) {
  const { t } = useTranslation();
  const [pngUrl, setPngUrl] = useState("");
  const [svgMarkup, setSvgMarkup] = useState("");

  useEffect(() => {
    if (!open || !qrUrl) return;
    void QRCode.toDataURL(qrUrl, { width: 320, margin: 2 }).then(setPngUrl);
    void QRCode.toString(qrUrl, { type: "svg", margin: 2 }).then(setSvgMarkup);
  }, [open, qrUrl]);

  const downloadFile = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.click();
  };

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    downloadFile(url, `ecosmart-${lotNumber}-${qrId}.svg`);
    URL.revokeObjectURL(url);
  };

  return (
    <Modal open={open} onClose={onClose} title={`${t("producer.qrSheetTitle")} — ${lotNumber}`}>
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-eco-border bg-eco-surface p-6">
          {pngUrl && <img src={pngUrl} alt={qrUrl} className="h-52 w-52 rounded-xl bg-white p-2 shadow" />}
          <code className="break-all rounded-lg bg-white px-3 py-1.5 text-xs text-eco-deep">
            {qrUrl}
          </code>

          {/* Reference Ring Printer Guide */}
          <div className="flex items-center gap-4 rounded-xl border border-eco-border bg-white px-4 py-3 text-xs">
            <span className="font-bold text-eco-deep">Reference Ring Swatches:</span>
            <span className="flex items-center gap-1">
              <i className="h-3.5 w-3.5 rounded-full bg-eco-vibrant" /> Green
            </span>
            <span className="flex items-center gap-1">
              <i className="h-3.5 w-3.5 rounded-full bg-eco-yellow" /> Yellow
            </span>
            <span className="flex items-center gap-1">
              <i className="h-3.5 w-3.5 rounded-full bg-eco-red" /> Red
            </span>
          </div>
        </div>

        <div className="no-print flex flex-wrap justify-end gap-2">
          <a
            href={`/s/${qrId}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-eco-border px-4 text-sm font-semibold text-eco-deep hover:bg-eco-surface"
          >
            <ExternalLink className="h-4 w-4" />
            {t("common.view")}
          </a>
          {pngUrl && (
            <Button
              variant="secondary"
              onClick={() => downloadFile(pngUrl, `ecosmart-${lotNumber}-${qrId}.png`)}
            >
              <Download className="h-4 w-4" />
              PNG
            </Button>
          )}
          {svgMarkup && (
            <Button variant="secondary" onClick={downloadSvg}>
              <Download className="h-4 w-4" />
              SVG
            </Button>
          )}
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {t("common.print")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
