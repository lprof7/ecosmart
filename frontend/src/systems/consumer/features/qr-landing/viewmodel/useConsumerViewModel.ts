import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  analyzeVideoFrame,
  type AnalyzedStatus
} from "@/systems/consumer/features/freshness-check/model/colorAnalyzer";
import {
  consumerRepository,
  type SubmitScanResponse
} from "@/systems/consumer/features/qr-landing/model/consumerRepository";

function getDeviceId(): string {
  const key = "ecosmart_device_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export function useConsumerViewModel(qrId: string) {
  const { i18n } = useTranslation();
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<AnalyzedStatus | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitScanResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "storage" | "traceability">("info");
  const [photoOptIn, setPhotoOptIn] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    void consumerRepository.warmUp();
  }, []);

  const qrQuery = useQuery({
    queryKey: ["public-qr", qrId, i18n.language],
    queryFn: () => consumerRepository.getQrInfo(qrId, i18n.language),
    enabled: Boolean(qrId),
    retry: 2
  });

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = useCallback(async () => {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError("camera_unavailable");
    }
  }, []);

  const submitFreshness = useCallback(
    async (status: "green" | "yellow" | "red", source: "auto" | "manual", conf?: number) => {
      setSelectedStatus(status);
      setConfidence(conf ?? null);
      setSubmitting(true);
      try {
        const res = await consumerRepository.submitScan(qrId, {
          status,
          source,
          confidence: conf,
          deviceId: getDeviceId()
        });
        setSubmitResult(res);
      } catch {
        // Silent fallback: consumer still sees local status advice
      } finally {
        setSubmitting(false);
      }
    },
    [qrId]
  );

  const captureAndAnalyze = useCallback(async () => {
    if (!videoRef.current) return;
    const analysis = analyzeVideoFrame(videoRef.current);
    stopCamera();
    if (analysis.status === "inconclusive") {
      setSelectedStatus("inconclusive");
      setConfidence(analysis.confidence);
      setSubmitResult(null);
      return;
    }
    await submitFreshness(analysis.status, "auto", analysis.confidence);
  }, [stopCamera, submitFreshness]);

  const resetCheck = useCallback(() => {
    setSelectedStatus(null);
    setConfidence(null);
    setSubmitResult(null);
  }, []);

  return {
    qrData: qrQuery.data,
    isLoading: qrQuery.isLoading,
    isError: qrQuery.isError,
    refetch: qrQuery.refetch,
    videoRef,
    cameraActive,
    cameraError,
    startCamera,
    stopCamera,
    captureAndAnalyze,
    submitManual: (status: "green" | "yellow" | "red") => submitFreshness(status, "manual"),
    selectedStatus,
    confidence,
    submitResult,
    submitting,
    resetCheck,
    activeTab,
    setActiveTab,
    photoOptIn,
    setPhotoOptIn
  };
}
