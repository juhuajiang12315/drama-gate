package fun.bluelyk.carshell.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import fun.bluelyk.carshell.R;

public class CarWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH = "fun.bluelyk.carshell.widget.REFRESH";

    @Override
    public void onUpdate(Context context, AppWidgetManager mgr, int[] appWidgetIds) {
        for (int id : appWidgetIds) updateWidget(context, mgr, id);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            AppWidgetManager mgr = AppWidgetManager.getInstance(context);
            ComponentName cn = new ComponentName(context, CarWidgetProvider.class);
            for (int id : mgr.getAppWidgetIds(cn)) updateWidget(context, mgr, id);
        }
    }

    private static void updateWidget(final Context context, final AppWidgetManager mgr, final int widgetId) {
        // 先显示加载态
        RemoteViews loading = new RemoteViews(context.getPackageName(), R.layout.widget_car);
        loading.setTextViewText(R.id.widget_updated, "刷新中...");
        loading.setOnClickPendingIntent(R.id.widget_refresh, refreshIntent(context));
        mgr.updateAppWidget(widgetId, loading);

        new Thread(new Runnable() {
            @Override public void run() {
                final CarApi.Snapshot s = CarApi.fetch(context);
                RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_car);
                views.setTextViewText(R.id.widget_fuel, s.fuelPct);
                views.setTextViewText(R.id.widget_range, s.rangeKm);
                views.setTextViewText(R.id.widget_volt, s.batteryVolt);
                views.setTextViewText(R.id.widget_updated, s.updated);
                views.setOnClickPendingIntent(R.id.widget_refresh, refreshIntent(context));
                mgr.updateAppWidget(widgetId, views);
            }
        }, "widget-refresh").start();
    }

    private static PendingIntent refreshIntent(Context context) {
        Intent intent = new Intent(context, CarWidgetProvider.class);
        intent.setAction(ACTION_REFRESH);
        return PendingIntent.getBroadcast(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
