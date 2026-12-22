import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { LocalNotifications } from '@capacitor/local-notifications';
import { showToast } from '../components/ui/Toast';

let initialized = false;
let latestNavigate = null;
let backButtonHandle = null;
let lastBackPressAt = 0;

const ROOT_EXIT_ROUTES = new Set([
  '/',
  '/landing',
  '/login',
  '/student',
  '/student-v2',
  '/teacher',
  '/admin',
]);

/**
 * Syncs native Android/iOS status bar appearance & theme-color meta tag with app theme.
 */
export async function syncNativeStatusBar(isDark) {
  try {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0b0f19' : '#f8fafc');
    }

    if (!Capacitor.isNativePlatform()) return;

    await StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    }).catch(() => {});

    await StatusBar.setBackgroundColor({
      color: isDark ? '#0b0f19' : '#ffffff',
    }).catch(() => {});
  } catch {
    // Ignore on unsupported platforms
  }
}

/**
 * Initializes Native Mobile App features once:
 * - Configures Status Bar & hides Splash Screen smoothly
 * - Hooks Android hardware back button with modal/drawer support & double-tap exit
 * - Requests notification permissions
 */
export async function initNativeApp(navigate) {
  if (navigate) {
    latestNavigate = navigate;
  }

  try {
    if (!Capacitor.isNativePlatform()) return;
    if (initialized) return;
    initialized = true;

    // 1. Hide Splash Screen after app load
    await SplashScreen.hide().catch(() => {});

    // 2. Immersive fullscreen experience (matches styles.xml / MainActivity)
    await StatusBar.hide().catch(() => {});
    await StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});

    // 3. Single idempotent Android Back Button listener
    if (backButtonHandle) {
      await backButtonHandle.remove().catch(() => {});
    }

    backButtonHandle = await App.addListener('backButton', ({ canGoBack }) => {
      // Allow open modals, drawers, command palette, or bottom sheets to consume back press first
      const backEvent = new CustomEvent('native_back_press', { cancelable: true });
      window.dispatchEvent(backEvent);
      if (backEvent.defaultPrevented) {
        return;
      }

      const currentPath = window.location?.pathname || '/';
      const isAtRoot = ROOT_EXIT_ROUTES.has(currentPath);

      if (!isAtRoot && (canGoBack || window.history.length > 1)) {
        if (latestNavigate) {
          latestNavigate(-1);
        } else {
          window.history.back();
        }
        return;
      }

      const now = Date.now();
      if (now - lastBackPressAt < 2000) {
        App.exitApp();
      } else {
        lastBackPressAt = now;
        try {
          triggerHapticFeedback('light');
          showToast('Çıkmak için geri tuşuna tekrar dokunun', 'info', 2000);
        } catch {
          // Ignore toast failure
        }
      }
    });

    // 4. Request Notification permissions (only on native Android/iOS app)
    await LocalNotifications.requestPermissions().catch(() => {});
  } catch (e) {
    console.warn('[NativeMobile] Initialization notice:', e?.message);
  }
}

/**
 * Captures a photo using the phone's native camera or image gallery.
 * Returns base64 image data URL ready to embed or upload.
 */
export async function takeNativePhoto(source = 'camera') {
  try {
    const image = await Camera.getPhoto({
      quality: 85,
      allowEditing: true,
      resultType: CameraResultType.DataUrl,
      source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
    });
    return image.dataUrl;
  } catch (e) {
    console.warn('[NativeMobile] Camera capture canceled or failed:', e?.message);
    return null;
  }
}

/**
 * Triggers a subtle tactile haptic vibration (useful for bubble selection or button taps).
 */
export async function triggerHapticFeedback(style = 'light') {
  try {
    if (!Capacitor.isNativePlatform()) return;
    const impactMap = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy,
    };
    await Haptics.impact({ style: impactMap[style] || ImpactStyle.Light });
  } catch {
    // Silent fail on desktop browsers
  }
}

/**
 * Schedules a daily study goal reminder notification on the phone.
 */
export const STUDY_REMINDER_NOTIFICATION_ID = 101;

export async function scheduleDailyStudyReminder(hour = 20, minute = 0) {
  try {
    if (!Capacitor.isNativePlatform()) return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: STUDY_REMINDER_NOTIFICATION_ID,
          title: '📚 Günlük Çalışma Hatırlatıcısı',
          body: 'Bugünkü soru hedefine ulaşmak için hazırlan! Birkaç dakikalık çalışma başarın için harika bir adım.',
          schedule: {
            on: { hour, minute },
            repeats: true,
          },
          actionTypeId: '',
          extra: null,
        },
      ],
    });
  } catch (e) {
    console.warn('[NativeMobile] Notification schedule notice:', e?.message);
  }
}

export function isNativeMobileApp() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function cancelDailyStudyReminder() {
  try {
    if (!Capacitor.isNativePlatform()) return;
    await LocalNotifications.cancel({
      notifications: [{ id: STUDY_REMINDER_NOTIFICATION_ID }],
    });
  } catch (e) {
    console.warn('[NativeMobile] Notification cancel notice:', e?.message);
  }
}

export const WEEKLY_REPORT_NOTIFICATION_ID = 102;

/**
 * Schedules the Sunday weekly report card notification on the phone.
 */
export async function scheduleWeeklyReportReminder(hour = 19, minute = 0) {
  try {
    if (!Capacitor.isNativePlatform()) return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: WEEKLY_REPORT_NOTIFICATION_ID,
          title: '📊 Pazar Karnesi Hazır',
          body: 'Bu haftanın gelişim karneni ve önerilerini gözden geçir.',
          schedule: {
            // Capacitor Weekday.Sunday = 1
            on: { weekday: 1, hour, minute },
            repeats: true,
          },
          actionTypeId: '',
          extra: null,
        },
      ],
    });
  } catch (e) {
    console.warn('[NativeMobile] Weekly report schedule notice:', e?.message);
  }
}

export async function cancelWeeklyReportReminder() {
  try {
    if (!Capacitor.isNativePlatform()) return;
    await LocalNotifications.cancel({
      notifications: [{ id: WEEKLY_REPORT_NOTIFICATION_ID }],
    });
  } catch (e) {
    console.warn('[NativeMobile] Weekly report cancel notice:', e?.message);
  }
}
