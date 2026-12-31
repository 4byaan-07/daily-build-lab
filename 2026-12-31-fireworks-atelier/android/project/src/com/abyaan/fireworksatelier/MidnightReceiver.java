package com.abyaan.fireworksatelier;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

/** Fires at 00:00. Honest Android limits: a background app cannot simply
 *  pop an activity over other apps. The sanctioned route is a high-importance
 *  notification with a full-screen intent (opens over the lock screen), plus
 *  an optional user-granted overlay if that permission was given. */
public class MidnightReceiver extends BroadcastReceiver {

    static final String CHANNEL_ID = "midnight_fireworks";

    @Override
    public void onReceive(Context context, Intent intent) {
        // Always arm tomorrow first, whatever happens below.
        MidnightScheduler.schedule(context);

        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wakeLock = null;
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "FireworksAtelier:midnight");
            wakeLock.acquire(90_000);
        }

        Intent open = new Intent(context, MainActivity.class);
        open.putExtra("celebrate", true);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent fullScreen = PendingIntent.getActivity(
                context, 1202, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationManager nm = (NotificationManager)
                context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "Midnight fireworks", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Full-screen fireworks at midnight");
            channel.setBypassDnd(true);
            nm.createNotificationChannel(channel);
            Notification notification = new Notification.Builder(context, CHANNEL_ID)
                    .setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle("Happy New Year!")
                    .setContentText("Midnight fireworks are lighting up the harbour")
                    .setCategory(Notification.CATEGORY_ALARM)
                    .setFullScreenIntent(fullScreen, true)
                    .setContentIntent(fullScreen)
                    .setAutoCancel(true)
                    .build();
            nm.notify(1200, notification);
        }

        // If the user granted "display over other apps", also draw the
        // transparent overlay show above whatever is on screen.
        if (Settings.canDrawOverlays(context)) {
            Intent overlay = new Intent(context, OverlayService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(overlay);
            } else {
                context.startService(overlay);
            }
        }

        // Best effort direct open (works on some OEMs / when already foreground;
        // silently blocked elsewhere, where the full-screen intent takes over).
        try {
            context.startActivity(open);
        } catch (Exception ignored) {
        }

        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
    }
}
