// A stand-in for PeerJS that works without the internet: browser windows on one computer find each
// other through the browser itself. For testing online play only. Open the table with ?net=local in
// each window (net.js then loads this instead of PeerJS). The scenario tests use it too, with a
// message queue in place of the browser windows.
//
// It copies the small part of PeerJS that net.js uses: new Peer(id), peer.connect(id), the events
// open / connection / disconnected / error / data / close, and send / close / destroy.
window.SYR_NETLOCAL = (function () {
  const rid = () => Math.random().toString(36).slice(2, 10);
  const emitter = o => {
    const on = {};
    o.on = (k, f) => { (on[k] = on[k] || []).push(f); };
    o.emit = (k, v) => (on[k] || []).slice().forEach(f => f(v));
    return o;
  };

  // bus: { post(message), listen(fn), later(fn, ms) }. A message reaches every other peer.
  function makePeer(bus) {
    return function Peer(id) {
      const me = emitter(this), conns = {};
      me.id = id || rid(); me.destroyed = false; me.disconnected = false;
      const conn = (cid, peer) => {
        const c = emitter({ cid, peer, open: false });
        c.send = m => { if (c.open) bus.post({ k: "data", to: peer, cid, m: JSON.parse(JSON.stringify(m)) }); };
        c.shut = () => { if (!conns[cid]) return; delete conns[cid]; const was = c.open; c.open = false; if (was) c.emit("close"); };
        c.close = () => { if (conns[cid]) bus.post({ k: "close", to: peer, cid }); c.shut(); };
        return (conns[cid] = c);
      };
      me.connect = to => {
        const c = conn(rid(), to);
        bus.post({ k: "connect", to, from: me.id, cid: c.cid });
        bus.later(() => { if (!c.open && conns[c.cid]) { delete conns[c.cid]; if (!me.destroyed) me.emit("error", { type: "peer-unavailable", message: `No peer ${to}` }); } }, 1500);
        return c;
      };
      me.reconnect = () => {};
      me.destroy = () => { Object.values(conns).forEach(c => c.close()); me.destroyed = true; };
      let taken = false;
      bus.listen(m => {
        if (me.destroyed) return;
        if (m.k === "who" && m.id === me.id) { if (m.tag !== tag) bus.post({ k: "taken", id: me.id, tag: m.tag }); return; }
        if (m.k === "taken" && m.tag === tag) { taken = true; return; }
        if (m.to !== me.id) return;
        if (m.k === "connect") { const c = conn(m.cid, m.from); me.emit("connection", c); bus.post({ k: "accept", to: m.from, cid: m.cid }); c.open = true; c.emit("open"); return; }
        const c = conns[m.cid]; if (!c) return;
        if (m.k === "accept") { c.open = true; c.emit("open"); }
        else if (m.k === "data") c.emit("data", m.m);
        else if (m.k === "close") c.shut();
      });
      const tag = rid();
      bus.post({ k: "who", id: me.id, tag });
      bus.later(() => {
        if (me.destroyed) return;
        if (taken) { me.destroyed = true; me.emit("error", { type: "unavailable-id", message: "ID is taken" }); } else me.emit("open", me.id);
      }, 200);
      // Closing or reloading a window ends its connections, as with PeerJS.
      if (bus.leaving) bus.leaving(() => me.destroy());
    };
  }

  // Between browser windows.
  function windowBus() {
    const ch = new BroadcastChannel("syrrhexis-table-net"), fns = [];
    ch.onmessage = e => fns.slice().forEach(f => f(e.data));
    return { post: m => ch.postMessage(m), listen: f => fns.push(f), later: (f, ms) => setTimeout(f, ms), leaving: f => addEventListener("pagehide", f) };
  }
  // Inside one page, for the scenario tests: nothing moves until pump() is called.
  function queueBus() {
    const fns = [], q = [], timers = [];
    const bus = {
      post: m => q.push(m), listen: f => fns.push(f), later: f => timers.push(f),
      pump() {
        for (let i = 0; i < 100000 && (q.length || timers.length); i++) { if (q.length) { const m = q.shift(); if (!bus.cut || !bus.cut(m)) fns.slice().forEach(f => f(m)); } else timers.shift()(); }
      }
    };
    return bus;
  }

  if (/[?&]net=local\b/.test(location.search)) window.Peer = makePeer(windowBus());
  return { makePeer, queueBus };
})();
