import { useCallback, useEffect, useRef } from "react";

export default function useLatestRequest() {
  const requests = useRef(new Map());
  useEffect(() => {
    const controllers = requests.current;
    return () => {
      for (const controller of controllers.values()) controller.abort();
      controllers.clear();
    };
  }, []);
  return useCallback(key => {
    requests.current.get(key)?.abort();
    const controller = new AbortController();
    requests.current.set(key, controller);
    return controller.signal;
  }, []);
}
