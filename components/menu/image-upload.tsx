"use client";

import { useState, useRef } from "react";
import { Upload, X, ImageOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  currentImage?: string | null;
  onImageChange: (url: string | null) => void;
  bucket?: string;
}

export function ImageUpload({ currentImage, onImageChange }: ImageUploadProps) {
  const [preview, setPreview] = useState<string | null>(currentImage ?? null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be under 5MB");
      return;
    }

    // Show local preview immediately
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setUploading(true);

    try {
      const { uploadMenuImage } = await import("@/lib/storage");
      const publicUrl = await uploadMenuImage(file);
      onImageChange(publicUrl);
      URL.revokeObjectURL(localUrl);
      setPreview(publicUrl);
    } catch (err) {
      console.error("Upload failed", err);
      alert("Failed to upload image");
      setPreview(currentImage ?? null);
    } finally {
      setUploading(false);
    }
  }

  function handleRemove() {
    if (preview && preview !== currentImage) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    onImageChange(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-muted-foreground">
        Image <span className="font-normal">(optional)</span>
      </label>

      {preview ? (
        <div className="relative w-full aspect-video max-h-40 rounded-lg overflow-hidden border border-border bg-muted/50">
          <img
            src={preview}
            alt="Preview"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/0 hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="text-xs"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span className="ml-1">Change</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="text-xs"
                onClick={handleRemove}
                disabled={uploading}
              >
                <X className="h-3.5 w-3.5" />
                <span className="ml-1">Remove</span>
              </Button>
            </div>
          </div>
          {uploading && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <div className="flex items-center gap-2 text-white text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "w-full aspect-video max-h-40 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center gap-1.5 transition-colors",
            "hover:border-primary/50 hover:bg-primary/5",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          ) : (
            <>
              <ImageOff className="h-5 w-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Click to upload image</span>
              <span className="text-[10px] text-muted-foreground/60">PNG, JPG up to 5MB</span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />
    </div>
  );
}
