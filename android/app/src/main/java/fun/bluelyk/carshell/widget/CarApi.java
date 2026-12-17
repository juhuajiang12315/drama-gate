package fun.bluelyk.carshell.widget;

import android.content.Context;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** 小组件联网拿车况，纯 JDK，无第三方依赖。 */
public class CarApi {
    public static class Snapshot {
        public String fuelPct = "--";
        public String rangeKm = "--";
        public String batteryVolt = "--";
        public String updated = "--";
    }

    public static Snapshot fetch(Context ctx) {
        Snapshot s = new Snapshot();
        HttpURLConnection conn = null;
        try {
            String origin = ctx.getString(fun.bluelyk.carshell.R.string.widget_api_origin);
            String token = ctx.getString(fun.bluelyk.carshell.R.string.widget_api_token);
            String vid = ctx.getString(fun.bluelyk.carshell.R.string.widget_vehicle_id);
            String urlStr = origin + "/api/open/v1/vehicles/" + vid + "/status";
            conn = (HttpURLConnection) new URL(urlStr).openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);
            conn.setRequestProperty("Authorization", "Bearer " + token);
            conn.setRequestProperty("Accept", "application/json");
            int code = conn.getResponseCode();
            if (code != 200) { s.updated = "HTTP " + code; return s; }
            StringBuilder sb = new StringBuilder();
            BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8));
            String line;
            while ((line = br.readLine()) != null) sb.append(line);
            br.close();
            JSONObject root = new JSONObject(sb.toString());
            JSONObject metrics = root.optJSONObject("metrics");
            if (metrics != null) {
                Double fuelL = num(metrics, "fuel_level");
                if (fuelL != null) s.fuelPct = Math.round(fuelL / 50.0 * 100) + "%";
                Double range = num(metrics, "total_range_km");
                if (range != null) s.rangeKm = Math.round(range) + " km";
                Double volt = num(metrics, "battery_voltage");
                if (volt != null) s.batteryVolt = String.format(java.util.Locale.US, "%.1f V", volt);
            }
            JSONObject ts = root.optJSONObject("timestamps");
            if (ts != null) {
                String obs = ts.optString("observed_at", "");
                s.updated = "更新 " + formatTime(obs);
            }
        } catch (Exception e) {
            s.updated = "刷新失败";
        } finally {
            if (conn != null) conn.disconnect();
        }
        return s;
    }

    private static Double num(JSONObject obj, String key) {
        JSONObject o = obj.optJSONObject(key);
        if (o == null || o.isNull("value")) return null;
        try { return o.getDouble("value"); } catch (Exception e) { return null; }
    }

    private static String formatTime(String iso) {
        try {
            java.text.SimpleDateFormat inFmt = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US);
            inFmt.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            // 处理带小数秒与 Z 的 ISO8601
            String clean = iso.replace("Z", "");
            int dot = clean.indexOf('.');
            if (dot > 0) clean = clean.substring(0, dot);
            java.util.Date d = inFmt.parse(clean);
            java.text.SimpleDateFormat outFmt = new java.text.SimpleDateFormat("MM/dd HH:mm", java.util.Locale.US);
            outFmt.setTimeZone(java.util.TimeZone.getTimeZone("Asia/Shanghai"));
            return outFmt.format(d);
        } catch (Exception e) { return "--"; }
    }
}
