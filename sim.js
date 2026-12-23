/* Shanghai Metro Driver core simulation. Offline, dependency-free, Canvas/UI agnostic. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.MetroSim = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  const DEFAULTS = { maxSpeedKmh: 82, accelerationKmhps: 7.5, serviceBrakeKmhps: 12, emergencyBrakeKmhps: 27, rollingDragKmhps: 0.9, stopSpeedKmh: 2.2, stopWindowKm: 0.075, earlyStopKm: 0.22, overshootKm: 0.095, approachDistanceKm: 0.9, scheduleSpeedKmh: 48, harshBrakeKmhps: 20, overspeedGraceKmh: 5 }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const round = (v, p = 2) => { const n = 10 ** p; return Math.round(v * n) / n }
  const numberOr = (v, fallback) => Number.isFinite(Number(v)) ? Number(v) : fallback
  function normalizeStations(input) {
    const source = Array.isArray(input) ? input : (input && input.stations) || []
    if (source.length < 2) throw new Error('MetroSim requires at least two stations')
    const cumulativeDistanceKm = source.length > 1 && source.every((raw, i) => {
      const item = typeof raw === 'string' ? {} : (raw || {}), value = Number(item.distanceKm)
      return i === 0 ? (!Number.isFinite(value) || value === 0) : Number.isFinite(value)
    }) && source.slice(1).every((raw, i) => Number(raw.distanceKm) >= Number(source[i].distanceKm))
    const stations = []; let cumulative = 0
    source.forEach((raw, index) => {
      const item = typeof raw === 'string' ? { name: raw } : (raw || {})
      let distance = Number(item.distanceFromPreviousKm ?? item.segmentKm ?? item.distanceToPreviousKm ?? (cumulativeDistanceKm ? item.distanceKm : (item.km ?? item.distance)))
      if (index === 0) distance = 0
      if (!Number.isFinite(distance) || distance <= 0) distance = index ? 1.15 : 0
      if (index > 0) cumulative += distance
      const explicit = Number(item.cumulativeKm ?? item.positionKm ?? (cumulativeDistanceKm ? item.distanceKm : NaN))
      if (index > 0 && Number.isFinite(explicit) && (cumulativeDistanceKm || explicit > cumulative - distance / 2)) { cumulative = explicit; distance = cumulative - stations[index - 1].distanceKm }
      stations.push({ name: item.name || item.station || `Station ${index + 1}`, distanceKm: Math.max(0, cumulative), segmentKm: index ? Math.max(.2, distance) : 0, line: item.line, interchange: Boolean(item.interchange) })
    })
    return stations
  }
  class MetroSim {
    constructor(route, options) {
      const opts = Object.assign({}, DEFAULTS, options || {}), routeObj = Array.isArray(route) ? {} : (route || {})
      this.route = { id: routeObj.id || routeObj.code || 'route', name: routeObj.name || routeObj.title || '上海地铁线路', color: routeObj.color || '#31d7c8', direction: routeObj.direction || routeObj.terminal || '', stations: normalizeStations(Array.isArray(route) ? route : routeObj.stations) }
      this.config = opts; this.listeners = new Set(); this.reset()
    }
    onEvent(listener) { if (typeof listener === 'function') this.listeners.add(listener); return () => this.listeners.delete(listener) }
    emit(type, data) { const event = Object.assign({ type, at: this.elapsedSec }, data || {}); this.events.push(event); this.listeners.forEach(fn => { try { fn(event) } catch (_) {} }); return event }
    reset() {
      this.positionKm = this.route.stations[0].distanceKm; this.speedKmh = 0; this.elapsedSec = 0; this.segmentElapsedSec = 0; this.state = 'ready'; this.currentStationIndex = 0; this.nextStationIndex = 1; this.doorsOpen = false; this.overspeedCount = 0; this.harshBrakeCount = 0; this._wasOverspeed = false; this._wasBraking = false; this._maxSpeedKmh = 0; this._lastBrakeRate = 0; this._segmentStartKm = this.positionKm; this._overshot = false; this.stopRecords = []; this.events = []; this.emit('reset', { station: this.route.stations[0].name }); return this.snapshot()
    }
    start() { if (this.state === 'complete') this.reset(); if (this.state === 'ready' || this.state === 'stopped') { this.state = 'running'; this.doorsOpen = false; this.emit('depart', { from: this.route.stations[this.currentStationIndex].name }) }; return this.snapshot() }
    update(dt, controls) {
      const delta = clamp(numberOr(dt, 0), 0, .25), input = controls || {}; if (!delta) return this.snapshot(); if (this.state === 'ready') this.start(); if (this.state !== 'running' && this.state !== 'approaching') return this.snapshot()
      this.elapsedSec += delta; this.segmentElapsedSec += delta
      const throttle = Boolean(input.throttle || input.accelerate || input.power), brake = Boolean(input.brake || input.serviceBrake), emergency = Boolean(input.emergency || input.emergencyBrake), oldSpeed = this.speedKmh
      let rate = -this.config.rollingDragKmhps; if (throttle) rate += this.config.accelerationKmhps; if (brake) rate -= emergency ? this.config.emergencyBrakeKmhps : this.config.serviceBrakeKmhps
      this.speedKmh = clamp(oldSpeed + rate * delta, 0, this.config.maxSpeedKmh); this._lastBrakeRate = brake ? (emergency ? this.config.emergencyBrakeKmhps : this.config.serviceBrakeKmhps) : 0
      if (brake && this._lastBrakeRate >= this.config.harshBrakeKmhps && !this._wasBraking && oldSpeed > 20) { this.harshBrakeCount++; this.emit('harsh-brake', { speedKmh: oldSpeed }) }; this._wasBraking = brake
      this.positionKm += ((oldSpeed + this.speedKmh) / 2) * delta / 3600; this._maxSpeedKmh = Math.max(this._maxSpeedKmh, this.speedKmh)
      const speedLimit = this.speedLimitKmh(), overspeed = this.speedKmh > speedLimit + this.config.overspeedGraceKmh; if (overspeed && !this._wasOverspeed) { this.overspeedCount++; this.emit('overspeed', { speedKmh: this.speedKmh, limitKmh: speedLimit }) }; this._wasOverspeed = overspeed
      const target = this.targetStation(); if (!target) return this.snapshot(); const remaining = target.distanceKm - this.positionKm
      if (remaining <= this.config.approachDistanceKm && this.state === 'running') { this.state = 'approaching'; this.emit('approach', { station: target.name, remainingKm: Math.max(0, remaining) }) }
      if (remaining < -this.config.overshootKm) this._overshot = true
      if (this.speedKmh <= this.config.stopSpeedKmh && (remaining <= this.config.earlyStopKm || this._overshot)) { this.speedKmh = 0; this.state = 'stopped'; this.emit('stopped', { station: target.name, errorM: round((this.positionKm - target.distanceKm) * 1000, 1), overshot: this._overshot }) }
      return this.snapshot()
    }
    speedLimitKmh() { const target = this.targetStation(); if (!target) return this.config.maxSpeedKmh; const remaining = target.distanceKm - this.positionKm; if (remaining < .25) return 18; if (remaining < .55) return 35; if (remaining < .9) return 55; return this.config.maxSpeedKmh }
    targetStation() { return this.nextStationIndex == null ? null : this.route.stations[this.nextStationIndex] }
    openDoors() {
      if (this.state !== 'stopped') return { ok: false, reason: '列车尚未停稳' }; if (this.doorsOpen) return { ok: false, reason: '车门已经打开' }; const target = this.targetStation(); if (!target) return { ok: false, reason: '当前没有下一站' }
      const errorM = (this.positionKm - target.distanceKm) * 1000, valid = Math.abs(errorM) <= this.config.stopWindowKm * 1000 && !this._overshot, result = this.scoreStop(target, errorM, valid)
      if (!valid) {
        this.stopRecords.push(Object.assign({ stationIndex: this.nextStationIndex, station: target.name }, result))
        this.emit('doors-denied', Object.assign({ station: target.name }, result))
        return Object.assign({ ok: false, doorsOpen: false }, result)
      }
      this.doorsOpen = true
      this.stopRecords.push(Object.assign({ stationIndex: this.nextStationIndex, station: target.name }, result)); this.emit('doors-open', Object.assign({ station: target.name }, result)); return Object.assign({ ok: true, doorsOpen: true }, result)
    }
    scoreStop(target, errorM, valid) {
      const expected = (target.segmentKm || 1) / this.config.scheduleSpeedKmh * 3600, timeErrorSec = this.segmentElapsedSec - expected, absError = Math.abs(errorM); let score = 100 - Math.round((1 - clamp(1 - absError / 100, 0, 1)) * 55) - Math.min(18, Math.round(Math.abs(timeErrorSec) / 12)); if (this._overshot) score -= 28; if (this._wasOverspeed) score -= 8; if (this._lastBrakeRate >= this.config.harshBrakeKmhps) score -= 8; if (!valid) score -= 20; score = clamp(score, 0, 100)
      const grade = score >= 90 ? '优秀' : score >= 75 ? '良好' : score >= 60 ? '合格' : '需要改进', reasons = []; if (!valid) reasons.push(this._overshot ? '越过有效站台范围' : '未进入有效停靠范围'); else if (absError <= 15) reasons.push('停车位置精准'); else reasons.push(errorM < 0 ? '略早停车' : '略晚停车'); if (Math.abs(timeErrorSec) > 45) reasons.push(timeErrorSec > 0 ? '到站偏晚' : '到站偏早'); if (this._wasOverspeed) reasons.push('接近车站时超速'); if (this._lastBrakeRate >= this.config.harshBrakeKmhps) reasons.push('检测到急刹车'); return { score, grade, errorM: round(errorM, 1), timeErrorSec: round(timeErrorSec, 1), reasons, valid }
    }
    closeDoors() {
      if (!this.doorsOpen) return { ok: false, reason: '车门尚未打开' }; const served = this.targetStation(); this.doorsOpen = false; this.currentStationIndex = this.nextStationIndex; this.nextStationIndex = this.currentStationIndex < this.route.stations.length - 1 ? this.currentStationIndex + 1 : null; this.segmentElapsedSec = 0; this._segmentStartKm = served ? served.distanceKm : this.positionKm; this._overshot = false; this._wasOverspeed = false
      if (this.nextStationIndex == null) { this.state = 'complete'; this.emit('complete', { summary: this.summary() }) } else { this.state = 'running'; this.emit('depart', { from: served ? served.name : '' }) }; return this.snapshot()
    }
    skipStation() {
      if (this.state !== 'stopped' || this.doorsOpen) return { ok: false, reason: '请先处理当前车门状态' }
      const target = this.targetStation(); if (!target) return { ok: false, reason: '当前没有下一站' }
      if (!this.stopRecords.some(r => r.stationIndex === this.nextStationIndex)) {
        const errorM = (this.positionKm - target.distanceKm) * 1000
        this.stopRecords.push(Object.assign({ stationIndex: this.nextStationIndex, station: target.name }, this.scoreStop(target, errorM, false)))
      }
      this.currentStationIndex = this.nextStationIndex; this.nextStationIndex = this.currentStationIndex < this.route.stations.length - 1 ? this.currentStationIndex + 1 : null; this.segmentElapsedSec = 0; this._segmentStartKm = this.positionKm; this._overshot = false; this._wasOverspeed = false
      if (this.nextStationIndex == null) { this.state = 'complete'; this.emit('complete', { summary: this.summary() }) } else { this.state = 'running'; this.emit('depart', { from: target.name }) }
      return this.snapshot()
    }
    serviceStation() { const result = this.openDoors(); if (result.ok) this.closeDoors(); return result }
    summary() { const count = this.stopRecords.length, avgError = count ? this.stopRecords.reduce((s, r) => s + Math.abs(r.errorM), 0) / count : 0, avgTime = count ? this.stopRecords.reduce((s, r) => s + Math.abs(r.timeErrorSec), 0) / count : 0, total = count ? Math.round(this.stopRecords.reduce((s, r) => s + r.score, 0) / count) : 0; return { totalScore: total, grade: total >= 90 ? '优秀' : total >= 75 ? '良好' : total >= 60 ? '合格' : '需要改进', averageErrorM: round(avgError, 1), averageTimeErrorSec: round(avgTime, 1), overspeedCount: this.overspeedCount, harshBrakeCount: this.harshBrakeCount, successfulStops: this.stopRecords.filter(r => r.valid).length, stationCount: count, maxSpeedKmh: round(this._maxSpeedKmh, 1), records: this.stopRecords.slice() } }
    snapshot() { const target = this.targetStation(), remainingKm = target ? Math.max(0, target.distanceKm - this.positionKm) : 0; return { state: this.state, route: this.route, positionKm: round(this.positionKm, 4), speedKmh: round(this.speedKmh, 1), elapsedSec: round(this.elapsedSec, 1), segmentElapsedSec: round(this.segmentElapsedSec, 1), currentStationIndex: this.currentStationIndex, currentStation: this.route.stations[this.currentStationIndex], nextStationIndex: this.nextStationIndex, nextStation: target, remainingKm: round(remainingKm, 3), speedLimitKmh: this.speedLimitKmh(), doorsOpen: this.doorsOpen, overspeedCount: this.overspeedCount, harshBrakeCount: this.harshBrakeCount, maxSpeedKmh: round(this._maxSpeedKmh, 1), summary: this.summary() } }
  }
  MetroSim.DEFAULTS = DEFAULTS; MetroSim.normalizeStations = normalizeStations; return MetroSim
})
