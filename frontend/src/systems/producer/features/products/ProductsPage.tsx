import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import { Button, Card, Input, Modal } from "@/core/ui/components";
import { producerRepository } from "@/systems/producer/model/producerRepository";

export function ProductsPage({ readOnly }: { readOnly: boolean }) {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"ar" | "fr" | "en">("ar");
  const [name, setName] = useState({ ar: "", fr: "", en: "" });
  const [story, setStory] = useState({ ar: "", fr: "", en: "" });
  const [storageAdvice, setStorageAdvice] = useState({ ar: "", fr: "", en: "" });
  const [ingredientsText, setIngredientsText] = useState({ ar: "", fr: "", en: "" });
  const [wilaya, setWilaya] = useState("الوادي");

  const productsQuery = useQuery({
    queryKey: ["producer-products"],
    queryFn: () => producerRepository.listProducts()
  });

  const createMutation = useMutation({
    mutationFn: producerRepository.createProduct,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["producer-products"] });
      setOpen(false);
      setName({ ar: "", fr: "", en: "" });
      setStory({ ar: "", fr: "", en: "" });
      setStorageAdvice({ ar: "", fr: "", en: "" });
      setIngredientsText({ ar: "", fr: "", en: "" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: producerRepository.deleteProduct,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["producer-products"] })
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const splitList = (s: string) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    createMutation.mutate({
      name,
      story,
      storageAdvice,
      ingredients: {
        ar: splitList(ingredientsText.ar),
        fr: splitList(ingredientsText.fr),
        en: splitList(ingredientsText.en)
      },
      origin: { wilaya, description: "" }
    });
  };

  const lang = (["ar", "fr", "en"].includes(i18n.language) ? i18n.language : "ar") as "ar" | "fr" | "en";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.products")}</h1>
        <Button disabled={readOnly} onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          {t("producer.addProduct")}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {productsQuery.data?.items.map((product) => (
          <Card key={product.id} className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-eco-deep">
                  {product.name[lang] || product.name.ar || product.name.fr || product.name.en}
                </h2>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => deleteMutation.mutate(product.id)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-eco-red disabled:opacity-40"
                  aria-label={t("common.delete")}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-slate-600">
                {product.story[lang] || product.story.ar || product.story.fr}
              </p>
              <p className="text-xs font-semibold text-eco-primary">
                {t("consumer.origin")}: {product.origin?.wilaya || "—"}
              </p>
            </div>
          </Card>
        ))}
        {!productsQuery.isLoading && !productsQuery.data?.items.length && (
          <Card className="md:col-span-2 text-center text-slate-500">{t("common.noData")}</Card>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t("producer.addProduct")}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-2">
            {(["ar", "fr", "en"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setTab(code)}
                className={`rounded-xl px-4 py-2 text-xs font-bold uppercase ${
                  tab === code ? "bg-eco-deep text-white" : "bg-eco-surface text-slate-700"
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <Input
            label={`Name (${tab.toUpperCase()})`}
            required={tab === "ar"}
            value={name[tab]}
            onChange={(e) => setName({ ...name, [tab]: e.target.value })}
          />
          <Input
            label={`Story (${tab.toUpperCase()})`}
            value={story[tab]}
            onChange={(e) => setStory({ ...story, [tab]: e.target.value })}
          />
          <Input
            label={`Ingredients comma-separated (${tab.toUpperCase()})`}
            value={ingredientsText[tab]}
            onChange={(e) => setIngredientsText({ ...ingredientsText, [tab]: e.target.value })}
          />
          <Input
            label={`Storage advice (${tab.toUpperCase()})`}
            value={storageAdvice[tab]}
            onChange={(e) => setStorageAdvice({ ...storageAdvice, [tab]: e.target.value })}
          />
          <Input
            label={t("consumer.origin")}
            value={wilaya}
            onChange={(e) => setWilaya(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? t("common.loading") : t("common.save")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
