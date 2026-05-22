"use client";

import { createElement, forwardRef, type HTMLAttributes } from "react";

export interface ModelViewerProps extends HTMLAttributes<HTMLElement> {
  src?: string;
  alt?: string;
  "camera-controls"?: boolean | string;
  ar?: boolean | string;
  "ar-modes"?: string;
  "min-camera-orbit"?: string;
  "max-camera-orbit"?: string;
  exposure?: string | number;
  "shadow-intensity"?: string | number;
  loading?: string;
  reveal?: string;
  poster?: string;
  style?: React.CSSProperties & { "--poster-color"?: string };
}

export const ModelViewerElement = forwardRef<HTMLElement, ModelViewerProps>(
  (props, ref) => {
    const { children, ...rest } = props;
    return createElement("model-viewer", { ...rest, ref }, children);
  }
);

ModelViewerElement.displayName = "ModelViewerElement";
