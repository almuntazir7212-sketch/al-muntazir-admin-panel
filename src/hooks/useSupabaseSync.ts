'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

/**
 * Subscribes to Supabase Realtime changes for the specified tables and triggers
 * `onSync` on DB changes, window focus, or tab visibility restore.
 */
export function useSupabaseSync(
  tables: string[],
  onSync: () => void | Promise<void>,
  enabled: boolean = true
) {
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  const tablesKey = tables.join(',');

  useEffect(() => {
    if (!enabled || tables.length === 0) return;

    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | null = null;

    const triggerSync = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        onSyncRef.current();
      }, 150);
    };

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === 'visible') {
        onSyncRef.current();
      }
    };

    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);

    const channelName = `admin-sync-${tablesKey}-${Math.random().toString(36).slice(2, 7)}`;
    let channel = supabase.channel(channelName);

    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        triggerSync
      );
    }

    channel.subscribe();

    return () => {
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tablesKey, enabled]);
}
