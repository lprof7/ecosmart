import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertOctagon,
  Camera,
  CheckCircle2,
  MapPin,
  Package,
  RefreshCw,
  ShieldAlert
} from "lucide-react";
import { Button, Card, StatusBadge } from "@/core/ui/components";
import { LanguageSwitcher } from "@/core/ui/LanguageSwitcher";
import { useConsumerViewModel } from "@/systems/consumer/features/qr-landing/viewmodel/useConsumerViewModel";

export default function ConsumerApp() {
  const { qrId = "" } = useParams();
  const { t } = useTranslation();
  const vm = useConsumerViewModel(qrId);

  return (
    <div className="min-h-screen bg-eco-surface pb-16">
      <header className="sticky top-0 z-20 border-b border-eco-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-extrabold text-eco-deep">
            <img src="/ecosmart-logo.png" alt="EcoSmart" className="h-8 w-8 object-contain" />
            <span>{t("brand")}</span>
          </Link>
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-5 px-4 pt-5">
        {vm.isLoading && (
          <Card className="py-12 text-center">
            <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-eco-border border-t-eco-deep" />
            <p className="font-semibold text-slate-600">{t("common.loading")}</p>
          </Card>
        )}

        {vm.isError && (
          <Card className="space-y-4 border-red-200 bg-red-50 text-center">
            <AlertOctagon className="mx-auto h-10 w-10 text-eco-red" />
            <p className="font-bold text-red-900">{t("consumer.notFound")}</p>
            <Button variant="secondary" onClick={() => vm.refetch()}>
              {t("common.retry")}
            </Button>
          </Card>
        )}

        {vm.qrData && (
          <>
            {/* Priority 1: Recall banner */}
            {vm.qrData.batch.recalled && (
              <div className="flex items-start gap-3 rounded-2xl border-2 border-eco-red bg-red-600 p-4 text-white shadow">
                <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0" />
                <p className="font-bold">{t("consumer.recalledBanner")}</p>
              </div>
            )}

            {/* Priority 2: Expired banner */}
            {!vm.qrData.batch.recalled && vm.qrData.batch.expired && (
              <div className="flex items-start gap-3 rounded-2xl border-2 border-red-400 bg-red-100 p-4 text-red-950">
                <AlertOctagon className="mt-0.5 h-6 w-6 shrink-0 text-eco-red" />
                <p className="font-bold">{t("consumer.expiredBanner")}</p>
              </div>
            )}

            {/* Product Hero */}
            <Card className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-eco-primary">
                    {vm.qrData.producer.name} · {vm.qrData.producer.wilaya}
                  </p>
                  <h1 className="text-2xl font-extrabold text-eco-deep">
                    {vm.qrData.product.name}
                  </h1>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-eco-deep">
                  <Package className="h-3.5 w-3.5" />
                  {t("consumer.localBadge")}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-eco-surface p-3 text-sm">
                <div>
                  <span className="block text-xs text-slate-500">{t("consumer.lot")}</span>
                  <strong className="text-eco-deep">{vm.qrData.batch.lotNumber}</strong>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">{t("consumer.expiryDate")}</span>
                  <strong className={vm.qrData.batch.expired ? "text-eco-red" : "text-eco-deep"}>
                    {vm.qrData.batch.expiryDate}
                  </strong>
                </div>
              </div>
            </Card>

            {/* Freshness Check Card */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-eco-deep">
                  {t("consumer.checkFreshness")}
                </h2>
                {vm.selectedStatus && (
                  <Button variant="ghost" size="sm" onClick={vm.resetCheck}>
                    <RefreshCw className="h-4 w-4" />
                    {t("consumer.retake")}
                  </Button>
                )}
              </div>

              {/* Camera view with circular guide */}
              {!vm.selectedStatus && (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-2xl bg-slate-900">
                    {vm.cameraActive ? (
                      <>
                        <video
                          ref={vm.videoRef}
                          playsInline
                          muted
                          className="aspect-[4/3] w-full object-cover"
                        />
                        {/* Circular guide overlay for indicator + 3 reference swatches */}
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <div className="relative h-44 w-44 rounded-full border-2 border-dashed border-white/80">
                            <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-eco-vibrant bg-eco-vibrant/10" />
                            <span className="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full border border-white bg-eco-vibrant" />
                            <span className="absolute bottom-5 right-3 h-4 w-4 rounded-full border border-white bg-eco-yellow" />
                            <span className="absolute bottom-5 left-3 h-4 w-4 rounded-full border border-white bg-eco-red" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="flex aspect-[16/9] flex-col items-center justify-center gap-3 p-6 text-center text-white">
                        <Camera className="h-10 w-10 text-eco-vibrant" />
                        <p className="text-sm font-semibold">{t("consumer.cameraGuide")}</p>
                        <p className="text-xs text-slate-300">{t("consumer.lightingTip")}</p>
                      </div>
                    )}
                  </div>

                  {vm.cameraError && (
                    <p className="text-xs font-semibold text-amber-800">{t("consumer.chooseManually")}</p>
                  )}

                  {vm.cameraActive ? (
                    <Button className="w-full" onClick={vm.captureAndAnalyze}>
                      <Camera className="h-5 w-5" />
                      {t("consumer.captureAnalyze")}
                    </Button>
                  ) : (
                    <Button className="w-full" onClick={vm.startCamera}>
                      <Camera className="h-5 w-5" />
                      {t("consumer.startCamera")}
                    </Button>
                  )}

                  <div className="pt-2">
                    <p className="mb-2 text-center text-xs font-bold text-slate-500">
                      {t("consumer.chooseManually")}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => vm.submitManual("green")}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 border-emerald-500 bg-emerald-50 px-2 py-2 text-xs font-extrabold text-emerald-950 hover:bg-emerald-100"
                      >
                        <span className="mb-1 h-3 w-3 rounded-full bg-eco-vibrant" />
                        {t("status.green")}
                      </button>
                      <button
                        type="button"
                        onClick={() => vm.submitManual("yellow")}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 border-amber-400 bg-amber-50 px-2 py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                      >
                        <span className="mb-1 h-3 w-3 rounded-full bg-eco-yellow" />
                        {t("status.yellow")}
                      </button>
                      <button
                        type="button"
                        onClick={() => vm.submitManual("red")}
                        className="flex min-h-[48px] flex-col items-center justify-center rounded-xl border-2 border-red-500 bg-red-50 px-2 py-2 text-xs font-extrabold text-red-950 hover:bg-red-100"
                      >
                        <span className="mb-1 h-3 w-3 rounded-full bg-eco-red" />
                        {t("status.red")}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Result panel */}
              {vm.selectedStatus && (
                <div
                  className={`space-y-3 rounded-2xl border-2 p-5 ${
                    vm.selectedStatus === "green"
                      ? "border-emerald-400 bg-emerald-50"
                      : vm.selectedStatus === "yellow"
                        ? "border-amber-400 bg-amber-50"
                        : vm.selectedStatus === "red"
                          ? "border-red-500 bg-red-50"
                          : "border-slate-300 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <StatusBadge
                      status={vm.selectedStatus}
                      label={t(`status.${vm.selectedStatus}`)}
                    />
                    {vm.confidence !== null && (
                      <span className="text-xs font-bold text-slate-600">
                        {Math.round(vm.confidence * 100)}%
                      </span>
                    )}
                  </div>

                  <p className="text-base font-bold text-slate-900">
                    {vm.selectedStatus === "inconclusive"
                      ? t("consumer.inconclusiveMsg")
                      : t(`consumer.advice.${vm.selectedStatus}`)}
                  </p>

                  {vm.submitResult && (
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-eco-primary">
                      <CheckCircle2 className="h-4 w-4" />
                      {vm.submitResult.duplicate
                        ? t("consumer.reportDuplicate")
                        : t("consumer.reportSaved")}
                    </p>
                  )}

                  {vm.selectedStatus === "red" && (
                    <label className="flex items-start gap-2 rounded-xl bg-white/80 p-3 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={vm.photoOptIn}
                        onChange={(e) => vm.setPhotoOptIn(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-eco-deep"
                      />
                      <span>{t("consumer.optInPhoto")}</span>
                    </label>
                  )}
                </div>
              )}
            </Card>

            {/* Product Info / Storage / Traceability Tabs */}
            <Card className="space-y-4">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-eco-surface p-1">
                {(["info", "storage", "traceability"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => vm.setActiveTab(tab)}
                    className={`rounded-lg py-2 text-xs font-bold transition ${
                      vm.activeTab === tab
                        ? "bg-eco-deep text-white"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    {t(`consumer.tabs.${tab}`)}
                  </button>
                ))}
              </div>

              {vm.activeTab === "info" && (
                <div className="space-y-4 text-sm">
                  {vm.qrData.product.story && (
                    <p className="leading-relaxed text-slate-700">{vm.qrData.product.story}</p>
                  )}
                  <div>
                    <h3 className="mb-1 font-bold text-eco-deep">{t("consumer.ingredients")}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {vm.qrData.product.ingredients.map((item) => (
                        <span
                          key={item}
                          className="rounded-lg bg-eco-surface px-2.5 py-1 text-xs font-semibold text-slate-800"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                  {vm.qrData.product.nutrition?.perHundred && (
                    <div>
                      <h3 className="mb-2 font-bold text-eco-deep">{t("consumer.nutrition")}</h3>
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-xl bg-eco-surface p-2">
                          <span className="block text-slate-500">Kcal</span>
                          <strong>{vm.qrData.product.nutrition.perHundred.kcal}</strong>
                        </div>
                        <div className="rounded-xl bg-eco-surface p-2">
                          <span className="block text-slate-500">Protein</span>
                          <strong>{vm.qrData.product.nutrition.perHundred.protein}g</strong>
                        </div>
                        <div className="rounded-xl bg-eco-surface p-2">
                          <span className="block text-slate-500">Carbs</span>
                          <strong>{vm.qrData.product.nutrition.perHundred.carbs}g</strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {vm.activeTab === "storage" && (
                <div className="space-y-3 text-sm text-slate-700">
                  <p>{vm.qrData.product.storageAdvice || t("common.noData")}</p>
                  {vm.qrData.product.usageTips && (
                    <p className="rounded-xl bg-eco-surface p-3">{vm.qrData.product.usageTips}</p>
                  )}
                </div>
              )}

              {vm.activeTab === "traceability" && (
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-2 rounded-xl bg-eco-surface p-3">
                    <MapPin className="mt-0.5 h-5 w-5 text-eco-primary" />
                    <div>
                      <p className="font-bold text-eco-deep">
                        {vm.qrData.product.origin.wilaya || vm.qrData.producer.wilaya}
                      </p>
                      <p className="text-xs text-slate-600">
                        {vm.qrData.product.origin.description}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-eco-border p-3">
                      <span className="block text-slate-500">{t("consumer.productionDate")}</span>
                      <strong>{vm.qrData.batch.productionDate}</strong>
                    </div>
                    <div className="rounded-xl border border-eco-border p-3">
                      <span className="block text-slate-500">{t("consumer.lot")}</span>
                      <strong>{vm.qrData.batch.lotNumber}</strong>
                    </div>
                  </div>
                  {vm.qrData.producer.partnerProducers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {vm.qrData.producer.partnerProducers.map((p) => (
                        <span
                          key={p}
                          className="rounded-full border border-eco-border px-3 py-1 text-xs font-semibold text-eco-deep"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
