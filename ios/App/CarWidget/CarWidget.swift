import WidgetKit
import SwiftUI

// 构建期注入：token / origin / vehicleId
private let API_TOKEN = "__API_TOKEN__"
private let API_ORIGIN = "https://bluelyk.fun"
private let VEHICLE_ID = "c97322137ad74ed297ff7ba7a01431ff"

struct CarData {
    var fuelPct = "--"
    var rangeKm = "--"
    var volt = "--"
    var updated = "--"
}

struct CarTimelineProvider: TimelineProvider {
    func placeholder(in context: Context) -> CarEntry {
        CarEntry(date: Date(), data: CarData())
    }
    func getSnapshot(in context: Context, completion: @escaping (CarEntry) -> ()) {
        completion(CarEntry(date: Date(), data: loadData()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<CarEntry>) -> ()) {
        let data = loadData()
        let entry = CarEntry(date: Date(), data: data)
        // 每 30 分钟刷新一次
        let next = Calendar.current.date(byAdding: .minute, value: 30, to: Date())!
        completion(Timeline(entries: [entry], policy: .after(next)))
    }

    func loadData() -> CarData {
        var d = CarData()
        guard let url = URL(string: "\(API_ORIGIN)/api/open/v1/vehicles/\(VEHICLE_ID)/status") else { return d }
        var req = URLRequest(url: url)
        req.setValue("Bearer \(API_TOKEN)", forHTTPHeaderField: "Authorization")
        req.setValue("application/json", forHTTPHeaderField: "Accept")
        req.timeoutInterval = 8
        // 同步请求（Widget 后台允许短时同步）
        let sem = DispatchSemaphore(value: 0)
        var result: CarData? = nil
        URLSession.shared.dataTask(with: req) { data, resp, err in
            defer { sem.signal() }
            guard let data = data,
                  let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let metrics = root["metrics"] as? [String: Any] else { return }
            func num(_ key: String) -> Double? {
                guard let o = metrics[key] as? [String: Any], let v = o["value"] else { return nil }
                if let n = v as? NSNumber { return n.doubleValue }
                if let s = v as? String { return Double(s) }
                return nil
            }
            if let fuel = num("fuel_level") { d.fuelPct = "\(Int(round(fuel / 50.0 * 100)))%" }
            if let range = num("total_range_km") { d.rangeKm = "\(Int(round(range))) km" }
            if let volt = num("battery_voltage") { d.volt = String(format: "%.1f V", volt) }
            if let ts = root["timestamps"] as? [String: Any], let obs = ts["observed_at"] as? String {
                d.updated = "更新 " + formatTime(obs)
            }
            result = d
        }.resume()
        _ = sem.wait(timeout: .now() + 8)
        return result ?? d
    }

    func formatTime(_ iso: String) -> String {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard let date = f.date(from: iso) else { return "--" }
        let out = DateFormatter()
        out.dateFormat = "MM/dd HH:mm"
        out.timeZone = TimeZone(identifier: "Asia/Shanghai")
        return out.string(from: date)
    }
}

struct CarEntry: TimelineEntry {
    let date: Date
    let data: CarData
}

struct CarWidgetEntryView: View {
    var entry: CarTimelineProvider.Entry
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("我的爱车").font(.headline).foregroundColor(.white)
            Divider().background(Color(white: 0.2))
            HStack { Text("剩余油量").foregroundColor(.gray); Spacer(); Text(entry.data.fuelPct).fontWeight(.bold).foregroundColor(.white) }
            HStack { Text("预估里程").foregroundColor(.gray); Spacer(); Text(entry.data.rangeKm).fontWeight(.bold).foregroundColor(.white) }
            HStack { Text("电瓶电压").foregroundColor(.gray); Spacer(); Text(entry.data.volt).fontWeight(.bold).foregroundColor(.white) }
            Text(entry.data.updated).font(.caption2).foregroundColor(.gray)
        }
        .padding(12)
        .background(Color(red: 0.051, green: 0.051, blue: 0.059))
    }
}

@main
struct CarWidget: Widget {
    let kind = "CarWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: CarTimelineProvider()) { entry in
            CarWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("车况速览")
        .description("油量、续航、电瓶电压")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
