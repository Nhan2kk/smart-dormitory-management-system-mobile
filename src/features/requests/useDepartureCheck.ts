import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DepartureCheck } from "../../models/request.model";
import { RequestService } from "../../services/request.service";
import { useAuth } from "../auth/AuthProvider";
import { useRealtime } from "../realtime/RealtimeProvider";

/**
 * Việc sinh viên còn phải xử lý (bàn giao trưởng phòng, công nợ) trước khi gửi yêu cầu chuyển/trả phòng.
 * Tự kiểm tra lại khi màn được focus (vừa thanh toán xong) và khi bàn giao trưởng phòng có thay đổi.
 */
export function useDepartureCheck(enabled: boolean) {
  const { request } = useAuth();
  const api = useMemo(() => new RequestService(request), [request]);
  const { lastRoomUtilityAccount, notifySignal } = useRealtime();
  const [check, setCheck] = useState<DepartureCheck | null>(null);
  const [checked, setChecked] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setRefreshing(true);
    try {
      setCheck(await api.departureCheck());
    } catch {
      // Không kiểm tra được thì không chặn ở app, server vẫn kiểm tra khi gửi.
      setCheck(null);
    } finally {
      setRefreshing(false);
      setChecked(true);
    }
  }, [api, enabled]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const handled = useRef({ account: lastRoomUtilityAccount, notify: notifySignal });
  useEffect(() => {
    if (handled.current.account === lastRoomUtilityAccount && handled.current.notify === notifySignal) return;
    handled.current = { account: lastRoomUtilityAccount, notify: notifySignal };
    const timer = setTimeout(() => void reload(), 0);
    return () => clearTimeout(timer);
  }, [lastRoomUtilityAccount, notifySignal, reload]);

  return {
    /** Việc còn phải xử lý; null khi đã đủ điều kiện hoặc không kiểm tra được. */
    blockers: check && !check.ready ? check : null,
    checking: enabled && !checked,
    refreshing,
    reload,
  };
}
