import { useCallback, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Hook จัดการสถานะ Service Worker อัปเดตแบบปลอดภัย (registerType: 'prompt')
 * ให้ผู้ใช้กดรีโหลดอัปเดตเองเมื่อมีเวอร์ชันใหม่ โดยไม่รบกวนการใช้งานกลางคัน
 */
export function usePwaUpdate() {
  const [dismissed, setDismissed] = useState(false);

  // ป้องกันกรณีสภาพแวดล้อมทดสอบบางตัวไม่ส่งค่าคืนครบถ้วน
  const sw = useRegisterSW({
    onRegisterError(error) {
      if (import.meta.env.DEV) {
        console.warn('ลงทะเบียน Service Worker ไม่สำเร็จ:', error);
      }
    },
  });

  const needRefresh = sw?.needRefresh?.[0] ?? false;
  const setNeedRefresh = sw?.needRefresh?.[1];
  const offlineReady = sw?.offlineReady?.[0] ?? false;
  const setOfflineReady = sw?.offlineReady?.[1];
  const updateServiceWorker = sw?.updateServiceWorker;

  useEffect(() => {
    if (needRefresh) {
      setDismissed(false);
    }
  }, [needRefresh]);

  const applyUpdate = useCallback(() => {
    if (typeof updateServiceWorker === 'function') {
      void updateServiceWorker(true);
    }
  }, [updateServiceWorker]);

  const dismissUpdate = useCallback(() => {
    setDismissed(true);
    setNeedRefresh?.(false);
  }, [setNeedRefresh]);

  const dismissOfflineReady = useCallback(() => {
    setOfflineReady?.(false);
  }, [setOfflineReady]);

  return {
    needRefresh: needRefresh && !dismissed,
    offlineReady,
    applyUpdate,
    dismissUpdate,
    dismissOfflineReady,
  };
}
