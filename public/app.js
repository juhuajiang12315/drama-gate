(function () {
  'use strict';

  // 原生环境：CapacitorHttp 自动拦截 fetch 走原生网络层（不受 CORS 限制），直连上游。
  // 浏览器环境：走本地 Node 代理（同域），密钥只存服务端。
  var API = { vehicles: '/api/open/v1/vehicles' };
  var CFG = window.APP_CONFIG || {};
  var ORIGIN = CFG.apiOrigin || '';   // 原生直连域名，如 https://bluelyk.fun
  var TOKEN = CFG.apiToken || '';     // 构建期注入的密钥

  function fullUrl(path) {
    return ORIGIN ? (ORIGIN.replace(/\/$/, '') + path) : path;
  }

  async function httpGet(path) {
    var opts = { cache: 'no-store' };
    if (ORIGIN && TOKEN) {
      opts.headers = { 'Authorization': 'Bearer ' + TOKEN };
    }
    var r = await fetch(fullUrl(path), opts);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  function val(o) { return o && o.value !== undefined && o.value !== null ? o.value : null; }
  function fmt(n, digit) {
    if (n === null || n === undefined || n === '--') return '--';
    var num = Number(n);
    if (isNaN(num)) return String(n);
    return digit !== undefined ? num.toFixed(digit) : String(num);
  }
  function setText(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; }
  function pressure(v) { return v === null || v === undefined || v === '' ? '--' : fmt(v, 1); }

  function observedText(iso) {
    if (!iso) return '--';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    var b = new Date(d.getTime() + 8 * 3600 * 1000); // 北京时间
    var mm = String(b.getUTCMonth() + 1).padStart(2, '0');
    var dd = String(b.getUTCDate()).padStart(2, '0');
    var hh = String(b.getUTCHours()).padStart(2, '0');
    var mi = String(b.getUTCMinutes()).padStart(2, '0');
    return mm + '/' + dd + ' ' + hh + ':' + mi;
  }

  function flagState(o, openLabel, closeLabel) {
    var v = val(o);
    if (v === null) return { text: '--', warn: false };
    var s = String(v);
    var isOpen = s === '1' || s.toLowerCase() === 'true';
    return { text: isOpen ? openLabel : closeLabel, warn: isOpen };
  }

  function renderCar(data) {
    var m = data.metrics || {};
    var t = data.tyres || {};
    var d = data.doors || {};
    var w = data.windows || {};
    var b = data.body || {};
    var p = data.power || {};
    var c = data.cabin || {};
    var tr = data.trip || {};
    var a = data.alerts || {};

    // 上半：续航 / 油量 / 刷新时间，全部实时来自 API
    var TANK_L = 50; // 油箱容积 50 升
    var range = val(m.total_range_km);
    setText('rangeNum', range === null ? '--' : fmt(range, 0));
    // fuel_level 是剩余油量（升），不是百分比；按油箱 50L 换算
    var fuelL = val(m.fuel_level);
    var pct = fuelL === null ? val(m.soc) : (Number(fuelL) / TANK_L * 100);
    if (pct !== null && pct !== undefined) {
      var pv = Math.max(0, Math.min(100, Number(pct)));
      setText('socText', Math.round(pv) + '%');
      setText('fuelLiter', fuelL === null ? '' : fmt(fuelL, 1) + 'L / ' + TANK_L + 'L');
      var fill = document.getElementById('socFill');
      if (fill) fill.style.width = pv + '%';
    } else {
      setText('socText', '--%');
      setText('fuelLiter', '');
      var fill2 = document.getElementById('socFill');
      if (fill2) fill2.style.width = '0%';
    }
    var obs = data.timestamps && data.timestamps.observed_at;
    var parked = (val(p.speed) === null) ? '' : (Number(val(p.speed)) === 0 ? ' | 已驻车' : ' | 行驶中');
    setText('updateText', '更新于 ' + observedText(obs) + parked);

    // 盒1
    setText('odometerNum', fmt(val(m.odometer_km), 0));
    setText('batteryVolt', fmt(val(m.battery_voltage), 1));

    // 盒2 胎压：结构是 tyres.<轮位>.pressure.value
    function tyreVal(obj) { return obj && obj.pressure ? val(obj.pressure) : null; }
    setText('tyreFL', pressure(tyreVal(t.front_left)));
    setText('tyreFR', pressure(tyreVal(t.front_right)));
    setText('tyreRL', pressure(tyreVal(t.rear_left)));
    setText('tyreRR', pressure(tyreVal(t.rear_right)));

    // 盒3 车门/锁/窗
    var doorKeys = ['front_left', 'front_right', 'rear_left', 'rear_right'];
    var openCount = 0, lockCount = 0, winCount = 0;
    doorKeys.forEach(function (k) {
      if (String(val(d[k] && d[k].open)) === '1') openCount++;
      if (String(val(d[k] && d[k].locked)) === '1') lockCount++;
      if (String(val(w[k])) === '1') winCount++;
    });
    setDoorVal('doorText', openCount === 0 ? '全部关闭' : openCount + ' 扇开启', openCount !== 0);
    setDoorVal('lockText', lockCount === 4 ? '已上锁' : (lockCount === 0 ? '未上锁' : lockCount + '/4 上锁'), lockCount !== 4);
    setDoorVal('windowText', winCount === 0 ? '全部关闭' : winCount + ' 扇开启', winCount !== 0);
    var trunk = flagState(b.trunk_open, '开启', '关闭');
    var hood = flagState(b.hood_open, '开启', '关闭');
    setDoorVal('trunkText', trunk.text + ' / ' + hood.text, trunk.warn || hood.warn);

    // 盒4 能耗行程
    setText('avgFuel', fmt(val(tr.average_fuel_consumption), 1));
    setText('avgSpeed', fmt(val(tr.average_speed), 0));
    setText('trip1', fmt(val(tr.trip_meter_1)));
    setText('trip2', fmt(val(tr.trip_meter_2)));

    setText('qualityNote', '车况快照 · ' + (data.quality === 'fresh' ? '实时' : '最近缓存'));

    renderMe(data);
  }

  function setDoorVal(id, text, warn) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = 'body-val ' + (warn ? 'warn' : 'ok');
  }

  function renderMe(data) {
    var m = data.metrics || {}, p = data.power || {}, b = data.body || {}, c = data.cabin || {}, a = data.alerts || {};
    setText('meRange', fmt(val(m.total_range_km), 0));
    setText('meOdo', fmt(val(m.odometer_km), 0));
    var fuel = val(m.fuel_level);
    setText('meFuel', fuel === null ? '--' : Math.round(Number(fuel) / 50 * 100));
    setText('meVolt', fmt(val(m.battery_voltage), 1));

    var days = val(m.days_to_service);
    var dkm = val(m.distance_to_service_km);
    setText('meServiceDays', days === null ? '--' : fmt(days, 0) + ' 天');
    setText('meServiceKm', dkm === null ? '--' : fmt(dkm, 0) + ' km');

    var eng = flagState(p.engine_status, '运转中', '已熄火');
    setText('meEngine', eng.text);
    setText('meSpeed', fmt(val(p.speed), 0) + ' km/h');
    var cool = val(p.coolant_temperature);
    setText('meCoolant', cool === null ? '--' : fmt(cool, 1) + ' °C');
    setText('meBrake', flagState(b.parking_brake, '已拉起', '已释放').text);

    setText('mePm25', val(c.pm25) === null ? '--' : String(val(c.pm25)));
    setText('meTemp', val(c.interior_temperature) === null ? '--' : fmt(val(c.interior_temperature), 1) + ' °C');
    var climate = val(c.remote_climate_active);
    setText('meClimate', climate === null ? '--' : (String(climate) === 'true' ? '已开启' : '未开启'));

    setText('meSunroof', flagState(b.sunroof_open, '开启', '关闭').text);
    var tyreAlert = [a.tyre_front_left, a.tyre_front_right, a.tyre_rear_left, a.tyre_rear_right].some(function (o) { return String(val(o)) === '1'; });
    setText('meTyreAlert', tyreAlert ? '有告警' : '正常');
    var oil = val(a.engine_oil), brake = val(a.brake_fluid);
    setText('meFluids', (oil === null && brake === null) ? '--' : ((oil !== null && String(oil) === '1') || (brake !== null && String(brake) === '1') ? '需检查' : '正常'));

    var fetched = data.timestamps && data.timestamps.fetched_at;
    setText('syncAt', '数据来自车况网关 · 拉取于 ' + observedText(fetched));
  }

  function renderHistory(hist) {
    var box = document.getElementById('meHistory');
    if (!box || !hist || !hist.items || !hist.items.length) return;
    var html = '';
    hist.items.slice(0, 6).forEach(function (it) {
      var odo = it.metrics && it.metrics.odometer_km;
      var rng = it.metrics && it.metrics.total_range_km;
      html += '<div class="history-item"><span class="h-time">' + observedText(it.observed_at) +
        '</span><span class="h-metrics">' + (odo !== undefined ? fmt(odo, 0) + ' km' : '--') +
        ' · 续航 ' + (rng !== undefined ? fmt(rng, 0) + ' km' : '--') + '</span></div>';
    });
    box.innerHTML = html;
  }

  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  async function load() {
    try {
      var list = await httpGet(API.vehicles);
      var vehicle = (list.items && list.items[0]) || null;
      if (!vehicle) { toast('未找到已授权车辆'); return; }
      setText('meVehicle', vehicle.name || '我的爱车');
      setText('mePlate', vehicle.plate_masked || '');
      var base = API.vehicles + '/' + encodeURIComponent(vehicle.id);
      var [status, history] = await Promise.all([
        httpGet(base + '/status'),
        httpGet(base + '/history').catch(function () { return null; })
      ]);
      renderCar(status);
      if (history) renderHistory(history);
    } catch (e) {
      toast('获取数据失败：' + (e.message || e));
      console.error(e);
    }
  }

  // 底部导航
  document.querySelectorAll('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var page = btn.getAttribute('data-page');
      document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b === btn); });
      document.getElementById('page-car').hidden = page !== 'car';
      document.getElementById('page-me').hidden = page !== 'me';
      document.getElementById('app').querySelector('.page').scrollTop = 0;
    });
  });
  document.querySelectorAll('[data-toast]').forEach(function (el) {
    el.addEventListener('click', function () { toast(el.getAttribute('data-toast')); });
  });
  document.getElementById('refreshBtn').addEventListener('click', async function () {
    toast('正在刷新…');
    try {
      var list = await httpGet(API.vehicles);
      var vehicle = list.items && list.items[0];
      if (vehicle) {
        await httpGet(API.vehicles + '/' + encodeURIComponent(vehicle.id) + '/refresh');
      }
    } catch (e) { /* 刷新接口可能失败，仍重新拉取状态 */ }
    await load();
    toast('已刷新');
  });

  load();
})();
