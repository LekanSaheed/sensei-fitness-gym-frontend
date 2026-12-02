"use client";

import { Warning2 } from "iconsax-react";
import jsQR from "jsqr";
import React, { useEffect, useRef, useState } from "react";

type Detector = {
  detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]>;
};

/** Opens the camera and reports each QR code it sees */
const QrCamera = ({ onCode }: { onCode: (text: string) => void }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [error, setError] = useState("");

  // Always call the latest handler without restarting the camera
  const handler = useRef(onCode);

  useEffect(() => {
    handler.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let stopped = false;

    let stream: MediaStream | null = null;

    let frame = 0;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("This browser can't open the camera.");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch (err) {
        if (!stopped) {
          setError(
            (err as DOMException)?.name === "NotAllowedError"
              ? "Camera access is blocked. Allow it in your browser settings."
              : "Couldn't open the camera."
          );
        }
        return;
      }

      const video = videoRef.current;

      // Closed while the permission prompt was showing
      if (stopped || !video) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      video.srcObject = stream;

      try {
        await video.play();
      } catch {
        return;
      }

      // The browser's own detector is faster; jsQR works everywhere else
      let detector: Detector | null = null;

      const BD = (
        window as unknown as {
          BarcodeDetector?: {
            new (o: { formats: string[] }): Detector;
            getSupportedFormats?: () => Promise<string[]>;
          };
        }
      ).BarcodeDetector;

      try {
        if (BD && (await BD.getSupportedFormats?.())?.includes("qr_code")) {
          detector = new BD({ formats: ["qr_code"] });
        }
      } catch {
        detector = null;
      }

      const canvas = document.createElement("canvas");

      let last = 0;

      let busy = false;

      const tick = async (time: number) => {
        if (stopped) return;

        frame = requestAnimationFrame(tick);

        if (busy || time - last < 160 || !video.videoWidth) return;

        last = time;

        busy = true;

        try {
          let text: string | undefined;

          if (detector) {
            text = (await detector.detect(video))[0]?.rawValue;
          } else {
            const scale = Math.min(1, 800 / video.videoWidth);

            const w = (canvas.width = Math.round(video.videoWidth * scale));

            const h = (canvas.height = Math.round(video.videoHeight * scale));

            const ctx = canvas.getContext("2d", { willReadFrequently: true });

            if (ctx) {
              ctx.drawImage(video, 0, 0, w, h);

              text = jsQR(ctx.getImageData(0, 0, w, h).data, w, h)?.data;
            }
          }

          if (text && !stopped) handler.current(text.trim());
        } catch {
          // Skip a bad frame and keep scanning
        } finally {
          busy = false;
        }
      };

      if (!stopped) frame = requestAnimationFrame(tick);
    };

    void start();

    return () => {
      stopped = true;

      cancelAnimationFrame(frame);

      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (error) {
    return (
      <p className="flex gap-2 rounded-[18px] bg-amber-50 border border-amber-200 p-4 text-[13px] text-amber-800">
        <Warning2 size={18} color="currentColor" className="shrink-0" />
        {error} Use the ticket code or email instead.
      </p>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[18px] bg-black aspect-square sm:aspect-[4/3]">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        playsInline
        muted
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="size-[60%] max-w-[260px] max-h-[260px] rounded-[22px] border-4 border-default" />
      </div>
      <p className="absolute bottom-3 inset-x-0 text-center text-[12px] text-white">
        Hold the QR code inside the frame
      </p>
    </div>
  );
};

export default QrCamera;
