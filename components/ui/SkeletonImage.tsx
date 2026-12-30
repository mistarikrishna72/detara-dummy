"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";

export default function SkeletonImage({
  className = "",
  skeletonClassName = "",
  onLoad,
  onError,
  alt,
  unoptimized,
  ...props
}: ImageProps & { skeletonClassName?: string }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const isRemote = typeof props.src === "string" && /^https?:\/\//.test(props.src);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [props.src]);

  return (
    <>
      {!loaded && (
        <span
          aria-hidden="true"
          className={`skeleton absolute inset-0 ${skeletonClassName}`}
        />
      )}
      <Image
        {...props}
        ref={imgRef}
        alt={alt}
        unoptimized={unoptimized ?? isRemote}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
        className={`${className} transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </>
  );
}
