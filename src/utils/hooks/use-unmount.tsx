import {
  implicit$FirstArg,
  isBrowser,
  type QRL,
  type Signal,
  useOnDocument,
  useSerializer$,
  useTask$
} from "@qwik.dev/core";

export function useResumedQrl(qrl: QRL<() => void>): void {
  useOnDocument("qresume", qrl);
}

export const useResumed$ = implicit$FirstArg(useResumedQrl);

/**
 * Global MutationObserver for tracking Qwik DOM removals.
 * More efficient than creating one observer per component instance.
 */
class GlobalUnmountObserver {
  private observer: MutationObserver | null = null;
  private cleanupMap = new WeakMap<Element, Set<() => void>>();
  private elementsToWatch = new Set<Element>();

  private initObserver() {
    if (this.observer || typeof document === "undefined") return;

    this.observer = new MutationObserver(() => {
      for (const element of this.elementsToWatch) {
        if (!element.parentElement || !document.contains(element)) {
          const cleanups = this.cleanupMap.get(element);
          if (cleanups) {
            for (const cleanup of cleanups) {
              cleanup();
            }
            cleanups.clear();
          }
          this.elementsToWatch.delete(element);
        }
      }

      if (this.elementsToWatch.size === 0) {
        this.observer?.disconnect();
        this.observer = null;
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  register(element: Element, cleanup: () => void) {
    this.initObserver();

    if (!this.cleanupMap.has(element)) {
      this.cleanupMap.set(element, new Set());
    }

    this.cleanupMap.get(element)?.add(cleanup);
    this.elementsToWatch.add(element);
  }

  unregister(element: Element, cleanup: () => void) {
    const cleanups = this.cleanupMap.get(element);
    if (cleanups) {
      cleanups.delete(cleanup);

      if (cleanups.size === 0) {
        this.elementsToWatch.delete(element);
      }
    }
  }
}

const globalUnmountObserver = new GlobalUnmountObserver();

export function useMountTaskQrl(
  taskFn: QRL<(ctx: { cleanup: (cleanupFn: () => void) => void }) => void>,
  elementRef: Signal<Element | undefined>
): void {
  const cleanupRegistry = useSerializer$(() => {
    let cleanup: (() => void) | undefined;
    let unmounted = false;

    const registry = {
      register: (fn: () => void) => {
        cleanup = fn;
        if (unmounted) {
          cleanup();
          cleanup = undefined;
        }
      },
      run: () => {
        unmounted = true;
        if (cleanup) {
          cleanup();
          cleanup = undefined;
        }
      }
    };

    return {
      initial: registry,
      deserialize: () => {
        void taskFn({
          cleanup: (fn) => {
            registry.register(fn);
          }
        });
        return registry;
      }
    };
  });

  useTask$(({ cleanup }) => {
    void taskFn({
      cleanup: (fn) => {
        cleanupRegistry.value.register(fn);
      }
    });

    if (isBrowser) {
      cleanup(() => cleanupRegistry.value.run());
    }
  });

  useResumed$(() => {
    const element = elementRef.value;
    if (!element) return;

    const cleanup = () => cleanupRegistry.value.run();

    globalUnmountObserver.register(element, cleanup);
  });
}

export const useMountTask$ = implicit$FirstArg(useMountTaskQrl);
