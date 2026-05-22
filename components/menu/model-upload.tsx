"use client";

import { useState, useRef } from "react";
import { Box, X, Upload, Loader2, FileIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ModelUploadProps {
  currentModel?: string | null;
  onModelChange: (url: string | null) => void;
}

export function ModelUpload({ currentModel, onModelChange }: ModelUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function getFileName(url: string) {
    try {
      const segments = new URL(url).pathname.split("/");
      return segments[segments.length - 1] || "3D Model";
    } catch {
      return "3D Model";
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const validExts = [".glb", ".gltf", ".usdz", ".reality"];
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!validExts.includes(ext)) {
      alert("Please select a .glb, .gltf, .usdz, or .reality file");
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      alert("3D model must be under 50MB");
      return;
    }

    setFileName(file.name);
    setUploading(true);

    try {
      const { uploadMenuModel } = await import("@/lib/storage");
      const publicUrl = await uploadMenuModel(file);
      onModelChange(publicUrl);
    } catch (err) {
      console.error("Model upload failed", err);
      alert("Failed to upload 3D model");
      setFileName(null);
    } finally {
      setUploading(false);
    }
  }

  function handleRemove() {
    setFileName(null);
    onModelChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const hasModel = currentModel || fileName;

  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-muted-foreground">
        3D Model <span className="font-normal">(optional — for AR preview)</span>
      </label>

      {hasModel ? (
        <div className="flex items-center gap-3 p-3 border border-border rounded-lg bg-muted/30">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Box className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {fileName || getFileName(currentModel!)}
            </p>
            <p className="text-[10px] text-muted-foreground">3D Model</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleRemove}
            disabled={uploading}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "w-full p-4 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-1.5 transition-colors",
            "hover:border-primary/50 hover:bg-primary/5",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Uploading...</span>
            </>
          ) : (
            <>
              <Box className="h-6 w-6 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Upload .glb / .gltf / .usdz model</span>
              <span className="text-[10px] text-muted-foreground/60">Max 50MB</span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".glb,.gltf,.usdz,.reality"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  );
}
