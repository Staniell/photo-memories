"use client";

import Image from "next/image";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import styles from "./page.module.css";

type MemoryPhoto = {
  id: string;
  name: string;
  src: string;
  x: number;
  y: number;
  rotation: number;
  zIndex: number;
};

type DragState = {
  photoId: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
} | null;

const PHOTO_WIDTH = 170;
const PHOTO_HEIGHT = 204;
const SAFE_MARGIN = 22;

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const objectUrlsRef = useRef<string[]>([]);
  const zCounterRef = useRef(10);

  const [photos, setPhotos] = useState<MemoryPhoto[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState>(null);
  const [boardSize, setBoardSize] = useState({ width: 940, height: 620 });

  useEffect(() => {
    const board = boardRef.current;
    if (!board || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }
      const { width, height } = entry.contentRect;
      setBoardSize({ width, height });
    });

    observer.observe(board);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      objectUrlsRef.current = [];
    };
  }, []);

  const selectedPhoto = useMemo(
    () => photos.find((photo) => photo.id === selectedId) ?? null,
    [photos, selectedId],
  );

  const clampPosition = (x: number, y: number) => {
    const maxX = Math.max(SAFE_MARGIN, boardSize.width - PHOTO_WIDTH - SAFE_MARGIN);
    const maxY = Math.max(SAFE_MARGIN, boardSize.height - PHOTO_HEIGHT - SAFE_MARGIN);

    return {
      x: Math.min(Math.max(x, SAFE_MARGIN), maxX),
      y: Math.min(Math.max(y, SAFE_MARGIN), maxY),
    };
  };

  const bringToFront = (photoId: string) => {
    zCounterRef.current += 1;
    setPhotos((current) =>
      current.map((photo) =>
        photo.id === photoId ? { ...photo, zIndex: zCounterRef.current } : photo,
      ),
    );
  };

  const onUploadPhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const incomingFiles = Array.from(event.target.files ?? []);
    if (incomingFiles.length === 0) {
      return;
    }

    const baseCount = photos.length;
    const now = Date.now();

    const nextPhotos = incomingFiles.map((file, index) => {
      const src = URL.createObjectURL(file);
      objectUrlsRef.current.push(src);

      const rawX =
        SAFE_MARGIN +
        ((baseCount + index) * 38 + Math.random() * 100) %
          Math.max(1, boardSize.width - PHOTO_WIDTH - SAFE_MARGIN * 2);
      const rawY =
        SAFE_MARGIN +
        ((baseCount + index) * 28 + Math.random() * 96) %
          Math.max(1, boardSize.height - PHOTO_HEIGHT - SAFE_MARGIN * 2);

      const clamped = clampPosition(rawX, rawY);

      zCounterRef.current += 1;

      return {
        id: `${now}-${index}-${file.name}`,
        name: file.name,
        src,
        x: clamped.x,
        y: clamped.y,
        rotation: Math.round((Math.random() * 16 - 8) * 10) / 10,
        zIndex: zCounterRef.current,
      } satisfies MemoryPhoto;
    });

    setPhotos((current) => [...current, ...nextPhotos]);
    setSelectedId(nextPhotos[nextPhotos.length - 1]?.id ?? null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const clearBoard = () => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current = [];
    setPhotos([]);
    setSelectedId(null);
    setDragState(null);
  };

  const handlePointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
    photoId: string,
  ) => {
    const board = boardRef.current;
    if (!board) {
      return;
    }

    const boardRect = board.getBoundingClientRect();
    const targetPhoto = photos.find((photo) => photo.id === photoId);
    if (!targetPhoto) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    setSelectedId(photoId);
    bringToFront(photoId);

    setDragState({
      photoId,
      pointerId: event.pointerId,
      offsetX: event.clientX - boardRect.left - targetPhoto.x,
      offsetY: event.clientY - boardRect.top - targetPhoto.y,
    });
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragState || event.pointerId !== dragState.pointerId) {
      return;
    }

    const board = boardRef.current;
    if (!board) {
      return;
    }

    const boardRect = board.getBoundingClientRect();
    const desiredX = event.clientX - boardRect.left - dragState.offsetX;
    const desiredY = event.clientY - boardRect.top - dragState.offsetY;
    const clamped = clampPosition(desiredX, desiredY);

    setPhotos((current) =>
      current.map((photo) =>
        photo.id === dragState.photoId
          ? {
              ...photo,
              x: clamped.x,
              y: clamped.y,
            }
          : photo,
      ),
    );
  };

  const endDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragState && event.pointerId === dragState.pointerId) {
      setDragState(null);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const rotateSelectedPhoto = (delta: number) => {
    if (!selectedId) {
      return;
    }

    setPhotos((current) =>
      current.map((photo) =>
        photo.id === selectedId
          ? {
              ...photo,
              rotation: Math.max(-30, Math.min(30, photo.rotation + delta)),
            }
          : photo,
      ),
    );
  };

  return (
    <main className={styles.page}>
      <header className={styles.toolbar}>
        <div className={styles.titleBlock}>
          <p className={styles.kicker}>Photo Memories</p>
          <h1>Nostalgic Pinboard</h1>
          <p className={styles.subtitle}>
            Upload your pictures, pin them, drag them around, and frame your favorite
            moments.
          </p>
        </div>

        <div className={styles.actions}>
          <label className={styles.uploadButton}>
            Add Memories
            <input
              ref={fileInputRef}
              className={styles.hiddenInput}
              type="file"
              accept="image/*"
              multiple
              onChange={onUploadPhotos}
            />
          </label>

          <button
            className={styles.clearButton}
            type="button"
            onClick={clearBoard}
            disabled={photos.length === 0}
          >
            Clear Board
          </button>
        </div>
      </header>

      <section className={styles.boardFrame}>
        <div className={styles.boardGlow} />
        <div ref={boardRef} className={styles.board}>
          <div className={styles.boardTexture} aria-hidden="true" />

          {photos.length === 0 ? (
            <div className={styles.emptyState}>
              <p>Pin your first photo to start your wall of memories.</p>
            </div>
          ) : null}

          {photos.map((photo) => {
            const isSelected = selectedId === photo.id;

            return (
              <button
                key={photo.id}
                type="button"
                className={`${styles.photo} ${isSelected ? styles.selected : ""}`}
                onPointerDown={(event) => handlePointerDown(event, photo.id)}
                onPointerMove={handlePointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClick={() => {
                  setSelectedId(photo.id);
                  bringToFront(photo.id);
                }}
                style={{
                  left: `${photo.x}px`,
                  top: `${photo.y}px`,
                  zIndex: photo.zIndex,
                  transform: `rotate(${photo.rotation}deg)`,
                }}
                aria-label={`Memory photo ${photo.name}`}
              >
                <span className={styles.pin} aria-hidden="true" />
                <span className={styles.photoInner}>
                  <Image
                    src={photo.src}
                    alt={photo.name}
                    fill
                    unoptimized
                    sizes="170px"
                    draggable={false}
                    className={styles.photoImage}
                  />
                </span>
                <span className={styles.caption}>{photo.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={styles.rotatePanel}>
        <p className={styles.rotateLabel}>
          {selectedPhoto
            ? `Adjust angle for: ${selectedPhoto.name}`
            : "Select a photo to adjust its angle"}
        </p>
        <div className={styles.rotateActions}>
          <button
            type="button"
            className={styles.rotateButton}
            onClick={() => rotateSelectedPhoto(-3)}
            disabled={!selectedPhoto}
          >
            Rotate Left
          </button>
          <button
            type="button"
            className={styles.rotateButton}
            onClick={() => rotateSelectedPhoto(3)}
            disabled={!selectedPhoto}
          >
            Rotate Right
          </button>
        </div>
      </section>
    </main>
  );
}
