"use client";

import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Box, Smartphone, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ModelViewerElement } from "@/components/menu/model-viewer-element";

interface ARItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  modelUrl: string | null;
  dietaryTags: string[];
  category: string;
}

interface ARViewerProps {
  item: ARItem;
}

export function ARViewer({ item }: ARViewerProps) {
  const [modelLoaded, setModelLoaded] = useState(false);
  const [arSupported, setArSupported] = useState(false);
  const viewerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Load model-viewer web component dynamically (client-side only)
    async function loadModelViewer() {
      try {
        await import("@google/model-viewer");
        setModelLoaded(true);
      } catch (e) {
        console.error("Failed to load model-viewer", e);
      }
    }
    loadModelViewer();
  }, []);

  useEffect(() => {
    // Check WebXR AR support
    const xr = (navigator as unknown as { xr?: { isSessionSupported: (mode: string) => Promise<boolean> } }).xr;
    if (xr) {
      xr.isSessionSupported("immersive-ar").then(setArSupported);
    }
  }, []);

  if (!item.modelUrl && !item.imageUrl) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-8 text-center">
        <Box className="h-12 w-12 text-muted-foreground/30 mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-1">No Media Available</h2>
        <p className="text-sm text-muted-foreground mb-6">Upload an image and 3D model to enable AR preview.</p>
        <Link href="/dashboard/menu">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Menu
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-black">
      {/* Top bar */}
      <header className="flex items-center h-14 px-4 bg-black/80 backdrop-blur-sm border-b border-white/10 sticky top-0 z-20">
        <Link
          href="/dashboard/menu"
          className="flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <div className="flex-1" />
        <span className="text-xs text-white/40 font-mono">{item.name}</span>
      </header>

      {/* Model / Image viewer */}
      <div className="flex-1 relative flex items-center justify-center">
        {item.modelUrl && modelLoaded ? (
          <>
            <ModelViewerElement
              ref={viewerRef}
              src={item.modelUrl}
              alt={`3D model of ${item.name}`}
              className="w-full h-full"
              camera-controls
              ar={arSupported}
              ar-modes="webxr scene-viewer quick-look"
              min-camera-orbit="auto auto 0.5m"
              max-camera-orbit="auto auto 5m"
              exposure="0.8"
              shadow-intensity="0.5"
              style={{ width: "100%", height: "100%", "--poster-color": "transparent" as string }}
              loading="eager"
            >
              <div slot="progress-bar" className="hidden" />
            </ModelViewerElement>

            {/* AR button overlay */}
            {arSupported && (
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10">
                <button
                  className="flex items-center gap-2 bg-white text-black px-5 py-3 rounded-full text-sm font-medium shadow-lg hover:bg-white/90 transition-colors"
                  onClick={() => {
                    const viewer = viewerRef.current as unknown as { activateAR?: () => void };
                    viewer?.activateAR?.();
                  }}
                >
                  <Smartphone className="h-5 w-5" />
                  View in Your Space
                </button>
              </div>
            )}

            {!arSupported && (
              <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white/60 px-4 py-2 rounded-full text-xs">
                <AlertTriangle className="h-3.5 w-3.5" />
                AR not available on this device — drag to orbit the model
              </div>
            )}
          </>
        ) : item.imageUrl ? (
          <>
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-contain p-4"
            />
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-white/10 backdrop-blur-sm text-white/60 px-4 py-2 rounded-full text-xs">
              <Box className="h-3.5 w-3.5" />
              {item.modelUrl ? "Loading 3D model..." : "Upload a 3D model to enable AR"}
            </div>
          </>
        ) : null}
      </div>

      {/* Bottom details */}
      <div className="bg-background border-t border-border px-5 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              {item.category}
            </p>
            <h2 className="text-lg font-semibold text-foreground tracking-tight">
              {item.name}
            </h2>
          </div>
          <p className="text-xl font-semibold text-foreground">
            ${item.price.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}
