import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Leaf,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  XCircle
} from "lucide-react";
import { Button } from "@/core/ui/components";
import { LanguageSwitcher } from "@/core/ui/LanguageSwitcher";
import { QrScannerModal } from "@/welcome/QrScannerModal";

type DemoIndicatorState = "green" | "yellow" | "red";

export function WelcomePage() {
  const { t } = useTranslation();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [previewState, setPreviewState] = useState<DemoIndicatorState>("green");

  const indicatorMeta: Record<
    DemoIndicatorState,
    {
      ring: string;
      glow: string;
      bg: string;
      border: string;
      dot: string;
      icon: React.ReactNode;
      label: string;
      advice: string;
    }
  > = {
    green: {
      ring: "from-emerald-400 via-eco-vibrant to-emerald-600",
      glow: "shadow-[0_0_50px_rgba(97,170,30,0.45)]",
      bg: "bg-emerald-50",
      border: "border-emerald-300",
      dot: "bg-eco-vibrant",
      icon: <CheckCircle2 className="h-6 w-6 text-eco-vibrant" />,
      label: t("status.green"),
      advice: t("consumer.advice.green")
    },
    yellow: {
      ring: "from-amber-300 via-eco-yellow to-amber-500",
      glow: "shadow-[0_0_50px_rgba(250,199,15,0.45)]",
      bg: "bg-amber-50",
      border: "border-amber-300",
      dot: "bg-eco-yellow",
      icon: <AlertTriangle className="h-6 w-6 text-amber-600" />,
      label: t("status.yellow"),
      advice: t("consumer.advice.yellow")
    },
    red: {
      ring: "from-red-400 via-eco-red to-red-700",
      glow: "shadow-[0_0_50px_rgba(233,8,12,0.4)]",
      bg: "bg-red-50",
      border: "border-red-300",
      dot: "bg-eco-red",
      icon: <XCircle className="h-6 w-6 text-eco-red" />,
      label: t("status.red"),
      advice: t("consumer.advice.red")
    }
  };

  const activeMeta = indicatorMeta[previewState];

  return (
    <div className="min-h-screen bg-[#F7F9F4] text-slate-900 selection:bg-eco-vibrant/25">
      {/* Floating Glass Header */}
      <header className="sticky top-0 z-30 border-b border-eco-border/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/ecosmart-logo.png" alt="EcoSmart" className="h-10 w-10 object-contain" />
            <span className="text-lg font-extrabold tracking-tight text-eco-deep">
              {t("brand")}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-bold text-slate-700 md:flex">
            <a href="#how-it-works" className="transition hover:text-eco-deep">
              {t("landing.navHow")}
            </a>
            <a href="#bio-indicator" className="transition hover:text-eco-deep">
              {t("landing.navIndicator")}
            </a>
            <a href="#sustainability" className="transition hover:text-eco-deep">
              {t("landing.navEco")}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <Button size="sm" onClick={() => setScannerOpen(true)} className="shadow-sm">
              <Camera className="h-4 w-4" />
              <span className="hidden sm:inline">{t("landing.scanCta")}</span>
              <span className="sm:hidden">QR</span>
            </Button>
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Hero Section */}
        <section className="relative overflow-hidden pb-16 pt-12 md:pb-24 md:pt-20">
          {/* Organic Ambient Glows */}
          <div className="pointer-events-none absolute -top-24 start-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-eco-vibrant/15 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 end-0 h-80 w-80 rounded-full bg-emerald-200/30 blur-3xl" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-12">
            {/* Hero Copy */}
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-4 py-1.5 text-xs font-extrabold text-eco-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-eco-vibrant" />
                <span>{t("landing.badge")}</span>
              </div>

              <h1 className="text-4xl font-black leading-[1.15] tracking-tight text-eco-deep sm:text-5xl lg:text-6xl">
                {t("landing.heroTitle")}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {t("landing.heroSubtitle")}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex min-h-[54px] items-center justify-center gap-3 rounded-2xl bg-eco-deep px-7 py-3.5 text-base font-extrabold text-white shadow-lg shadow-eco-deep/25 transition hover:-translate-y-0.5 hover:bg-eco-primary focus:outline-none focus:ring-4 focus:ring-eco-vibrant/40"
                >
                  <Camera className="h-5 w-5" />
                  <span>{t("landing.scanCta")}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </button>

                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-eco-border bg-white px-6 py-3.5 text-base font-bold text-eco-deep transition hover:bg-eco-surface"
                >
                  {t("landing.learnMore")}
                </a>
              </div>

              {/* Trust Pills */}
              <div className="flex flex-wrap gap-2.5 pt-3 text-xs font-bold text-slate-700">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-eco-border bg-white/90 px-3 py-2">
                  <Leaf className="h-4 w-4 text-eco-vibrant" />
                  {t("landing.pillBiodegradable")}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-eco-border bg-white/90 px-3 py-2">
                  <QrCode className="h-4 w-4 text-eco-primary" />
                  {t("landing.pillNoApp")}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-eco-border bg-white/90 px-3 py-2">
                  <Lock className="h-4 w-4 text-eco-primary" />
                  {t("landing.pillPrivacy")}
                </span>
              </div>
            </div>

            {/* Hero Interactive Smart Packaging Art */}
            <div className="relative flex items-center justify-center lg:col-span-5">
              <div className="animate-float-slow relative w-full max-w-sm">
                {/* Stylized Kraft + PLA Smart Pouch */}
                <div className="relative overflow-hidden rounded-[2.25rem] border border-amber-900/15 bg-gradient-to-br from-[#EDE3D2] via-[#E5D7C0] to-[#D6C3A5] p-6 shadow-2xl">
                  {/* Top Pouch Seal */}
                  <div className="mb-5 flex items-center justify-between border-b border-amber-900/15 pb-3">
                    <div className="flex items-center gap-2">
                      <img src="/ecosmart-logo.png" alt="EcoSmart" className="h-7 w-7 object-contain" />
                      <span className="text-xs font-black tracking-wide text-eco-deep">
                        ECOSMART PACK
                      </span>
                    </div>
                    <span className="rounded-full bg-eco-deep px-2.5 py-0.5 text-[10px] font-bold text-emerald-100">
                      100% BIO PLA
                    </span>
                  </div>

                  {/* Bio-Freshness Indicator Window */}
                  <div className="relative mx-auto my-4 flex flex-col items-center justify-center rounded-3xl border border-white/60 bg-white/75 p-6 backdrop-blur-md">
                    <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-4 border-dashed border-eco-deep/20">
                      {/* Reference Ring Swatches */}
                      <span className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-white bg-eco-vibrant shadow" />
                      <span className="absolute bottom-3 -end-1 h-5 w-5 rounded-full border-2 border-white bg-eco-yellow shadow" />
                      <span className="absolute bottom-3 -start-1 h-5 w-5 rounded-full border-2 border-white bg-eco-red shadow" />

                      {/* Center Reactive Bio-Pigment */}
                      <div
                        className={`flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br transition-all duration-500 ${activeMeta.ring} ${activeMeta.glow}`}
                      >
                        <Leaf className="h-8 w-8 text-white" />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-eco-deep shadow-sm">
                      <span className={`h-2.5 w-2.5 rounded-full ${activeMeta.dot}`} />
                      <span>{activeMeta.label}</span>
                    </div>
                  </div>

                  {/* Bottom QR Scan Trigger on the Pouch */}
                  <button
                    type="button"
                    onClick={() => setScannerOpen(true)}
                    className="mt-4 flex w-full items-center justify-between rounded-2xl bg-eco-deep p-3.5 text-white transition hover:bg-eco-primary"
                  >
                    <div className="flex items-center gap-3 text-start">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                        <QrCode className="h-6 w-6 text-eco-vibrant" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold">{t("landing.scanCta")}</p>
                        <p className="text-[11px] text-emerald-200">{t("landing.pillLocal")}</p>
                      </div>
                    </div>
                    <Camera className="h-5 w-5 text-eco-vibrant" />
                  </button>
                </div>

                {/* Floating Glass Badge */}
                <div className="absolute -bottom-4 -start-4 hidden items-center gap-2 rounded-2xl border border-eco-border bg-white/95 px-4 py-2.5 text-xs font-extrabold text-eco-deep shadow-lg backdrop-blur sm:flex">
                  <MapPin className="h-4 w-4 text-eco-vibrant" />
                  <span>{t("consumer.localBadge")}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works — 3-Step Visual Journey */}
        <section id="how-it-works" className="border-y border-eco-border bg-white py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-eco-primary">
                {t("landing.howEyebrow")}
              </p>
              <h2 className="text-3xl font-black text-eco-deep sm:text-4xl">
                {t("landing.howTitle")}
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  num: "01",
                  icon: <QrCode className="h-6 w-6" />,
                  title: t("landing.step1Title"),
                  body: t("landing.step1Body")
                },
                {
                  num: "02",
                  icon: <Camera className="h-6 w-6" />,
                  title: t("landing.step2Title"),
                  body: t("landing.step2Body")
                },
                {
                  num: "03",
                  icon: <ShieldCheck className="h-6 w-6" />,
                  title: t("landing.step3Title"),
                  body: t("landing.step3Body")
                }
              ].map((step) => (
                <div
                  key={step.num}
                  className="group relative rounded-3xl border border-eco-border bg-eco-surface/60 p-7 transition hover:-translate-y-1 hover:border-eco-vibrant/50 hover:bg-white hover:shadow-xl"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-eco-deep text-white transition group-hover:bg-eco-primary">
                      {step.icon}
                    </span>
                    <span className="text-3xl font-black text-eco-deep/15">{step.num}</span>
                  </div>
                  <h3 className="mb-2 text-xl font-extrabold text-eco-deep">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Bio-Indicator Lab */}
        <section id="bio-indicator" className="py-16 md:py-24">
          <div className="mx-auto max-w-5xl px-4">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-eco-primary">
                {t("landing.indicatorEyebrow")}
              </p>
              <h2 className="mb-3 text-3xl font-black text-eco-deep sm:text-4xl">
                {t("landing.indicatorTitle")}
              </h2>
              <p className="text-sm text-slate-600 sm:text-base">{t("landing.indicatorSubtitle")}</p>
            </div>

            <div className="grid items-center gap-8 rounded-[2rem] border border-eco-border bg-white p-6 shadow-sm md:grid-cols-12 md:p-10">
              <div className="space-y-3 md:col-span-5">
                {(["green", "yellow", "red"] as const).map((st) => {
                  const m = indicatorMeta[st];
                  const active = previewState === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPreviewState(st)}
                      className={`flex w-full items-center gap-3.5 rounded-2xl border-2 p-4 text-start transition ${
                        active
                          ? `${m.border} ${m.bg} shadow-sm`
                          : "border-eco-border bg-white hover:bg-eco-surface"
                      }`}
                    >
                      <span className={`h-4 w-4 shrink-0 rounded-full ${m.dot}`} />
                      <span className="text-base font-extrabold text-eco-deep">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              <div
                className={`flex flex-col items-center gap-4 rounded-3xl border-2 p-8 text-center transition-all md:col-span-7 ${activeMeta.border} ${activeMeta.bg}`}
              >
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br transition-all duration-500 ${activeMeta.ring} ${activeMeta.glow}`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow">
                    {activeMeta.icon}
                  </div>
                </div>
                <h3 className="text-2xl font-black text-eco-deep">{activeMeta.label}</h3>
                <p className="max-w-md text-sm font-semibold leading-relaxed text-slate-700">
                  {activeMeta.advice}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sustainability & Privacy Promise */}
        <section id="sustainability" className="px-4 py-8 md:py-12">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-eco-deep p-8 text-white shadow-2xl md:p-14">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <p className="text-xs font-extrabold uppercase tracking-widest text-eco-vibrant">
                  {t("landing.ecoEyebrow")}
                </p>
                <h2 className="text-3xl font-black leading-tight sm:text-4xl">
                  {t("landing.ecoTitle")}
                </h2>
                <p className="text-base leading-relaxed text-emerald-100/90">
                  {t("landing.ecoBody")}
                </p>
              </div>

              <div className="space-y-3 lg:col-span-5">
                {[t("landing.ecoPoint1"), t("landing.ecoPoint2"), t("landing.ecoPoint3")].map(
                  (point, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                    >
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-eco-vibrant" />
                      <span className="text-sm font-bold text-emerald-50">{point}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated B2B Producer Entry Band (Separate Portal Link) */}
        <section className="py-14 md:py-20">
          <div className="mx-auto max-w-5xl px-4">
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-eco-border bg-white p-8 shadow-sm md:flex-row md:items-center md:p-10">
              <div className="max-w-xl space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-widest text-eco-primary">
                  {t("landing.b2bEyebrow")}
                </p>
                <h2 className="text-2xl font-black text-eco-deep">{t("landing.b2bTitle")}</h2>
                <p className="text-sm text-slate-600">{t("landing.b2bBody")}</p>
              </div>
              <Link
                to="/producer/login"
                className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl border-2 border-eco-deep bg-white px-6 py-3 text-sm font-extrabold text-eco-deep transition hover:bg-eco-deep hover:text-white"
              >
                <Store className="h-4 w-4" />
                <span>{t("landing.b2bCta")}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer — No Admin Links */}
      <footer className="border-t border-eco-border bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <img src="/ecosmart-logo.png" alt="EcoSmart" className="h-8 w-8 object-contain" />
            <span className="text-sm font-extrabold text-eco-deep">{t("brand")}</span>
          </div>
          <div className="flex items-center gap-5 text-xs font-bold text-slate-500">
            <Link to="/producer/login" className="hover:text-eco-deep">
              {t("landing.navProducer")}
            </Link>
            <span dir="ltr">© {new Date().getFullYear()} EcoSmart Packaging</span>
          </div>
        </div>
      </footer>

      {/* Live Camera QR Scanner Modal */}
      <QrScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </div>
  );
}
