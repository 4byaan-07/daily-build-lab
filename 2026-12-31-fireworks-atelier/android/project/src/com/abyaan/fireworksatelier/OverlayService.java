package com.abyaan.fireworksatelier;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Random;

/** Optional transparent fireworks overlay above other apps.
 *  Only ever started when the user granted SYSTEM_ALERT_WINDOW.
 *  Runs ~60 seconds at midnight, tap anywhere to dismiss. */
public class OverlayService extends Service {

    private WindowManager windowManager;
    private FireworksView view;
    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.createNotificationChannel(new NotificationChannel(
                    MidnightReceiver.CHANNEL_ID, "Midnight fireworks",
                    NotificationManager.IMPORTANCE_HIGH));
        }
        Notification notification = new Notification.Builder(this, MidnightReceiver.CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("Happy New Year!")
                .setContentText("Midnight fireworks overlay — tap to dismiss")
                .build();
        startForeground(1203, notification);

        if (view == null) {
            windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
            view = new FireworksView();
            WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.MATCH_PARENT,
                    Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                            : WindowManager.LayoutParams.TYPE_PHONE,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                    PixelFormat.TRANSLUCENT);
            params.gravity = Gravity.TOP | Gravity.START;
            try {
                windowManager.addView(view, params);
            } catch (Exception e) {
                stopSelf();
                return START_NOT_STICKY;
            }
            handler.postDelayed(new Runnable() {
                @Override public void run() { stopSelf(); }
            }, 60_000);
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (view != null && windowManager != null) {
            try { windowManager.removeView(view); } catch (Exception ignored) { }
            view = null;
        }
        super.onDestroy();
    }

    private final class FireworksView extends View {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Random random = new Random();
        private final List<float[]> stars = new ArrayList<>(); // x,y,vx,vy,age,life,colorIdx
        private final int[] palette = {0xFFFF4D5E, 0xFFFFB84D, 0xFF37E08B, 0xFF4DA3FF, 0xFFB388FF, 0xFFFFD97A};
        private long lastFrame = System.nanoTime();
        private long lastLaunch = 0;

        FireworksView() {
            super(OverlayService.this);
            setBackgroundColor(Color.TRANSPARENT);
        }

        @Override
        public boolean onTouchEvent(MotionEvent event) {
            stopSelf();
            return true;
        }

        private void launch(int w, int h) {
            float cx = w * (0.15f + random.nextFloat() * 0.7f);
            float cy = h * (0.12f + random.nextFloat() * 0.3f);
            int color = random.nextInt(palette.length);
            int n = 90;
            for (int i = 0; i < n; i++) {
                double angle = random.nextDouble() * Math.PI * 2;
                double speed = 120 + random.nextDouble() * 320;
                stars.add(new float[]{cx, cy,
                        (float) (Math.cos(angle) * speed),
                        (float) (Math.sin(angle) * speed),
                        0f, 1.4f + random.nextFloat() * 1.4f, color});
            }
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            long now = System.nanoTime();
            float dt = Math.min(0.05f, (now - lastFrame) / 1_000_000_000f);
            lastFrame = now;
            if (now - lastLaunch > 700_000_000L) {
                lastLaunch = now;
                launch(getWidth(), getHeight());
            }
            paint.setStrokeCap(Paint.Cap.ROUND);
            Iterator<float[]> it = stars.iterator();
            while (it.hasNext()) {
                float[] s = it.next();
                s[4] += dt;
                if (s[4] >= s[5]) { it.remove(); continue; }
                float drag = (float) Math.pow(0.86, dt);
                s[2] *= drag;
                s[3] = s[3] * drag + 90f * dt;
                float px = s[0], py = s[1];
                s[0] += s[2] * dt;
                s[1] += s[3] * dt;
                float fade = 1f - s[4] / s[5];
                paint.setColor(palette[(int) s[6]]);
                paint.setAlpha((int) (255 * Math.pow(fade, 0.6)));
                paint.setStrokeWidth(3.5f);
                canvas.drawLine(px - s[2] * 0.045f, py - s[3] * 0.045f, s[0], s[1], paint);
                paint.setColor(Color.WHITE);
                canvas.drawCircle(s[0], s[1], 1.8f, paint);
            }
            postInvalidateOnAnimation();
        }
    }
}
