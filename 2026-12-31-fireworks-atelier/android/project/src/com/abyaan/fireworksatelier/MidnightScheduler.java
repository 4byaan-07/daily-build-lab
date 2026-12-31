package com.abyaan.fireworksatelier;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

import java.util.Calendar;

/** Schedules the next local midnight (00:00:00) fireworks show.
 *  Uses setAlarmClock: exact, exempt from exact-alarm permission, and
 *  allowed to wake the device — the sanctioned path for an alarm-clock
 *  style midnight celebration. Rescheduled after every firing and boot. */
public final class MidnightScheduler {

    public static long nextMidnightMillis(long nowMillis) {
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(nowMillis);
        cal.set(Calendar.HOUR_OF_DAY, 0);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        cal.add(Calendar.DAY_OF_YEAR, 1);
        return cal.getTimeInMillis();
    }

    public static void schedule(Context context) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        Intent intent = new Intent(context, MidnightReceiver.class);
        PendingIntent operation = PendingIntent.getBroadcast(
                context, 1200, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent showIntent = new Intent(context, MainActivity.class);
        PendingIntent showOperation = PendingIntent.getActivity(
                context, 1201, showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long triggerAt = nextMidnightMillis(System.currentTimeMillis());
        try {
            alarms.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAt, showOperation), operation);
        } catch (SecurityException e) {
            // Fallback: inexact-but-idle-exempt window around midnight.
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, operation);
        }
    }
}
