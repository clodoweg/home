/**
 * AlertCategories — Alert categories of admin users: which events reach the bell and the
 * push notifications (alarm / lights / spa / fountain / feeder…).
 */
import React, { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import type { NotificationPreferences, NotificationSettings } from '../../../services/api';
import {
  useNotificationSettings,
  useSaveNotificationSettings,
} from '../../../hooks/useNotificationSettings';
import { logger } from '../../../lib/logger';

const CATEGORIES: { key: keyof NotificationPreferences; label: string; description: string }[] = [
  { key: 'alarm', label: 'Alarme', description: 'Activation, désactivation, sirène, SOS' },
  {
    key: 'motion',
    label: 'Mouvement',
    description: 'Mouvement détecté par les caméras quand l’alarme est activée',
  },
  { key: 'lights', label: 'Lumières', description: "Allumage/extinction d'une pièce" },
  { key: 'spa', label: 'Spa', description: 'Température sous 36°C' },
  { key: 'fountain', label: 'Fontaine', description: "Plus d'eau dans la fontaine" },
  { key: 'feeder', label: 'Distributeur', description: 'Bac de croquettes vide' },
  {
    key: 'washingMachine',
    label: 'Lave-linge',
    description: 'Fin de cycle de lavage ou erreur détectée sur la machine',
  },
  {
    key: 'printer',
    label: 'Imprimante 3D',
    description: 'Fin d’impression 3D, mise en pause ou erreur sur l’imprimante',
  },
  {
    key: 'temperature',
    label: 'Température',
    description: 'Alerte température hors seuil de confort (capteurs Sonoff)',
  },
  {
    key: 'humidity',
    label: 'Humidité',
    description: 'Alerte humidité hors seuil de confort',
  },
];

/**
 * Alert categories of the admin.
 *
 * @returns The form once the settings are loaded, or a retry message if they could not be.
 */
export const AlertCategories = () => {
  const { data, isError, refetch, isFetching, isFetchedAfterMount } = useNotificationSettings();

  // The form is only shown with the stored settings: saving defaults would erase them.
  if (isError && !data) {
    return (
      <div className="flex flex-col items-center gap-3 p-12 text-center">
        <p className="text-sm text-danger">Impossible de charger les préférences.</p>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="rounded-xl border border-line px-4 py-2 text-sm text-ink hover:bg-canvas disabled:opacity-50"
        >
          Réessayer
        </button>
      </div>
    );
  }

  // The form copies the settings once: it waits for this visit's fetch, so that a change made on
  // another device since the last visit is not overwritten by a cached copy.
  if (!data || !isFetchedAfterMount) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="size-6 animate-spin text-accent" />
      </div>
    );
  }

  return <NotificationsForm initial={data} />;
};

const NotificationsForm = ({ initial }: { initial: NotificationSettings }) => {
  const [prefs, setPrefs] = useState<NotificationPreferences>(initial.notificationPreferences);
  const saveSettings = useSaveNotificationSettings();

  const handleSave = () => {
    saveSettings
      .mutateAsync({ notificationPreferences: prefs })
      .catch((e) => logger.error('Failed to save notification settings', e));
  };

  const toggle = (key: keyof NotificationPreferences) => {
    // A category without a stored preference is on (see `enabled` below): one click turns it off.
    setPrefs((prev) => ({ ...prev, [key]: prev[key] === false }));
  };
  const saving = saveSettings.isPending;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {CATEGORIES.map(({ key, label, description }) => {
          const enabled = prefs[key] !== false; // default to enabled
          return (
            <button
              key={key}
              type="button"
              aria-pressed={enabled}
              onClick={() => toggle(key)}
              className="flex min-h-16 flex-row items-center justify-between gap-3 rounded-row bg-canvas px-4 py-3 text-left"
            >
              <div>
                <p className="font-medium text-ink">{label}</p>
                <p className="text-xs text-muted">{description}</p>
              </div>
              <span
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  enabled ? 'bg-accent' : 'bg-data'
                }`}
              >
                <span
                  className={`size-5 rounded-full bg-surface transition-transform ${
                    enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="flex min-h-12 flex-row items-center justify-center gap-2 rounded-full bg-ink px-6 font-medium text-surface transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {saving ? <Loader2 className="size-4 animate-spin" /> : <Check size={16} />}
        Enregistrer
      </button>
      {saveSettings.isSuccess && (
        <p role="status" className="text-center text-xs text-ink">
          Préférences enregistrées
        </p>
      )}
      {saveSettings.isError && (
        <p role="alert" className="text-center text-xs text-danger">
          Erreur lors de l'enregistrement. Réessayez dans un instant.
        </p>
      )}
    </div>
  );
};
