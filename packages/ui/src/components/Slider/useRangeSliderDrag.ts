import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import {
  clampNumber,
  clientPointToSliderValue,
  snapValueToStep,
  type SliderOrientation,
} from './sliderUtils';

export function normalizeTuple(
  tuple: readonly [number, number],
  min: number,
  max: number,
  step: number,
  minDistance: number
): [number, number] {
  const low = snapValueToStep(tuple[0], min, max, step);
  const high = snapValueToStep(tuple[1], min, max, step);
  if (low + minDistance <= high) {
    return [low, high];
  }
  const adjustedHigh = snapValueToStep(clampNumber(low + minDistance, min, max), min, max, step);
  const adjustedLow =
    adjustedHigh - minDistance >= min
      ? snapValueToStep(adjustedHigh - minDistance, min, max, step)
      : min;
  return [Math.min(adjustedLow, adjustedHigh), adjustedHigh];
}

export function useRangeSliderDrag({
  trackRef,
  thumbRefs,
  currentRange,
  latestRangeRef,
  min,
  max,
  step,
  orientation,
  resolvedDisabled,
  resolvedReadOnly,
  updateThumb,
  onChangeCommit,
}: {
  trackRef: RefObject<HTMLDivElement | null>;
  thumbRefs: RefObject<[HTMLDivElement | null, HTMLDivElement | null]>;
  currentRange: [number, number];
  latestRangeRef: RefObject<[number, number]>;
  min: number;
  max: number;
  step: number;
  orientation: SliderOrientation;
  resolvedDisabled: boolean;
  resolvedReadOnly: boolean;
  updateThumb: (thumbIndex: 0 | 1, nextRaw: number, commit?: boolean) => void;
  onChangeCommit?: (value: [number, number]) => void;
}) {
  const draggingRef = useRef<{ mode: 'pointer' | 'mouse'; index: 0 | 1 } | null>(null);
  const [activeThumbIndex, setActiveThumbIndex] = useState<0 | 1 | null>(null);

  const resolveClosestThumbIndex = useCallback(
    (targetValue: number): 0 | 1 => {
      const dist0 = Math.abs(targetValue - currentRange[0]);
      const dist1 = Math.abs(targetValue - currentRange[1]);
      if (dist0 === dist1) {
        return targetValue >= currentRange[1] ? 1 : 0;
      }
      return dist0 < dist1 ? 0 : 1;
    },
    [currentRange]
  );

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number, thumbIndex: 0 | 1) => {
      const track = trackRef.current;
      if (!track) {
        return;
      }
      const rect = track.getBoundingClientRect();
      const next = clientPointToSliderValue(clientX, clientY, rect, orientation, min, max, step);
      updateThumb(thumbIndex, next, false);
    },
    [max, min, orientation, step, trackRef, updateThumb]
  );

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const active = draggingRef.current;
      if (!active || active.mode !== 'pointer') {
        return;
      }
      updateFromClientPoint(event.clientX, event.clientY, active.index);
    };

    const handlePointerUp = () => {
      const active = draggingRef.current;
      if (!active || active.mode !== 'pointer') {
        return;
      }
      draggingRef.current = null;
      setActiveThumbIndex(null);
      onChangeCommit?.(latestRangeRef.current);
    };

    const handleMouseMove = (event: MouseEvent) => {
      const active = draggingRef.current;
      if (!active || active.mode !== 'mouse') {
        return;
      }
      updateFromClientPoint(event.clientX, event.clientY, active.index);
    };

    const handleMouseUp = () => {
      const active = draggingRef.current;
      if (!active || active.mode !== 'mouse') {
        return;
      }
      draggingRef.current = null;
      setActiveThumbIndex(null);
      onChangeCommit?.(latestRangeRef.current);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [latestRangeRef, onChangeCommit, updateFromClientPoint]);

  const beginDrag = (
    mode: 'pointer' | 'mouse',
    clientX: number,
    clientY: number,
    explicitIndex?: 0 | 1
  ) => {
    if (resolvedDisabled || resolvedReadOnly) {
      return;
    }

    const track = trackRef.current;
    let targetIndex: 0 | 1 = explicitIndex ?? 0;
    if (explicitIndex === undefined && track) {
      const candidateVal = clientPointToSliderValue(
        clientX,
        clientY,
        track.getBoundingClientRect(),
        orientation,
        min,
        max,
        step
      );
      targetIndex = resolveClosestThumbIndex(candidateVal);
    }

    draggingRef.current = { mode, index: targetIndex };
    setActiveThumbIndex(targetIndex);
    thumbRefs.current[targetIndex]?.focus();
    updateFromClientPoint(clientX, clientY, targetIndex);
  };

  const handleControlPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    beginDrag('pointer', event.clientX, event.clientY);
  };

  const handleControlMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || draggingRef.current !== null) {
      return;
    }
    beginDrag('mouse', event.clientX, event.clientY);
  };

  return {
    activeThumbIndex,
    draggingRef,
    beginDrag,
    handleControlPointerDown,
    handleControlMouseDown,
  };
}
