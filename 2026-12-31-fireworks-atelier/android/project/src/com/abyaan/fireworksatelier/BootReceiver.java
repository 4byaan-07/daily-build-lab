package com.abyaan.fireworksatelier;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Re-arms the midnight alarm after reboot or clock/timezone changes. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        MidnightScheduler.schedule(context);
    }
}
